import { useState } from 'react';
import {
  ArrowLeft,
  ShoppingCart,
  Zap,
  CheckCircle2,
  AlertTriangle,
  Minus,
  Plus,
} from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useStore } from '../context/StoreContext.jsx';
import { formatINR } from '../utils/crypto.js';

export function ProductDetailPage() {
  const { productId } = useParams();
  const { products, categories, addToCart } = useStore();
  const navigate = useNavigate();
  const [qty, setQty] = useState(1);

  const product = products.find((p) => p.id === productId);

  // SRS 3.2.5 Error: unavailable or invalid product produces an appropriate message
  if (!product || !product.active) {
    return (
      <div className="bg-white rounded-3xl border border-slate-200 p-12 text-center max-w-xl mx-auto my-8 space-y-4">
        <AlertTriangle className="h-12 w-12 text-amber-500 mx-auto" />
        <h1 className="font-display text-2xl font-bold text-slate-900">
          Product Unavailable or Not Found
        </h1>
        <p className="text-sm text-slate-500">
          This product either does not exist or has been deactivated by the store administrator.
        </p>
        <Link
          to="/shop"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-slate-900 text-white text-sm font-semibold hover:bg-sky-700"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Catalogue
        </Link>
      </div>
    );
  }

  const category = categories.find((c) => c.id === product.categoryId);
  const isOut = product.stock <= 0;
  const discountPct =
    product.mrp > product.price
      ? Math.round(((product.mrp - product.price) / product.mrp) * 100)
      : 0;

  const handleAdd = () => {
    addToCart(product.id, qty);
  };

  const handleBuyNow = () => {
    const res = addToCart(product.id, qty);
    if (res?.ok) navigate('/cart');
  };

  return (
    <div className="space-y-6 pb-8">
      <div className="flex items-center gap-2 text-sm text-slate-500">
        <Link to="/shop" className="hover:text-slate-900 inline-flex items-center gap-1 font-medium">
          <ArrowLeft className="h-4 w-4" /> Catalogue
        </Link>
        <span>/</span>
        {category && (
          <>
            <Link to={`/shop?category=${category.id}`} className="hover:text-slate-900">
              {category.name}
            </Link>
            <span>/</span>
          </>
        )}
        <span className="text-slate-900 font-medium truncate">{product.name}</span>
      </div>

      <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="rounded-2xl overflow-hidden bg-slate-100 border border-slate-100 aspect-[6/5]">
          <img
            src={product.image}
            alt={product.name}
            className="w-full h-full object-cover"
          />
        </div>

        <div className="flex flex-col justify-between space-y-6">
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-3 py-1 rounded-full bg-sky-50 text-sky-700 text-xs font-bold uppercase tracking-wide">
                {category?.name || 'General'}
              </span>
              <span className="text-xs text-slate-400 font-medium">SKU: {product.sku}</span>
              <span className="text-xs text-slate-400 font-medium">Brand: {product.brand}</span>
            </div>

            <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900">
              {product.name}
            </h1>

            <div className="flex items-baseline gap-3">
              <span className="text-3xl font-extrabold text-slate-900">
                {formatINR(product.price)}
              </span>
              {product.mrp > product.price && (
                <>
                  <span className="text-lg text-slate-400 line-through">
                    {formatINR(product.mrp)}
                  </span>
                  <span className="text-sm font-bold text-emerald-600">
                    Save {discountPct}%
                  </span>
                </>
              )}
            </div>

            <div>
              {isOut ? (
                <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-rose-50 text-rose-700 text-sm font-semibold">
                  <AlertTriangle className="h-4 w-4" />
                  Currently Out of Stock
                </div>
              ) : (
                <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-emerald-50 text-emerald-700 text-sm font-semibold">
                  <CheckCircle2 className="h-4 w-4" />
                  In Stock ({product.stock} units available)
                </div>
              )}
            </div>

            <div className="pt-2 border-t border-slate-100">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
                Product Description
              </h2>
              <p className="text-slate-600 text-sm leading-relaxed">{product.description}</p>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100 space-y-4">
            <div className="flex items-center gap-4">
              <span className="text-sm font-semibold text-slate-700">Quantity:</span>
              <div className="inline-flex items-center rounded-xl border border-slate-200 bg-slate-50">
                <button
                  type="button"
                  disabled={isOut || qty <= 1}
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
                  className="p-2.5 text-slate-700 disabled:opacity-40 cursor-pointer"
                  aria-label="Decrease quantity"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <span className="px-4 font-bold text-sm min-w-10 text-center">{qty}</span>
                <button
                  type="button"
                  disabled={isOut || qty >= product.stock}
                  onClick={() => setQty((q) => Math.min(product.stock, q + 1))}
                  className="p-2.5 text-slate-700 disabled:opacity-40 cursor-pointer"
                  aria-label="Increase quantity"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
              <button
                type="button"
                disabled={isOut}
                onClick={handleAdd}
                className="flex-1 inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-slate-900 hover:bg-sky-700 disabled:bg-slate-200 disabled:text-slate-400 text-white font-bold text-sm transition-colors cursor-pointer"
              >
                <ShoppingCart className="h-4 w-4" />
                {isOut ? 'Out of Stock' : 'Add to Cart'}
              </button>
              <button
                type="button"
                disabled={isOut}
                onClick={handleBuyNow}
                className="flex-1 inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-sky-600 hover:bg-sky-500 disabled:bg-slate-200 disabled:text-slate-400 text-white font-bold text-sm transition-colors cursor-pointer"
              >
                <Zap className="h-4 w-4" />
                Buy Now
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
