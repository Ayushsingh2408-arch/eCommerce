import {
  isValidEmail,
  isValidMobile,
  isValidPinCode,
  isValidUpiId,
  maskCardNumber,
} from '../utils/crypto.js';
import { computeCartSummary, getCartItems, getCartKey } from './cartService.js';

/**
 * SRS 3.2.7, 3.2.8, 3.2.9, 3.2.12, 3.3.6, 3.3.8, 4.4
 * Order placement, payment status handling, order tracking & admin order management.
 */

export const PAYMENT_METHODS = [
  { id: 'UPI', label: 'UPI (GPay / PhonePe / Paytm)', badge: 'Most Popular' },
  { id: 'Credit Card', label: 'Credit Card', badge: 'Visa / Mastercard' },
  { id: 'Debit Card', label: 'Debit Card', badge: 'RuPay / Visa' },
  { id: 'Net Banking', label: 'Net Banking', badge: 'All Major Banks' },
  { id: 'COD', label: 'Cash on Delivery (COD)', badge: 'Pay on Arrival' },
];

export const ORDER_STATUS_FLOW = [
  'Placed',
  'Confirmed',
  'Packed',
  'Shipped',
  'Out for Delivery',
  'Delivered',
];

export const ORDER_STATUS_TRANSITIONS = {
  Placed: ['Confirmed', 'Cancelled'],
  Confirmed: ['Packed', 'Cancelled'],
  Packed: ['Shipped', 'Cancelled'],
  Shipped: ['Out for Delivery'],
  'Out for Delivery': ['Delivered'],
  Delivered: [],
  Cancelled: [],
};

export function validateCheckoutPayload(payload) {
  const contactName = String(payload?.contactName ?? '').trim();
  const contactEmail = String(payload?.contactEmail ?? '').trim();
  const contactMobile = String(payload?.contactMobile ?? '').trim();
  const street = String(payload?.address?.street ?? '').trim();
  const city = String(payload?.address?.city ?? '').trim();
  const stateName = String(payload?.address?.state ?? '').trim();
  const pinCode = String(payload?.address?.pinCode ?? '').trim();
  const paymentMethod = String(payload?.paymentMethod ?? '').trim();

  if (contactName.length < 2) {
    return 'Please enter a valid recipient full name.';
  }
  if (!isValidEmail(contactEmail)) {
    return 'Please enter a valid contact email address.';
  }
  if (!isValidMobile(contactMobile)) {
    return 'Please enter a valid 10-digit mobile number.';
  }
  if (street.length < 5) {
    return 'Please enter a complete street/building delivery address.';
  }
  if (city.length < 2 || stateName.length < 2) {
    return 'Please enter both city and state for delivery.';
  }
  if (!isValidPinCode(pinCode)) {
    return 'Please enter a valid 6-digit PIN code.';
  }

  const validMethod = PAYMENT_METHODS.some((m) => m.id === paymentMethod);
  if (!validMethod) {
    return 'Please select a valid payment method.';
  }

  if (paymentMethod === 'UPI') {
    if (!isValidUpiId(payload?.paymentInput?.upiId)) {
      return 'Please enter a valid UPI ID (e.g., name@okaxis).';
    }
  } else if (paymentMethod === 'Credit Card' || paymentMethod === 'Debit Card') {
    const digits = String(payload?.paymentInput?.cardNumber ?? '').replace(/\D/g, '');
    const expiry = String(payload?.paymentInput?.expiry ?? '').trim();
    const cvv = String(payload?.paymentInput?.cvv ?? '').trim();
    if (digits.length < 13 || digits.length > 19) {
      return 'Please enter a valid card number.';
    }
    if (!/^(0[1-9]|1[0-2])\/\d{2}$/.test(expiry)) {
      return 'Please enter card expiry in MM/YY format.';
    }
    if (!/^\d{3,4}$/.test(cvv)) {
      return 'Please enter a valid 3 or 4 digit CVV.';
    }
  } else if (paymentMethod === 'Net Banking') {
    if (!String(payload?.paymentInput?.bankName ?? '').trim()) {
      return 'Please select your bank for Net Banking.';
    }
  }

  return null;
}

