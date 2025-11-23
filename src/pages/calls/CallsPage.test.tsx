import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { BrowserRouter } from 'react-router-dom';

import CallsPage from './CallsPage';
import type { Call } from '@/types/call';
import { exportCallsToCsv } from '@/utils/csvCalls';

vi.mock('@/utils/csvCalls', () => ({
  exportCallsToCsv: vi.fn(),
}));

const mockUseCalls = vi.fn();
const mockUseAuth = vi.fn();
const mockToast = {
  success: vi.fn(),
  error: vi.fn(),
  info: vi.fn(),
};

vi.mock('@/hooks/useCalls', () => ({
  useCalls: (...args: unknown[]) => mockUseCalls(...args),
}));

vi.mock('@/utils/toast', () => ({
  toast: mockToast,
}));

vi.mock('@/utils/auth', () => ({
  useAuth: (...args: unknown[]) => mockUseAuth(...args),
}));

const sampleCalls: Call[] = [
  {
    id: 'call-1',
    user_id: 'user-1',
    lead_id: 'lead-1',
    opportunity_id: null,
    title: 'Follow-up call',
    datetime: '2025-01-15T10:00:00Z',
    duration_seconds: 300,
    type: 'call',
    direction: 'outbound',
    notes: 'Discussed pricing',
    recording_path: null,
    created_at: '2025-01-15T10:00:00Z',
    updated_at: null,
    user: {
      id: 'user-1',
      name: 'John Doe',
      email: 'john@example.com',
    },
    lead: {
      id: 'lead-1',
      contact: {
        id: 'contact-1',
        name: 'Jane Smith',
        company: 'Acme Corp',
      },
    },
    opportunity: null,
  },
  {
    id: 'call-2',
    user_id: 'user-1',
    lead_id: null,
    opportunity_id: 'opp-1',
    title: 'Product demo',
    datetime: '2025-01-16T14:00:00Z',
    duration_seconds: 1800,
    type: 'meeting',
    direction: 'inbound',
    notes: null,
    recording_path: 'https://example.com/recording.mp3',
    created_at: '2025-01-16T14:00:00Z',
    updated_at: null,
    user: {
      id: 'user-1',
      name: 'John Doe',
      email: 'john@example.com',
    },
    lead: null,
    opportunity: {
      id: 'opp-1',
      title: 'Large Order',
    },
  },
];

const renderCallsPage = () => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  mockUseAuth.mockReturnValue({ role: 'sales' });

  return render(
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <CallsPage />
      </BrowserRouter>
    </QueryClientProvider>
  );
};

describe('CallsPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockUseCalls.mockReturnValue({
      calls: sampleCalls,
      total: sampleCalls.length,
      isLoading: false,
      error: null,
      refetch: vi.fn().mockResolvedValue({ calls: sampleCalls, total: sampleCalls.length }),
      createCall: {
        mutateAsync: vi.fn().mockImplementation((call) =>
          Promise.resolve({ ...call, id: `new-call-${Date.now()}` })
        ),
      },
      updateCall: { mutateAsync: vi.fn() },
      deleteCall: { mutateAsync: vi.fn() },
    });
  });

  it('renders calls table correctly', () => {
    renderCallsPage();
    expect(screen.getByTestId('calls-table')).toBeInTheDocument();
    expect(screen.getByText('Follow-up call')).toBeInTheDocument();
    expect(screen.getByText('Product demo')).toBeInTheDocument();
  });

  it('filters calls by type', async () => {
    const user = userEvent.setup();
    renderCallsPage();

    const typeFilter = screen.getByLabelText(/Type/i);
    await user.selectOptions(typeFilter, 'meeting');

    expect(mockUseCalls).toHaveBeenCalledWith(
      expect.objectContaining({ type: 'meeting' })
    );
  });

  it('filters calls by direction', async () => {
    const user = userEvent.setup();
    renderCallsPage();

    const directionFilter = screen.getByLabelText(/Direction/i);
    await user.selectOptions(directionFilter, 'inbound');

    expect(mockUseCalls).toHaveBeenCalledWith(
      expect.objectContaining({ direction: 'inbound' })
    );
  });

  it('searches calls by query', async () => {
    const user = userEvent.setup();
    renderCallsPage();

    const searchInput = screen.getByPlaceholderText(/Search by title or notes/i);
    await user.type(searchInput, 'follow-up');

    await waitFor(() => {
      expect(mockUseCalls).toHaveBeenCalledWith(
        expect.objectContaining({ search: 'follow-up' })
      );
    });
  });

  it('opens new call form when "New Call" button is clicked', async () => {
    const user = userEvent.setup();
    renderCallsPage();

    await user.click(screen.getByRole('button', { name: /New Call/i }));
    expect(screen.getByText('New Call / Meeting')).toBeInTheDocument();
  });

  it('handles CSV export', async () => {
    const user = userEvent.setup();
    renderCallsPage();

    const exportButton = screen.getByRole('button', { name: /Export CSV/i });
    await user.click(exportButton);

    expect(exportCallsToCsv).toHaveBeenCalledWith(sampleCalls);
    expect(mockToast.success).toHaveBeenCalledWith(
      expect.objectContaining({ title: 'Export successful' })
    );
  });

  it('shows loading state', () => {
    mockUseCalls.mockReturnValue({
      calls: [],
      total: 0,
      isLoading: true,
      error: null,
      refetch: vi.fn(),
      createCall: { mutateAsync: vi.fn() },
      updateCall: { mutateAsync: vi.fn() },
      deleteCall: { mutateAsync: vi.fn() },
    });

    renderCallsPage();
    expect(screen.getByText(/Loading calls/i)).toBeInTheDocument();
  });

  it('shows error state', () => {
    mockUseCalls.mockReturnValue({
      calls: [],
      total: 0,
      isLoading: false,
      error: new Error('Failed to fetch'),
      refetch: vi.fn(),
      createCall: { mutateAsync: vi.fn() },
      updateCall: { mutateAsync: vi.fn() },
      deleteCall: { mutateAsync: vi.fn() },
    });

    renderCallsPage();
    expect(screen.getByText(/Error loading calls/i)).toBeInTheDocument();
  });

  it('shows empty state when no calls', () => {
    mockUseCalls.mockReturnValue({
      calls: [],
      total: 0,
      isLoading: false,
      error: null,
      refetch: vi.fn(),
      createCall: { mutateAsync: vi.fn() },
      updateCall: { mutateAsync: vi.fn() },
      deleteCall: { mutateAsync: vi.fn() },
    });

    renderCallsPage();
    expect(screen.getByText(/No calls found/i)).toBeInTheDocument();
  });
});

