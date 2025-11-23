import { useQuery } from '@tanstack/react-query';
import type { PostgrestError } from '@supabase/supabase-js';

import { supabase } from '@/api/supabaseClient';
import type {
  RevenueReport,
  PipelineReport,
  ProductPerformanceReport,
  LeadFunnelReport,
  UserActivityReport,
  CallsSummaryReport,
  ReportFilters,
} from '@/types/report';

export const REVENUE_REPORT_QUERY_KEY = (filters: ReportFilters) => ['reports', 'revenue', filters];
export const PIPELINE_REPORT_QUERY_KEY = ['reports', 'pipeline'];
export const PRODUCT_PERFORMANCE_QUERY_KEY = (filters: ReportFilters) => [
  'reports',
  'product-performance',
  filters,
];
export const LEAD_FUNNEL_QUERY_KEY = (filters: ReportFilters) => ['reports', 'lead-funnel', filters];
export const USER_ACTIVITY_QUERY_KEY = (filters: ReportFilters) => ['reports', 'user-activity', filters];
export const CALLS_SUMMARY_QUERY_KEY = (filters: ReportFilters) => ['reports', 'calls-summary', filters];

interface RevenueRow {
  month: string;
  order_count: number | null;
  revenue: number | string | null;
  avg_order_value: number | string | null;
  opportunities_converted: number | null;
}

const getRevenueReport = async (filters: ReportFilters = {}): Promise<RevenueReport> => {
  let query = supabase.from('revenue_monthly_view').select('*');

  if (filters.from) {
    query = query.gte('month', filters.from);
  }

  if (filters.to) {
    query = query.lte('month', filters.to);
  }

  query = query.order('month', { ascending: false }).limit(12);

  const { data, error } = await query;

  if (error) {
    throw error;
  }

  const rows = ((data ?? []) as unknown) as RevenueRow[];
  const reportData = rows.map((row) => ({
    month: row.month,
    order_count: row.order_count ?? 0,
    revenue: Number(row.revenue ?? 0),
    avg_order_value: Number(row.avg_order_value ?? 0),
    opportunities_converted: row.opportunities_converted ?? 0,
  }));

  const total_revenue = reportData.reduce((sum, item) => sum + item.revenue, 0);
  const total_orders = reportData.reduce((sum, item) => sum + item.order_count, 0);
  const avg_order_value = total_orders > 0 ? total_revenue / total_orders : 0;

  return {
    data: reportData,
    total_revenue,
    total_orders,
    avg_order_value,
  };
};

interface PipelineRow {
  stage: string;
  deal_count: number | null;
  total_amount: number | string | null;
  avg_deal_value: number | string | null;
  earliest_close: string | null;
  latest_close: string | null;
}

const getPipelineReport = async (): Promise<PipelineReport> => {
  const { data, error } = await supabase.from('pipeline_stage_view').select('*');

  if (error) {
    throw error;
  }

  const rows = ((data ?? []) as unknown) as PipelineRow[];
  const reportData = rows.map((row) => ({
    stage: row.stage,
    deal_count: row.deal_count ?? 0,
    total_amount: Number(row.total_amount ?? 0),
    avg_deal_value: Number(row.avg_deal_value ?? 0),
    earliest_close: row.earliest_close,
    latest_close: row.latest_close,
  }));

  const total_deals = reportData.reduce((sum, item) => sum + item.deal_count, 0);
  const total_pipeline_value = reportData.reduce((sum, item) => sum + item.total_amount, 0);

  return {
    data: reportData,
    total_deals,
    total_pipeline_value,
  };
};

interface ProductPerformanceRow {
  id: string;
  sku: string;
  name: string;
  unit_price: number | string;
  opportunity_count: number | null;
  order_count: number | null;
  total_quantity_sold: number | null;
  total_revenue: number | string | null;
  avg_selling_price: number | string | null;
  revenue_per_opportunity: number | string | null;
}

