import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { BrowserRouter } from 'react-router-dom';

import CallForm, { type CallFormData } from './CallForm';
import { useLeads } from '@/hooks/useLeads';
import { useOpportunities } from '@/hooks/useOpportunities';

vi.mock('@/hooks/useLeads', () => ({
  useLeads: vi.fn(),
}));

vi.mock('@/hooks/useOpportunities', () => ({
  useOpportunities: vi.fn(),
}));

const mockOnSubmit = vi.fn();
const mockOnCancel = vi.fn();

const mockLeads = [
  {
    id: 'lead-1',
    status: 'new' as const,
    source: null,
    created_at: '2025-01-01T10:00:00Z',
    updated_at: null,
    contact: {
      id: 'contact-1',
      name: 'Jane Smith',
      company: 'Acme Corp',
      email: 'jane@acme.com',
      phone: '1234567890',
      city: 'Mumbai',
      type: 'customer' as const,
    },
  },
];

const mockOpportunities = [
  {
    id: 'opp-1',
    title: 'Large Order',
    stage: 'New' as const,
    expected_close_date: null,
    total_amount: 10000,
    assigned_to: null,
    created_by: null,
    updated_at: null,
    lead: null,
    items: [],
  },
];

const renderCallForm = (props?: {
  onSubmit?: (data: CallFormData) => Promise<void>;
  onCancel?: () => void;
  initialData?: Partial<CallFormData>;
  leadId?: string | null;
  opportunityId?: string | null;
}) => {
  (useLeads as ReturnType<typeof vi.fn>).mockReturnValue({
    leads: mockLeads,
    isLoading: false,
    error: null,
  });

  (useOpportunities as ReturnType<typeof vi.fn>).mockReturnValue({
    opportunities: mockOpportunities,
    isLoading: false,
    error: null,
  });

  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <CallForm
          onSubmit={props?.onSubmit || mockOnSubmit}
          onCancel={props?.onCancel || mockOnCancel}
          initialData={props?.initialData}
          leadId={props?.leadId}
          opportunityId={props?.opportunityId}
        />
      </BrowserRouter>
    </QueryClientProvider>
  );
};

describe('CallForm', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders form fields', () => {
    renderCallForm();
    expect(screen.getByLabelText(/Title/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Date & Time/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Duration/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Type/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Direction/i)).toBeInTheDocument();
  });

  it('shows validation errors for required fields', async () => {
    const user = userEvent.setup();
    renderCallForm();

    const titleInput = screen.getByLabelText(/Title/i);
    await user.clear(titleInput);

    await user.click(screen.getByRole('button', { name: /Create Call/i }));

    expect(screen.getByText(/Title is required/i)).toBeInTheDocument();
    expect(mockOnSubmit).not.toHaveBeenCalled();
  });

  it('calls onSubmit with form data on successful submission', async () => {
    const user = userEvent.setup();
    renderCallForm();

    await user.type(screen.getByLabelText(/Title/i), 'Test Call');
    await user.type(screen.getByLabelText(/Duration/i), '30');
    await user.selectOptions(screen.getByLabelText(/Type/i), 'meeting');
    await user.selectOptions(screen.getByLabelText(/Direction/i), 'inbound');

    await user.click(screen.getByRole('button', { name: /Create Call/i }));

    await waitFor(() => {
      expect(mockOnSubmit).toHaveBeenCalledWith(
        expect.objectContaining({
          title: 'Test Call',
          duration_minutes: 30,
          type: 'meeting',
          direction: 'inbound',
        })
      );
    });
  });

  it('pre-fills form with initialData', () => {
    renderCallForm({
      initialData: {
        id: 'call-1',
        title: 'Existing Call',
        datetime: '2025-01-15T10:00:00Z',
        duration_seconds: 600,
        type: 'meeting',
        direction: 'inbound',
        notes: 'Test notes',
      },
    });

    expect(screen.getByLabelText(/Title/i)).toHaveValue('Existing Call');
    expect(screen.getByLabelText(/Type/i)).toHaveValue('meeting');
    expect(screen.getByLabelText(/Direction/i)).toHaveValue('inbound');
  });

  it('calls onCancel when cancel button is clicked', async () => {
    const user = userEvent.setup();
    renderCallForm();

    await user.click(screen.getByRole('button', { name: /Cancel/i }));
    expect(mockOnCancel).toHaveBeenCalledTimes(1);
  });
});

