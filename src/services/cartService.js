/**
 * SRS 3.2.6 Shopping Cart Management & 3.3.1 Correctness
 */

export const FREE_SHIPPING_THRESHOLD = 499;
export const STANDARD_SHIPPING_FEE = 49;

export function getCartKey(session) {
  return session?.userId || 'guest';
}

export function getCartItems(state, cartKey) {
  return state.carts?.[cartKey] ?? [];
}

export function computeCartSummary(cartItems, products) {
  const hydratedItems = [];
  let subtotal = 0;
  let totalItems = 0;
  let hasStockIssues = false;

  for (const entry of cartItems) {
    const product = products.find((p) => p.id === entry.productId);
    if (!product) {
      hasStockIssues = true;
      continue;
    }
    const unavailable = !product.active || product.stock <= 0;
    const exceedsStock = entry.quantity > product.stock;
    if (unavailable || exceedsStock) {
      hasStockIssues = true;
    }
    const lineTotal = product.price * entry.quantity;
    subtotal += lineTotal;
    totalItems += entry.quantity;

    hydratedItems.push({
      ...entry,
      product,
      lineTotal,
      unavailable,
      exceedsStock,
    });
  }

  const shippingFee =
    subtotal === 0 || subtotal >= FREE_SHIPPING_THRESHOLD ? 0 : STANDARD_SHIPPING_FEE;
  const total = subtotal + shippingFee;

  return {
    items: hydratedItems,
    totalItems,
    subtotal,
    shippingFee,
    total,
    hasStockIssues,
    amountForFreeShipping: Math.max(0, FREE_SHIPPING_THRESHOLD - subtotal),
  };
}

export function addToCart(state, cartKey, productId, quantity = 1) {
  const qty = Number(quantity);
  if (!Number.isInteger(qty) || qty <= 0) {
    return { ok: false, error: 'Quantity must be a positive whole number.' };
  }

  const product = state.products.find((p) => p.id === productId);
  if (!product || !product.active) {
    return { ok: false, error: 'This product is currently unavailable.' };
  }
  if (product.stock <= 0) {
    return { ok: false, error: 'This product is out of stock.' };
  }

  const currentCart = getCartItems(state, cartKey);
  const existingIdx = currentCart.findIndex((i) => i.productId === productId);
  const existingQty = existingIdx >= 0 ? currentCart[existingIdx].quantity : 0;
  const nextQty = existingQty + qty;

  if (nextQty > product.stock) {
    return {
      ok: false,
      error: `Only ${product.stock} unit(s) available in stock for ${product.name}.`,
    };
  }

  const nextCart =
    existingIdx >= 0
      ? currentCart.map((item, idx) =>
          idx === existingIdx ? { ...item, quantity: nextQty } : item
        )
      : [...currentCart, { productId, quantity: nextQty }];

  return {
    ok: true,
    state: {
      ...state,
      carts: {
        ...state.carts,
        [cartKey]: nextCart,
      },
    },
  };
}

export function updateCartQuantity(state, cartKey, productId, quantity) {
  const qty = Number(quantity);
  if (!Number.isInteger(qty) || qty < 0) {
    return { ok: false, error: 'Invalid quantity. Must be 0 or a positive whole number.' };
  }

  if (qty === 0) {
    return removeFromCart(state, cartKey, productId);
  }

  const product = state.products.find((p) => p.id === productId);
  if (!product || !product.active) {
    return { ok: false, error: 'This product is no longer available.' };
  }
  if (qty > product.stock) {
    return {
      ok: false,
      error: `Requested quantity (${qty}) exceeds available stock (${product.stock}).`,
    };
  }

  const currentCart = getCartItems(state, cartKey);
  const exists = currentCart.some((i) => i.productId === productId);
  if (!exists) {
    return { ok: false, error: 'Item not found in cart.' };
  }

  const nextCart = currentCart.map((item) =>
    item.productId === productId ? { ...item, quantity: qty } : item
  );

  return {
    ok: true,
    state: {
      ...state,
      carts: {
        ...state.carts,
        [cartKey]: nextCart,
      },
    },
  };
}

export function removeFromCart(state, cartKey, productId) {
  const currentCart = getCartItems(state, cartKey);
  return {
    ok: true,
    state: {
      ...state,
      carts: {
        ...state.carts,
        [cartKey]: currentCart.filter((item) => item.productId !== productId),
      },
    },
  };
}

export function clearCart(state, cartKey) {
  return {
    ok: true,
    state: {
      ...state,
      carts: {
        ...state.carts,
        [cartKey]: [],
      },
    },
  };
}
