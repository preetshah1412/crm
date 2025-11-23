import { useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { Edit, ArrowLeft, Trash2, Package } from 'lucide-react';
import clsx from 'clsx';

import { useOrderDetail, useOrders } from '@/hooks/useOrders';
import type { OrderStatus } from '@/types/order';
import OrderForm, { type OrderFormData } from '@/components/orders/OrderForm';
import { toast } from '@/utils/toast';
import { useAuth } from '@/utils/auth';

const currencyFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 2,
});

const statusColors: Record<string, string> = {
  draft: 'bg-slate-100 text-slate-700',
  confirmed: 'bg-blue-100 text-blue-700',
  shipped: 'bg-purple-100 text-purple-700',
  completed: 'bg-emerald-100 text-emerald-700',
  cancelled: 'bg-red-100 text-red-700',
};

const ORDER_STATUSES: OrderStatus[] = ['draft', 'confirmed', 'shipped', 'completed', 'cancelled'];

const OrderDetail = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [showEditForm, setShowEditForm] = useState(false);
  const { role } = useAuth();
  const isAdmin = role === 'admin';

  if (!id) {
    return (
      <div className="space-y-4">
        <p className="text-red-600">Invalid order ID</p>
      </div>
    );
  }

  const { order, isLoading, error, refetch } = useOrderDetail(id);
  const { updateOrder, deleteOrder, changeStatus } = useOrders();

  const handleUpdateOrder = async (data: OrderFormData) => {
    if (!order) return;

    try {
      await updateOrder.mutateAsync({
        id: order.id,
        status: data.status as OrderStatus,
        notes: data.notes,
        items: data.items.map((item) => ({
          product_id: item.product_id,
          sku: item.sku,
          name: item.name,
          qty: item.qty,
          unit_price: item.unit_price,
        })),
      });

      toast.success({
        title: 'Order updated',
        description: 'Order information has been updated.',
      });

      setShowEditForm(false);
    } catch (err) {
      toast.error({
        title: 'Failed to update order',
        description: err instanceof Error ? err.message : 'An error occurred',
      });
    }
  };

  const handleDeleteOrder = async () => {
    if (!order) return;

    if (!confirm(`Are you sure you want to delete order ${order.id.slice(0, 8)}? This action cannot be undone.`)) {
      return;
    }

    try {
      await deleteOrder.mutateAsync(order.id);
      toast.success({
        title: 'Order deleted',
        description: `Order ${order.id.slice(0, 8)} has been deleted.`,
      });
      navigate('/orders');
    } catch (err) {
      toast.error({
        title: 'Failed to delete order',
        description: err instanceof Error ? err.message : 'An error occurred',
      });
    }
  };

  const handleStatusChange = async (newStatus: OrderStatus) => {
    if (!order) return;

    try {
      await changeStatus.mutateAsync({ id: order.id, status: newStatus });
      toast.success({
        title: 'Status updated',
        description: `Order status changed to ${newStatus}.`,
      });
    } catch (err) {
      toast.error({
        title: 'Failed to update status',
        description: err instanceof Error ? err.message : 'An error occurred',
      });
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="h-8 w-64 animate-pulse rounded bg-slate-200" />
        <div className="h-96 animate-pulse rounded-xl bg-slate-200" />
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="space-y-4">
        <p className="text-red-600">
          Error loading order: {error?.message ?? 'Order not found'}
        </p>
        <Link to="/orders" className="text-brand-600 hover:text-brand-700">
          ← Back to Orders
        </Link>
      </div>
    );
  }

  const customerName =
    order.opportunity?.lead?.contact?.name ??
    order.opportunity?.lead?.contact?.company ??
    'Unknown';

  return (
    <section className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link
            to="/orders"
            className="p-2 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors"
          >
            <ArrowLeft className="h-5 w-5" />
          </Link>
          <div>
            <div className="flex items-center gap-3 mb-1">
              <h1 className="text-2xl font-semibold text-slate-900">Order {order.id.slice(0, 8)}</h1>
              <span
                className={clsx(
                  'inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold',
                  statusColors[order.status] ?? statusColors.draft
                )}
              >
                {order.status}
              </span>
            </div>
            <p className="text-sm text-slate-500">
              Created on {new Date(order.order_date).toLocaleDateString('en-IN')}
            </p>
          </div>
        </div>
        {isAdmin && (
          <div className="flex items-center gap-2">
            <select
              value={order.status}
              onChange={(e) => handleStatusChange(e.target.value as OrderStatus)}
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500"
            >
              {ORDER_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {status.charAt(0).toUpperCase() + status.slice(1)}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => setShowEditForm(true)}
              className="flex items-center gap-2 rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              <Edit className="h-4 w-4" />
              Edit
            </button>
            <button
              type="button"
              onClick={handleDeleteOrder}
              className="flex items-center gap-2 rounded-lg bg-red-500 px-4 py-2 text-sm font-medium text-white hover:bg-red-600"
            >
              <Trash2 className="h-4 w-4" />
              Delete
            </button>
          </div>
        )}
      </div>

      {/* Edit Form Modal */}
      {showEditForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 p-4">
          <div className="w-full max-w-4xl max-h-[90vh] overflow-y-auto">
            <OrderForm
              initialData={order}
              onSubmit={handleUpdateOrder}
              onCancel={() => setShowEditForm(false)}
            />
          </div>
        </div>
      )}

      {/* Order Details */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column - Items & Details */}
        <div className="space-y-6 lg:col-span-2">
          {/* Order Items */}
          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-slate-900 mb-4">Order Items</h2>
            {order.items && order.items.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-slate-200">
                      <th className="px-3 py-2 text-left text-xs font-semibold uppercase tracking-wide text-slate-600">
                        Product
                      </th>
                      <th className="px-3 py-2 text-left text-xs font-semibold uppercase tracking-wide text-slate-600">
                        SKU
                      </th>
                      <th className="px-3 py-2 text-right text-xs font-semibold uppercase tracking-wide text-slate-600">
                        Qty
                      </th>
                      <th className="px-3 py-2 text-right text-xs font-semibold uppercase tracking-wide text-slate-600">
                        Unit Price
                      </th>
                      <th className="px-3 py-2 text-right text-xs font-semibold uppercase tracking-wide text-slate-600">
                        Total
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {order.items.map((item) => (
                      <tr key={item.id} className="border-t border-slate-100">
                        <td className="px-3 py-3 text-slate-900">
                          {item.product_id ? (
                            <Link
                              to={`/products/${item.product_id}`}
                              className="text-brand-600 hover:text-brand-700"
                            >
                              {item.name ?? 'Unknown Product'}
                            </Link>
                          ) : (
                            item.name ?? 'Unknown Product'
                          )}
                        </td>
                        <td className="px-3 py-3 text-slate-600">{item.sku ?? '—'}</td>
                        <td className="px-3 py-3 text-right text-slate-900">{item.qty}</td>
                        <td className="px-3 py-3 text-right text-slate-600">
                          {currencyFormatter.format(item.unit_price)}
                        </td>
                        <td className="px-3 py-3 text-right font-semibold text-slate-900">
                          {currencyFormatter.format(item.line_total)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr className="border-t-2 border-slate-200 bg-slate-50">
                      <td colSpan={4} className="px-3 py-3 text-right font-semibold text-slate-900">
                        Total Amount
                      </td>
                      <td className="px-3 py-3 text-right text-lg font-bold text-slate-900">
                        {currencyFormatter.format(order.total_amount)}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            ) : (
              <p className="text-sm text-slate-500">No items in this order.</p>
            )}
          </div>

          {/* Order Notes */}
          {order.notes && (
            <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="text-lg font-semibold text-slate-900 mb-4">Notes</h2>
              <p className="text-sm text-slate-700 whitespace-pre-wrap">{order.notes}</p>
            </div>
          )}

          {/* Order Logs */}
          {order.logs && order.logs.length > 0 && (
            <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="text-lg font-semibold text-slate-900 mb-4">Order History</h2>
              <div className="space-y-3">
                {order.logs.map((log) => (
                  <div key={log.id} className="border-l-2 border-slate-200 pl-4">
                    <div className="flex items-center justify-between">
                      <div>
                        {log.status_from && log.status_to && (
                          <p className="text-sm font-medium text-slate-900">
                            Status changed from <span className="text-slate-600">{log.status_from}</span> to{' '}
                            <span className="text-slate-900">{log.status_to}</span>
                          </p>
                        )}
                        {log.notes && <p className="text-sm text-slate-600 mt-1">{log.notes}</p>}
                        {log.user && (
                          <p className="text-xs text-slate-500 mt-1">
                            by {log.user.name ?? log.user.email}
                          </p>
                        )}
                      </div>
                      <p className="text-xs text-slate-500">
                        {new Date(log.created_at).toLocaleString('en-IN')}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right Column - Summary & Links */}
        <div className="space-y-6">
          {/* Order Summary */}
          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-slate-900 mb-4">Order Summary</h2>
            <dl className="space-y-3 text-sm">
              <div>
                <dt className="font-medium text-slate-500">Order #</dt>
                <dd className="mt-1 text-slate-900 font-mono">{order.id}</dd>
              </div>
              <div>
                <dt className="font-medium text-slate-500">Order Date</dt>
                <dd className="mt-1 text-slate-900">
                  {new Date(order.order_date).toLocaleDateString('en-IN', {
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric',
                  })}
                </dd>
              </div>
              <div>
                <dt className="font-medium text-slate-500">Status</dt>
                <dd className="mt-1">
                  <span
                    className={clsx(
                      'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold',
                      statusColors[order.status] ?? statusColors.draft
                    )}
                  >
                    {order.status}
                  </span>
                </dd>
              </div>
              <div>
                <dt className="font-medium text-slate-500">Currency</dt>
                <dd className="mt-1 text-slate-900">{order.currency}</dd>
              </div>
              <div className="border-t border-slate-200 pt-3">
                <dt className="font-medium text-slate-500">Total Amount</dt>
                <dd className="mt-1 text-lg font-bold text-slate-900">
                  {currencyFormatter.format(order.total_amount)}
                </dd>
              </div>
            </dl>
          </div>

          {/* Related Links */}
          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-slate-900 mb-4">Related</h2>
            <div className="space-y-3 text-sm">
              {order.opportunity_id && (
                <div>
                  <dt className="font-medium text-slate-500 mb-1">Opportunity</dt>
                  <dd>
                    <Link
                      to={`/opportunities/${order.opportunity_id}`}
                      className="text-brand-600 hover:text-brand-700"
                    >
                      {order.opportunity?.title ?? order.opportunity_id.slice(0, 8)}
                    </Link>
                  </dd>
                </div>
              )}
              {order.opportunity?.lead && (
                <div>
                  <dt className="font-medium text-slate-500 mb-1">Customer</dt>
                  <dd>
                    {order.opportunity.lead.contact && (
                      <Link
                        to={`/leads/${order.opportunity.lead.id}`}
                        className="text-brand-600 hover:text-brand-700"
                      >
                        {customerName}
                      </Link>
                    )}
                  </dd>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default OrderDetail;

