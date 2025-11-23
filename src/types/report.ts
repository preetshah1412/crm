export interface DateRange {
  from: string; // ISO date string
  to: string; // ISO date string
}

export interface RevenueReportData {
  month: string;
  order_count: number;
  revenue: number;
  avg_order_value: number;
  opportunities_converted: number;
}

export interface RevenueReport {
  data: RevenueReportData[];
  total_revenue: number;
  total_orders: number;
  avg_order_value: number;
}

export interface PipelineReportData {
  stage: string;
  deal_count: number;
  total_amount: number;
  avg_deal_value: number;
  earliest_close: string | null;
  latest_close: string | null;
}

export interface PipelineReport {
  data: PipelineReportData[];
  total_deals: number;
  total_pipeline_value: number;
}

export interface ProductPerformanceData {
  id: string;
  sku: string;
  name: string;
  unit_price: number;
  opportunity_count: number;
  order_count: number;
  total_quantity_sold: number;
  total_revenue: number;
  avg_selling_price: number;
  revenue_per_opportunity: number;
}

export interface ProductPerformanceReport {
  data: ProductPerformanceData[];
  total_revenue: number;
  total_products: number;
}

export interface LeadFunnelData {
  status: string;
  lead_count: number;
  opportunities_created: number;
  orders_created: number;
  conversion_to_opportunity_pct: number;
  conversion_to_order_pct: number;
  opportunity_to_order_pct: number;
}

export interface LeadFunnelReport {
  data: LeadFunnelData[];
  total_leads: number;
  total_opportunities: number;
  total_orders: number;
  overall_conversion_pct: number;
}

export interface UserActivityData {
  id: string;
  name: string | null;
  email: string;
  leads_assigned: number;
  opportunities_assigned: number;
  orders_created: number;
  total_revenue: number;
  calls_made: number;
  total_call_duration_seconds: number;
  avg_call_duration_seconds: number;
  meetings_count: number;
}

export interface UserActivityReport {
  data: UserActivityData[];
  total_users: number;
  total_revenue: number;
  total_calls: number;
}

export interface CallsSummaryData {
  user_id: string;
  user_name: string | null;
  user_email: string;
  total_calls: number;
  calls_count: number;
  meetings_count: number;
  inbound_count: number;
  outbound_count: number;
  total_duration_seconds: number;
  avg_duration_seconds: number;
  recordings_count: number;
}

export interface CallsSummaryReport {
  data: CallsSummaryData[];
  total_calls: number;
  total_meetings: number;
  total_duration_seconds: number;
}

export interface ReportFilters {
  from?: string;
  to?: string;
  userId?: string;
  productId?: string;
  leadStatus?: string;
  opportunityStage?: string;
}

