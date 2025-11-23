import { useMemo } from 'react';
import { ArrowDownToLine, Download } from 'lucide-react';

import { useDashboardMetrics } from '@/hooks/useDashboardMetrics';
import KPICard from '@/components/dashboard/KPICard';
import ChartPipeline from '@/components/dashboard/ChartPipeline';
import ChartRevenue from '@/components/dashboard/ChartRevenue';
import TopProducts from '@/components/dashboard/TopProducts';
import { downloadCsv } from '@/utils/csv';

const currencyFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
});

const DashboardPage = () => {
  const { data, isLoading, error, refetch } = useDashboardMetrics();

  const latestRevenue = useMemo(() => {
    if (!data?.monthlyRevenue.length) return 0;
    return data.monthlyRevenue[data.monthlyRevenue.length - 1]?.revenue ?? 0;
  }, [data?.monthlyRevenue]);

  const totalPipelineValue = useMemo(() => {
    if (!data?.pipeline.length) return 0;
    return data.pipeline.reduce((sum, stage) => sum + stage.total_amount, 0);
  }, [data?.pipeline]);

  const csvExport = () => {
    if (!data) return;
    downloadCsv(
      `tile-crm-revenue-${new Date().toISOString().slice(0, 10)}.csv`,
      data.monthlyRevenue.map((row) => ({ month: row.month, revenue: row.revenue })),
      ['month', 'revenue']
    );
  };

  if (isLoading) {
    return (
      <section className="space-y-4" data-testid="dashboard-loading">
        <header>
          <h1 className="text-2xl font-semibold text-slate-900">Dashboard</h1>
          <p className="text-sm text-slate-500">Loading growth insights…</p>
        </header>
        <div className="grid gap-4 md:grid-cols-3">
          {Array.from({ length: 3 }).map((_, index) => (
            <div key={index} className="h-28 animate-pulse rounded-2xl bg-slate-100" />
          ))}
        </div>
        <div className="h-72 animate-pulse rounded-2xl bg-slate-100" />
      </section>
    );
  }

  if (error || !data) {
    const isMigrationError = error?.message?.includes('Database tables not found') || 
                             error?.message?.includes('does not exist');
    
    return (
      <section className="space-y-4" data-testid="dashboard-error">
        <header>
          <h1 className="text-2xl font-semibold text-slate-900">Dashboard</h1>
        </header>
        <div className="rounded-2xl border border-red-200 bg-red-50 p-6">
          <p className="text-sm font-semibold text-red-800">Unable to load dashboard data.</p>
          {isMigrationError ? (
            <div className="mt-3 space-y-2">
              <p className="text-sm text-red-700">
                Database migrations have not been applied yet. Please apply migrations first.
              </p>
              <div className="rounded-lg bg-red-100 p-3 text-xs text-red-800">
                <p className="font-semibold mb-1">Quick Fix:</p>
                <ol className="list-decimal list-inside space-y-1">
                  <li>Go to Supabase Dashboard SQL Editor</li>
                  <li>Apply <code className="bg-red-200 px-1 rounded">MIGRATIONS_COMBINED.sql</code></li>
                  <li>Refresh this page</li>
                </ol>
              </div>
            </div>
          ) : (
            <p className="mt-2 text-sm text-red-700">{error?.message || 'Unknown error occurred'}</p>
          )}
          <button
            type="button"
            onClick={() => void refetch()}
            className="mt-4 rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700"
          >
            Retry
          </button>
        </div>
      </section>
    );
  }

  return (
    <section className="space-y-6" data-testid="dashboard-page">
      <header className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wide text-brand-600">Tile CRM</p>
          <h1 className="text-3xl font-bold text-slate-900">Revenue & Pipeline Overview</h1>
          <p className="text-sm text-slate-500">
            Monitor KPIs, pipeline health, and upcoming activities across the team.
          </p>
        </div>
        <button
          type="button"
          onClick={csvExport}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50"
        >
          <Download className="h-4 w-4" /> Export Revenue CSV
        </button>
      </header>

      <div className="grid gap-4 md:grid-cols-3">
        <KPICard
          title="Monthly Revenue"
          value={currencyFormatter.format(latestRevenue)}
          description="Latest closed month"
          icon={<ArrowDownToLine className="h-6 w-6" />}
        />
        <KPICard
          title="Pipeline Value"
          value={currencyFormatter.format(totalPipelineValue)}
          description="Sum of all open opportunities"
        />
        <KPICard
          title="Top Product"
          value={data.topProducts[0]?.name ?? 'N/A'}
          description={currencyFormatter.format(data.topProducts[0]?.revenue ?? 0)}
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <ChartPipeline data={data.pipeline} />
        <ChartRevenue data={data.monthlyRevenue} />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <TopProducts data={data.topProducts} />
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <header className="mb-4">
            <h3 className="text-lg font-semibold text-slate-900">Recent Leads</h3>
            <p className="text-sm text-slate-500">Latest 5 leads added to the CRM.</p>
          </header>
          <ul className="space-y-3" data-testid="recent-leads">
            {data.recentLeads.map((lead) => (
              <li key={lead.id} className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-semibold text-slate-900">{lead.name}</p>
                  <p className="text-xs text-slate-500">
                    {lead.city ?? 'City TBD'} • {lead.status.toUpperCase()}
                  </p>
                </div>
                <span className="rounded-full bg-slate-100 px-2 py-1 text-xs font-semibold text-slate-600">
                  {lead.status}
                </span>
              </li>
            ))}
            {data.recentLeads.length === 0 && (
              <li className="rounded-xl border border-dashed border-slate-200 px-3 py-4 text-center text-sm text-slate-500">
                No leads yet.
              </li>
            )}
          </ul>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <header className="mb-4">
          <h3 className="text-lg font-semibold text-slate-900">Upcoming Calls</h3>
          <p className="text-sm text-slate-500">Next 5 scheduled calls.</p>
        </header>
        <div className="overflow-x-auto">
          <table className="w-full text-sm" data-testid="upcoming-calls">
            <thead>
              <tr className="text-left text-xs uppercase tracking-wide text-slate-500">
                <th className="py-2">Contact</th>
                <th className="py-2">Date</th>
                <th className="py-2">Owner</th>
              </tr>
            </thead>
            <tbody>
              {data.upcomingCalls.map((call) => (
                <tr key={call.id} className="border-t border-slate-100">
                  <td className="py-3 font-medium text-slate-900">{call.contact}</td>
                  <td className="py-3 text-slate-600">{new Date(call.datetime).toLocaleString()}</td>
                  <td className="py-3 text-slate-600">{call.owner ?? 'Unassigned'}</td>
                </tr>
              ))}
              {data.upcomingCalls.length === 0 && (
                <tr>
                  <td className="py-4 text-center text-slate-500" colSpan={3}>
                    No calls scheduled.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
};

export default DashboardPage;
