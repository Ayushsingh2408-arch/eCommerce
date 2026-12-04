import { useState } from 'react';
import { Package, ArrowRight, RefreshCw, XCircle } from 'lucide-react';
import { Link, Navigate } from 'react-router-dom';
import { OrderStatusBadge, PaymentStatusBadge } from '../components/StatusBadge.jsx';
import { useStore } from '../context/StoreContext.jsx';
import { ORDER_STATUS_TRANSITIONS } from '../services/orderService.js';
import { formatINR } from '../utils/crypto.js';

export function OrdersPage() {
  const { currentUser, customerOrders, retryPayment, cancelOrder } = useStore();
  const [statusFilter, setStatusFilter] = useState('All');

  if (!currentUser) {
    return <Navigate to="/login?redirect=/orders" replace />;
  }

  const filtered =
    statusFilter === 'All'
      ? customerOrders
      : customerOrders.filter((o) => o.orderStatus === statusFilter);

  return (
    <div className="space-y-6 pb-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-slate-900">Order History & Tracking</h1>
          <p className="text-sm text-slate-500 mt-1">
            View your past orders, payment status, and live shipment progress.
          </p>
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          aria-label="Filter orders by status"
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

      {filtered.length === 0 ? (
        <div className="bg-white rounded-3xl border border-slate-200 p-12 text-center space-y-4">
          <Package className="h-12 w-12 text-slate-300 mx-auto" />
          <h2 className="font-display text-xl font-bold text-slate-900">No Orders Found</h2>
          <p className="text-sm text-slate-500">
            {statusFilter === 'All'
              ? "You haven't placed any orders yet."
              : `You have no orders with status "${statusFilter}".`}
          </p>
          <Link
            to="/shop"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-slate-900 text-white text-sm font-semibold"
          >
            Browse Catalogue <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((order) => {
            const canCancel = (ORDER_STATUS_TRANSITIONS[order.orderStatus] ?? []).includes('Cancelled');
            const needsPay =
              order.orderStatus !== 'Cancelled' &&
              order.paymentMethod !== 'COD' &&
              order.paymentStatus !== 'Paid';

            return (
              <div
                key={order.id}
                className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="font-mono font-bold text-slate-900">{order.id}</span>
                      <OrderStatusBadge status={order.orderStatus} />
                      <PaymentStatusBadge status={order.paymentStatus} />
                    </div>
                    <div className="text-xs text-slate-500 mt-1">
                      Placed {new Date(order.createdAt).toLocaleString()} • {order.paymentMethod} (
                      {order.paymentDetails})
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-xs text-slate-500">Order Total</div>
                    <div className="font-display text-xl font-extrabold text-slate-900">
                      {formatINR(order.total)}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap gap-3">
                  {order.items.map((item) => (
                    <div
                      key={item.productId}
                      className="flex items-center gap-2.5 bg-slate-50 border border-slate-100 rounded-xl px-3 py-2 text-xs"
                    >
                      <img
                        src={item.image}
                        alt={item.name}
                        className="w-9 h-8 rounded object-cover"
                      />
                      <div>
                        <div className="font-semibold text-slate-800">{item.name}</div>
                        <div className="text-slate-500">
                          Qty {item.quantity} • {formatINR(item.price)}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                  <Link
                    to={`/orders/${order.id}`}
                    className="inline-flex items-center gap-1.5 text-sm font-semibold text-sky-700 hover:text-sky-800"
                  >
                    View Tracking & Invoice <ArrowRight className="h-4 w-4" />
                  </Link>

                  <div className="flex flex-wrap gap-2">
                    {needsPay && (
                      <button
                        type="button"
                        onClick={() => retryPayment(order.id, 'success')}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold cursor-pointer"
                      >
                        <RefreshCw className="h-3.5 w-3.5" />
                        Retry Payment
                      </button>
                    )}
                    {canCancel && (
                      <button
                        type="button"
                        onClick={() => cancelOrder(order.id)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-rose-200 text-rose-600 hover:bg-rose-50 text-xs font-bold cursor-pointer"
                      >
                        <XCircle className="h-3.5 w-3.5" />
                        Cancel Order
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
