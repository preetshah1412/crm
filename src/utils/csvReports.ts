import type {
  RevenueReport,
  PipelineReport,
  ProductPerformanceReport,
  LeadFunnelReport,
  UserActivityReport,
  CallsSummaryReport,
} from '@/types/report';
import { downloadCsv } from './csv';

const formatDuration = (seconds: number): string => {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;
  if (hours > 0) {
    return `${hours}h ${minutes}m ${secs}s`;
  }
  return `${minutes}m ${secs}s`;
};

export const exportRevenueReport = (report: RevenueReport, filename?: string) => {
  const rows = report.data.map((item) => ({
    Month: new Date(item.month).toLocaleDateString('en-IN', { year: 'numeric', month: 'long' }),
    'Order Count': item.order_count,
    Revenue: item.revenue,
    'Avg Order Value': item.avg_order_value,
    'Opportunities Converted': item.opportunities_converted,
  }));

  const headers = ['Month', 'Order Count', 'Revenue', 'Avg Order Value', 'Opportunities Converted'];
  const csvFilename = filename ?? `revenue-report-${new Date().toISOString().slice(0, 10)}.csv`;
  downloadCsv(csvFilename, rows, headers);
};

export const exportPipelineReport = (report: PipelineReport, filename?: string) => {
  const rows = report.data.map((item) => ({
    Stage: item.stage,
    'Deal Count': item.deal_count,
    'Total Amount': item.total_amount,
    'Avg Deal Value': item.avg_deal_value,
    'Earliest Close': item.earliest_close ? new Date(item.earliest_close).toLocaleDateString('en-IN') : '',
    'Latest Close': item.latest_close ? new Date(item.latest_close).toLocaleDateString('en-IN') : '',
  }));

  const headers = ['Stage', 'Deal Count', 'Total Amount', 'Avg Deal Value', 'Earliest Close', 'Latest Close'];
  const csvFilename = filename ?? `pipeline-report-${new Date().toISOString().slice(0, 10)}.csv`;
  downloadCsv(csvFilename, rows, headers);
};

export const exportProductPerformanceReport = (report: ProductPerformanceReport, filename?: string) => {
  const rows = report.data.map((item) => ({
    SKU: item.sku,
    'Product Name': item.name,
    'Unit Price': item.unit_price,
    'Opportunity Count': item.opportunity_count,
    'Order Count': item.order_count,
    'Total Quantity Sold': item.total_quantity_sold,
    'Total Revenue': item.total_revenue,
    'Avg Selling Price': item.avg_selling_price,
    'Revenue per Opportunity': item.revenue_per_opportunity,
  }));

  const headers = [
    'SKU',
    'Product Name',
    'Unit Price',
    'Opportunity Count',
    'Order Count',
    'Total Quantity Sold',
    'Total Revenue',
    'Avg Selling Price',
    'Revenue per Opportunity',
  ];
  const csvFilename = filename ?? `product-performance-report-${new Date().toISOString().slice(0, 10)}.csv`;
  downloadCsv(csvFilename, rows, headers);
};

export const exportLeadFunnelReport = (report: LeadFunnelReport, filename?: string) => {
  const rows = report.data.map((item) => ({
    Status: item.status,
    'Lead Count': item.lead_count,
    'Opportunities Created': item.opportunities_created,
    'Orders Created': item.orders_created,
    'Conversion to Opportunity %': item.conversion_to_opportunity_pct,
    'Conversion to Order %': item.conversion_to_order_pct,
    'Opportunity to Order %': item.opportunity_to_order_pct,
  }));

  const headers = [
    'Status',
    'Lead Count',
    'Opportunities Created',
    'Orders Created',
    'Conversion to Opportunity %',
    'Conversion to Order %',
    'Opportunity to Order %',
  ];
  const csvFilename = filename ?? `lead-funnel-report-${new Date().toISOString().slice(0, 10)}.csv`;
  downloadCsv(csvFilename, rows, headers);
};

export const exportUserActivityReport = (report: UserActivityReport, filename?: string) => {
  const rows = report.data.map((item) => ({
    Name: item.name ?? 'Unknown',
    Email: item.email,
    'Leads Assigned': item.leads_assigned,
    'Opportunities Assigned': item.opportunities_assigned,
    'Orders Created': item.orders_created,
    'Total Revenue': item.total_revenue,
    'Calls Made': item.calls_made,
    'Total Call Duration': formatDuration(item.total_call_duration_seconds),
    'Avg Call Duration': formatDuration(item.avg_call_duration_seconds),
    'Meetings Count': item.meetings_count,
  }));

  const headers = [
    'Name',
    'Email',
    'Leads Assigned',
    'Opportunities Assigned',
    'Orders Created',
    'Total Revenue',
    'Calls Made',
    'Total Call Duration',
    'Avg Call Duration',
    'Meetings Count',
  ];
  const csvFilename = filename ?? `user-activity-report-${new Date().toISOString().slice(0, 10)}.csv`;
  downloadCsv(csvFilename, rows, headers);
};

export const exportCallsSummaryReport = (report: CallsSummaryReport, filename?: string) => {
  const rows = report.data.map((item) => ({
    Name: item.user_name ?? 'Unknown',
    Email: item.user_email,
    'Total Calls': item.total_calls,
    'Calls Count': item.calls_count,
    'Meetings Count': item.meetings_count,
    'Inbound Count': item.inbound_count,
    'Outbound Count': item.outbound_count,
    'Total Duration': formatDuration(item.total_duration_seconds),
    'Avg Duration': formatDuration(item.avg_duration_seconds),
    'Recordings Count': item.recordings_count,
  }));

  const headers = [
    'Name',
    'Email',
    'Total Calls',
    'Calls Count',
    'Meetings Count',
    'Inbound Count',
    'Outbound Count',
    'Total Duration',
    'Avg Duration',
    'Recordings Count',
  ];
  const csvFilename = filename ?? `calls-summary-report-${new Date().toISOString().slice(0, 10)}.csv`;
  downloadCsv(csvFilename, rows, headers);
};

