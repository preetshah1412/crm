import { useQuery } from '@tanstack/react-query';

import { supabase } from '@/api/supabaseClient';
import { OPPORTUNITY_STAGES } from '@/types/opportunity';

export interface MonthlyRevenuePoint {
  month: string;
  revenue: number;
}

export interface PipelineStageMetric {
  stage: string;
  deal_count: number;
  total_amount: number;
}

export interface TopProductMetric {
  id: string;
  name: string;
  sku: string;
  revenue: number;
}

export interface DashboardMetricsResult {
  monthlyRevenue: MonthlyRevenuePoint[];
  pipeline: PipelineStageMetric[];
  topProducts: TopProductMetric[];
  recentLeads: Array<{ id: string; name: string; city: string | null; status: string }>;
  upcomingCalls: Array<{ id: string; contact: string; datetime: string; owner: string | null }>;
}

export const DASHBOARD_QUERY_KEY = ['dashboard-metrics'];

interface RevenueRow {
  month: string;
  revenue: number | null;
}

interface PipelineRow {
  stage: string;
  deal_count: number | null;
  total_amount: number | null;
}

interface ProductRow {
  id: string;
  name: string;
  sku: string;
  revenue: number | null;
}

interface LeadRow {
  id: string;
  status: string;
  contact: { name: string | null; city: string | null } | null;
}

interface CallRow {
  id: string;
  datetime: string;
  lead: {
    contact: {
      name: string | null;
    } | null;
  } | null;
  user: {
    name: string | null;
  } | null;
}

const fetchDashboardMetrics = async (): Promise<DashboardMetricsResult> => {
  const [revenue, pipeline, products, leads, calls] = await Promise.all([
    supabase.from('dashboard_monthly_revenue_view').select('*'),
    supabase.from('dashboard_pipeline_view').select('*'),
    supabase.from('dashboard_top_products_view').select('*').limit(5),
    supabase
      .from('leads')
      .select('id, status, created_at, contact:contact_id(name, city)')
      .order('created_at', { ascending: false })
      .limit(5),
    supabase
      .from('calls')
      .select('id, datetime, lead:lead_id(contact:contact_id(name)), user:user_id(name)')
      .gte('datetime', new Date().toISOString())
      .order('datetime', { ascending: true })
      .limit(5),
  ]);

  // Check for table/view not found errors (migrations not applied)
  const errors = [revenue.error, pipeline.error, products.error, leads.error, calls.error].filter(Boolean);
  if (errors.length > 0) {
    const firstError = errors[0];
    // Check if it's a "table not found" error
    if (firstError?.code === 'PGRST205' || firstError?.message?.includes('does not exist')) {
      throw new Error(
        'Database tables not found. Please apply migrations first. See QUICK_START.md for instructions.'
      );
    }
    throw new Error(
      firstError?.message ||
      revenue.error?.message ||
      pipeline.error?.message ||
      products.error?.message ||
      leads.error?.message ||
      calls.error?.message ||
      'Failed to load dashboard metrics'
    );
  }

  const revenueRows = ((revenue.data ?? []) as unknown as RevenueRow[]);
  const pipelineRows = ((pipeline.data ?? []) as unknown as PipelineRow[]);
  const productRows = ((products.data ?? []) as unknown as ProductRow[]);
  const leadRows = ((leads.data ?? []) as unknown as LeadRow[]);
  const callRows = ((calls.data ?? []) as unknown as CallRow[]);

  return {
    monthlyRevenue: revenueRows.map((row) => ({
      month: row.month,
      revenue: Number(row.revenue ?? 0),
    })),
    pipeline: OPPORTUNITY_STAGES.map((stage) => {
      const row = pipelineRows.find((entry) => entry.stage === stage);
      return {
        stage,
        deal_count: row?.deal_count ?? 0,
        total_amount: Number(row?.total_amount ?? 0),
      };
    }),
    topProducts: productRows.map((row) => ({
      id: row.id,
      name: row.name,
      sku: row.sku,
      revenue: Number(row.revenue ?? 0),
    })),
    recentLeads: leadRows.map((row) => ({
      id: row.id,
      status: row.status,
      name: row.contact?.name ?? 'Unknown contact',
      city: row.contact?.city ?? null,
    })),
    upcomingCalls: callRows.map((row) => ({
      id: row.id,
      datetime: row.datetime,
      contact: row.lead?.contact?.name ?? 'Unknown contact',
      owner: row.user?.name ?? null,
    })),
  };
};

export const useDashboardMetrics = () => {
  return useQuery({
    queryKey: DASHBOARD_QUERY_KEY,
    queryFn: fetchDashboardMetrics,
    staleTime: 60_000,
    retry: false, // Don't retry if tables don't exist
  });
};
