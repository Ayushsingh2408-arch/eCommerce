import { RotateCcw, ShoppingBag } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useStore } from '../context/StoreContext.jsx';

export function Footer() {
  const { resetDemoData } = useStore();

  return (
    <footer className="no-print bg-slate-900 text-slate-300 mt-16 border-t border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div>
            <div className="flex items-center gap-2 text-white font-display font-bold text-lg">
              <ShoppingBag className="h-5 w-5 text-sky-400" />
              NovaCart
            </div>
            <p className="text-sm text-slate-400 mt-2 leading-relaxed">
              Academic E-Commerce Shopping System built from SRS v1.1 specifications — featuring
              catalogue browsing, cart & inventory validation, UPI/Card/COD checkout, order tracking,
              and role-based store administration.
            </p>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-white uppercase tracking-wider mb-3">
              Quick Navigation
            </h3>
            <ul className="space-y-2 text-sm">
              <li>
                <Link to="/shop" className="hover:text-sky-400 transition-colors">
                  Browse All Products
                </Link>
              </li>
              <li>
                <Link to="/cart" className="hover:text-sky-400 transition-colors">
                  Shopping Cart
                </Link>
              </li>
              <li>
                <Link to="/orders" className="hover:text-sky-400 transition-colors">
                  Order History & Tracking
                </Link>
              </li>
              <li>
                <Link to="/login" className="hover:text-sky-400 transition-colors">
                  Customer / Admin Sign In
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-white uppercase tracking-wider mb-3">
              Demo & Deployment
            </h3>
            <p className="text-xs text-slate-400 leading-relaxed mb-3">
              Data persists locally in your browser (`localStorage`) so the application works
              seamlessly as a static site on GitHub Pages.
            </p>
            <button
              type="button"
              onClick={resetDemoData}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 border border-slate-700 transition-colors cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset Demo Store Data
            </button>
          </div>
        </div>

        <div className="mt-8 pt-6 border-t border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
          <span>NovaCart E-Commerce Shopping System • Built for GitHub Pages</span>
          <span>Prepared per IEEE SRS v1.1 Requirements</span>
        </div>
      </div>
    </footer>
  );
}
