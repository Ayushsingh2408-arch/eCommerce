import { useState } from 'react';
import {
  Lock,
  CreditCard,
  Smartphone,
  Building2,
  Banknote,
  ShieldCheck,
  AlertCircle,
  ArrowLeft,
} from 'lucide-react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useStore } from '../context/StoreContext.jsx';
import { PAYMENT_METHODS, validateCheckoutPayload } from '../services/orderService.js';
import { formatINR } from '../utils/crypto.js';

const METHOD_ICONS = {
  UPI: Smartphone,
  'Credit Card': CreditCard,
  'Debit Card': CreditCard,
  'Net Banking': Building2,
  COD: Banknote,
};

export function CheckoutPage() {
  const { currentUser, cartSummary, placeOrder } = useStore();
  const navigate = useNavigate();

  // Unique token per checkout attempt to prevent duplicate order submission (SRS 3.3.6 & 4.4)
  const [submissionToken] = useState(
    () => `sub-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
  );

  const [contactName, setContactName] = useState(currentUser?.name || '');
  const [contactEmail, setContactEmail] = useState(currentUser?.email || '');
  const [contactMobile, setContactMobile] = useState(currentUser?.mobile || '');
  const [address, setAddress] = useState({
    street: currentUser?.address?.street || '',
    city: currentUser?.address?.city || '',
    state: currentUser?.address?.state || '',
    pinCode: currentUser?.address?.pinCode || '',
    landmark: currentUser?.address?.landmark || '',
  });

  const [paymentMethod, setPaymentMethod] = useState('UPI');
  const [paymentInput, setPaymentInput] = useState({
    upiId: 'ayush@okaxis',
    cardNumber: '',
    expiry: '',
    cvv: '',
    bankName: 'State Bank of India',
  });
  const [simulatedOutcome, setSimulatedOutcome] = useState('success');
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!currentUser) {
    return <Navigate to="/login?redirect=/checkout" replace />;
  }

  if (cartSummary.items.length === 0) {
    return (
      <div className="bg-white rounded-3xl border border-slate-200 p-10 text-center max-w-lg mx-auto my-8 space-y-4">
        <h1 className="font-display text-2xl font-bold text-slate-900">Your cart is empty</h1>
        <p className="text-sm text-slate-500">Add items to your cart before proceeding to checkout.</p>
        <Link
          to="/shop"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-slate-900 text-white text-sm font-semibold"
        >
          Browse Products
        </Link>
      </div>
    );
  }

  const handleSubmit = (e) => {
    e.preventDefault();
    if (submitting) return;
    setFormError('');

    const payload = {
      contactName,
      contactEmail,
      contactMobile,
      address,
      paymentMethod,
      paymentInput,
      simulatedOutcome,
    };

    const err = validateCheckoutPayload(payload);
    if (err) {
      setFormError(err);
      return;
    }

    setSubmitting(true);
    const res = placeOrder(payload, submissionToken);
    if (!res.ok) {
      setFormError(res.error);
      setSubmitting(false);
      return;
    }

    navigate(`/order-confirmation/${res.order.id}`);
  };

  return (
    <div className="space-y-6 pb-8">
      <div className="flex items-center justify-between">
        <div>
          <Link to="/cart" className="text-sm font-medium text-slate-500 hover:text-slate-900 inline-flex items-center gap-1 mb-1">
            <ArrowLeft className="h-4 w-4" /> Back to Cart
          </Link>
          <h1 className="font-display text-3xl font-bold text-slate-900">Checkout & Payment</h1>
        </div>
        <div className="hidden sm:flex items-center gap-2 text-xs font-semibold text-emerald-700 bg-emerald-50 px-3 py-1.5 rounded-full border border-emerald-200">
          <Lock className="h-3.5 w-3.5" />
          Protected Order Submission
        </div>
      </div>

      {formError && (
        <div className="rounded-2xl bg-rose-50 border border-rose-200 p-4 flex items-start gap-3 text-rose-800 text-sm font-medium">
          <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" />
          <span>{formError}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: Delivery & Payment */}
        <div className="lg:col-span-2 space-y-6">
          {/* Contact & Delivery Details */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
            <h2 className="font-display text-lg font-bold text-slate-900">
              1. Contact & Delivery Information
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Full Name *</label>
                <input
                  type="text"
                  required
                  value={contactName}
                  onChange={(e) => setContactName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Email *</label>
                <input
                  type="email"
                  required
                  value={contactEmail}
                  onChange={(e) => setContactEmail(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">10-Digit Mobile *</label>
                <input
                  type="tel"
                  required
                  maxLength={10}
                  value={contactMobile}
                  onChange={(e) => setContactMobile(e.target.value)}
                  placeholder="9876543210"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Street Address / Hostel / Apartment *
              </label>
              <input
                type="text"
                required
                value={address.street}
                onChange={(e) => setAddress((a) => ({ ...a, street: e.target.value }))}
                placeholder="House No, Street, Sector"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">City *</label>
                <input
                  type="text"
                  required
                  value={address.city}
                  onChange={(e) => setAddress((a) => ({ ...a, city: e.target.value }))}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">State *</label>
                <input
                  type="text"
                  required
                  value={address.state}
                  onChange={(e) => setAddress((a) => ({ ...a, state: e.target.value }))}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">6-Digit PIN Code *</label>
                <input
                  type="text"
                  required
                  maxLength={6}
                  value={address.pinCode}
                  onChange={(e) => setAddress((a) => ({ ...a, pinCode: e.target.value }))}
                  placeholder="700091"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Landmark (Optional)
              </label>
              <input
                type="text"
                value={address.landmark}
                onChange={(e) => setAddress((a) => ({ ...a, landmark: e.target.value }))}
                placeholder="Near college gate, metro station, etc."
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
            </div>
          </div>

          {/* Payment Method Selection (SRS 3.2.8) */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
            <h2 className="font-display text-lg font-bold text-slate-900">
              2. Payment Method & Authorization
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {PAYMENT_METHODS.map((m) => {
                const Icon = METHOD_ICONS[m.id] || CreditCard;
                const selected = paymentMethod === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setPaymentMethod(m.id)}
                    className={`flex items-center justify-between p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
                      selected
                        ? 'border-sky-600 bg-sky-50/70 ring-2 ring-sky-500/20'
                        : 'border-slate-200 hover:border-slate-300 bg-white'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <Icon className={`h-5 w-5 ${selected ? 'text-sky-600' : 'text-slate-500'}`} />
                      <div>
                        <div className="text-sm font-bold text-slate-900">{m.label}</div>
                        <div className="text-[11px] text-slate-500">{m.badge}</div>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Dynamic Payment Inputs */}
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
              {paymentMethod === 'UPI' && (
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Enter UPI ID *
                  </label>
                  <input
                    type="text"
                    value={paymentInput.upiId}
                    onChange={(e) =>
                      setPaymentInput((p) => ({ ...p, upiId: e.target.value }))
                    }
                    placeholder="username@okaxis"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm"
                  />
                </div>
              )}

              {(paymentMethod === 'Credit Card' || paymentMethod === 'Debit Card') && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="sm:col-span-3">
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      Card Number * (only last 4 digits are retained)
                    </label>
                    <input
                      type="text"
                      maxLength={19}
                      value={paymentInput.cardNumber}
                      onChange={(e) =>
                        setPaymentInput((p) => ({ ...p, cardNumber: e.target.value }))
                      }
                      placeholder="4111 1111 1111 4242"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      Expiry (MM/YY) *
                    </label>
                    <input
                      type="text"
                      maxLength={5}
                      value={paymentInput.expiry}
                      onChange={(e) =>
                        setPaymentInput((p) => ({ ...p, expiry: e.target.value }))
                      }
                      placeholder="09/28"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">CVV *</label>
                    <input
                      type="password"
                      maxLength={4}
                      value={paymentInput.cvv}
                      onChange={(e) =>
                        setPaymentInput((p) => ({ ...p, cvv: e.target.value }))
                      }
                      placeholder="•••"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm"
                    />
                  </div>
                </div>
              )}

              {paymentMethod === 'Net Banking' && (
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Select Bank *
                  </label>
                  <select
                    value={paymentInput.bankName}
                    onChange={(e) =>
                      setPaymentInput((p) => ({ ...p, bankName: e.target.value }))
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm"
                  >
                    <option value="State Bank of India">State Bank of India</option>
                    <option value="HDFC Bank">HDFC Bank</option>
                    <option value="ICICI Bank">ICICI Bank</option>
                    <option value="Axis Bank">Axis Bank</option>
                    <option value="Punjab National Bank">Punjab National Bank</option>
                  </select>
                </div>
              )}

              {paymentMethod === 'COD' && (
                <p className="text-sm text-slate-600">
                  Pay via cash or UPI QR when your package arrives at your doorstep. Payment status
                  remains <strong>Pending</strong> until delivery confirmation.
                </p>
              )}

              {paymentMethod !== 'COD' && (
                <div className="pt-2 border-t border-slate-200">
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Gateway Simulation Mode (SRS 3.2.8 / 4.4 Testing)
                  </label>
                  <select
                    value={simulatedOutcome}
                    onChange={(e) => setSimulatedOutcome(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-medium text-slate-700"
                  >
                    <option value="success">Simulate Successful Payment (Paid)</option>
                    <option value="pending">Simulate Interrupted / Pending Gateway (Unconfirmed)</option>
                    <option value="failed">Simulate Failed Payment (Unpaid)</option>
                  </select>
                </div>
              )}

              <div className="flex items-center gap-2 text-[11px] text-slate-500 pt-1">
                <ShieldCheck className="h-4 w-4 text-emerald-600 shrink-0" />
                <span>
                  Sensitive payment credentials (full card numbers, CVV) are never saved in storage.
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Right: Order Summary */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 h-fit space-y-4">
          <h2 className="font-display text-lg font-bold text-slate-900">Order Review</h2>

          <div className="space-y-3 max-h-64 overflow-y-auto pr-1">
            {cartSummary.items.map(({ product, quantity, lineTotal }) => (
              <div key={product.id} className="flex items-center gap-3 text-sm">
                <img
                  src={product.image}
                  alt={product.name}
                  className="w-12 h-10 rounded-lg object-cover bg-slate-100 shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <div className="font-semibold text-slate-900 truncate">{product.name}</div>
                  <div className="text-xs text-slate-500">Qty: {quantity}</div>
                </div>
                <div className="font-semibold text-slate-900">{formatINR(lineTotal)}</div>
              </div>
            ))}
          </div>

          <div className="border-t border-slate-100 pt-3 space-y-2 text-sm">
            <div className="flex justify-between text-slate-600">
              <span>Subtotal</span>
              <span>{formatINR(cartSummary.subtotal)}</span>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>Shipping</span>
              <span className="text-emerald-600 font-semibold">
                {cartSummary.shippingFee === 0 ? 'FREE' : formatINR(cartSummary.shippingFee)}
              </span>
            </div>
            <div className="flex justify-between items-baseline pt-2 border-t border-slate-100">
              <span className="font-bold text-slate-900">Total Payable</span>
              <span className="font-display text-2xl font-extrabold text-slate-900">
                {formatINR(cartSummary.total)}
              </span>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting || cartSummary.hasStockIssues}
            className="w-full py-3.5 px-5 rounded-xl bg-slate-900 hover:bg-sky-700 disabled:bg-slate-300 text-white font-bold text-sm transition-colors cursor-pointer"
          >
            {submitting ? 'Processing Order...' : `Confirm & Place Order (${formatINR(cartSummary.total)})`}
          </button>
        </div>
      </form>
    </div>
  );
}
