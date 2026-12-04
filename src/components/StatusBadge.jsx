const ORDER_BADGE_MAP = {
  Placed: 'bg-slate-100 text-slate-700 border-slate-200',
  Confirmed: 'bg-sky-50 text-sky-700 border-sky-200',
  Packed: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  Shipped: 'bg-violet-50 text-violet-700 border-violet-200',
  'Out for Delivery': 'bg-amber-50 text-amber-700 border-amber-200',
  Delivered: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Cancelled: 'bg-rose-50 text-rose-700 border-rose-200',
};

const PAYMENT_BADGE_MAP = {
  Paid: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Pending: 'bg-amber-50 text-amber-700 border-amber-200',
  Failed: 'bg-rose-50 text-rose-700 border-rose-200',
};

export function OrderStatusBadge({ status }) {
  const cls = ORDER_BADGE_MAP[status] || 'bg-slate-100 text-slate-700 border-slate-200';
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${cls}`}>
      {status}
    </span>
  );
}

export function PaymentStatusBadge({ status }) {
  const cls = PAYMENT_BADGE_MAP[status] || 'bg-slate-100 text-slate-700 border-slate-200';
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${cls}`}>
      Payment: {status}
    </span>
  );
}
