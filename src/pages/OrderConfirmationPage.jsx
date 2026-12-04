import {
  CheckCircle2,
  AlertTriangle,
  Printer,
  Package,
  RefreshCw,
  ArrowRight,
} from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { OrderStatusBadge, PaymentStatusBadge } from '../components/StatusBadge.jsx';
import { useStore } from '../context/StoreContext.jsx';
import { formatINR } from '../utils/crypto.js';

export function OrderConfirmationPage() {
  const { orderId } = useParams();
  const { getOrderById, retryPayment } = useStore();
  const result = getOrderById(orderId);

  if (!result.ok) {
    return (
      <div className="bg-white rounded-3xl border border-slate-200 p-12 text-center max-w-lg mx-auto my-8 space-y-4">
        <AlertTriangle className="h-12 w-12 text-rose-500 mx-auto" />
        <h1 className="font-display text-2xl font-bold text-slate-900">Order Unavailable</h1>
        <p className="text-sm text-slate-500">{result.error}</p>
        <Link
          to="/orders"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-slate-900 text-white text-sm font-semibold"
        >
          Go to My Orders
        </Link>
      </div>
    );
  }

  const { order } = result;
  const needsRetry =
    order.orderStatus !== 'Cancelled' &&
    order.paymentMethod !== 'COD' &&
    (order.paymentStatus === 'Failed' || order.paymentStatus === 'Pending');

  return (
    <div className="max-w-3xl mx-auto space-y-6 pb-8">
      <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-6">
          <div className="flex items-start gap-4">
            {order.paymentStatus === 'Failed' ? (
              <div className="p-3 rounded-2xl bg-rose-50 text-rose-600">
                <AlertTriangle className="h-8 w-8" />
              </div>
            ) : order.paymentStatus === 'Pending' && order.paymentMethod !== 'COD' ? (
              <div className="p-3 rounded-2xl bg-amber-50 text-amber-600">
                <AlertTriangle className="h-8 w-8" />
              </div>
            ) : (
              <div className="p-3 rounded-2xl bg-emerald-50 text-emerald-600">
                <CheckCircle2 className="h-8 w-8" />
              </div>
            )}

            <div>
              <h1 className="font-display text-2xl font-extrabold text-slate-900">
                {order.paymentStatus === 'Failed'
                  ? 'Order Saved — Payment Failed'
                  : order.paymentStatus === 'Pending' && order.paymentMethod !== 'COD'
                  ? 'Order Saved — Payment Pending Confirmation'
                  : 'Order Placed Successfully!'}
              </h1>
              <p className="text-sm text-slate-500 mt-1">
                Order Number: <span className="font-mono font-bold text-slate-900">{order.id}</span>
              </p>
              <div className="flex flex-wrap gap-2 mt-2">
                <OrderStatusBadge status={order.orderStatus} />
                <PaymentStatusBadge status={order.paymentStatus} />
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => window.print()}
            className="no-print inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-sm font-semibold text-slate-700 cursor-pointer self-start"
          >
            <Printer className="h-4 w-4" />
            Print Invoice
          </button>
        </div>

        {/* Retry Payment Banner for Failed or Pending online payment */}
        {needsRetry && (
          <div className="no-print rounded-2xl bg-amber-50 border border-amber-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="text-sm text-amber-900">
              <strong>Payment is {order.paymentStatus}.</strong> This order is not marked paid
              without gateway confirmation. Retry payment now to confirm your order.
            </div>
            <button
              type="button"
              onClick={() => retryPayment(order.id, 'success')}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-900 hover:bg-sky-700 text-white text-xs font-bold shrink-0 cursor-pointer"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Complete Payment Now
            </button>
          </div>
        )}

        {/* Delivery & Payment Details */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 text-sm">
          <div className="p-4 rounded-2xl bg-slate-50 space-y-1">
            <div className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Delivery Address
            </div>
            <div className="font-bold text-slate-900">{order.customerName}</div>
            <div className="text-slate-600">{order.deliveryAddress.street}</div>
            <div className="text-slate-600">
              {order.deliveryAddress.city}, {order.deliveryAddress.state} -{' '}
              {order.deliveryAddress.pinCode}
            </div>
            {order.deliveryAddress.landmark && (
              <div className="text-xs text-slate-500">Landmark: {order.deliveryAddress.landmark}</div>
            )}
            <div className="text-xs text-slate-500 pt-1">
              Mobile: {order.customerMobile} • Email: {order.customerEmail}
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-slate-50 space-y-1">
            <div className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Payment Information
            </div>
            <div className="font-bold text-slate-900">{order.paymentMethod}</div>
            <div className="text-slate-600">{order.paymentDetails}</div>
            <div className="text-xs text-slate-500">Reference: {order.paymentRef}</div>
            <div className="text-xs text-slate-500">
              Placed on: {new Date(order.createdAt).toLocaleString()}
            </div>
          </div>
        </div>

        {/* Itemized Invoice */}
        <div>
          <h2 className="font-display font-bold text-slate-900 text-sm uppercase tracking-wider mb-3">
            Order Items
          </h2>
          <div className="divide-y divide-slate-100 border border-slate-200 rounded-2xl overflow-hidden">
            {order.items.map((item) => (
              <div key={item.productId} className="p-4 flex items-center justify-between gap-4 text-sm">
                <div className="flex items-center gap-3">
                  <img
                    src={item.image}
                    alt={item.name}
                    className="w-12 h-10 rounded-lg object-cover bg-slate-100"
                  />
                  <div>
                    <div className="font-semibold text-slate-900">{item.name}</div>
                    <div className="text-xs text-slate-500">
                      {formatINR(item.price)} × {item.quantity}
                    </div>
                  </div>
                </div>
                <div className="font-bold text-slate-900">
                  {formatINR(item.price * item.quantity)}
                </div>
              </div>
            ))}
          </div>

          <div className="mt-4 space-y-1.5 text-sm max-w-xs ml-auto">
            <div className="flex justify-between text-slate-600">
              <span>Subtotal</span>
              <span>{formatINR(order.subtotal)}</span>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>Delivery Fee</span>
              <span>{order.shippingFee === 0 ? 'FREE' : formatINR(order.shippingFee)}</span>
            </div>
            <div className="flex justify-between font-bold text-base text-slate-900 pt-2 border-t border-slate-200">
              <span>Total</span>
              <span>{formatINR(order.total)}</span>
            </div>
          </div>
        </div>

        <div className="no-print flex flex-wrap gap-3 pt-4 border-t border-slate-100">
          <Link
            to={`/orders/${order.id}`}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-sky-700 text-white text-sm font-semibold transition-colors"
          >
            <Package className="h-4 w-4" />
            Track Order Status
          </Link>
          <Link
            to="/shop"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-sm font-semibold transition-colors"
          >
            Continue Shopping
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </div>
  );
}
