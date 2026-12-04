import { useMemo, useState } from 'react';
import { Search, SlidersHorizontal, XCircle } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import { ProductCard } from '../components/ProductCard.jsx';
import { useStore } from '../context/StoreContext.jsx';
import { searchAndFilterProducts } from '../services/catalogueService.js';

export function ShopPage() {
  const { products, categories } = useStore();
  const [searchParams, setSearchParams] = useSearchParams();

  const query = searchParams.get('q') || '';
  const categoryId = searchParams.get('category') || 'all';
  const [inStockOnly, setInStockOnly] = useState(false);
  const [maxPrice, setMaxPrice] = useState('');
  const [sortBy, setSortBy] = useState('featured');

  const setQueryParam = (nextQ) => {
    const next = new URLSearchParams(searchParams);
    if (nextQ) next.set('q', nextQ);
    else next.delete('q');
    setSearchParams(next, { replace: true });
  };

  const filteredProducts = useMemo(
    () =>
      searchAndFilterProducts(products, {
        query,
        categoryId,
        inStockOnly,
        maxPrice,
        sortBy,
      }),
    [products, query, categoryId, inStockOnly, maxPrice, sortBy]
  );

  const resetFilters = () => {
    setInStockOnly(false);
    setMaxPrice('');
    setSortBy('featured');
    setSearchParams({});
  };

  const handleCategoryChange = (id) => {
    const next = new URLSearchParams(searchParams);
    if (id === 'all') next.delete('category');
    else next.set('category', id);
    setSearchParams(next);
  };

  return (
    <div className="space-y-6 pb-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-slate-900">Product Catalogue</h1>
          <p className="text-sm text-slate-500 mt-1">
            Search by keyword, filter by category or price, and add items directly to your cart.
          </p>
        </div>
        <div className="text-sm font-medium text-slate-600">
          Showing <span className="font-bold text-slate-900">{filteredProducts.length}</span> product(s)
        </div>
      </div>

      {/* Category Pills */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => handleCategoryChange('all')}
          className={`px-4 py-2 rounded-xl text-sm font-semibold transition-colors cursor-pointer ${
            categoryId === 'all'
              ? 'bg-slate-900 text-white'
              : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
          }`}
        >
          All Categories
        </button>
        {categories.map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => handleCategoryChange(cat.id)}
            className={`px-4 py-2 rounded-xl text-sm font-semibold transition-colors cursor-pointer ${
              categoryId === cat.id
                ? 'bg-slate-900 text-white'
                : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
            }`}
          >
            {cat.name}
          </button>
        ))}
      </div>

      {/* Filter Bar */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="relative">
          <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQueryParam(e.target.value)}
            placeholder="Search keyword, brand, SKU..."
            aria-label="Filter by keyword"
            className="w-full pl-10 pr-3 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
          />
        </div>

        <div className="relative">
          <SlidersHorizontal className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="number"
            min="0"
            value={maxPrice}
            onChange={(e) => setMaxPrice(e.target.value)}
            placeholder="Max price (₹)"
            aria-label="Maximum price"
            className="w-full pl-10 pr-3 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
          />
        </div>

        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value)}
          aria-label="Sort products"
          className="px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-sky-500"
        >
          <option value="featured">Sort: Featured</option>
          <option value="price-asc">Price: Low to High</option>
          <option value="price-desc">Price: High to Low</option>
          <option value="name-asc">Name: A to Z</option>
        </select>

        <label className="flex items-center justify-between px-3.5 py-2 rounded-xl border border-slate-200 text-sm text-slate-700 cursor-pointer select-none">
          <span className="font-medium">In Stock Only</span>
          <input
            type="checkbox"
            checked={inStockOnly}
            onChange={(e) => setInStockOnly(e.target.checked)}
            className="h-4 w-4 accent-sky-600 rounded"
          />
        </label>
      </div>

      {/* Results or No-Results message (SRS 3.2.4 Error) */}
      {filteredProducts.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center space-y-3">
          <XCircle className="h-12 w-12 text-slate-300 mx-auto" />
          <h2 className="font-display text-xl font-bold text-slate-900">
            No matching products found
          </h2>
          <p className="text-sm text-slate-500 max-w-md mx-auto">
            Try clearing your search keyword, expanding your price filter, or choosing another
            category.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="mt-2 px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-sky-700 text-white text-sm font-semibold transition-colors cursor-pointer"
          >
            Reset All Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {filteredProducts.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </div>
  );
}
