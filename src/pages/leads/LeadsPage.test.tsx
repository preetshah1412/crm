import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, within, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { BrowserRouter } from 'react-router-dom';

import LeadsPage from './LeadsPage';
import type { LeadRecord } from '@/types/lead';

const {
  mockUseLeads,
  mockToast,
  realtimeListeners,
  channel,
  LEADS_QUERY_KEY,
} = vi.hoisted(() => {
  const realtimeListeners: ((payload: any) => void)[] = [];
  const channel = {
    on: vi.fn((_event: unknown, _filter: unknown, callback: (payload: any) => void) => {
      realtimeListeners.push(callback);
      return channel;
    }),
    subscribe: vi.fn(() => ({ data: { subscription: {} } })),
  };

  return {
    realtimeListeners,
    channel,
    mockUseLeads: vi.fn(),
    mockToast: {
      success: vi.fn(),
      error: vi.fn(),
      info: vi.fn(),
      subscribe: vi.fn().mockReturnValue(() => {}),
      push: vi.fn(),
    },
    LEADS_QUERY_KEY: ['leads'] as const,
  };
});

vi.mock('@/hooks/useLeads', () => ({
  useLeads: (...args: unknown[]) => mockUseLeads(...args),
  LEADS_QUERY_KEY,
}));

vi.mock('@/utils/toast', () => ({
  toast: mockToast,
}));

vi.mock('@/api/supabaseClient', () => ({
  supabase: {
    channel: vi.fn(() => channel),
    removeChannel: vi.fn(),
  },
}));

const sampleLeads: LeadRecord[] = [
  {
    id: 'lead-1',
    status: 'new',
    source: 'Website',
    created_at: '2025-01-15T10:00:00Z',
    updated_at: null,
    contact: {
      id: 'contact-1',
      name: 'John Doe',
      company: 'Acme Corp',
      email: 'john@acme.com',
      phone: '+1234567890',
      city: 'Mumbai',
      type: 'customer',
    },
  },
  {
    id: 'lead-2',
    status: 'contacted',
    source: 'Referral',
    created_at: '2025-01-14T10:00:00Z',
    updated_at: null,
    contact: {
      id: 'contact-2',
      name: 'Jane Smith',
      company: 'Design Studio',
      email: 'jane@design.com',
      phone: '+9876543210',
      city: 'Delhi',
      type: 'architect',
    },
  },
  {
    id: 'lead-3',
    status: 'qualified',
    source: null,
    created_at: '2025-01-13T10:00:00Z',
    updated_at: null,
    contact: {
      id: 'contact-3',
      name: 'Bob Wilson',
      company: null,
      email: 'bob@example.com',
      phone: null,
      city: 'Mumbai',
      type: 'customer',
    },
  },
];

const renderLeadsPage = () => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <LeadsPage />
      </BrowserRouter>
    </QueryClientProvider>
  );
};

beforeEach(() => {
  vi.clearAllMocks();
  mockUseLeads.mockReturnValue({
    leads: sampleLeads,
    isLoading: false,
    error: null,
    refetch: vi.fn(),
    createLead: {
      mutateAsync: vi.fn().mockResolvedValue(sampleLeads[0]),
      isLoading: false,
      error: null,
    },
    updateLead: {
      mutateAsync: vi.fn(),
      isLoading: false,
      error: null,
    },
    deleteLead: {
      mutateAsync: vi.fn(),
      isLoading: false,
      error: null,
    },
  });
});

