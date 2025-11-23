import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Search, Download, Filter } from 'lucide-react';

import { useOrders } from '@/hooks/useOrders';
import type { OrderFilters, OrderStatus } from '@/types/order';
import OrderRow from '@/components/orders/OrderRow';
import OrderForm, { type OrderFormData } from '@/components/orders/OrderForm';
import { exportOrdersToCsv } from '@/utils/csvOrders';
import { toast } from '@/utils/toast';
import { useAuth } from '@/utils/auth';

const ORDER_STATUSES: OrderStatus[] = ['draft', 'confirmed', 'shipped', 'completed', 'cancelled'];

const OrdersPage = () => {
  const navigate = useNavigate();
  const { role } = useAuth();
  const isAdmin = role === 'admin';

  const [filters, setFilters] = useState<OrderFilters>({
    page: 1,
    perPage: 20,
  });
  const [search, setSearch] = useState('');
  const [showForm, setShowForm] = useState(false);

  // Combine search with filters
  const queryFilters: OrderFilters = {
    ...filters,
    ...(search.trim() ? { query: search.trim() } : {}),
  };

  const { orders, total, isLoading, error, createOrder } = useOrders(queryFilters);

  const totalPages = useMemo(() => {
    const perPage = filters.perPage ?? 20;
    return Math.ceil(total / perPage);
  }, [total, filters.perPage]);

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearch(e.target.value);
    setFilters((prev) => ({ ...prev, page: 1 })); // Reset to page 1 on search
  };

  const handleFilterChange = (key: keyof OrderFilters, value: unknown) => {
    setFilters((prev) => {
      const updated = { ...prev };
      if (value === '' || value === undefined || value === null) {
        delete updated[key];
      } else {
        updated[key] = value as string | number;
      }
      updated.page = 1; // Reset to page 1 on filter change
      return updated;
    });
  };

  const handlePageChange = (newPage: number) => {
    setFilters((prev) => ({ ...prev, page: newPage }));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCreateOrder = async (data: OrderFormData) => {
    try {
      const newOrder = await createOrder.mutateAsync({
        opportunity_id: data.opportunity_id,
        status: data.status as OrderStatus,
        notes: data.notes,
        items: data.items,
      });

      toast.success({
        title: 'Order created',
        description: `Order ${newOrder.id.slice(0, 8)} has been created.`,
      });

      setShowForm(false);
      navigate(`/orders/${newOrder.id}`);
    } catch (err) {
      toast.error({
        title: 'Failed to create order',
        description: err instanceof Error ? err.message : 'An error occurred',
      });
    }
  };

  const handleExportCsv = () => {
    try {
      exportOrdersToCsv(orders);
      toast.success({
        title: 'Export successful',
        description: 'Orders have been exported to CSV.',
      });
    } catch (err) {
      toast.error({
        title: 'Export failed',
        description: err instanceof Error ? err.message : 'An error occurred',
      });
    }
  };

  return (
    <section className="space-y-6">
      <header className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">Orders</h1>
          <p className="text-sm text-slate-500">Manage customer orders and fulfillment.</p>
        </div>
        <div className="flex items-center gap-2">
          {orders.length > 0 && (
            <button
              type="button"
              onClick={handleExportCsv}
              className="flex items-center gap-2 rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              <Download className="h-4 w-4" />
              Export CSV
            </button>
          )}
          {isAdmin && (
            <button
              type="button"
              onClick={() => setShowForm(true)}
              className="flex items-center gap-2 rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700"
            >
              <Plus className="h-4 w-4" />
              New Order
            </button>
          )}
        </div>
      </header>

      {/* Filters */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="space-y-4">
          {/* Search */}
          <div>
            <label htmlFor="search" className="sr-only">
              Search orders
            </label>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                id="search"
                placeholder="Search by order ID, opportunity ID, or customer..."
                value={search}
                onChange={handleSearchChange}
                className="w-full rounded-lg border border-slate-300 pl-10 pr-3 py-2 text-sm focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500"
              />
            </div>
          </div>

          {/* Filters Row */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            {/* Status Filter */}
            <div>
              <label htmlFor="status-filter" className="block text-sm font-medium text-slate-700 mb-1">
                Status
              </label>
              <select
                id="status-filter"
                value={filters.status ?? ''}
                onChange={(e) => handleFilterChange('status', e.target.value || undefined)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500"
              >
                <option value="">All Statuses</option>
                {ORDER_STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {status.charAt(0).toUpperCase() + status.slice(1)}
                  </option>
                ))}
              </select>
            </div>

            {/* From Date */}
            <div>
              <label htmlFor="from-date" className="block text-sm font-medium text-slate-700 mb-1">
                From Date
              </label>
              <input
                type="date"
                id="from-date"
                value={filters.from ?? ''}
                onChange={(e) => handleFilterChange('from', e.target.value || undefined)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500"
              />
            </div>

            {/* To Date */}
            <div>
              <label htmlFor="to-date" className="block text-sm font-medium text-slate-700 mb-1">
                To Date
              </label>
              <input
                type="date"
                id="to-date"
                value={filters.to ?? ''}
                onChange={(e) => handleFilterChange('to', e.target.value || undefined)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500"
              />
            </div>

            {/* Items Per Page */}
            <div>
              <label htmlFor="per-page" className="block text-sm font-medium text-slate-700 mb-1">
                Per Page
              </label>
              <select
                id="per-page"
                value={filters.perPage ?? 20}
                onChange={(e) => handleFilterChange('perPage', Number(e.target.value))}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500"
              >
                <option value={10}>10</option>
                <option value={20}>20</option>
                <option value={50}>50</option>
                <option value={100}>100</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      {/* New Order Form Modal */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 p-4">
          <div className="w-full max-w-4xl max-h-[90vh] overflow-y-auto">
            <OrderForm onSubmit={handleCreateOrder} onCancel={() => setShowForm(false)} />
          </div>
        </div>
      )}

      {/* Orders Table */}
      <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
        {isLoading && (
          <div className="py-12 text-center text-sm text-slate-500">Loading orders...</div>
        )}

        {error && (
          <div className="py-12 text-center">
            <p className="text-sm font-medium text-red-600">Error loading orders</p>
            <p className="mt-1 text-xs text-slate-500">{error.message}</p>
          </div>
        )}

        {!isLoading && !error && orders.length === 0 && (
          <div className="py-12 text-center">
            <p className="text-sm text-slate-500">No orders found.</p>
            {(Object.keys(filters).filter((k) => k !== 'page' && k !== 'perPage').length > 0 ||
              search.trim()) && (
              <button
                type="button"
                onClick={() => {
                  setFilters({ page: 1, perPage: 20 });
                  setSearch('');
                }}
                className="mt-2 text-sm text-brand-600 hover:text-brand-700"
              >
                Clear filters
              </button>
            )}
          </div>
        )}

        {!isLoading && !error && orders.length > 0 && (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-sm" data-testid="orders-table">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50">
                    <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-600">
                      Order #
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-600">
                      Opportunity #
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-600">
                      Customer
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-600">
                      Order Date
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-600">
                      Status
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-600">
                      Total
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {orders.map((order) => (
                    <OrderRow key={order.id} order={order} />
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="border-t border-slate-200 px-4 py-3">
                <div className="flex items-center justify-between">
                  <div className="text-sm text-slate-600">
                    Showing {(filters.page ?? 1) * (filters.perPage ?? 20) - (filters.perPage ?? 20) + 1} to{' '}
                    {Math.min((filters.page ?? 1) * (filters.perPage ?? 20), total)} of {total} orders
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handlePageChange((filters.page ?? 1) - 1)}
                      disabled={filters.page === 1}
                      className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      Previous
                    </button>
                    <span className="text-sm text-slate-600">
                      Page {filters.page ?? 1} of {totalPages}
                    </span>
                    <button
                      type="button"
                      onClick={() => handlePageChange((filters.page ?? 1) + 1)}
                      disabled={(filters.page ?? 1) >= totalPages}
                      className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      Next
                    </button>
                  </div>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </section>
  );
};

export default OrdersPage;
