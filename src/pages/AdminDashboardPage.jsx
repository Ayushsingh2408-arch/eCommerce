import { useState } from 'react';
import {
  ShieldAlert,
  LayoutDashboard,
  Package,
  Tags,
  Boxes,
  ClipboardList,
  Plus,
  Pencil,
  Trash2,
  Power,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { OrderStatusBadge, PaymentStatusBadge } from '../components/StatusBadge.jsx';
import { useStore } from '../context/StoreContext.jsx';
import { ORDER_STATUS_TRANSITIONS } from '../services/orderService.js';
import { formatINR } from '../utils/crypto.js';

const TABS = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'products', label: 'Products', icon: Package },
  { id: 'categories', label: 'Categories', icon: Tags },
  { id: 'inventory', label: 'Inventory', icon: Boxes },
  { id: 'orders', label: 'Orders', icon: ClipboardList },
];

export function AdminDashboardPage() {
  const {
    currentUser,
    categories,
    products,
    allOrders,
    adminSaveProduct,
    adminToggleProduct,
    adminDeleteProduct,
    adminUpdateStock,
    adminSaveCategory,
    adminDeleteCategory,
    adminUpdateOrderStatus,
    adminMarkPaid,
  } = useStore();

  const [activeTab, setActiveTab] = useState('overview');

  // Product Form State
  const emptyProductForm = {
    id: '',
    name: '',
    categoryId: categories[0]?.id || '',
    price: '',
    mrp: '',
    stock: '',
    brand: '',
    sku: '',
    image: '',
    description: '',
    featured: false,
    active: true,
  };
  const [productForm, setProductForm] = useState(emptyProductForm);
  const [showProductForm, setShowProductForm] = useState(false);

  // Category Form State
  const [categoryForm, setCategoryForm] = useState({ id: '', name: '', description: '' });

  // Inline stock edits map
  const [stockEdits, setStockEdits] = useState({});

  // Order filter
  const [orderFilter, setOrderFilter] = useState('All');

  // Strict RBAC guard (SRS 3.4 & 3.5)
  if (!currentUser || currentUser.role !== 'admin') {
    return (
      <div className="bg-white rounded-3xl border border-slate-200 p-12 text-center max-w-lg mx-auto my-8 space-y-4">
        <ShieldAlert className="h-12 w-12 text-rose-500 mx-auto" />
        <h1 className="font-display text-2xl font-bold text-slate-900">
          Administrator Access Required
        </h1>
        <p className="text-sm text-slate-500">
          Administrative functionality is restricted to authorized store administrators and is not
          available to ordinary customers.
        </p>
        <div className="flex justify-center gap-3 pt-2">
          <Link
            to="/login"
            className="px-5 py-2.5 rounded-xl bg-slate-900 text-white text-sm font-semibold"
          >
            Sign In as Admin
          </Link>
          <Link
            to="/"
            className="px-5 py-2.5 rounded-xl border border-slate-200 text-slate-700 text-sm font-semibold"
          >
            Back to Store
          </Link>
        </div>
      </div>
    );
  }

  // Overview KPIs
  const totalRevenue = allOrders
    .filter((o) => o.orderStatus !== 'Cancelled' && o.paymentStatus === 'Paid')
    .reduce((acc, o) => acc + o.total, 0);
  const pendingOrders = allOrders.filter(
    (o) => !['Delivered', 'Cancelled'].includes(o.orderStatus)
  ).length;
  const lowStockProducts = products.filter((p) => p.stock <= 5);

  const openEditProduct = (prod) => {
    setProductForm({
      id: prod.id,
      name: prod.name,
      categoryId: prod.categoryId,
      price: String(prod.price),
      mrp: String(prod.mrp),
      stock: String(prod.stock),
      brand: prod.brand || '',
      sku: prod.sku || '',
      image: prod.image || '',
      description: prod.description || '',
      featured: Boolean(prod.featured),
      active: Boolean(prod.active),
    });
    setShowProductForm(true);
  };

  const handleProductSubmit = (e) => {
    e.preventDefault();
    const res = adminSaveProduct(productForm);
    if (res.ok) {
      setProductForm(emptyProductForm);
      setShowProductForm(false);
    }
  };

  const handleCategorySubmit = (e) => {
    e.preventDefault();
    const res = adminSaveCategory(categoryForm);
    if (res.ok) {
      setCategoryForm({ id: '', name: '', description: '' });
    }
  };

  const filteredOrders =
    orderFilter === 'All'
      ? allOrders
      : allOrders.filter((o) => o.orderStatus === orderFilter);

  return (
    <div className="space-y-6 pb-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-slate-900">Admin Console</h1>
          <p className="text-sm text-slate-500 mt-1">
            Manage product catalogue, categories, stock inventory, and customer orders.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-colors cursor-pointer ${
                  active
                    ? 'bg-slate-900 text-white'
                    : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
                }`}
              >
                <Icon className="h-4 w-4" />
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* OVERVIEW TAB */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white rounded-2xl border border-slate-200 p-5">
              <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Collected Revenue
              </div>
              <div className="font-display text-3xl font-extrabold text-slate-900 mt-1">
                {formatINR(totalRevenue)}
              </div>
              <div className="text-xs text-emerald-600 font-medium mt-1">
                From paid orders
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-5">
              <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Active Orders
              </div>
              <div className="font-display text-3xl font-extrabold text-slate-900 mt-1">
                {pendingOrders}
              </div>
              <div className="text-xs text-slate-500 mt-1">
                Out of {allOrders.length} total orders
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-5">
              <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Catalogue Products
              </div>
              <div className="font-display text-3xl font-extrabold text-slate-900 mt-1">
                {products.length}
              </div>
              <div className="text-xs text-slate-500 mt-1">
                Across {categories.length} categories
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-5">
              <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Low / Out of Stock
              </div>
              <div className="font-display text-3xl font-extrabold text-amber-600 mt-1">
                {lowStockProducts.length}
              </div>
              <div className="text-xs text-slate-500 mt-1">
                Items with stock ≤ 5 units
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display font-bold text-slate-900">Inventory Alerts</h2>
                <button
                  type="button"
                  onClick={() => setActiveTab('inventory')}
                  className="text-xs font-semibold text-sky-700 hover:underline cursor-pointer"
                >
                  Manage Inventory →
                </button>
              </div>
              {lowStockProducts.length === 0 ? (
                <p className="text-sm text-slate-500">All products have healthy stock levels.</p>
              ) : (
                <div className="space-y-2.5">
                  {lowStockProducts.map((p) => (
                    <div
                      key={p.id}
                      className="flex items-center justify-between bg-slate-50 rounded-xl px-4 py-2.5 text-sm"
                    >
                      <span className="font-semibold text-slate-800">{p.name}</span>
                      <span
                        className={`text-xs font-bold px-2.5 py-0.5 rounded-full ${
                          p.stock === 0
                            ? 'bg-rose-100 text-rose-700'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {p.stock === 0 ? 'Out of Stock' : `${p.stock} left`}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display font-bold text-slate-900">Recent Orders</h2>
                <button
                  type="button"
                  onClick={() => setActiveTab('orders')}
                  className="text-xs font-semibold text-sky-700 hover:underline cursor-pointer"
                >
                  Manage Orders →
                </button>
              </div>
              <div className="space-y-2.5">
                {allOrders.slice(0, 5).map((o) => (
                  <div
                    key={o.id}
                    className="flex items-center justify-between bg-slate-50 rounded-xl px-4 py-2.5 text-sm"
                  >
                    <div>
                      <div className="font-mono font-bold text-slate-900 text-xs">{o.id}</div>
                      <div className="text-xs text-slate-500">{o.customerName}</div>
                    </div>
                    <div className="flex items-center gap-2">
                      <OrderStatusBadge status={o.orderStatus} />
                      <span className="font-bold text-slate-900">{formatINR(o.total)}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* PRODUCTS TAB (SRS 3.2.10) */}
      {activeTab === 'products' && (
        <div className="space-y-6">
          <div className="flex justify-between items-center">
            <h2 className="font-display text-xl font-bold text-slate-900">
              Product Catalogue ({products.length})
            </h2>
            <button
              type="button"
              onClick={() => {
                setProductForm({ ...emptyProductForm, categoryId: categories[0]?.id || '' });
                setShowProductForm((v) => !v);
              }}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-sky-700 text-white text-sm font-semibold cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              {showProductForm ? 'Close Form' : 'Add New Product'}
            </button>
          </div>

          {showProductForm && (
            <form
              onSubmit={handleProductSubmit}
              className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4"
            >
              <h3 className="font-display font-bold text-slate-900">
                {productForm.id ? 'Edit Product' : 'Add Product'}
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Product Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={productForm.name}
                    onChange={(e) => setProductForm((f) => ({ ...f, name: e.target.value }))}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Category *
                  </label>
                  <select
                    value={productForm.categoryId}
                    onChange={(e) => setProductForm((f) => ({ ...f, categoryId: e.target.value }))}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm bg-white"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Brand</label>
                  <input
                    type="text"
                    value={productForm.brand}
                    onChange={(e) => setProductForm((f) => ({ ...f, brand: e.target.value }))}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Selling Price (₹) *
                  </label>
                  <input
                    type="number"
                    required
                    min="1"
                    value={productForm.price}
                    onChange={(e) => setProductForm((f) => ({ ...f, price: e.target.value }))}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    MRP (₹)
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={productForm.mrp}
                    onChange={(e) => setProductForm((f) => ({ ...f, mrp: e.target.value }))}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Initial Stock *
                  </label>
                  <input
                    type="number"
                    required
                    min="0"
                    value={productForm.stock}
                    onChange={(e) => setProductForm((f) => ({ ...f, stock: e.target.value }))}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">SKU</label>
                  <input
                    type="text"
                    value={productForm.sku}
                    onChange={(e) => setProductForm((f) => ({ ...f, sku: e.target.value }))}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Description * (min 10 chars)
                </label>
                <textarea
                  rows={2}
                  required
                  value={productForm.description}
                  onChange={(e) => setProductForm((f) => ({ ...f, description: e.target.value }))}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-5">
                  <label className="inline-flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={productForm.featured}
                      onChange={(e) =>
                        setProductForm((f) => ({ ...f, featured: e.target.checked }))
                      }
                      className="h-4 w-4 accent-sky-600"
                    />
                    Featured Product
                  </label>
                  <label className="inline-flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={productForm.active}
                      onChange={(e) =>
                        setProductForm((f) => ({ ...f, active: e.target.checked }))
                      }
                      className="h-4 w-4 accent-sky-600"
                    />
                    Active in Storefront
                  </label>
                </div>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setShowProductForm(false)}
                    className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-semibold cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 rounded-xl bg-slate-900 hover:bg-sky-700 text-white text-sm font-bold cursor-pointer"
                  >
                    {productForm.id ? 'Update Product' : 'Save Product'}
                  </button>
                </div>
              </div>
            </form>
          )}

          <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Product</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Price</th>
                  <th className="px-4 py-3">Stock</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {products.map((prod) => {
                  const cat = categories.find((c) => c.id === prod.categoryId);
                  return (
                    <tr key={prod.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <img
                            src={prod.image}
                            alt={prod.name}
                            className="w-10 h-8 rounded object-cover bg-slate-100 shrink-0"
                          />
                          <div>
                            <div className="font-semibold text-slate-900">{prod.name}</div>
                            <div className="text-xs text-slate-400">{prod.sku}</div>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-slate-600">{cat?.name || '-'}</td>
                      <td className="px-4 py-3 font-semibold text-slate-900">
                        {formatINR(prod.price)}
                      </td>
                      <td className="px-4 py-3 font-semibold">{prod.stock}</td>
                      <td className="px-4 py-3">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                            prod.active
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-slate-100 text-slate-500'
                          }`}
                        >
                          {prod.active ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEditProduct(prod)}
                            title="Edit product"
                            className="p-2 rounded-lg text-slate-600 hover:bg-slate-100 cursor-pointer"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => adminToggleProduct(prod.id)}
                            title={prod.active ? 'Deactivate' : 'Activate'}
                            className="p-2 rounded-lg text-amber-600 hover:bg-amber-50 cursor-pointer"
                          >
                            <Power className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => adminDeleteProduct(prod.id)}
                            title="Delete product"
                            className="p-2 rounded-lg text-rose-600 hover:bg-rose-50 cursor-pointer"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* CATEGORIES TAB (SRS 3.2.11) */}
      {activeTab === 'categories' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <form
            onSubmit={handleCategorySubmit}
            className="bg-white rounded-2xl border border-slate-200 p-6 h-fit space-y-4"
          >
            <h2 className="font-display text-lg font-bold text-slate-900">
              {categoryForm.id ? 'Edit Category' : 'Add Category'}
            </h2>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Category Name *
              </label>
              <input
                type="text"
                required
                value={categoryForm.name}
                onChange={(e) => setCategoryForm((c) => ({ ...c, name: e.target.value }))}
                placeholder="e.g. Stationery"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Description
              </label>
              <textarea
                rows={2}
                value={categoryForm.description}
                onChange={(e) => setCategoryForm((c) => ({ ...c, description: e.target.value }))}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
              />
            </div>
            <div className="flex gap-2">
              {categoryForm.id && (
                <button
                  type="button"
                  onClick={() => setCategoryForm({ id: '', name: '', description: '' })}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold cursor-pointer"
                >
                  Cancel
                </button>
              )}
              <button
                type="submit"
                className="flex-1 py-2.5 rounded-xl bg-slate-900 hover:bg-sky-700 text-white text-sm font-bold cursor-pointer"
              >
                {categoryForm.id ? 'Update Category' : 'Create Category'}
              </button>
            </div>
          </form>

          <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 divide-y divide-slate-100">
            {categories.map((cat) => {
              const count = products.filter((p) => p.categoryId === cat.id).length;
              return (
                <div key={cat.id} className="p-4 sm:p-5 flex items-center justify-between gap-4">
                  <div>
                    <div className="font-display font-bold text-slate-900">{cat.name}</div>
                    <div className="text-xs text-slate-500 mt-0.5">{cat.description}</div>
                    <div className="text-xs font-semibold text-sky-600 mt-1">
                      {count} assigned product(s)
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setCategoryForm({
                          id: cat.id,
                          name: cat.name,
                          description: cat.description,
                        })
                      }
                      className="p-2 rounded-lg text-slate-600 hover:bg-slate-100 cursor-pointer"
                      title="Edit category"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => adminDeleteCategory(cat.id)}
                      className="p-2 rounded-lg text-rose-600 hover:bg-rose-50 cursor-pointer"
                      title="Delete category"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* INVENTORY TAB (SRS 3.2.11) */}
      {activeTab === 'inventory' && (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Product</th>
                <th className="px-4 py-3">Current Stock</th>
                <th className="px-4 py-3">Health</th>
                <th className="px-4 py-3 text-right">Update Quantity</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {products.map((prod) => {
                const draft = stockEdits[prod.id] ?? String(prod.stock);
                return (
                  <tr key={prod.id}>
                    <td className="px-4 py-3 font-semibold text-slate-900">{prod.name}</td>
                    <td className="px-4 py-3 font-bold">{prod.stock} units</td>
                    <td className="px-4 py-3">
                      {prod.stock === 0 ? (
                        <span className="inline-flex items-center gap-1 text-xs font-bold text-rose-700 bg-rose-50 px-2.5 py-0.5 rounded-full">
                          <AlertTriangle className="h-3.5 w-3.5" /> Out of Stock
                        </span>
                      ) : prod.stock <= 5 ? (
                        <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-700 bg-amber-50 px-2.5 py-0.5 rounded-full">
                          Low Stock
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full">
                          <CheckCircle2 className="h-3.5 w-3.5" /> Healthy
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end items-center gap-2">
                        <input
                          type="number"
                          value={draft}
                          onChange={(e) =>
                            setStockEdits((prev) => ({ ...prev, [prod.id]: e.target.value }))
                          }
                          aria-label={`Stock for ${prod.name}`}
                          className="w-24 px-3 py-1.5 rounded-lg border border-slate-200 text-sm text-right"
                        />
                        <button
                          type="button"
                          onClick={() => adminUpdateStock(prod.id, Number(draft))}
                          className="px-3.5 py-1.5 rounded-lg bg-slate-900 hover:bg-sky-700 text-white text-xs font-bold cursor-pointer"
                        >
                          Update
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* ORDERS TAB (SRS 3.2.12) */}
      {activeTab === 'orders' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display text-xl font-bold text-slate-900">
              Customer Orders ({filteredOrders.length})
            </h2>
            <select
              value={orderFilter}
              onChange={(e) => setOrderFilter(e.target.value)}
              className="px-4 py-2 rounded-xl border border-slate-200 bg-white text-sm font-medium"
            >
              <option value="All">All Statuses</option>
              <option value="Placed">Placed</option>
              <option value="Confirmed">Confirmed</option>
              <option value="Packed">Packed</option>
              <option value="Shipped">Shipped</option>
              <option value="Out for Delivery">Out for Delivery</option>
              <option value="Delivered">Delivered</option>
              <option value="Cancelled">Cancelled</option>
            </select>
          </div>

          <div className="space-y-4">
            {filteredOrders.map((order) => {
              const allowedNext = ORDER_STATUS_TRANSITIONS[order.orderStatus] ?? [];
              return (
                <div
                  key={order.id}
                  className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-4">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono font-bold text-slate-900">{order.id}</span>
                        <OrderStatusBadge status={order.orderStatus} />
                        <PaymentStatusBadge status={order.paymentStatus} />
                      </div>
                      <div className="text-xs text-slate-500 mt-1">
                        Customer: <strong>{order.customerName}</strong> ({order.customerMobile}) •{' '}
                        {order.deliveryAddress.city}, {order.deliveryAddress.pinCode}
                      </div>
                      <div className="text-xs text-slate-400">
                        {order.paymentMethod} ({order.paymentDetails}) •{' '}
                        {new Date(order.createdAt).toLocaleString()}
                      </div>
                    </div>

                    <div className="text-right">
                      <div className="font-display text-xl font-extrabold text-slate-900">
                        {formatINR(order.total)}
                      </div>
                      <div className="text-xs text-slate-500">{order.items.length} item(s)</div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap gap-2">
                      {allowedNext.length === 0 ? (
                        <span className="text-xs font-medium text-slate-400">
                          No further transitions permitted ({order.orderStatus})
                        </span>
                      ) : (
                        allowedNext.map((nextStatus) => (
                          <button
                            key={nextStatus}
                            type="button"
                            onClick={() => adminUpdateOrderStatus(order.id, nextStatus)}
                            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                              nextStatus === 'Cancelled'
                                ? 'border border-rose-200 text-rose-600 hover:bg-rose-50'
                                : 'bg-slate-900 hover:bg-sky-700 text-white'
                            }`}
                          >
                            Mark as {nextStatus}
                          </button>
                        ))
                      )}

                      {order.paymentStatus !== 'Paid' && order.orderStatus !== 'Cancelled' && (
                        <button
                          type="button"
                          onClick={() => adminMarkPaid(order.id)}
                          className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
                        >
                          Confirm Payment Paid
                        </button>
                      )}
                    </div>

                    <Link
                      to={`/orders/${order.id}`}
                      className="text-xs font-semibold text-sky-700 hover:underline"
                    >
                      View Invoice & Log →
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
