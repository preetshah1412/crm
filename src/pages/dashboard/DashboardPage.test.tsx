import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import DashboardPage from './DashboardPage';

const { mockUseDashboardMetrics, mockDownloadCsv, sampleData } = vi.hoisted(() => {
  const now = new Date();

  return {
    mockUseDashboardMetrics: vi.fn(),
    mockDownloadCsv: vi.fn(),
    sampleData: {
      monthlyRevenue: [
        { month: '2025-07-01', revenue: 800000 },
        { month: '2025-08-01', revenue: 1200000 },
      ],
      pipeline: [
        { stage: 'New', deal_count: 5, total_amount: 200000 },
        { stage: 'Contacted', deal_count: 4, total_amount: 300000 },
        { stage: 'Quote Sent', deal_count: 3, total_amount: 250000 },
        { stage: 'Negotiation', deal_count: 2, total_amount: 200000 },
        { stage: 'Won', deal_count: 6, total_amount: 900000 },
        { stage: 'Lost', deal_count: 1, total_amount: 50000 },
      ],
      topProducts: [
        { id: 'prod-1', name: 'Platinum Gray', sku: 'TILE-1', revenue: 500000 },
        { id: 'prod-2', name: 'Carrara White', sku: 'TILE-2', revenue: 350000 },
      ],
      recentLeads: Array.from({ length: 5 }).map((_, index) => ({
        id: `lead-${index}`,
        name: `Lead ${index + 1}`,
        city: 'Mumbai',
        status: 'new',
      })),
      upcomingCalls: Array.from({ length: 3 }).map((_, index) => ({
        id: `call-${index}`,
        contact: `Architect ${index + 1}`,
        datetime: new Date(now.getTime() + index * 3_600_000).toISOString(),
        owner: `Sales ${index + 1}`,
      })),
    },
  };
});

vi.mock('@/hooks/useDashboardMetrics', () => ({
  useDashboardMetrics: (...args: unknown[]) => mockUseDashboardMetrics(...args),
}));

vi.mock('@/utils/csv', () => ({
  downloadCsv: (...args: unknown[]) => mockDownloadCsv(...args),
}));

vi.mock('recharts', async () => {
  const actual = await vi.importActual<typeof import('recharts')>('recharts');
  const Primitive = ({ children }: { children?: React.ReactNode }) => <div>{children}</div>;
  return {
    ...actual,
    ResponsiveContainer: Primitive,
    BarChart: Primitive,
    Bar: Primitive,
    XAxis: Primitive,
    YAxis: Primitive,
    Tooltip: Primitive,
    AreaChart: Primitive,
    Area: Primitive,
    Legend: Primitive,
    CartesianGrid: Primitive,
  };
});

const renderDashboard = () => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <DashboardPage />
    </QueryClientProvider>
  );
};

beforeEach(() => {
  vi.clearAllMocks();
  mockUseDashboardMetrics.mockReturnValue({
    data: sampleData,
    isLoading: false,
    error: null,
    refetch: vi.fn(),
  });
});

describe('DashboardPage', () => {
  it('renders KPI values correctly', () => {
    renderDashboard();

    expect(screen.getByTestId('kpi-Monthly Revenue')).toHaveTextContent('₹12,00,000.00');
    expect(screen.getByTestId('kpi-Pipeline Value')).toHaveTextContent('₹19,00,000.00');
    expect(screen.getByTestId('kpi-Top Product')).toHaveTextContent('Platinum Gray');
  });

  it('renders pipeline chart without crashing', () => {
    renderDashboard();
    expect(screen.getByText('Pipeline by Stage')).toBeInTheDocument();
  });

  it('renders revenue chart without crashing', () => {
    renderDashboard();
    expect(screen.getByText('Revenue Trend')).toBeInTheDocument();
  });

  it('renders top products list', () => {
    renderDashboard();
    const list = screen.getByTestId('top-products');
    expect(within(list).getByText('Platinum Gray')).toBeInTheDocument();
    expect(within(list).getByText('Carrara White')).toBeInTheDocument();
  });

  it('renders 5 recent leads', () => {
    renderDashboard();
    const list = screen.getByTestId('recent-leads');
    const items = within(list).getAllByText(/Lead/);
    expect(items).toHaveLength(5);
  });

  it('renders upcoming calls table', () => {
    renderDashboard();
    const table = screen.getByTestId('upcoming-calls');
    const rows = within(table).getAllByRole('row');
    expect(rows.length).toBeGreaterThan(1);
  });

  it('calls CSV export helper when button clicked', async () => {
    const user = userEvent.setup();
    renderDashboard();
    await user.click(screen.getByRole('button', { name: /Export Revenue CSV/i }));
    expect(mockDownloadCsv).toHaveBeenCalledTimes(1);
  });

  it('shows loading state', () => {
    mockUseDashboardMetrics.mockReturnValue({ data: undefined, isLoading: true, error: null, refetch: vi.fn() });
    renderDashboard();
    expect(screen.getByTestId('dashboard-loading')).toBeInTheDocument();
  });

  it('shows error state', () => {
    mockUseDashboardMetrics.mockReturnValue({
      data: undefined,
      isLoading: false,
      error: new Error('fail'),
      refetch: vi.fn(),
    });
    renderDashboard();
    expect(screen.getByTestId('dashboard-error')).toBeInTheDocument();
  });
});
