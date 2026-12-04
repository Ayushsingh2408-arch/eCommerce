import { describe, expect, it, beforeEach } from 'vitest';
import { createInitialState } from '../data/seedData.js';
import {
  authenticateUser,
  getActiveUser,
  logoutUser,
  registerCustomer,
} from '../services/authService.js';
import {
  addToCart,
  computeCartSummary,
  updateCartQuantity,
} from '../services/cartService.js';
import {
  deleteCategory,
  saveCategory,
  saveProduct,
  searchAndFilterProducts,
  updateProductStock,
} from '../services/catalogueService.js';
import {
  cancelCustomerOrder,
  getOrderByIdForActor,
  placeOrder,
  retryOrderPayment,
  updateOrderStatus,
} from '../services/orderService.js';

describe('E-Commerce Shopping System SRS Core Logic', () => {
  let state;

  beforeEach(async () => {
    state = await createInitialState();
  });

  it('hashes passwords and blocks duplicate registration (SRS 3.2.2, 3.3.8)', async () => {
    const cust = state.users.find((u) => u.email === 'ayush@student.edu');
    expect(cust.passwordHash).toBeDefined();
    expect(cust.passwordHash).not.toBe('Customer@123');

    const dup = await registerCustomer(state, {
      name: 'Duplicate User',
      email: 'ayush@student.edu',
      mobile: '9876543299',
      password: 'Password@1',
      confirmPassword: 'Password@1',
    });
    expect(dup.ok).toBe(false);

    const created = await registerCustomer(state, {
      name: 'Riya Sen',
      email: 'riya@example.com',
      mobile: '9830011223',
      password: 'Password@1',
      confirmPassword: 'Password@1',
    });
    expect(created.ok).toBe(true);
    expect(created.user.role).toBe('customer');
    expect(created.user.passwordHash).toBeUndefined();
  });

  it('authenticates valid credentials, rejects invalid, and handles expired sessions (SRS 3.2.3, 3.2.13)', async () => {
    const bad = await authenticateUser(state, {
      identifier: 'ayush@student.edu',
      password: 'WrongPassword',
    });
    expect(bad.ok).toBe(false);

    const ok = await authenticateUser(state, {
      identifier: '9876543210',
      password: 'Customer@123',
    });
    expect(ok.ok).toBe(true);
    expect(getActiveUser(ok.state)?.email).toBe('ayush@student.edu');

    // Simulate expired session
    const expiredState = {
      ...ok.state,
      session: { ...ok.state.session, expiresAt: Date.now() - 1000 },
    };
    expect(getActiveUser(expiredState)).toBeNull();

    const loggedOut = logoutUser(ok.state);
    expect(loggedOut.state.session).toBeNull();
  });

  it('filters products by keyword, category, stock, and price (SRS 3.2.4)', () => {
    const books = searchAndFilterProducts(state.products, { categoryId: 'cat-books' });
    expect(books.length).toBeGreaterThan(0);
    expect(books.every((p) => p.categoryId === 'cat-books')).toBe(true);

    const inStockOnly = searchAndFilterProducts(state.products, { inStockOnly: true });
    expect(inStockOnly.some((p) => p.id === 'prod-104')).toBe(false);

    const none = searchAndFilterProducts(state.products, { query: 'nonexistent-xyz-999' });
    expect(none).toHaveLength(0);
  });

  it('enforces cart stock limits and accurate totals (SRS 3.2.6, 3.3.1)', () => {
    // Out-of-stock item rejected
    const outRes = addToCart(state, 'guest', 'prod-104', 1);
    expect(outRes.ok).toBe(false);

    // Valid add + shipping fee below 499
    const addRes = addToCart(state, 'guest', 'prod-401', 1); // ₹449
    expect(addRes.ok).toBe(true);
    let summary = computeCartSummary(addRes.state.carts.guest, addRes.state.products);
    expect(summary.subtotal).toBe(449);
    expect(summary.shippingFee).toBe(49);
    expect(summary.total).toBe(498);

    // Increasing quantity to 2 unlocks free shipping (>= 499)
    const updRes = updateCartQuantity(addRes.state, 'guest', 'prod-401', 2);
    expect(updRes.ok).toBe(true);
    summary = computeCartSummary(updRes.state.carts.guest, updRes.state.products);
    expect(summary.subtotal).toBe(898);
    expect(summary.shippingFee).toBe(0);
    expect(summary.total).toBe(898);

    // Exceeding stock rejected
    const overRes = updateCartQuantity(updRes.state, 'guest', 'prod-401', 999);
    expect(overRes.ok).toBe(false);
  });

  it('places idempotent orders, handles failed/pending payment safely, and enforces order ownership (SRS 3.2.7-3.2.9, 4.4)', async () => {
    const auth = await authenticateUser(state, {
      identifier: 'ayush@student.edu',
      password: 'Customer@123',
    });
    const cust = auth.user;
    const withCart = addToCart(auth.state, cust.id, 'prod-103', 1).state; // stock = 3

    const payload = {
      contactName: 'Ayush Kumar Singh',
      contactEmail: 'ayush@student.edu',
      contactMobile: '9876543210',
      address: {
        street: 'EM-4/1 Sector V',
        city: 'Kolkata',
        state: 'West Bengal',
        pinCode: '700091',
      },
      paymentMethod: 'UPI',
      paymentInput: { upiId: 'ayush@okaxis' },
      simulatedOutcome: 'failed',
    };

    const placed = placeOrder(withCart, cust, payload, 'tok-unique-1');
    expect(placed.ok).toBe(true);
    expect(placed.order.paymentStatus).toBe('Failed');
    expect(placed.order.orderStatus).toBe('Placed');
    // Stock deducted from 3 -> 2
    expect(placed.state.products.find((p) => p.id === 'prod-103').stock).toBe(2);

    // Duplicate submission with same token returns same order without double-charging
    const duplicate = placeOrder(placed.state, cust, payload, 'tok-unique-1');
    expect(duplicate.ok).toBe(true);
    expect(duplicate.deduplicated).toBe(true);
    expect(duplicate.state.orders.length).toBe(placed.state.orders.length);

    // Retry payment confirms order
    const retried = retryOrderPayment(placed.state, cust, placed.order.id, 'success');
    expect(retried.ok).toBe(true);
    expect(retried.order.paymentStatus).toBe('Paid');
    expect(retried.order.orderStatus).toBe('Confirmed');

    // Another customer cannot view Ayush's order (SRS 3.2.9)
    const reg2 = await registerCustomer(retried.state, {
      name: 'Other User',
      email: 'other@example.com',
      mobile: '9123456789',
      password: 'Password@1',
      confirmPassword: 'Password@1',
    });
    const forbidden = getOrderByIdForActor(reg2.state, reg2.user, placed.order.id);
    expect(forbidden.ok).toBe(false);

    // Cancelling order restores stock
    const cancelled = cancelCustomerOrder(retried.state, cust, placed.order.id);
    expect(cancelled.ok).toBe(true);
    expect(cancelled.order.orderStatus).toBe('Cancelled');
    expect(cancelled.state.products.find((p) => p.id === 'prod-103').stock).toBe(3);
  });

  it('enforces admin RBAC and valid order/product/category transitions (SRS 3.2.10-3.2.12)', async () => {
    const custAuth = await authenticateUser(state, {
      identifier: 'ayush@student.edu',
      password: 'Customer@123',
    });
    // Ordinary customer blocked from admin actions
    const denied = saveProduct(custAuth.state, custAuth.user, {
      name: 'Hack Item',
      categoryId: 'cat-electronics',
      price: 100,
      stock: 5,
      description: 'Unauthorized product',
    });
    expect(denied.ok).toBe(false);

    const adminAuth = await authenticateUser(state, {
      identifier: 'admin@novacart.in',
      password: 'Admin@123',
    });
    const admin = adminAuth.user;

    // Invalid stock rejected
    const badStock = updateProductStock(adminAuth.state, admin, 'prod-101', -5);
    expect(badStock.ok).toBe(false);

    // Category with products cannot be deleted
    const delCat = deleteCategory(adminAuth.state, admin, 'cat-electronics');
    expect(delCat.ok).toBe(false);

    // New empty category can be created and deleted
    const newCat = saveCategory(adminAuth.state, admin, { name: 'Stationery' });
    expect(newCat.ok).toBe(true);
    const delNewCat = deleteCategory(newCat.state, admin, newCat.category.id);
    expect(delNewCat.ok).toBe(true);

    // Invalid order status transition rejected (Delivered -> Placed)
    const badTrans = updateOrderStatus(adminAuth.state, admin, 'ORD-2026-1001', 'Placed');
    expect(badTrans.ok).toBe(false);

    // Valid transition (Shipped -> Out for Delivery) succeeds
    const goodTrans = updateOrderStatus(
      adminAuth.state,
      admin,
      'ORD-2026-1002',
      'Out for Delivery'
    );
    expect(goodTrans.ok).toBe(true);
    expect(goodTrans.order.orderStatus).toBe('Out for Delivery');
  });
});
