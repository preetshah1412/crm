import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Search, Download, Phone, Video } from 'lucide-react';

import { useCalls } from '@/hooks/useCalls';
import type { CallFilters, CallType, CallDirection } from '@/types/call';
import CallRow from '@/components/calls/CallRow';
import CallForm, { type CallFormData } from '@/components/calls/CallForm';
import { exportCallsToCsv } from '@/utils/csvCalls';
import { toast } from '@/utils/toast';
import { useAuth } from '@/utils/auth';

const CallsPage = () => {
  const navigate = useNavigate();
  const { role } = useAuth();
  const isAdmin = role === 'admin';

  const [filters, setFilters] = useState<CallFilters>({
    page: 1,
    perPage: 20,
  });
  const [search, setSearch] = useState('');
  const [showForm, setShowForm] = useState(false);

  // Combine search with filters
  const queryFilters: CallFilters = {
    ...filters,
    ...(search.trim() ? { search: search.trim() } : {}),
  };

  const { calls, total, isLoading, error, createCall } = useCalls(queryFilters);

  const totalPages = useMemo(() => {
    const perPage = filters.perPage ?? 20;
    return Math.ceil(total / perPage);
  }, [total, filters.perPage]);

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearch(e.target.value);
    setFilters((prev) => ({ ...prev, page: 1 }));
  };

  const handleFilterChange = (key: keyof CallFilters, value: unknown) => {
    setFilters((prev) => {
      const updated = { ...prev };
      if (value === '' || value === undefined || value === null) {
        delete updated[key];
      } else {
        updated[key] = value as string | number;
      }
      updated.page = 1;
      return updated;
    });
  };

  const handlePageChange = (newPage: number) => {
    setFilters((prev) => ({ ...prev, page: newPage }));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCreateCall = async (data: CallFormData) => {
    try {
      const newCall = await createCall.mutateAsync({
        title: data.title,
        datetime: data.datetime,
        duration_seconds: data.duration_minutes * 60,
        type: data.type,
        direction: data.direction,
        lead_id: data.lead_id,
        opportunity_id: data.opportunity_id,
        notes: data.notes,
        recording_path: data.recording_path,
      });

      toast.success({
        title: 'Call created',
        description: `${data.title} has been logged.`,
      });

      setShowForm(false);
      navigate(`/calls/${newCall.id}`);
    } catch (err) {
      toast.error({
        title: 'Failed to create call',
        description: err instanceof Error ? err.message : 'An error occurred',
      });
    }
  };

  const handleExportCsv = () => {
    try {
      exportCallsToCsv(calls);
      toast.success({
        title: 'Export successful',
        description: 'Calls have been exported to CSV.',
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
          <h1 className="text-2xl font-semibold text-slate-900">Calls & Meetings</h1>
          <p className="text-sm text-slate-500">Log calls, track outcomes, and manage recordings.</p>
        </div>
        <div className="flex items-center gap-2">
          {calls.length > 0 && (
            <button
              type="button"
              onClick={handleExportCsv}
              className="flex items-center gap-2 rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              <Download className="h-4 w-4" />
              Export CSV
            </button>
          )}
          <button
            type="button"
            onClick={() => setShowForm(true)}
            className="flex items-center gap-2 rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700"
          >
            <Plus className="h-4 w-4" />
            New Call
          </button>
        </div>
      </header>

      {/* Filters */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="space-y-4">
          {/* Search */}
          <div>
            <label htmlFor="search" className="sr-only">
              Search calls
            </label>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                id="search"
                placeholder="Search by title or notes..."
                value={search}
                onChange={handleSearchChange}
                className="w-full rounded-lg border border-slate-300 pl-10 pr-3 py-2 text-sm focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500"
              />
            </div>
          </div>

          {/* Filters Row */}
          <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
            {/* Type Filter */}
            <div>
              <label htmlFor="type-filter" className="block text-sm font-medium text-slate-700 mb-1">
                Type
              </label>
              <select
                id="type-filter"
                value={filters.type ?? ''}
                onChange={(e) => handleFilterChange('type', e.target.value || undefined)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500"
              >
                <option value="">All Types</option>
                <option value="call">Call</option>
                <option value="meeting">Meeting</option>
              </select>
            </div>

            {/* Direction Filter */}
            <div>
              <label htmlFor="direction-filter" className="block text-sm font-medium text-slate-700 mb-1">
                Direction
              </label>
              <select
                id="direction-filter"
                value={filters.direction ?? ''}
                onChange={(e) => handleFilterChange('direction', e.target.value || undefined)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500"
              >
                <option value="">All Directions</option>
                <option value="inbound">Inbound</option>
                <option value="outbound">Outbound</option>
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
                value={filters.from ? filters.from.split('T')[0] : ''}
                onChange={(e) =>
                  handleFilterChange('from', e.target.value ? `${e.target.value}T00:00:00Z` : undefined)
                }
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
                value={filters.to ? filters.to.split('T')[0] : ''}
                onChange={(e) =>
                  handleFilterChange('to', e.target.value ? `${e.target.value}T23:59:59Z` : undefined)
                }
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

      {/* New Call Form Modal */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 p-4">
          <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <CallForm onSubmit={handleCreateCall} onCancel={() => setShowForm(false)} />
          </div>
        </div>
      )}

      {/* Calls Table */}
      <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
        {isLoading && (
          <div className="py-12 text-center text-sm text-slate-500">Loading calls...</div>
        )}

        {error && (
          <div className="py-12 text-center">
            <p className="text-sm font-medium text-red-600">Error loading calls</p>
            <p className="mt-1 text-xs text-slate-500">{error.message}</p>
          </div>
        )}

        {!isLoading && !error && calls.length === 0 && (
          <div className="py-12 text-center">
            <p className="text-sm text-slate-500">No calls found.</p>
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

        {!isLoading && !error && calls.length > 0 && (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-sm" data-testid="calls-table">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50">
                    <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-600">
                      Date & Time
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-600">
                      Title
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-600">
                      Lead / Opportunity
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-600">
                      User
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-600">
                      Type
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-600">
                      Direction
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-600">
                      Duration
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {calls.map((call) => (
                    <CallRow key={call.id} call={call} />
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
                    {Math.min((filters.page ?? 1) * (filters.perPage ?? 20), total)} of {total} calls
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

export default CallsPage;
