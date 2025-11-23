import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { BrowserRouter } from 'react-router-dom';

import CallDetail from './CallDetail';
import type { Call } from '@/types/call';
import { supabase } from '@/api/supabaseClient';

vi.mock('@/api/supabaseClient', () => ({
  supabase: {
    storage: {
      from: vi.fn(() => ({
        createSignedUrl: vi.fn().mockResolvedValue({
          data: { signedUrl: 'https://example.com/signed-url.mp3' },
          error: null,
        }),
      })),
    },
  },
}));

const mockUseCallDetail = vi.fn();
const mockUseCalls = vi.fn();
const mockToast = {
  success: vi.fn(),
  error: vi.fn(),
};

vi.mock('@/hooks/useCalls', () => ({
  useCallDetail: (...args: unknown[]) => mockUseCallDetail(...args),
  useCalls: (...args: unknown[]) => mockUseCalls(...args),
}));

vi.mock('@/utils/toast', () => ({
  toast: mockToast,
}));

vi.mock('@/utils/auth', () => ({
  useAuth: vi.fn().mockReturnValue({ role: 'sales' }),
}));

const sampleCall: Call = {
  id: 'call-1',
  user_id: 'user-1',
  lead_id: 'lead-1',
  opportunity_id: null,
  title: 'Follow-up call',
  datetime: '2025-01-15T10:00:00Z',
  duration_seconds: 300,
  type: 'call',
  direction: 'outbound',
  notes: 'Discussed pricing options',
  recording_path: 'call-recordings/call-1/recording.mp3',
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
};

const renderCallDetail = () => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <CallDetail />
      </BrowserRouter>
    </QueryClientProvider>
  );
};

describe('CallDetail', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockUseCallDetail.mockReturnValue({
      call: sampleCall,
      isLoading: false,
      error: null,
      refetch: vi.fn().mockResolvedValue(sampleCall),
    });
    mockUseCalls.mockReturnValue({
      updateCall: {
        mutateAsync: vi.fn().mockResolvedValue(sampleCall),
      },
      deleteCall: {
        mutateAsync: vi.fn().mockResolvedValue(undefined),
      },
    });
  });

  it('renders call information', () => {
    renderCallDetail();
    expect(screen.getByText('Follow-up call')).toBeInTheDocument();
    expect(screen.getByText('Discussed pricing options')).toBeInTheDocument();
  });

  it('shows loading state', () => {
    mockUseCallDetail.mockReturnValue({
      call: undefined,
      isLoading: true,
      error: null,
      refetch: vi.fn(),
    });
    renderCallDetail();
    expect(screen.getByText(/Loading/i)).toBeInTheDocument();
  });

  it('shows error state', () => {
    mockUseCallDetail.mockReturnValue({
      call: undefined,
      isLoading: false,
      error: new Error('Call not found'),
      refetch: vi.fn(),
    });
    renderCallDetail();
    expect(screen.getByText(/Error loading call/i)).toBeInTheDocument();
  });

  it('opens edit form when edit button is clicked', async () => {
    const user = userEvent.setup();
    renderCallDetail();

    await user.click(screen.getByRole('button', { name: /Edit/i }));
    expect(screen.getByText('Edit Call')).toBeInTheDocument();
  });

  it('loads signed URL for recording', async () => {
    renderCallDetail();
    await waitFor(() => {
      expect(supabase.storage.from).toHaveBeenCalledWith('call-recordings');
    });
  });
});

