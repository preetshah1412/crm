import { Link } from 'react-router-dom';
import clsx from 'clsx';

import type { Order } from '@/types/order';

interface OrderRowProps {
  order: Order;
}

const currencyFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
});

const statusColors: Record<string, string> = {
  draft: 'bg-slate-100 text-slate-700',
  confirmed: 'bg-blue-100 text-blue-700',
  shipped: 'bg-purple-100 text-purple-700',
  completed: 'bg-emerald-100 text-emerald-700',
  cancelled: 'bg-red-100 text-red-700',
};

export const OrderRow = ({ order }: OrderRowProps) => {
  const customerName =
    order.opportunity?.lead?.contact?.name ??
    order.opportunity?.lead?.contact?.company ??
    'Unknown';

  return (
    <tr className="border-t border-slate-100 hover:bg-slate-50">
      <td className="py-3">
        <Link
          to={`/orders/${order.id}`}
          className="font-medium text-brand-600 hover:text-brand-700"
        >
          {order.id.slice(0, 8)}
        </Link>
      </td>
      <td className="py-3 text-sm text-slate-600">
        {order.opportunity_id ? (
          <Link
            to={`/opportunities/${order.opportunity_id}`}
            className="text-brand-600 hover:text-brand-700"
          >
            {order.opportunity_id.slice(0, 8)}
          </Link>
        ) : (
          '—'
        )}
      </td>
      <td className="py-3 text-sm text-slate-900">{customerName}</td>
      <td className="py-3 text-sm text-slate-600">
        {new Date(order.order_date).toLocaleDateString('en-IN')}
      </td>
      <td className="py-3">
        <span
          className={clsx(
            'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold',
            statusColors[order.status] ?? statusColors.draft
          )}
        >
          {order.status}
        </span>
      </td>
      <td className="py-3 text-sm font-semibold text-slate-900">
        {currencyFormatter.format(order.total_amount)}
      </td>
    </tr>
  );
};

export default OrderRow;