function buildSafePaymentSummary(paymentMethod, paymentInput) {
  // SRS 3.3.8: Never persist raw card numbers or CVV codes
  if (paymentMethod === 'UPI') return String(paymentInput?.upiId ?? '').trim();
  if (paymentMethod === 'Credit Card' || paymentMethod === 'Debit Card') {
    return maskCardNumber(paymentInput?.cardNumber);
  }
  if (paymentMethod === 'Net Banking') return String(paymentInput?.bankName ?? '').trim();
  return 'Pay cash on delivery';
}

function generateOrderNumber(existingOrders) {
  const num = 1001 + existingOrders.length;
  const suffix = Math.random().toString(36).slice(2, 5).toUpperCase();
  return `ORD-2026-${num}-${suffix}`;
}

/**
 * Places an order atomically with idempotency protection (submissionToken).
 */
export function placeOrder(state, actor, payload, submissionToken) {
  if (!actor) {
    return { ok: false, error: 'Please sign in to place an order.' };
  }

  // Prevent duplicate order submission (SRS 3.3.6 & 4.4)
  if (submissionToken) {
    const existing = state.orders.find((o) => o.submissionToken === submissionToken);
    if (existing) {
      return { ok: true, state, order: existing, deduplicated: true };
    }
  }

  const validationError = validateCheckoutPayload(payload);
  if (validationError) {
    return { ok: false, error: validationError };
  }

  const cartKey = getCartKey(state.session);
  const rawCart = getCartItems(state, cartKey);
  if (rawCart.length === 0) {
    return { ok: false, error: 'Your shopping cart is empty.' };
  }

  const summary = computeCartSummary(rawCart, state.products);
  if (summary.items.length === 0) {
    return { ok: false, error: 'No valid products found in your cart.' };
  }

  // Verify stock right before placement (SRS 3.2.7 & 3.3.1)
  for (const item of summary.items) {
    if (!item.product.active) {
      return { ok: false, error: `${item.product.name} is no longer available.` };
    }
    if (item.product.stock < item.quantity) {
      return {
        ok: false,
        error: `Insufficient stock for ${item.product.name}. Only ${item.product.stock} left.`,
      };
    }
  }

  const paymentMethod = payload.paymentMethod;
  const simulatedMode = payload.simulatedOutcome || 'success'; // 'success' | 'pending' | 'failed'

  let paymentStatus = 'Pending';
  let orderStatus = 'Placed';
  let statusNote = 'Order placed';
  let paymentRef = `REF-${Date.now().toString().slice(-6)}`;

  if (paymentMethod === 'COD') {
    paymentStatus = 'Pending';
    orderStatus = 'Confirmed';
    statusNote = 'COD order confirmed by store';
  } else if (simulatedMode === 'success') {
    paymentStatus = 'Paid';
    orderStatus = 'Confirmed';
    statusNote = `Payment confirmed via ${paymentMethod}`;
  } else if (simulatedMode === 'pending') {
    // Interrupted / delayed gateway response (SRS 4.4)
    paymentStatus = 'Pending';
    orderStatus = 'Placed';
    statusNote = 'Awaiting payment gateway confirmation (unconfirmed)';
  } else {
    paymentStatus = 'Failed';
    orderStatus = 'Placed';
    statusNote = `Payment failed via ${paymentMethod}; awaiting retry`;
  }

  // Deduct stock atomically
  const nextProducts = state.products.map((prod) => {
    const cartEntry = summary.items.find((i) => i.product.id === prod.id);
    if (!cartEntry) return prod;
    return { ...prod, stock: Math.max(0, prod.stock - cartEntry.quantity) };
  });

  const nowIso = new Date().toISOString();
  const orderId = generateOrderNumber(state.orders);
  const newOrder = {
    id: orderId,
    submissionToken: submissionToken || null,
    userId: actor.id,
    customerName: payload.contactName.trim(),
    customerEmail: payload.contactEmail.trim(),
    customerMobile: payload.contactMobile.trim(),
    deliveryAddress: {
      street: payload.address.street.trim(),
      city: payload.address.city.trim(),
      state: payload.address.state.trim(),
      pinCode: payload.address.pinCode.trim(),
      landmark: String(payload.address.landmark ?? '').trim(),
    },
    items: summary.items.map((item) => ({
      productId: item.product.id,
      name: item.product.name,
      price: item.product.price,
      quantity: item.quantity,
      image: item.product.image,
    })),
    subtotal: summary.subtotal,
    shippingFee: summary.shippingFee,
    total: summary.total,
    paymentMethod,
    paymentDetails: buildSafePaymentSummary(paymentMethod, payload.paymentInput),
    paymentStatus,
    paymentRef,
    orderStatus,
    statusHistory: [
      { status: 'Placed', timestamp: nowIso, note: 'Order received' },
      ...(orderStatus === 'Confirmed'
        ? [{ status: 'Confirmed', timestamp: nowIso, note: statusNote }]
        : []),
    ],
    createdAt: nowIso,
  };

  return {
    ok: true,
    state: {
      ...state,
      products: nextProducts,
      orders: [newOrder, ...state.orders],
      carts: {
        ...state.carts,
        [cartKey]: [],
      },
    },
    order: newOrder,
  };
}

