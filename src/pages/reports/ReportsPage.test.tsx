import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { BrowserRouter } from 'react-router-dom';

import ReportsPage from './ReportsPage';
import {
  exportRevenueReport,
  exportPipelineReport,
  exportProductPerformanceReport,
  exportLeadFunnelReport,
  exportUserActivityReport,
  exportCallsSummaryReport,
} from '@/utils/csvReports';

vi.mock('@/utils/csvReports', () => ({
  exportRevenueReport: vi.fn(),
  exportPipelineReport: vi.fn(),
  exportProductPerformanceReport: vi.fn(),
  exportLeadFunnelReport: vi.fn(),
  exportUserActivityReport: vi.fn(),
  exportCallsSummaryReport: vi.fn(),
}));

const mockUseRevenueReport = vi.fn();
const mockUsePipelineReport = vi.fn();
const mockUseProductPerformanceReport = vi.fn();
const mockUseLeadFunnelReport = vi.fn();
const mockUseUserActivityReport = vi.fn();
const mockUseCallsSummaryReport = vi.fn();
const mockToast = {
  success: vi.fn(),
  error: vi.fn(),
};

vi.mock('@/hooks/useReports', () => ({
  useRevenueReport: (...args: unknown[]) => mockUseRevenueReport(...args),
  usePipelineReport: (...args: unknown[]) => mockUsePipelineReport(...args),
  useProductPerformanceReport: (...args: unknown[]) => mockUseProductPerformanceReport(...args),
  useLeadFunnelReport: (...args: unknown[]) => mockUseLeadFunnelReport(...args),
  useUserActivityReport: (...args: unknown[]) => mockUseUserActivityReport(...args),
  useCallsSummaryReport: (...args: unknown[]) => mockUseCallsSummaryReport(...args),
}));

vi.mock('@/utils/toast', () => ({
  toast: mockToast,
}));

const mockReportData = {
  revenue: {
    data: [
      { month: '2025-01-01', order_count: 10, revenue: 10000, avg_order_value: 1000 },
    ],
    total_revenue: 10000,
    total_orders: 10,
    avg_order_value: 1000,
  },
  pipeline: {
    data: [{ stage: 'New', deal_count: 5, total_amount: 5000 }],
    total_deals: 5,
    total_pipeline_value: 5000,
  },
  products: {
    data: [{ id: '1', sku: 'SKU-1', name: 'Product 1', total_revenue: 5000 }],
    total_revenue: 5000,
    total_products: 1,
  },
  funnel: {
    data: [{ status: 'new', lead_count: 10, opportunities_created: 5, orders_created: 2 }],
    total_leads: 10,
    total_opportunities: 5,
    total_orders: 2,
    overall_conversion_pct: 20,
  },
  users: {
    data: [{ id: '1', name: 'User 1', email: 'user@example.com', total_revenue: 1000 }],
    total_users: 1,
    total_revenue: 1000,
    total_calls: 10,
  },
  calls: {
    data: [{ user_id: '1', user_name: 'User 1', user_email: 'user@example.com', total_calls: 10 }],
    total_calls: 10,
    total_meetings: 5,
    total_duration_seconds: 3600,
  },
};

const renderReportsPage = () => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  mockUseRevenueReport.mockReturnValue({
    data: mockReportData.revenue,
    isLoading: false,
    error: null,
  });
  mockUsePipelineReport.mockReturnValue({
    data: mockReportData.pipeline,
    isLoading: false,
    error: null,
  });
  mockUseProductPerformanceReport.mockReturnValue({
    data: mockReportData.products,
    isLoading: false,
    error: null,
  });
  mockUseLeadFunnelReport.mockReturnValue({
    data: mockReportData.funnel,
    isLoading: false,
    error: null,
  });
  mockUseUserActivityReport.mockReturnValue({
    data: mockReportData.users,
    isLoading: false,
    error: null,
  });
  mockUseCallsSummaryReport.mockReturnValue({
    data: mockReportData.calls,
    isLoading: false,
    error: null,
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <ReportsPage />
      </BrowserRouter>
    </QueryClientProvider>
  );
};

describe('ReportsPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders all report sections', () => {
    renderReportsPage();
    expect(screen.getByText('Revenue Report')).toBeInTheDocument();
    expect(screen.getByText('Pipeline Report')).toBeInTheDocument();
    expect(screen.getByText('Product Performance')).toBeInTheDocument();
    expect(screen.getByText('Lead Funnel')).toBeInTheDocument();
    expect(screen.getByText('User Activity')).toBeInTheDocument();
    expect(screen.getByText('Calls Summary')).toBeInTheDocument();
  });

  it('renders date range picker', () => {
    renderReportsPage();
    expect(screen.getByText('Date Range:')).toBeInTheDocument();
    expect(screen.getByText('Last 7 days')).toBeInTheDocument();
    expect(screen.getByText('Last 30 days')).toBeInTheDocument();
  });

  it('exports revenue report when export button is clicked', async () => {
    const user = userEvent.setup();
    renderReportsPage();

    const exportButtons = screen.getAllByText('Export CSV');
    await user.click(exportButtons[0]); // First export button is for revenue

    expect(exportRevenueReport).toHaveBeenCalledWith(mockReportData.revenue);
    expect(mockToast.success).toHaveBeenCalledWith(
      expect.objectContaining({ title: 'Revenue report exported' })
    );
  });

  it('shows loading state', () => {
    mockUseRevenueReport.mockReturnValue({
      data: null,
      isLoading: true,
      error: null,
    });
    renderReportsPage();
    expect(screen.getByText(/Loading revenue data/i)).toBeInTheDocument();
  });

  it('shows error state', () => {
    mockUseRevenueReport.mockReturnValue({
      data: null,
      isLoading: false,
      error: new Error('Failed to load'),
    });
    renderReportsPage();
    expect(screen.getByText(/Error loading revenue data/i)).toBeInTheDocument();
  });

  it('updates filters when date range changes', async () => {
    const user = userEvent.setup();
    renderReportsPage();

    await user.click(screen.getByText('Last 7 days'));

    await waitFor(() => {
      expect(mockUseRevenueReport).toHaveBeenCalledWith(
        expect.objectContaining({
          from: expect.any(String),
          to: expect.any(String),
        })
      );
    });
  });
});