describe('LeadsPage', () => {
  it('renders page header and title', () => {
    renderLeadsPage();
    expect(screen.getByText('Leads')).toBeInTheDocument();
    expect(screen.getByText(/Track customer and architect leads/)).toBeInTheDocument();
  });

  it('renders "New Lead" button', () => {
    renderLeadsPage();
    expect(screen.getByRole('button', { name: /New Lead/i })).toBeInTheDocument();
  });

  it('renders search input', () => {
    renderLeadsPage();
    const searchInput = screen.getByPlaceholderText(/Search by name, email, or phone/i);
    expect(searchInput).toBeInTheDocument();
  });

  it('renders filter dropdowns for status, city, and company', () => {
    renderLeadsPage();
    expect(screen.getByLabelText(/Status/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/City/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Company/i)).toBeInTheDocument();
  });

  it('renders all leads in the list', () => {
    renderLeadsPage();
    expect(screen.getByText('John Doe')).toBeInTheDocument();
    expect(screen.getByText('Jane Smith')).toBeInTheDocument();
    expect(screen.getByText('Bob Wilson')).toBeInTheDocument();
  });

  it('renders lead details correctly', () => {
    renderLeadsPage();
    expect(screen.getByText('john@acme.com')).toBeInTheDocument();
    expect(screen.getByText('Mumbai')).toBeInTheDocument();
    expect(screen.getByText('Acme Corp')).toBeInTheDocument();
  });

  it('renders status badges', () => {
    renderLeadsPage();
    expect(screen.getByText('new')).toBeInTheDocument();
    expect(screen.getByText('contacted')).toBeInTheDocument();
    expect(screen.getByText('qualified')).toBeInTheDocument();
  });

  it('updates search input value when typed', async () => {
    const user = userEvent.setup();
    renderLeadsPage();
    const searchInput = screen.getByPlaceholderText(/Search by name, email, or phone/i);
    await user.type(searchInput, 'John');
    expect(searchInput).toHaveValue('John');
  });

  it('filters leads by status', async () => {
    const user = userEvent.setup();
    renderLeadsPage();
    const statusFilter = screen.getByLabelText(/Status/i);
    await user.selectOptions(statusFilter, 'new');
    expect(statusFilter).toHaveValue('new');
  });

  it('filters leads by city', async () => {
    const user = userEvent.setup();
    renderLeadsPage();
    const cityFilter = screen.getByLabelText(/City/i);
    await user.selectOptions(cityFilter, 'Mumbai');
    expect(cityFilter).toHaveValue('Mumbai');
  });

  it('filters leads by company', async () => {
    const user = userEvent.setup();
    renderLeadsPage();
    const companyFilter = screen.getByLabelText(/Company/i);
    await user.selectOptions(companyFilter, 'Acme Corp');
    expect(companyFilter).toHaveValue('Acme Corp');
  });

  it('opens LeadForm when "New Lead" button is clicked', async () => {
    const user = userEvent.setup();
    renderLeadsPage();
    const newLeadButton = screen.getByRole('button', { name: /New Lead/i });
    await user.click(newLeadButton);
    expect(screen.getByText('New Lead')).toBeInTheDocument();
  });

  it('closes LeadForm when cancel is clicked', async () => {
    const user = userEvent.setup();
    renderLeadsPage();
    const newLeadButton = screen.getByRole('button', { name: /New Lead/i });
    await user.click(newLeadButton);
    const cancelButton = screen.getByRole('button', { name: /Cancel/i });
    await user.click(cancelButton);
    await waitFor(() => {
      expect(screen.queryByText('New Lead')).not.toBeInTheDocument();
    });
  });

  it('shows loading state', () => {
    mockUseLeads.mockReturnValue({
      leads: [],
      isLoading: true,
      error: null,
      refetch: vi.fn(),
      createLead: {
        mutateAsync: vi.fn(),
        isLoading: false,
        error: null,
      },
      updateLead: {
        mutateAsync: vi.fn(),
        isLoading: false,
        error: null,
      },
      deleteLead: {
        mutateAsync: vi.fn(),
        isLoading: false,
        error: null,
      },
    });
    renderLeadsPage();
    expect(screen.getByText(/Loading leads/i)).toBeInTheDocument();
  });

  it('shows error state', () => {
    mockUseLeads.mockReturnValue({
      leads: [],
      isLoading: false,
      error: { message: 'Failed to load leads' } as any,
      refetch: vi.fn(),
      createLead: {
        mutateAsync: vi.fn(),
        isLoading: false,
        error: null,
      },
      updateLead: {
        mutateAsync: vi.fn(),
        isLoading: false,
        error: null,
      },
      deleteLead: {
        mutateAsync: vi.fn(),
        isLoading: false,
        error: null,
      },
    });
    renderLeadsPage();
    expect(screen.getByText(/Error loading leads/i)).toBeInTheDocument();
    expect(screen.getByText('Failed to load leads')).toBeInTheDocument();
  });

  it('shows empty state when no leads found', () => {
    mockUseLeads.mockReturnValue({
      leads: [],
      isLoading: false,
      error: null,
      refetch: vi.fn(),
      createLead: {
        mutateAsync: vi.fn(),
        isLoading: false,
        error: null,
      },
      updateLead: {
        mutateAsync: vi.fn(),
        isLoading: false,
        error: null,
      },
      deleteLead: {
        mutateAsync: vi.fn(),
        isLoading: false,
        error: null,
      },
    });
    renderLeadsPage();
    expect(screen.getByText(/No leads found/i)).toBeInTheDocument();
  });

  it('submits LeadForm and creates a new lead', async () => {
    const user = userEvent.setup();
    const mockMutateAsync = vi.fn().mockResolvedValue(sampleLeads[0]);
    mockUseLeads.mockReturnValue({
      leads: sampleLeads,
      isLoading: false,
      error: null,
      refetch: vi.fn(),
      createLead: {
        mutateAsync: mockMutateAsync,
        isLoading: false,
        error: null,
      },
      updateLead: {
        mutateAsync: vi.fn(),
        isLoading: false,
        error: null,
      },
      deleteLead: {
        mutateAsync: vi.fn(),
        isLoading: false,
        error: null,
      },
    });

    renderLeadsPage();
    const newLeadButton = screen.getByRole('button', { name: /New Lead/i });
    await user.click(newLeadButton);

    const nameInput = screen.getByLabelText(/Name/i);
    await user.type(nameInput, 'Test Lead');

    const submitButton = screen.getByRole('button', { name: /Save Lead/i });
    await user.click(submitButton);

    await waitFor(() => {
      expect(mockMutateAsync).toHaveBeenCalled();
    });
  });

  it('sets up realtime subscription', () => {
    renderLeadsPage();
    expect(channel.on).toHaveBeenCalled();
    expect(channel.subscribe).toHaveBeenCalled();
  });
});