const getProductPerformance = async (filters: ReportFilters = {}): Promise<ProductPerformanceReport> => {
  // Note: Date filtering would need to be done at the opportunity/order level
  // For MVP, we'll fetch all and filter client-side if needed
  const { data, error } = await supabase
    .from('product_performance_view')
    .select('*')
    .limit(50);

  if (error) {
    throw error;
  }

  const rows = ((data ?? []) as unknown) as ProductPerformanceRow[];
  const reportData = rows.map((row) => ({
    id: row.id,
    sku: row.sku,
    name: row.name,
    unit_price: Number(row.unit_price ?? 0),
    opportunity_count: row.opportunity_count ?? 0,
    order_count: row.order_count ?? 0,
    total_quantity_sold: row.total_quantity_sold ?? 0,
    total_revenue: Number(row.total_revenue ?? 0),
    avg_selling_price: Number(row.avg_selling_price ?? 0),
    revenue_per_opportunity: Number(row.revenue_per_opportunity ?? 0),
  }));

  const total_revenue = reportData.reduce((sum, item) => sum + item.total_revenue, 0);

  return {
    data: reportData,
    total_revenue,
    total_products: reportData.length,
  };
};

interface LeadFunnelRow {
  status: string;
  lead_count: number | null;
  opportunities_created: number | null;
  orders_created: number | null;
  conversion_to_opportunity_pct: number | null;
  conversion_to_order_pct: number | null;
  opportunity_to_order_pct: number | null;
}

const getLeadFunnel = async (filters: ReportFilters = {}): Promise<LeadFunnelReport> => {
  const { data, error } = await supabase.from('lead_funnel_view').select('*');

  if (error) {
    throw error;
  }

  const rows = ((data ?? []) as unknown) as LeadFunnelRow[];
  const reportData = rows.map((row) => ({
    status: row.status,
    lead_count: row.lead_count ?? 0,
    opportunities_created: row.opportunities_created ?? 0,
    orders_created: row.orders_created ?? 0,
    conversion_to_opportunity_pct: Number(row.conversion_to_opportunity_pct ?? 0),
    conversion_to_order_pct: Number(row.conversion_to_order_pct ?? 0),
    opportunity_to_order_pct: Number(row.opportunity_to_order_pct ?? 0),
  }));

  const total_leads = reportData.reduce((sum, item) => sum + item.lead_count, 0);
  const total_opportunities = reportData.reduce((sum, item) => sum + item.opportunities_created, 0);
  const total_orders = reportData.reduce((sum, item) => sum + item.orders_created, 0);
  const overall_conversion_pct = total_leads > 0 ? (total_orders / total_leads) * 100 : 0;

  return {
    data: reportData,
    total_leads,
    total_opportunities,
    total_orders,
    overall_conversion_pct,
  };
};

interface UserActivityRow {
  id: string;
  name: string | null;
  email: string;
  leads_assigned: number | null;
  opportunities_assigned: number | null;
  orders_created: number | null;
  total_revenue: number | string | null;
  calls_made: number | null;
  total_call_duration_seconds: number | null;
  avg_call_duration_seconds: number | null;
  meetings_count: number | null;
}

const getUserActivity = async (filters: ReportFilters = {}): Promise<UserActivityReport> => {
  const { data, error } = await supabase.from('user_activity_view').select('*');

  if (error) {
    throw error;
  }

  const rows = ((data ?? []) as unknown) as UserActivityRow[];
  let reportData = rows.map((row) => ({
    id: row.id,
    name: row.name,
    email: row.email,
    leads_assigned: row.leads_assigned ?? 0,
    opportunities_assigned: row.opportunities_assigned ?? 0,
    orders_created: row.orders_created ?? 0,
    total_revenue: Number(row.total_revenue ?? 0),
    calls_made: row.calls_made ?? 0,
    total_call_duration_seconds: row.total_call_duration_seconds ?? 0,
    avg_call_duration_seconds: row.avg_call_duration_seconds ?? 0,
    meetings_count: row.meetings_count ?? 0,
  }));

  // Filter by userId if provided
  if (filters.userId) {
    reportData = reportData.filter((item) => item.id === filters.userId);
  }

  const total_revenue = reportData.reduce((sum, item) => sum + item.total_revenue, 0);
  const total_calls = reportData.reduce((sum, item) => sum + item.calls_made, 0);

  return {
    data: reportData,
    total_users: reportData.length,
    total_revenue,
    total_calls,
  };
};

