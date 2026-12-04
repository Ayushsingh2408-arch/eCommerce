import {
  ShoppingCart,
  Trash2,
  Minus,
  Plus,
  ArrowRight,
  AlertTriangle,
  Truck,
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useStore } from '../context/StoreContext.jsx';
import { FREE_SHIPPING_THRESHOLD } from '../services/cartService.js';
import { formatINR } from '../utils/crypto.js';

export function CartPage() {
  const { cartSummary, currentUser, updateCartQty, removeFromCart, clearCart } = useStore();
  const navigate = useNavigate();

  const handleCheckout = () => {
    if (!currentUser) {
      navigate('/login?redirect=/checkout');
    } else {
      navigate('/checkout');
    }
  };

  if (cartSummary.items.length === 0) {
    return (
      <div className="bg-white rounded-3xl border border-slate-200 p-12 text-center max-w-xl mx-auto my-8 space-y-4">
        <div className="h-16 w-16 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
          <ShoppingCart className="h-8 w-8" />
        </div>
        <h1 className="font-display text-2xl font-bold text-slate-900">Your Shopping Cart is Empty</h1>
        <p className="text-sm text-slate-500">
          Add products from our catalogue to review quantities, calculate totals, and place an order.
        </p>
        <Link
          to="/shop"
          className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-slate-900 hover:bg-sky-700 text-white text-sm font-semibold transition-colors"
        >
          Start Shopping
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-slate-900">Shopping Cart</h1>
          <p className="text-sm text-slate-500">
            {cartSummary.totalItems} {cartSummary.totalItems === 1 ? 'item' : 'items'} in your cart
          </p>
        </div>
        <button
          type="button"
          onClick={clearCart}
          className="text-sm font-semibold text-rose-600 hover:text-rose-700 cursor-pointer"
        >
          Clear Cart
        </button>
      </div>

      {/* Free shipping indicator */}
      <div className="bg-sky-50 border border-sky-200 rounded-2xl p-4 flex items-center gap-3 text-sm text-sky-900">
        <Truck className="h-5 w-5 text-sky-600 shrink-0" />
        {cartSummary.amountForFreeShipping === 0 ? (
          <span className="font-semibold">
            You unlocked FREE delivery! (Orders over {formatINR(FREE_SHIPPING_THRESHOLD)})
          </span>
        ) : (
          <span>
            Add <strong>{formatINR(cartSummary.amountForFreeShipping)}</strong> more to unlock{' '}
            <strong>FREE delivery</strong>.
          </span>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Cart items */}
        <div className="lg:col-span-2 space-y-4">
          {cartSummary.items.map(({ product, quantity, lineTotal, unavailable, exceedsStock }) => (
            <div
              key={product.id}
              className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 flex flex-col sm:flex-row gap-4 items-start sm:items-center"
            >
              <Link to={`/product/${product.id}`} className="w-24 h-20 rounded-xl overflow-hidden bg-slate-100 shrink-0">
                <img src={product.image} alt={product.name} className="w-full h-full object-cover" />
              </Link>

              <div className="flex-1 min-w-0">
                <Link
                  to={`/product/${product.id}`}
                  className="font-display font-bold text-slate-900 hover:text-sky-700 truncate block"
                >
                  {product.name}
                </Link>
                <div className="text-sm text-slate-500 mt-0.5">
                  Unit price: {formatINR(product.price)} • Stock: {product.stock}
                </div>

                {(unavailable || exceedsStock) && (
                  <div className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-rose-600 bg-rose-50 px-2.5 py-1 rounded-lg">
                    <AlertTriangle className="h-3.5 w-3.5" />
                    {unavailable
                      ? 'Product unavailable — please remove from cart'
                      : `Only ${product.stock} left in stock — reduce quantity`}
                  </div>
                )}
              </div>

              <div className="flex items-center gap-4 self-end sm:self-center">
                <div className="inline-flex items-center rounded-xl border border-slate-200 bg-slate-50">
                  <button
                    type="button"
                    onClick={() => updateCartQty(product.id, quantity - 1)}
                    className="p-2 text-slate-700 hover:text-slate-900 cursor-pointer"
                    aria-label={`Decrease ${product.name} quantity`}
                  >
                    <Minus className="h-4 w-4" />
                  </button>
                  <span className="px-3 text-sm font-bold min-w-8 text-center">{quantity}</span>
                  <button
                    type="button"
                    disabled={quantity >= product.stock}
                    onClick={() => updateCartQty(product.id, quantity + 1)}
                    className="p-2 text-slate-700 disabled:opacity-40 cursor-pointer"
                    aria-label={`Increase ${product.name} quantity`}
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>

                <div className="text-right min-w-20">
                  <div className="font-bold text-slate-900">{formatINR(lineTotal)}</div>
                </div>

                <button
                  type="button"
                  onClick={() => removeFromCart(product.id)}
                  className="p-2 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                  aria-label={`Remove ${product.name}`}
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Summary */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 h-fit space-y-4">
          <h2 className="font-display text-lg font-bold text-slate-900">Order Summary</h2>

          <div className="space-y-2.5 text-sm border-b border-slate-100 pb-4">
            <div className="flex justify-between text-slate-600">
              <span>Subtotal ({cartSummary.totalItems} items)</span>
              <span className="font-semibold text-slate-900">{formatINR(cartSummary.subtotal)}</span>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>Delivery Fee</span>
              <span className="font-semibold text-emerald-600">
                {cartSummary.shippingFee === 0 ? 'FREE' : formatINR(cartSummary.shippingFee)}
              </span>
            </div>
          </div>

          <div className="flex justify-between items-baseline">
            <span className="font-bold text-slate-900">Total Amount</span>
            <span className="font-display text-2xl font-extrabold text-slate-900">
              {formatINR(cartSummary.total)}
            </span>
          </div>

          <button
            type="button"
            disabled={cartSummary.hasStockIssues}
            onClick={handleCheckout}
            className="w-full inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl bg-slate-900 hover:bg-sky-700 disabled:bg-slate-200 disabled:text-slate-400 text-white font-bold text-sm transition-colors cursor-pointer"
          >
            <span>{currentUser ? 'Proceed to Checkout' : 'Sign In to Checkout'}</span>
            <ArrowRight className="h-4 w-4" />
          </button>

          {cartSummary.hasStockIssues && (
            <p className="text-xs text-rose-600 font-medium text-center">
              Resolve stock or availability warnings before checking out.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