/**
 * Retries payment for an order whose paymentStatus is Pending or Failed (SRS 3.2.8 / 4.4).
 */
export function retryOrderPayment(state, actor, orderId, outcome = 'success') {
  if (!actor) return { ok: false, error: 'Authentication required.' };
  const idx = state.orders.findIndex((o) => o.id === orderId);
  if (idx < 0) return { ok: false, error: 'Order not found.' };
  const order = state.orders[idx];

  if (order.userId !== actor.id && actor.role !== 'admin') {
    return { ok: false, error: 'You are not authorized to update this order.' };
  }
  if (order.orderStatus === 'Cancelled') {
    return { ok: false, error: 'Cannot pay for a cancelled order.' };
  }
  if (order.paymentStatus === 'Paid') {
    return { ok: false, error: 'This order has already been paid.' };
  }

  const nowIso = new Date().toISOString();
  const nextPaymentStatus = outcome === 'success' ? 'Paid' : outcome === 'pending' ? 'Pending' : 'Failed';
  const nextOrderStatus =
    outcome === 'success' && order.orderStatus === 'Placed' ? 'Confirmed' : order.orderStatus;

  const updatedOrder = {
    ...order,
    paymentStatus: nextPaymentStatus,
    orderStatus: nextOrderStatus,
    paymentRef: `REF-${Date.now().toString().slice(-6)}`,
    statusHistory:
      outcome === 'success' && order.orderStatus === 'Placed'
        ? [
            ...order.statusHistory,
            {
              status: 'Confirmed',
              timestamp: nowIso,
              note: `Payment confirmed via ${order.paymentMethod}`,
            },
          ]
        : order.statusHistory,
  };

  const nextOrders = [...state.orders];
  nextOrders[idx] = updatedOrder;
  return { ok: true, state: { ...state, orders: nextOrders }, order: updatedOrder };
}

export function getOrdersForCustomer(state, customerId) {
  if (!customerId) return [];
  return state.orders.filter((o) => o.userId === customerId);
}

export function getOrderByIdForActor(state, actor, orderId) {
  if (!actor) return { ok: false, error: 'Please sign in to view order details.' };
  const order = state.orders.find((o) => o.id === orderId);
  if (!order) return { ok: false, error: 'Order not found.' };

  // SRS 3.2.9: Prevent customers from viewing another customer's orders
  if (actor.role !== 'admin' && order.userId !== actor.id) {
    return { ok: false, error: 'Access denied: you are not permitted to view another customer\'s order.' };
  }
  return { ok: true, order };
}