interface CallsSummaryRow {
  user_id: string;
  user_name: string | null;
  user_email: string;
  total_calls: number | null;
  calls_count: number | null;
  meetings_count: number | null;
  inbound_count: number | null;
  outbound_count: number | null;
  total_duration_seconds: number | null;
  avg_duration_seconds: number | null;
  recordings_count: number | null;
}

const getCallsSummary = async (filters: ReportFilters = {}): Promise<CallsSummaryReport> => {
  let query = supabase.from('calls_summary_view').select('*');

  if (filters.userId) {
    query = query.eq('user_id', filters.userId);
  }

  const { data, error } = await query;

  if (error) {
    throw error;
  }

  const rows = ((data ?? []) as unknown) as CallsSummaryRow[];
  const reportData = rows.map((row) => ({
    user_id: row.user_id,
    user_name: row.user_name,
    user_email: row.user_email,
    total_calls: row.total_calls ?? 0,
    calls_count: row.calls_count ?? 0,
    meetings_count: row.meetings_count ?? 0,
    inbound_count: row.inbound_count ?? 0,
    outbound_count: row.outbound_count ?? 0,
    total_duration_seconds: row.total_duration_seconds ?? 0,
    avg_duration_seconds: row.avg_duration_seconds ?? 0,
    recordings_count: row.recordings_count ?? 0,
  }));

  const total_calls = reportData.reduce((sum, item) => sum + item.total_calls, 0);
  const total_meetings = reportData.reduce((sum, item) => sum + item.meetings_count, 0);
  const total_duration_seconds = reportData.reduce((sum, item) => sum + item.total_duration_seconds, 0);

  return {
    data: reportData,
    total_calls,
    total_meetings,
    total_duration_seconds,
  };
};

export const useRevenueReport = (filters: ReportFilters = {}) => {
  return useQuery<RevenueReport, PostgrestError>({
    queryKey: REVENUE_REPORT_QUERY_KEY(filters),
    queryFn: () => getRevenueReport(filters),
    staleTime: 60_000,
  });
};

export const usePipelineReport = () => {
  return useQuery<PipelineReport, PostgrestError>({
    queryKey: PIPELINE_REPORT_QUERY_KEY,
    queryFn: getPipelineReport,
    staleTime: 60_000,
  });
};

export const useProductPerformanceReport = (filters: ReportFilters = {}) => {
  return useQuery<ProductPerformanceReport, PostgrestError>({
    queryKey: PRODUCT_PERFORMANCE_QUERY_KEY(filters),
    queryFn: () => getProductPerformance(filters),
    staleTime: 60_000,
  });
};

export const useLeadFunnelReport = (filters: ReportFilters = {}) => {
  return useQuery<LeadFunnelReport, PostgrestError>({
    queryKey: LEAD_FUNNEL_QUERY_KEY(filters),
    queryFn: () => getLeadFunnel(filters),
    staleTime: 60_000,
  });
};

export const useUserActivityReport = (filters: ReportFilters = {}) => {
  return useQuery<UserActivityReport, PostgrestError>({
    queryKey: USER_ACTIVITY_QUERY_KEY(filters),
    queryFn: () => getUserActivity(filters),
    staleTime: 60_000,
  });
};

export const useCallsSummaryReport = (filters: ReportFilters = {}) => {
  return useQuery<CallsSummaryReport, PostgrestError>({
    queryKey: CALLS_SUMMARY_QUERY_KEY(filters),
    queryFn: () => getCallsSummary(filters),
    staleTime: 60_000,
  });
};

