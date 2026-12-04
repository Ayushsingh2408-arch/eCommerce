import { ShoppingCart, PackageCheck, AlertTriangle } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useStore } from '../context/StoreContext.jsx';
import { formatINR } from '../utils/crypto.js';

export function ProductCard({ product }) {
  const { categories, addToCart } = useStore();
  const category = categories.find((c) => c.id === product.categoryId);
  const discountPct =
    product.mrp > product.price
      ? Math.round(((product.mrp - product.price) / product.mrp) * 100)
      : 0;

  const isOut = product.stock <= 0;
  const isLow = product.stock > 0 && product.stock <= 5;

  return (
    <div className="group bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs hover:shadow-md transition-all flex flex-col">
      <Link to={`/product/${product.id}`} className="relative block bg-slate-100 aspect-[6/5] overflow-hidden">
        <img
          src={product.image}
          alt={product.name}
          className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
        />
        {discountPct > 0 && (
          <span className="absolute top-3 left-3 bg-emerald-600 text-white text-xs font-bold px-2.5 py-1 rounded-full shadow-xs">
            {discountPct}% OFF
          </span>
        )}
        {product.featured && (
          <span className="absolute top-3 right-3 bg-slate-900/85 text-white text-[11px] font-semibold px-2.5 py-1 rounded-full">
            Featured
          </span>
        )}
      </Link>

      <div className="p-4 flex-1 flex flex-col">
        <div className="flex items-center justify-between gap-2 mb-1.5">
          <span className="text-xs font-semibold uppercase tracking-wide text-sky-700 bg-sky-50 px-2 py-0.5 rounded-md">
            {category?.name || 'General'}
          </span>
          {isOut ? (
            <span className="inline-flex items-center gap-1 text-xs font-medium text-rose-600">
              <AlertTriangle className="h-3.5 w-3.5" /> Out of stock
            </span>
          ) : isLow ? (
            <span className="text-xs font-medium text-amber-600">
              Only {product.stock} left
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
              <PackageCheck className="h-3.5 w-3.5" /> In stock
            </span>
          )}
        </div>

        <Link
          to={`/product/${product.id}`}
          className="font-display font-bold text-slate-900 text-base leading-snug hover:text-sky-700 transition-colors line-clamp-2"
        >
          {product.name}
        </Link>

        <p className="text-xs text-slate-500 mt-1.5 line-clamp-2 flex-1">
          {product.description}
        </p>

        <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
          <div>
            <div className="text-lg font-bold text-slate-900">{formatINR(product.price)}</div>
            {product.mrp > product.price && (
              <div className="text-xs text-slate-400 line-through">{formatINR(product.mrp)}</div>
            )}
          </div>

          <button
            type="button"
            disabled={isOut}
            onClick={() => addToCart(product.id, 1)}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-semibold transition-colors ${
              isOut
                ? 'bg-slate-100 text-slate-400 cursor-not-allowed'
                : 'bg-slate-900 hover:bg-sky-700 text-white cursor-pointer'
            }`}
          >
            <ShoppingCart className="h-4 w-4" />
            <span>{isOut ? 'Sold Out' : 'Add'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