function restoreOrderStock(products, orderItems) {
  return products.map((prod) => {
    const item = orderItems.find((i) => i.productId === prod.id);
    if (!item) return prod;
    return { ...prod, stock: prod.stock + item.quantity };
  });
}

/**
 * SRS 3.2.12 Administrator Order Status Management
 */
export function updateOrderStatus(state, actor, orderId, nextStatus, note = '') {
  if (!actor || actor.role !== 'admin') {
    return { ok: false, error: 'Unauthorized: Administrator access required.' };
  }

  const idx = state.orders.findIndex((o) => o.id === orderId);
  if (idx < 0) return { ok: false, error: 'Order record not found.' };

  const order = state.orders[idx];
  const allowed = ORDER_STATUS_TRANSITIONS[order.orderStatus] ?? [];
  if (!allowed.includes(nextStatus)) {
    return {
      ok: false,
      error: `Invalid status change: cannot transition from "${order.orderStatus}" to "${nextStatus}".`,
    };
  }

  const nowIso = new Date().toISOString();
  const nextProducts =
    nextStatus === 'Cancelled' ? restoreOrderStock(state.products, order.items) : state.products;

  // Mark COD as Paid automatically when Delivered
  const nextPaymentStatus =
    nextStatus === 'Delivered' && order.paymentMethod === 'COD'
      ? 'Paid'
      : order.paymentStatus;

  const updatedOrder = {
    ...order,
    orderStatus: nextStatus,
    paymentStatus: nextPaymentStatus,
    statusHistory: [
      ...order.statusHistory,
      {
        status: nextStatus,
        timestamp: nowIso,
        note: note.trim() || `Status updated to ${nextStatus} by Admin`,
      },
    ],
  };

  const nextOrders = [...state.orders];
  nextOrders[idx] = updatedOrder;

  return {
    ok: true,
    state: {
      ...state,
      products: nextProducts,
      orders: nextOrders,
    },
    order: updatedOrder,
  };
}

export function markOrderPaymentPaid(state, actor, orderId) {
  if (!actor || actor.role !== 'admin') {
    return { ok: false, error: 'Unauthorized: Administrator access required.' };
  }
  const idx = state.orders.findIndex((o) => o.id === orderId);
  if (idx < 0) return { ok: false, error: 'Order not found.' };
  const order = state.orders[idx];
  if (order.orderStatus === 'Cancelled') {
    return { ok: false, error: 'Cannot mark a cancelled order as paid.' };
  }
  const nextOrders = [...state.orders];
  nextOrders[idx] = { ...order, paymentStatus: 'Paid' };
  return { ok: true, state: { ...state, orders: nextOrders }, order: nextOrders[idx] };
}

export function cancelCustomerOrder(state, actor, orderId) {
  if (!actor) return { ok: false, error: 'Authentication required.' };
  const idx = state.orders.findIndex((o) => o.id === orderId);
  if (idx < 0) return { ok: false, error: 'Order not found.' };
  const order = state.orders[idx];

  if (order.userId !== actor.id && actor.role !== 'admin') {
    return { ok: false, error: 'Access denied: cannot cancel another customer\'s order.' };
  }

  const allowed = ORDER_STATUS_TRANSITIONS[order.orderStatus] ?? [];
  if (!allowed.includes('Cancelled')) {
    return {
      ok: false,
      error: `Order cannot be cancelled once it is "${order.orderStatus}".`,
    };
  }

  const nowIso = new Date().toISOString();
  const nextProducts = restoreOrderStock(state.products, order.items);
  const updatedOrder = {
    ...order,
    orderStatus: 'Cancelled',
    statusHistory: [
      ...order.statusHistory,
      { status: 'Cancelled', timestamp: nowIso, note: 'Cancelled by customer; inventory restored' },
    ],
  };

  const nextOrders = [...state.orders];
  nextOrders[idx] = updatedOrder;

  return {
    ok: true,
    state: {
      ...state,
      products: nextProducts,
      orders: nextOrders,
    },
    order: updatedOrder,
  };
}
