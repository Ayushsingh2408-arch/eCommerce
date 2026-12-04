import { ArrowRight, Truck, ShieldCheck, CreditCard, Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';
import { ProductCard } from '../components/ProductCard.jsx';
import { useStore } from '../context/StoreContext.jsx';

export function HomePage() {
  const { currentUser, categories, products } = useStore();

  const activeProducts = products.filter((p) => p.active);
  const featuredProducts = activeProducts.filter((p) => p.featured).slice(0, 4);
  const latestProducts = activeProducts.slice(0, 8);

  return (
    <div className="space-y-12 pb-8">
      {/* Hero Banner (SRS 3.2.1 Greetings & Home Page) */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-900 via-slate-800 to-sky-900 text-white p-8 sm:p-12 shadow-xl">
        <div className="relative z-10 max-w-2xl space-y-5">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-sky-500/20 border border-sky-400/30 text-sky-300 text-xs font-semibold">
            <Sparkles className="h-3.5 w-3.5" />
            {currentUser
              ? `Welcome back, ${currentUser.name}!`
              : 'Welcome to NovaCart Online Store'}
          </div>
          <h1 className="font-display text-3xl sm:text-5xl font-extrabold tracking-tight leading-tight">
            Everyday essentials, electronics & academic gear delivered fast.
          </h1>
          <p className="text-slate-300 text-base sm:text-lg leading-relaxed">
            Browse curated categories, enjoy instant UPI, Card, or Cash on Delivery checkout, and
            track every order in real time. Free shipping on orders over ₹499.
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            <Link
              to="/shop"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-sm transition-colors shadow-sm"
            >
              Browse Catalogue
              <ArrowRight className="h-4 w-4" />
            </Link>
            {!currentUser ? (
              <Link
                to="/login"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-white/10 hover:bg-white/20 text-white font-semibold text-sm border border-white/20 transition-colors"
              >
                Sign In / Demo Accounts
              </Link>
            ) : currentUser.role === 'admin' ? (
              <Link
                to="/admin"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-white/10 hover:bg-white/20 text-white font-semibold text-sm border border-white/20 transition-colors"
              >
                Open Admin Dashboard
              </Link>
            ) : (
              <Link
                to="/orders"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-white/10 hover:bg-white/20 text-white font-semibold text-sm border border-white/20 transition-colors"
              >
                Track My Orders
              </Link>
            )}
          </div>
        </div>

        <div className="absolute -right-16 -bottom-16 w-72 h-72 rounded-full bg-sky-500/20 blur-3xl pointer-events-none" />
      </section>

      {/* Value highlights */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-5 flex items-start gap-4">
          <div className="p-2.5 rounded-xl bg-sky-50 text-sky-600">
            <Truck className="h-6 w-6" />
          </div>
          <div>
            <h2 className="font-display font-bold text-slate-900 text-sm">Free Delivery Over ₹499</h2>
            <p className="text-xs text-slate-500 mt-1">
              Fast doorstep delivery with step-by-step live order tracking.
            </p>
          </div>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-5 flex items-start gap-4">
          <div className="p-2.5 rounded-xl bg-emerald-50 text-emerald-600">
            <CreditCard className="h-6 w-6" />
          </div>
          <div>
            <h2 className="font-display font-bold text-slate-900 text-sm">UPI, Cards, NetBanking & COD</h2>
            <p className="text-xs text-slate-500 mt-1">
              Supports preferred payment options with verified payment status tracking.
            </p>
          </div>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-5 flex items-start gap-4">
          <div className="p-2.5 rounded-xl bg-indigo-50 text-indigo-600">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <div>
            <h2 className="font-display font-bold text-slate-900 text-sm">Secure Role-Based System</h2>
            <p className="text-xs text-slate-500 mt-1">
              SHA-256 hashed credentials, stock validation, and printable order invoices.
            </p>
          </div>
        </div>
      </section>

      {/* Categories */}
      <section>
        <div className="flex items-center justify-between mb-5">
          <div>
            <h2 className="font-display text-2xl font-bold text-slate-900">Shop by Category</h2>
            <p className="text-sm text-slate-500">Explore our curated product departments</p>
          </div>
          <Link to="/shop" className="text-sm font-semibold text-sky-700 hover:text-sky-800 inline-flex items-center gap-1">
            All Categories <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
          {categories.map((cat) => {
            const count = activeProducts.filter((p) => p.categoryId === cat.id).length;
            return (
              <Link
                key={cat.id}
                to={`/shop?category=${cat.id}`}
                className="group bg-white rounded-2xl border border-slate-200 p-5 hover:border-sky-300 hover:shadow-md transition-all"
              >
                <div className="font-display font-bold text-slate-900 group-hover:text-sky-700 transition-colors">
                  {cat.name}
                </div>
                <p className="text-xs text-slate-500 mt-1 line-clamp-2">{cat.description}</p>
                <div className="mt-3 text-xs font-semibold text-sky-600">
                  {count} {count === 1 ? 'item' : 'items'} →
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Featured Products */}
      {featuredProducts.length > 0 && (
        <section>
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className="font-display text-2xl font-bold text-slate-900">Featured Picks</h2>
              <p className="text-sm text-slate-500">Top-rated essentials selected for students & professionals</p>
            </div>
            <Link to="/shop" className="text-sm font-semibold text-sky-700 hover:text-sky-800 inline-flex items-center gap-1">
              View All <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {featuredProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </section>
      )}

      {/* Available Catalogue */}
      <section>
        <div className="flex items-center justify-between mb-5">
          <div>
            <h2 className="font-display text-2xl font-bold text-slate-900">Available Products</h2>
            <p className="text-sm text-slate-500">Browse live inventory across all categories</p>
          </div>
          <Link to="/shop" className="text-sm font-semibold text-sky-700 hover:text-sky-800 inline-flex items-center gap-1">
            Filter & Search <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {latestProducts.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </section>
    </div>
  );
}
