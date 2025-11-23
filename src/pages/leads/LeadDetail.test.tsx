import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, within, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { BrowserRouter, Routes, Route } from 'react-router-dom';

import LeadDetail from './LeadDetail';
import type { LeadDetail as LeadDetailType } from '@/types/lead';

const {
  mockUseLeadDetail,
  mockToast,
  realtimeListeners,
  channel,
  LEAD_DETAIL_QUERY_KEY,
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
    mockUseLeadDetail: vi.fn(),
    mockToast: {
      success: vi.fn(),
      error: vi.fn(),
      info: vi.fn(),
      subscribe: vi.fn().mockReturnValue(() => {}),
      push: vi.fn(),
    },
    LEAD_DETAIL_QUERY_KEY: ['lead-detail'] as const,
  };
});

vi.mock('@/hooks/useLeadDetail', () => ({
  useLeadDetail: (...args: unknown[]) => mockUseLeadDetail(...args),
  LEAD_DETAIL_QUERY_KEY,
}));

vi.mock('@/utils/toast', () => ({
  toast: mockToast,
}));

vi.mock('@/api/supabaseClient', () => ({
  supabase: {
    storage: {
      from: vi.fn(() => ({
        createSignedUrl: vi.fn().mockResolvedValue({ data: { signedUrl: 'https://example.com/file.pdf' } }),
      })),
    },
    channel: vi.fn(() => channel),
    removeChannel: vi.fn(),
  },
}));

const sampleLeadDetail: LeadDetailType = {
  id: 'lead-1',
  status: 'new',
  source: 'Website',
  created_at: '2025-01-15T10:00:00Z',
  updated_at: null,
  notes: 'This is a test lead',
  contact: {
    id: 'contact-1',
    name: 'John Doe',
    company: 'Acme Corp',
    email: 'john@acme.com',
    phone: '+1234567890',
    city: 'Mumbai',
    type: 'customer',
  },
  timeline: [
    {
      id: 'timeline-1',
      type: 'call',
      title: 'Lead created',
      description: null,
      datetime: '2025-01-15T10:00:00Z',
      userName: null,
    },
  ],
  attachments: [
    {
      id: 'attach-1',
      file_name: 'document.pdf',
      file_path: 'lead-1/uuid-document.pdf',
      created_at: '2025-01-16T10:00:00Z',
      uploaded_by: null,
    },
  ],
  projects: [
    {
      id: 'opp-1',
      title: 'Luxury Resort Project',
      status: 'New',
      total_amount: 850000,
    },
  ],
};

const renderLeadDetail = (leadId = 'lead-1') => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  window.history.pushState({}, '', `/leads/${leadId}`);

  return render(
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Routes>
          <Route path="/leads/:id" element={<LeadDetail />} />
        </Routes>
      </BrowserRouter>
    </QueryClientProvider>
  );
};

beforeEach(() => {
  vi.clearAllMocks();
  mockUseLeadDetail.mockReturnValue({
    leadDetail: sampleLeadDetail,
    isLoading: false,
    error: null,
    refetch: vi.fn(),
    updateLead: {
      mutateAsync: vi.fn().mockResolvedValue(sampleLeadDetail),
      isLoading: false,
      error: null,
    },
    addAttachment: {
      mutateAsync: vi.fn().mockResolvedValue(sampleLeadDetail.attachments[0]),
      isLoading: false,
      error: null,
    },
    deleteAttachment: {
      mutateAsync: vi.fn().mockResolvedValue(undefined),
      isLoading: false,
      error: null,
    },
  });
});

describe('LeadDetail', () => {
  it('renders lead name and status', async () => {
    renderLeadDetail();
    expect(screen.getByText('John Doe')).toBeInTheDocument();
    expect(screen.getByText('new')).toBeInTheDocument();
  });

  it('renders contact information', () => {
    renderLeadDetail();
    expect(screen.getByText('john@acme.com')).toBeInTheDocument();
    expect(screen.getByText('+1234567890')).toBeInTheDocument();
  });

  it('renders notes section when notes exist', () => {
    renderLeadDetail();
    expect(screen.getByText('Notes')).toBeInTheDocument();
    expect(screen.getByText('This is a test lead')).toBeInTheDocument();
  });

  it('renders timeline section', () => {
    renderLeadDetail();
    expect(screen.getByText('Timeline')).toBeInTheDocument();
    expect(screen.getByText('Lead created')).toBeInTheDocument();
  });

  it('renders attachments section', () => {
    renderLeadDetail();
    expect(screen.getByText('Attachments')).toBeInTheDocument();
    expect(screen.getByText('document.pdf')).toBeInTheDocument();
  });

  it('renders related opportunities', () => {
    renderLeadDetail();
    expect(screen.getByText('Related Opportunities')).toBeInTheDocument();
    expect(screen.getByText('Luxury Resort Project')).toBeInTheDocument();
  });

  it('opens edit form when Edit Lead button is clicked', async () => {
    const user = userEvent.setup();
    renderLeadDetail();
    const editButton = screen.getByRole('button', { name: /Edit Lead/i });
    await user.click(editButton);
    expect(screen.getByText('Edit Lead')).toBeInTheDocument();
  });

  it('shows loading state', () => {
    mockUseLeadDetail.mockReturnValue({
      leadDetail: undefined,
      isLoading: true,
      error: null,
      refetch: vi.fn(),
      updateLead: { mutateAsync: vi.fn(), isLoading: false, error: null },
      addAttachment: { mutateAsync: vi.fn(), isLoading: false, error: null },
      deleteAttachment: { mutateAsync: vi.fn(), isLoading: false, error: null },
    });
    renderLeadDetail();
    // Should show loading skeleton
    expect(screen.queryByText('John Doe')).not.toBeInTheDocument();
  });

  it('shows error state', () => {
    mockUseLeadDetail.mockReturnValue({
      leadDetail: undefined,
      isLoading: false,
      error: { message: 'Failed to load lead' } as any,
      refetch: vi.fn(),
      updateLead: { mutateAsync: vi.fn(), isLoading: false, error: null },
      addAttachment: { mutateAsync: vi.fn(), isLoading: false, error: null },
      deleteAttachment: { mutateAsync: vi.fn(), isLoading: false, error: null },
    });
    renderLeadDetail();
    expect(screen.getByText(/Error loading lead/i)).toBeInTheDocument();
  });

  it('sets up realtime subscription', () => {
    renderLeadDetail();
    expect(channel.on).toHaveBeenCalled();
    expect(channel.subscribe).toHaveBeenCalled();
  });
});

