import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import * as authService from '../services/authService.js';
import * as cartService from '../services/cartService.js';
import * as catalogueService from '../services/catalogueService.js';
import * as orderService from '../services/orderService.js';
import { loadDatabase, resetDatabase, saveDatabase } from '../services/storage.js';

const StoreContext = createContext(null);

export function StoreProvider({ children }) {
  const [db, setDb] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [toasts, setToasts] = useState([]);

  const notify = useCallback((message, type = 'info') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3800);
  }, []);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const initialize = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const data = await loadDatabase();
      // Safely clear expired session (SRS 3.2.13)
      if (data.session && !authService.isSessionValid(data.session)) {
        const cleaned = { ...data, session: null };
        saveDatabase(cleaned);
        setDb(cleaned);
        notify('Your previous session expired. Please sign in again.', 'warning');
      } else {
        setDb(data);
      }
    } catch {
      setLoadError('Unable to load the store catalogue. Please retry.');
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    initialize();
  }, [initialize]);

  const commit = useCallback((nextState) => {
    saveDatabase(nextState);
    setDb(nextState);
  }, []);

  const currentUser = useMemo(() => {
    if (!db) return null;
    return authService.getActiveUser(db);
  }, [db]);

  const cartKey = useMemo(() => cartService.getCartKey(db?.session), [db?.session]);

  const cartSummary = useMemo(() => {
    if (!db) {
      return {
        items: [],
        totalItems: 0,
        subtotal: 0,
        shippingFee: 0,
        total: 0,
        hasStockIssues: false,
        amountForFreeShipping: cartService.FREE_SHIPPING_THRESHOLD,
      };
    }
    const raw = cartService.getCartItems(db, cartKey);
    return cartService.computeCartSummary(raw, db.products);
  }, [db, cartKey]);

  const customerOrders = useMemo(() => {
    if (!db || !currentUser) return [];
    return orderService.getOrdersForCustomer(db, currentUser.id);
  }, [db, currentUser]);

  // Helper to ensure an active session hasn't expired mid-use
  const verifySessionOrNotify = useCallback(() => {
    if (!db?.session) return null;
    if (!authService.isSessionValid(db.session)) {
      const cleaned = { ...db, session: null };
      commit(cleaned);
      notify('Session expired. Please sign in again to continue.', 'warning');
      return null;
    }
    return authService.getActiveUser(db);
  }, [db, commit, notify]);

  const register = useCallback(
    async (payload) => {
      if (!db) return { ok: false, error: 'Store is still loading.' };
      const res = await authService.registerCustomer(db, payload);
      if (res.ok) {
        commit(res.state);
        notify(`Welcome to NovaCart, ${res.user.name}!`, 'success');
      }
      return res;
    },
    [db, commit, notify]
  );

  const login = useCallback(
    async (payload) => {
      if (!db) return { ok: false, error: 'Store is still loading.' };
      const res = await authService.authenticateUser(db, payload);
      if (res.ok) {
        commit(res.state);
        notify(`Signed in as ${res.user.name}`, 'success');
      }
      return res;
    },
    [db, commit, notify]
  );

  const logout = useCallback(() => {
    if (!db) return;
    const wasExpired = db.session && !authService.isSessionValid(db.session);
    const res = authService.logoutUser(db);
    commit(res.state);
    notify(wasExpired ? 'Session expired and cleared.' : 'You have signed out safely.', 'info');
  }, [db, commit, notify]);

  const updateProfile = useCallback(
    (updates) => {
      const actor = verifySessionOrNotify();
      if (!actor) return { ok: false, error: 'Please sign in first.' };
      const res = authService.updateUserProfile(db, actor.id, updates);
      if (res.ok) {
        commit(res.state);
        notify('Profile details updated.', 'success');
      }
      return res;
    },
    [db, commit, notify, verifySessionOrNotify]
  );

  const addToCart = useCallback(
    (productId, quantity = 1) => {
      if (!db) return { ok: false, error: 'Store is still loading.' };
      const res = cartService.addToCart(db, cartKey, productId, quantity);
      if (res.ok) {
        commit(res.state);
        const prod = db.products.find((p) => p.id === productId);
        notify(`Added ${prod?.name ?? 'item'} to your cart.`, 'success');
      } else {
        notify(res.error, 'error');
      }
      return res;
    },
    [db, cartKey, commit, notify]
  );

  const updateCartQty = useCallback(
    (productId, quantity) => {
      if (!db) return { ok: false, error: 'Store is still loading.' };
      const res = cartService.updateCartQuantity(db, cartKey, productId, quantity);
      if (res.ok) commit(res.state);
      else notify(res.error, 'error');
      return res;
    },
    [db, cartKey, commit, notify]
  );

  const removeFromCart = useCallback(
    (productId) => {
      if (!db) return;
      const res = cartService.removeFromCart(db, cartKey, productId);
      if (res.ok) {
        commit(res.state);
        notify('Item removed from cart.', 'info');
      }
    },
    [db, cartKey, commit, notify]
  );

  const clearCart = useCallback(() => {
    if (!db) return;
    const res = cartService.clearCart(db, cartKey);
    if (res.ok) commit(res.state);
  }, [db, cartKey, commit]);

  const placeOrder = useCallback(
    (payload, submissionToken) => {
      const actor = verifySessionOrNotify();
      if (!actor) return { ok: false, error: 'Please sign in to complete checkout.' };
      const res = orderService.placeOrder(db, actor, payload, submissionToken);
      if (res.ok) {
        commit(res.state);
        if (res.order.paymentStatus === 'Failed') {
          notify('Order saved, but payment failed. You can retry payment anytime.', 'warning');
        } else if (res.order.paymentStatus === 'Pending' && res.order.paymentMethod !== 'COD') {
          notify('Order saved with Pending payment confirmation.', 'warning');
        } else {
          notify(`Order ${res.order.id} placed successfully!`, 'success');
        }
      } else {
        notify(res.error, 'error');
      }
      return res;
    },
    [db, commit, notify, verifySessionOrNotify]
  );

  const retryPayment = useCallback(
    (orderId, outcome) => {
      const actor = verifySessionOrNotify();
      if (!actor) return { ok: false, error: 'Please sign in.' };
      const res = orderService.retryOrderPayment(db, actor, orderId, outcome);
      if (res.ok) {
        commit(res.state);
        notify(
          res.order.paymentStatus === 'Paid'
            ? 'Payment confirmed! Your order is now confirmed.'
            : `Payment status: ${res.order.paymentStatus}`,
          res.order.paymentStatus === 'Paid' ? 'success' : 'warning'
        );
      } else {
        notify(res.error, 'error');
      }
      return res;
    },
    [db, commit, notify, verifySessionOrNotify]
  );

  const cancelOrder = useCallback(
    (orderId) => {
      const actor = verifySessionOrNotify();
      if (!actor) return { ok: false, error: 'Please sign in.' };
      const res = orderService.cancelCustomerOrder(db, actor, orderId);
      if (res.ok) {
        commit(res.state);
        notify(`Order ${orderId} cancelled and stock restored.`, 'info');
      } else {
        notify(res.error, 'error');
      }
      return res;
    },
    [db, commit, notify, verifySessionOrNotify]
  );

  const getOrderById = useCallback(
    (orderId) => {
      if (!db) return { ok: false, error: 'Loading...' };
      const actor = verifySessionOrNotify();
      return orderService.getOrderByIdForActor(db, actor, orderId);
    },
    [db, verifySessionOrNotify]
  );

  // Admin actions
  const adminSaveProduct = useCallback(
    (payload) => {
      const actor = verifySessionOrNotify();
      const res = catalogueService.saveProduct(db, actor, payload);
      if (res.ok) {
        commit(res.state);
        notify(payload.id ? 'Product updated.' : 'New product added to catalogue.', 'success');
      } else {
        notify(res.error, 'error');
      }
      return res;
    },
    [db, commit, notify, verifySessionOrNotify]
  );

  const adminToggleProduct = useCallback(
    (productId) => {
      const actor = verifySessionOrNotify();
      const res = catalogueService.toggleProductActive(db, actor, productId);
      if (res.ok) {
        commit(res.state);
        notify(res.product.active ? 'Product activated.' : 'Product deactivated.', 'info');
      } else {
        notify(res.error, 'error');
      }
      return res;
    },
    [db, commit, notify, verifySessionOrNotify]
  );

  const adminDeleteProduct = useCallback(
    (productId) => {
      const actor = verifySessionOrNotify();
      const res = catalogueService.deleteProduct(db, actor, productId);
      if (res.ok) {
        commit(res.state);
        notify('Product deleted from catalogue.', 'info');
      } else {
        notify(res.error, 'error');
      }
      return res;
    },
    [db, commit, notify, verifySessionOrNotify]
  );

  const adminUpdateStock = useCallback(
    (productId, stock) => {
      const actor = verifySessionOrNotify();
      const res = catalogueService.updateProductStock(db, actor, productId, stock);
      if (res.ok) {
        commit(res.state);
        notify(`Stock updated for ${res.product.name}.`, 'success');
      } else {
        notify(res.error, 'error');
      }
      return res;
    },
    [db, commit, notify, verifySessionOrNotify]
  );

  const adminSaveCategory = useCallback(
    (payload) => {
      const actor = verifySessionOrNotify();
      const res = catalogueService.saveCategory(db, actor, payload);
      if (res.ok) {
        commit(res.state);
        notify(payload.id ? 'Category updated.' : 'Category created.', 'success');
      } else {
        notify(res.error, 'error');
      }
      return res;
    },
    [db, commit, notify, verifySessionOrNotify]
  );

  const adminDeleteCategory = useCallback(
    (categoryId) => {
      const actor = verifySessionOrNotify();
      const res = catalogueService.deleteCategory(db, actor, categoryId);
      if (res.ok) {
        commit(res.state);
        notify('Category removed.', 'info');
      } else {
        notify(res.error, 'error');
      }
      return res;
    },
    [db, commit, notify, verifySessionOrNotify]
  );

  const adminUpdateOrderStatus = useCallback(
    (orderId, nextStatus, note) => {
      const actor = verifySessionOrNotify();
      const res = orderService.updateOrderStatus(db, actor, orderId, nextStatus, note);
      if (res.ok) {
        commit(res.state);
        notify(`Order ${orderId} updated to ${nextStatus}.`, 'success');
      } else {
        notify(res.error, 'error');
      }
      return res;
    },
    [db, commit, notify, verifySessionOrNotify]
  );

  const adminMarkPaid = useCallback(
    (orderId) => {
      const actor = verifySessionOrNotify();
      const res = orderService.markOrderPaymentPaid(db, actor, orderId);
      if (res.ok) {
        commit(res.state);
        notify(`Order ${orderId} marked as Paid.`, 'success');
      } else {
        notify(res.error, 'error');
      }
      return res;
    },
    [db, commit, notify, verifySessionOrNotify]
  );

  const resetDemoData = useCallback(async () => {
    const fresh = await resetDatabase();
    setDb(fresh);
    notify('Demo database reset to initial state.', 'info');
  }, [notify]);

  const value = {
    db,
    loading,
    loadError,
    retryLoad: initialize,
    categories: db?.categories ?? [],
    products: db?.products ?? [],
    allOrders: currentUser?.role === 'admin' ? db?.orders ?? [] : [],
    customerOrders,
    currentUser,
    cartSummary,
    toasts,
    dismissToast,
    notify,
    register,
    login,
    logout,
    updateProfile,
    addToCart,
    updateCartQty,
    removeFromCart,
    clearCart,
    placeOrder,
    retryPayment,
    cancelOrder,
    getOrderById,
    adminSaveProduct,
    adminToggleProduct,
    adminDeleteProduct,
    adminUpdateStock,
    adminSaveCategory,
    adminDeleteCategory,
    adminUpdateOrderStatus,
    adminMarkPaid,
    resetDemoData,
  };

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
