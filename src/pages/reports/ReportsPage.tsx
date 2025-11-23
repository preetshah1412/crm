import { useState } from 'react';
import { format } from 'date-fns';

import {
  useRevenueReport,
  usePipelineReport,
  useProductPerformanceReport,
  useLeadFunnelReport,
  useUserActivityReport,
  useCallsSummaryReport,
} from '@/hooks/useReports';
import type { DateRange, ReportFilters } from '@/types/report';
import ReportCard from '@/components/reports/ReportCard';
import DateRangePicker from '@/components/reports/DateRangePicker';
import RevenueChart from '@/components/reports/RevenueChart';
import PipelineChart from '@/components/reports/PipelineChart';
import ProductPerformanceChart from '@/components/reports/ProductPerformanceChart';
import LeadFunnelChart from '@/components/reports/LeadFunnelChart';
import UserActivityChart from '@/components/reports/UserActivityChart';
import CallsSummaryChart from '@/components/reports/CallsSummaryChart';
import {
  exportRevenueReport,
  exportPipelineReport,
  exportProductPerformanceReport,
  exportLeadFunnelReport,
  exportUserActivityReport,
  exportCallsSummaryReport,
} from '@/utils/csvReports';
import { toast } from '@/utils/toast';

const currencyFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
});

const ReportsPage = () => {
  const [dateRange, setDateRange] = useState<DateRange | null>(null);

  const filters: ReportFilters = dateRange
    ? {
        from: dateRange.from ? `${dateRange.from}T00:00:00Z` : undefined,
        to: dateRange.to ? `${dateRange.to}T23:59:59Z` : undefined,
      }
    : {};

  const revenueReport = useRevenueReport(filters);
  const pipelineReport = usePipelineReport();
  const productPerformanceReport = useProductPerformanceReport(filters);
  const leadFunnelReport = useLeadFunnelReport(filters);
  const userActivityReport = useUserActivityReport(filters);
  const callsSummaryReport = useCallsSummaryReport(filters);

  const handleExportRevenue = () => {
    if (revenueReport.data) {
      exportRevenueReport(revenueReport.data);
      toast.success({ title: 'Revenue report exported' });
    }
  };

  const handleExportPipeline = () => {
    if (pipelineReport.data) {
      exportPipelineReport(pipelineReport.data);
      toast.success({ title: 'Pipeline report exported' });
    }
  };

  const handleExportProductPerformance = () => {
    if (productPerformanceReport.data) {
      exportProductPerformanceReport(productPerformanceReport.data);
      toast.success({ title: 'Product performance report exported' });
    }
  };

  const handleExportLeadFunnel = () => {
    if (leadFunnelReport.data) {
      exportLeadFunnelReport(leadFunnelReport.data);
      toast.success({ title: 'Lead funnel report exported' });
    }
  };

  const handleExportUserActivity = () => {
    if (userActivityReport.data) {
      exportUserActivityReport(userActivityReport.data);
      toast.success({ title: 'User activity report exported' });
    }
  };

  const handleExportCallsSummary = () => {
    if (callsSummaryReport.data) {
      exportCallsSummaryReport(callsSummaryReport.data);
      toast.success({ title: 'Calls summary report exported' });
    }
  };

  return (
    <section className="space-y-6">
      <header>
        <h1 className="text-2xl font-semibold text-slate-900">Reports</h1>
        <p className="text-sm text-slate-500">
          Comprehensive analytics and performance reports with CSV exports.
        </p>
      </header>

      {/* Global Date Range Filter */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <DateRangePicker value={dateRange} onChange={setDateRange} />
      </div>

      {/* Revenue Report */}
      <ReportCard
        id="revenue"
        title="Revenue Report"
        description="Monthly revenue trends and order statistics"
        onExport={handleExportRevenue}
      >
        {revenueReport.isLoading && (
          <div className="py-12 text-center text-sm text-slate-500">Loading revenue data...</div>
        )}
        {revenueReport.error && (
          <div className="py-12 text-center">
            <p className="text-sm font-medium text-red-600">Error loading revenue data</p>
            <p className="mt-1 text-xs text-slate-500">{revenueReport.error.message}</p>
          </div>
        )}
        {revenueReport.data && (
          <>
            <div className="mb-4 grid grid-cols-3 gap-4">
              <div className="rounded-lg bg-slate-50 p-4">
                <p className="text-sm text-slate-500">Total Revenue</p>
                <p className="mt-1 text-xl font-bold text-slate-900">
                  {currencyFormatter.format(revenueReport.data.total_revenue)}
                </p>
              </div>
              <div className="rounded-lg bg-slate-50 p-4">
                <p className="text-sm text-slate-500">Total Orders</p>
                <p className="mt-1 text-xl font-bold text-slate-900">{revenueReport.data.total_orders}</p>
              </div>
              <div className="rounded-lg bg-slate-50 p-4">
                <p className="text-sm text-slate-500">Avg Order Value</p>
                <p className="mt-1 text-xl font-bold text-slate-900">
                  {currencyFormatter.format(revenueReport.data.avg_order_value)}
                </p>
              </div>
            </div>
            <RevenueChart data={revenueReport.data.data} />
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-200">
                    <th className="px-3 py-2 text-left text-xs font-semibold uppercase text-slate-600">
                      Month
                    </th>
                    <th className="px-3 py-2 text-right text-xs font-semibold uppercase text-slate-600">
                      Orders
                    </th>
                    <th className="px-3 py-2 text-right text-xs font-semibold uppercase text-slate-600">
                      Revenue
                    </th>
                    <th className="px-3 py-2 text-right text-xs font-semibold uppercase text-slate-600">
                      Avg Order Value
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {revenueReport.data.data.map((item) => (
                    <tr key={item.month} className="border-t border-slate-100">
                      <td className="px-3 py-2">{format(new Date(item.month), 'MMM yyyy')}</td>
                      <td className="px-3 py-2 text-right">{item.order_count}</td>
                      <td className="px-3 py-2 text-right font-semibold">
                        {currencyFormatter.format(item.revenue)}
                      </td>
                      <td className="px-3 py-2 text-right">
                        {currencyFormatter.format(item.avg_order_value)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </ReportCard>

      {/* Pipeline Report */}
      <ReportCard
        id="pipeline"
        title="Pipeline Report"
        description="Opportunity breakdown by stage"
        onExport={handleExportPipeline}
      >
        {pipelineReport.isLoading && (
          <div className="py-12 text-center text-sm text-slate-500">Loading pipeline data...</div>
        )}
        {pipelineReport.error && (
          <div className="py-12 text-center">
            <p className="text-sm font-medium text-red-600">Error loading pipeline data</p>
            <p className="mt-1 text-xs text-slate-500">{pipelineReport.error.message}</p>
          </div>
        )}
        {pipelineReport.data && (
          <>
            <div className="mb-4 grid grid-cols-2 gap-4">
              <div className="rounded-lg bg-slate-50 p-4">
                <p className="text-sm text-slate-500">Total Deals</p>
                <p className="mt-1 text-xl font-bold text-slate-900">
                  {pipelineReport.data.total_deals}
                </p>
              </div>
              <div className="rounded-lg bg-slate-50 p-4">
                <p className="text-sm text-slate-500">Total Pipeline Value</p>
                <p className="mt-1 text-xl font-bold text-slate-900">
                  {currencyFormatter.format(pipelineReport.data.total_pipeline_value)}
                </p>
              </div>
            </div>
            <PipelineChart data={pipelineReport.data.data} />
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-200">
                    <th className="px-3 py-2 text-left text-xs font-semibold uppercase text-slate-600">
                      Stage
                    </th>
                    <th className="px-3 py-2 text-right text-xs font-semibold uppercase text-slate-600">
                      Deal Count
                    </th>
                    <th className="px-3 py-2 text-right text-xs font-semibold uppercase text-slate-600">
                      Total Value
                    </th>
                    <th className="px-3 py-2 text-right text-xs font-semibold uppercase text-slate-600">
                      Avg Deal Value
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {pipelineReport.data.data.map((item) => (
                    <tr key={item.stage} className="border-t border-slate-100">
                      <td className="px-3 py-2 font-medium">{item.stage}</td>
                      <td className="px-3 py-2 text-right">{item.deal_count}</td>
                      <td className="px-3 py-2 text-right font-semibold">
                        {currencyFormatter.format(item.total_amount)}
                      </td>
                      <td className="px-3 py-2 text-right">
                        {currencyFormatter.format(item.avg_deal_value)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </ReportCard>

      {/* Product Performance Report */}
      <ReportCard
        id="products"
        title="Product Performance"
        description="Top performing products by revenue and quantity"
        onExport={handleExportProductPerformance}
      >
        {productPerformanceReport.isLoading && (
          <div className="py-12 text-center text-sm text-slate-500">Loading product data...</div>
        )}
        {productPerformanceReport.error && (
          <div className="py-12 text-center">
            <p className="text-sm font-medium text-red-600">Error loading product data</p>
            <p className="mt-1 text-xs text-slate-500">{productPerformanceReport.error.message}</p>
          </div>
        )}
        {productPerformanceReport.data && (
          <>
            <div className="mb-4 grid grid-cols-2 gap-4">
              <div className="rounded-lg bg-slate-50 p-4">
                <p className="text-sm text-slate-500">Total Products</p>
                <p className="mt-1 text-xl font-bold text-slate-900">
                  {productPerformanceReport.data.total_products}
                </p>
              </div>
              <div className="rounded-lg bg-slate-50 p-4">
                <p className="text-sm text-slate-500">Total Revenue</p>
                <p className="mt-1 text-xl font-bold text-slate-900">
                  {currencyFormatter.format(productPerformanceReport.data.total_revenue)}
                </p>
              </div>
            </div>
            <ProductPerformanceChart data={productPerformanceReport.data.data} />
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-200">
                    <th className="px-3 py-2 text-left text-xs font-semibold uppercase text-slate-600">
                      Product
                    </th>
                    <th className="px-3 py-2 text-right text-xs font-semibold uppercase text-slate-600">
                      Revenue
                    </th>
                    <th className="px-3 py-2 text-right text-xs font-semibold uppercase text-slate-600">
                      Quantity Sold
                    </th>
                    <th className="px-3 py-2 text-right text-xs font-semibold uppercase text-slate-600">
                      Opportunities
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {productPerformanceReport.data.data.slice(0, 10).map((item) => (
                    <tr key={item.id} className="border-t border-slate-100">
                      <td className="px-3 py-2">
                        <div>
                          <p className="font-medium">{item.name}</p>
                          <p className="text-xs text-slate-500">{item.sku}</p>
                        </div>
                      </td>
                      <td className="px-3 py-2 text-right font-semibold">
                        {currencyFormatter.format(item.total_revenue)}
                      </td>
                      <td className="px-3 py-2 text-right">{item.total_quantity_sold}</td>
                      <td className="px-3 py-2 text-right">{item.opportunity_count}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </ReportCard>

      {/* Lead Funnel Report */}
      <ReportCard
        id="funnel"
        title="Lead Funnel"
        description="Conversion rates by lead status"
        onExport={handleExportLeadFunnel}
      >
        {leadFunnelReport.isLoading && (
          <div className="py-12 text-center text-sm text-slate-500">Loading funnel data...</div>
        )}
        {leadFunnelReport.error && (
          <div className="py-12 text-center">
            <p className="text-sm font-medium text-red-600">Error loading funnel data</p>
            <p className="mt-1 text-xs text-slate-500">{leadFunnelReport.error.message}</p>
          </div>
        )}
        {leadFunnelReport.data && (
          <>
            <div className="mb-4 grid grid-cols-4 gap-4">
              <div className="rounded-lg bg-slate-50 p-4">
                <p className="text-sm text-slate-500">Total Leads</p>
                <p className="mt-1 text-xl font-bold text-slate-900">
                  {leadFunnelReport.data.total_leads}
                </p>
              </div>
              <div className="rounded-lg bg-slate-50 p-4">
                <p className="text-sm text-slate-500">Opportunities</p>
                <p className="mt-1 text-xl font-bold text-slate-900">
                  {leadFunnelReport.data.total_opportunities}
                </p>
              </div>
              <div className="rounded-lg bg-slate-50 p-4">
                <p className="text-sm text-slate-500">Orders</p>
                <p className="mt-1 text-xl font-bold text-slate-900">
                  {leadFunnelReport.data.total_orders}
                </p>
              </div>
              <div className="rounded-lg bg-slate-50 p-4">
                <p className="text-sm text-slate-500">Overall Conversion</p>
                <p className="mt-1 text-xl font-bold text-slate-900">
                  {leadFunnelReport.data.overall_conversion_pct.toFixed(1)}%
                </p>
              </div>
            </div>
            <LeadFunnelChart data={leadFunnelReport.data.data} />
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-200">
                    <th className="px-3 py-2 text-left text-xs font-semibold uppercase text-slate-600">
                      Status
                    </th>
                    <th className="px-3 py-2 text-right text-xs font-semibold uppercase text-slate-600">
                      Leads
                    </th>
                    <th className="px-3 py-2 text-right text-xs font-semibold uppercase text-slate-600">
                      Opportunities
                    </th>
                    <th className="px-3 py-2 text-right text-xs font-semibold uppercase text-slate-600">
                      Orders
                    </th>
                    <th className="px-3 py-2 text-right text-xs font-semibold uppercase text-slate-600">
                      Conversion %
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {leadFunnelReport.data.data.map((item) => (
                    <tr key={item.status} className="border-t border-slate-100">
                      <td className="px-3 py-2 font-medium capitalize">{item.status}</td>
                      <td className="px-3 py-2 text-right">{item.lead_count}</td>
                      <td className="px-3 py-2 text-right">{item.opportunities_created}</td>
                      <td className="px-3 py-2 text-right">{item.orders_created}</td>
                      <td className="px-3 py-2 text-right">
                        {item.conversion_to_order_pct.toFixed(1)}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </ReportCard>

      {/* User Activity Report */}
      <ReportCard
        id="users"
        title="User Activity"
        description="Sales rep performance metrics"
        onExport={handleExportUserActivity}
      >
        {userActivityReport.isLoading && (
          <div className="py-12 text-center text-sm text-slate-500">Loading user data...</div>
        )}
        {userActivityReport.error && (
          <div className="py-12 text-center">
            <p className="text-sm font-medium text-red-600">Error loading user data</p>
            <p className="mt-1 text-xs text-slate-500">{userActivityReport.error.message}</p>
          </div>
        )}
        {userActivityReport.data && (
          <>
            <div className="mb-4 grid grid-cols-3 gap-4">
              <div className="rounded-lg bg-slate-50 p-4">
                <p className="text-sm text-slate-500">Active Users</p>
                <p className="mt-1 text-xl font-bold text-slate-900">
                  {userActivityReport.data.total_users}
                </p>
              </div>
              <div className="rounded-lg bg-slate-50 p-4">
                <p className="text-sm text-slate-500">Total Revenue</p>
                <p className="mt-1 text-xl font-bold text-slate-900">
                  {currencyFormatter.format(userActivityReport.data.total_revenue)}
                </p>
              </div>
              <div className="rounded-lg bg-slate-50 p-4">
                <p className="text-sm text-slate-500">Total Calls</p>
                <p className="mt-1 text-xl font-bold text-slate-900">
                  {userActivityReport.data.total_calls}
                </p>
              </div>
            </div>
            <UserActivityChart data={userActivityReport.data.data} />
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-200">
                    <th className="px-3 py-2 text-left text-xs font-semibold uppercase text-slate-600">
                      User
                    </th>
                    <th className="px-3 py-2 text-right text-xs font-semibold uppercase text-slate-600">
                      Revenue
                    </th>
                    <th className="px-3 py-2 text-right text-xs font-semibold uppercase text-slate-600">
                      Calls
                    </th>
                    <th className="px-3 py-2 text-right text-xs font-semibold uppercase text-slate-600">
                      Orders
                    </th>
                    <th className="px-3 py-2 text-right text-xs font-semibold uppercase text-slate-600">
                      Leads
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {userActivityReport.data.data.map((item) => (
                    <tr key={item.id} className="border-t border-slate-100">
                      <td className="px-3 py-2">
                        <div>
                          <p className="font-medium">{item.name ?? 'Unknown'}</p>
                          <p className="text-xs text-slate-500">{item.email}</p>
                        </div>
                      </td>
                      <td className="px-3 py-2 text-right font-semibold">
                        {currencyFormatter.format(item.total_revenue)}
                      </td>
                      <td className="px-3 py-2 text-right">{item.calls_made}</td>
                      <td className="px-3 py-2 text-right">{item.orders_created}</td>
                      <td className="px-3 py-2 text-right">{item.leads_assigned}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </ReportCard>

      {/* Calls Summary Report */}
      <ReportCard
        id="calls"
        title="Calls Summary"
        description="Call and meeting activity by user"
        onExport={handleExportCallsSummary}
      >
        {callsSummaryReport.isLoading && (
          <div className="py-12 text-center text-sm text-slate-500">Loading calls data...</div>
        )}
        {callsSummaryReport.error && (
          <div className="py-12 text-center">
            <p className="text-sm font-medium text-red-600">Error loading calls data</p>
            <p className="mt-1 text-xs text-slate-500">{callsSummaryReport.error.message}</p>
          </div>
        )}
        {callsSummaryReport.data && (
          <>
            <div className="mb-4 grid grid-cols-3 gap-4">
              <div className="rounded-lg bg-slate-50 p-4">
                <p className="text-sm text-slate-500">Total Calls</p>
                <p className="mt-1 text-xl font-bold text-slate-900">
                  {callsSummaryReport.data.total_calls}
                </p>
              </div>
              <div className="rounded-lg bg-slate-50 p-4">
                <p className="text-sm text-slate-500">Total Meetings</p>
                <p className="mt-1 text-xl font-bold text-slate-900">
                  {callsSummaryReport.data.total_meetings}
                </p>
              </div>
              <div className="rounded-lg bg-slate-50 p-4">
                <p className="text-sm text-slate-500">Total Duration</p>
                <p className="mt-1 text-xl font-bold text-slate-900">
                  {Math.floor(callsSummaryReport.data.total_duration_seconds / 3600)}h{' '}
                  {Math.floor((callsSummaryReport.data.total_duration_seconds % 3600) / 60)}m
                </p>
              </div>
            </div>
            <CallsSummaryChart data={callsSummaryReport.data.data} />
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-200">
                    <th className="px-3 py-2 text-left text-xs font-semibold uppercase text-slate-600">
                      User
                    </th>
                    <th className="px-3 py-2 text-right text-xs font-semibold uppercase text-slate-600">
                      Total Calls
                    </th>
                    <th className="px-3 py-2 text-right text-xs font-semibold uppercase text-slate-600">
                      Calls
                    </th>
                    <th className="px-3 py-2 text-right text-xs font-semibold uppercase text-slate-600">
                      Meetings
                    </th>
                    <th className="px-3 py-2 text-right text-xs font-semibold uppercase text-slate-600">
                      Avg Duration
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {callsSummaryReport.data.data.map((item) => (
                    <tr key={item.user_id} className="border-t border-slate-100">
                      <td className="px-3 py-2">
                        <div>
                          <p className="font-medium">{item.user_name ?? 'Unknown'}</p>
                          <p className="text-xs text-slate-500">{item.user_email}</p>
                        </div>
                      </td>
                      <td className="px-3 py-2 text-right">{item.total_calls}</td>
                      <td className="px-3 py-2 text-right">{item.calls_count}</td>
                      <td className="px-3 py-2 text-right">{item.meetings_count}</td>
                      <td className="px-3 py-2 text-right">
                        {Math.floor(item.avg_duration_seconds / 60)}:
                        {(item.avg_duration_seconds % 60).toString().padStart(2, '0')}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </ReportCard>
    </section>
  );
};

export default ReportsPage;
