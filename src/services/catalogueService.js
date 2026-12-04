import { generateId } from '../utils/crypto.js';
import { createProductArtwork } from '../utils/productArt.js';

/**
 * SRS 3.2.4, 3.2.5, 3.2.10, 3.2.11 Catalogue, Search, Category & Inventory Management
 */

export function searchAndFilterProducts(
  products,
  { query = '', categoryId = 'all', inStockOnly = false, maxPrice = null, sortBy = 'featured', includeInactive = false } = {}
) {
  const q = String(query ?? '').trim().toLowerCase();
  const max = maxPrice !== null && maxPrice !== '' ? Number(maxPrice) : null;

  let list = products.filter((p) => (includeInactive ? true : p.active));

  if (categoryId && categoryId !== 'all') {
    list = list.filter((p) => p.categoryId === categoryId);
  }
  if (inStockOnly) {
    list = list.filter((p) => p.stock > 0);
  }
  if (max !== null && !Number.isNaN(max) && max > 0) {
    list = list.filter((p) => p.price <= max);
  }
  if (q) {
    list = list.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        (p.brand && p.brand.toLowerCase().includes(q)) ||
        (p.sku && p.sku.toLowerCase().includes(q))
    );
  }

  const sorted = [...list];
  if (sortBy === 'price-asc') sorted.sort((a, b) => a.price - b.price);
  else if (sortBy === 'price-desc') sorted.sort((a, b) => b.price - a.price);
  else if (sortBy === 'name-asc') sorted.sort((a, b) => a.name.localeCompare(b.name));
  else sorted.sort((a, b) => Number(b.featured) - Number(a.featured));

  return sorted;
}

function assertAdmin(actor) {
  if (!actor || actor.role !== 'admin') {
    return 'Unauthorized: Administrator privileges are required.';
  }
  return null;
}

export function saveProduct(state, actor, payload) {
  const authErr = assertAdmin(actor);
  if (authErr) return { ok: false, error: authErr };

  const name = String(payload?.name ?? '').trim();
  const categoryId = String(payload?.categoryId ?? '').trim();
  const description = String(payload?.description ?? '').trim();
  const brand = String(payload?.brand ?? '').trim() || 'NovaCart';
  const sku = String(payload?.sku ?? '').trim() || `SKU-${Date.now().toString().slice(-4)}`;
  const price = Number(payload?.price);
  const mrp = payload?.mrp !== undefined && payload?.mrp !== '' ? Number(payload.mrp) : price;
  const stock = Number(payload?.stock);
  const featured = Boolean(payload?.featured);
  const active = payload?.active !== undefined ? Boolean(payload.active) : true;

  if (name.length < 2) {
    return { ok: false, error: 'Product name must be at least 2 characters.' };
  }
  const category = state.categories.find((c) => c.id === categoryId);
  if (!category) {
    return { ok: false, error: 'Please select a valid product category.' };
  }
  if (Number.isNaN(price) || price <= 0) {
    return { ok: false, error: 'Product price must be greater than 0.' };
  }
  if (Number.isNaN(mrp) || mrp < price) {
    return { ok: false, error: 'MRP must be greater than or equal to the selling price.' };
  }
  if (!Number.isInteger(stock) || stock < 0) {
    return { ok: false, error: 'Stock quantity must be a non-negative whole number.' };
  }
  if (description.length < 10) {
    return { ok: false, error: 'Product description must be at least 10 characters.' };
  }

  const customImage = String(payload?.image ?? '').trim();
  const image = customImage || createProductArtwork(category.slug, name);

  if (payload?.id) {
    const idx = state.products.findIndex((p) => p.id === payload.id);
    if (idx < 0) return { ok: false, error: 'Product record not found.' };
    const updated = {
      ...state.products[idx],
      name,
      categoryId,
      description,
      brand,
      sku,
      price,
      mrp,
      stock,
      featured,
      active,
      image,
    };
    const nextProducts = [...state.products];
    nextProducts[idx] = updated;
    return { ok: true, state: { ...state, products: nextProducts }, product: updated };
  }

  const created = {
    id: generateId('prod'),
    name,
    categoryId,
    description,
    brand,
    sku,
    price,
    mrp,
    stock,
    featured,
    active,
    image,
  };
  return { ok: true, state: { ...state, products: [created, ...state.products] }, product: created };
}

export function toggleProductActive(state, actor, productId) {
  const authErr = assertAdmin(actor);
  if (authErr) return { ok: false, error: authErr };

  const idx = state.products.findIndex((p) => p.id === productId);
  if (idx < 0) return { ok: false, error: 'Product not found.' };

  const nextProducts = [...state.products];
  nextProducts[idx] = { ...nextProducts[idx], active: !nextProducts[idx].active };
  return { ok: true, state: { ...state, products: nextProducts }, product: nextProducts[idx] };
}

export function deleteProduct(state, actor, productId) {
  const authErr = assertAdmin(actor);
  if (authErr) return { ok: false, error: authErr };

  const exists = state.products.some((p) => p.id === productId);
  if (!exists) return { ok: false, error: 'Product not found.' };

  return {
    ok: true,
    state: {
      ...state,
      products: state.products.filter((p) => p.id !== productId),
    },
  };
}

export function updateProductStock(state, actor, productId, newStock) {
  const authErr = assertAdmin(actor);
  if (authErr) return { ok: false, error: authErr };

  const stock = Number(newStock);
  if (!Number.isInteger(stock) || stock < 0) {
    return { ok: false, error: 'Invalid stock value. Enter a non-negative whole number.' };
  }

  const idx = state.products.findIndex((p) => p.id === productId);
  if (idx < 0) return { ok: false, error: 'Product not found.' };

  const nextProducts = [...state.products];
  nextProducts[idx] = { ...nextProducts[idx], stock };
  return { ok: true, state: { ...state, products: nextProducts }, product: nextProducts[idx] };
}

export function saveCategory(state, actor, payload) {
  const authErr = assertAdmin(actor);
  if (authErr) return { ok: false, error: authErr };

  const name = String(payload?.name ?? '').trim();
  const description = String(payload?.description ?? '').trim();
  if (name.length < 2) {
    return { ok: false, error: 'Category name must be at least 2 characters.' };
  }

  const slug = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');

  const duplicate = state.categories.find(
    (c) => c.name.toLowerCase() === name.toLowerCase() && c.id !== payload?.id
  );
  if (duplicate) {
    return { ok: false, error: 'A category with this name already exists.' };
  }

  if (payload?.id) {
    const idx = state.categories.findIndex((c) => c.id === payload.id);
    if (idx < 0) return { ok: false, error: 'Category not found.' };
    const nextCategories = [...state.categories];
    nextCategories[idx] = { ...nextCategories[idx], name, slug, description };
    return { ok: true, state: { ...state, categories: nextCategories }, category: nextCategories[idx] };
  }

  const created = {
    id: generateId('cat'),
    name,
    slug,
    description: description || `${name} products`,
  };
  return {
    ok: true,
    state: { ...state, categories: [...state.categories, created] },
    category: created,
  };
}

export function deleteCategory(state, actor, categoryId) {
  const authErr = assertAdmin(actor);
  if (authErr) return { ok: false, error: authErr };

  const usedByProduct = state.products.some((p) => p.categoryId === categoryId);
  if (usedByProduct) {
    return {
      ok: false,
      error: 'Cannot delete a category that still has products assigned. Reassign or remove its products first.',
    };
  }

  return {
    ok: true,
    state: {
      ...state,
      categories: state.categories.filter((c) => c.id !== categoryId),
    },
  };
}
