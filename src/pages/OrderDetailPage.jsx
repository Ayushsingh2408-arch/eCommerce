import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  Printer,
  ShieldAlert,
  XCircle,
  RefreshCw,
} from 'lucide-react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { OrderStatusBadge, PaymentStatusBadge } from '../components/StatusBadge.jsx';
import { useStore } from '../context/StoreContext.jsx';
import { ORDER_STATUS_FLOW, ORDER_STATUS_TRANSITIONS } from '../services/orderService.js';
import { formatINR } from '../utils/crypto.js';

export function OrderDetailPage() {
  const { orderId } = useParams();
  const { currentUser, getOrderById, cancelOrder, retryPayment } = useStore();

  if (!currentUser) {
    return <Navigate to={`/login?redirect=/orders/${orderId}`} replace />;
  }

  const res = getOrderById(orderId);

  if (!res.ok) {
    return (
      <div className="bg-white rounded-3xl border border-slate-200 p-12 text-center max-w-lg mx-auto my-8 space-y-4">
        <ShieldAlert className="h-12 w-12 text-rose-500 mx-auto" />
        <h1 className="font-display text-2xl font-bold text-slate-900">Access Restricted</h1>
        <p className="text-sm text-slate-500">{res.error}</p>
        <Link
          to="/orders"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-slate-900 text-white text-sm font-semibold"
        >
          <ArrowLeft className="h-4 w-4" /> Back to My Orders
        </Link>
      </div>
    );
  }

  const { order } = res;
  const currentStepIdx = ORDER_STATUS_FLOW.indexOf(order.orderStatus);
  const canCancel = (ORDER_STATUS_TRANSITIONS[order.orderStatus] ?? []).includes('Cancelled');
  const needsPay =
    order.orderStatus !== 'Cancelled' &&
    order.paymentMethod !== 'COD' &&
    order.paymentStatus !== 'Paid';

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-8">
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <Link to="/orders" className="text-sm font-semibold text-slate-600 hover:text-slate-900 inline-flex items-center gap-1.5">
          <ArrowLeft className="h-4 w-4" /> Back to Order History
        </Link>
        <div className="flex items-center gap-2">
          {needsPay && (
            <button
              type="button"
              onClick={() => retryPayment(order.id, 'success')}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold cursor-pointer"
            >
              <RefreshCw className="h-3.5 w-3.5" /> Complete Payment
            </button>
          )}
          {canCancel && (
            <button
              type="button"
              onClick={() => cancelOrder(order.id)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-rose-200 text-rose-600 hover:bg-rose-50 text-xs font-bold cursor-pointer"
            >
              <XCircle className="h-3.5 w-3.5" /> Cancel Order
            </button>
          )}
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-bold cursor-pointer"
          >
            <Printer className="h-3.5 w-3.5" /> Print Invoice
          </button>
        </div>
      </div>

      <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 space-y-8">
        {/* Header */}
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-6">
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-slate-400">Order ID</div>
            <h1 className="font-mono text-2xl font-extrabold text-slate-900">{order.id}</h1>
            <div className="flex flex-wrap gap-2 mt-2">
              <OrderStatusBadge status={order.orderStatus} />
              <PaymentStatusBadge status={order.paymentStatus} />
            </div>
          </div>
          <div className="text-right">
            <div className="text-xs text-slate-500">Total Amount</div>
            <div className="font-display text-3xl font-extrabold text-slate-900">
              {formatINR(order.total)}
            </div>
            <div className="text-xs text-slate-400 mt-1">
              {new Date(order.createdAt).toLocaleString()}
            </div>
          </div>
        </div>

        {/* Visual Stepper */}
        {order.orderStatus !== 'Cancelled' ? (
          <div>
            <h2 className="font-display text-sm font-bold uppercase tracking-wider text-slate-400 mb-4">
              Shipment Progress
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-6 gap-3">
              {ORDER_STATUS_FLOW.map((step, idx) => {
                const completed = currentStepIdx >= idx;
                return (
                  <div
                    key={step}
                    className={`rounded-xl p-3 border text-center transition-all ${
                      completed
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                        : 'bg-slate-50 border-slate-200 text-slate-400'
                    }`}
                  >
                    <div className="flex justify-center mb-1.5">
                      {completed ? (
                        <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                      ) : (
                        <Clock className="h-5 w-5 text-slate-300" />
                      )}
                    </div>
                    <div className="text-xs font-bold leading-tight">{step}</div>
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="rounded-2xl bg-rose-50 border border-rose-200 p-4 flex items-center gap-3 text-rose-800 text-sm font-medium">
            <XCircle className="h-5 w-5 shrink-0" />
            <span>This order has been cancelled and product stock has been restored.</span>
          </div>
        )}

        {/* Status Timeline Log */}
        <div>
          <h2 className="font-display text-sm font-bold uppercase tracking-wider text-slate-400 mb-3">
            Status Activity Log
          </h2>
          <div className="space-y-2.5">
            {order.statusHistory.map((entry, idx) => (
              <div
                key={`${entry.status}-${idx}`}
                className="flex items-start justify-between gap-4 text-sm bg-slate-50 rounded-xl px-4 py-2.5 border border-slate-100"
              >
                <div>
                  <span className="font-bold text-slate-900">{entry.status}</span>
                  <span className="text-slate-600"> — {entry.note}</span>
                </div>
                <span className="text-xs text-slate-400 shrink-0">
                  {new Date(entry.timestamp).toLocaleString()}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Items & Address */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2 border-t border-slate-100">
          <div>
            <h2 className="font-display text-sm font-bold uppercase tracking-wider text-slate-400 mb-3">
              Items ({order.items.length})
            </h2>
            <div className="space-y-3">
              {order.items.map((item) => (
                <div key={item.productId} className="flex items-center justify-between gap-3 text-sm">
                  <div className="flex items-center gap-3">
                    <img src={item.image} alt={item.name} className="w-11 h-9 rounded object-cover" />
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
          </div>

          <div className="space-y-4">
            <div className="p-4 rounded-2xl bg-slate-50 text-sm space-y-1">
              <div className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Delivery Address
              </div>
              <div className="font-bold text-slate-900">{order.customerName}</div>
              <div className="text-slate-600">{order.deliveryAddress.street}</div>
              <div className="text-slate-600">
                {order.deliveryAddress.city}, {order.deliveryAddress.state} -{' '}
                {order.deliveryAddress.pinCode}
              </div>
              <div className="text-xs text-slate-500 pt-1">
                {order.customerMobile} • {order.customerEmail}
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-slate-50 text-sm space-y-1">
              <div className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Payment Summary
              </div>
              <div className="font-semibold text-slate-900">
                {order.paymentMethod} ({order.paymentDetails})
              </div>
              <div className="text-xs text-slate-500">Ref: {order.paymentRef}</div>
              <div className="flex justify-between pt-2 text-slate-600">
                <span>Subtotal</span>
                <span>{formatINR(order.subtotal)}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Shipping</span>
                <span>{order.shippingFee === 0 ? 'FREE' : formatINR(order.shippingFee)}</span>
              </div>
              <div className="flex justify-between font-bold text-slate-900 pt-1 border-t border-slate-200">
                <span>Total</span>
                <span>{formatINR(order.total)}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
