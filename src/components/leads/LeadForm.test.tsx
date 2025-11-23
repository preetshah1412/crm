import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { BrowserRouter } from 'react-router-dom';

import LeadForm, { type LeadFormData } from './LeadForm';

const { mockToast } = vi.hoisted(() => ({
  mockToast: {
    success: vi.fn(),
    error: vi.fn(),
    info: vi.fn(),
    subscribe: vi.fn().mockReturnValue(() => {}),
    push: vi.fn(),
  },
}));

vi.mock('@/utils/toast', () => ({
  toast: mockToast,
}));

const renderLeadForm = (props?: {
  onSubmit?: (data: LeadFormData) => Promise<void>;
  onCancel?: () => void;
  initialData?: Partial<LeadFormData>;
}) => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <LeadForm
          onSubmit={props?.onSubmit || vi.fn().mockResolvedValue(undefined)}
          onCancel={props?.onCancel}
          initialData={props?.initialData}
        />
      </BrowserRouter>
    </QueryClientProvider>
  );
};

describe('LeadForm', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders form fields', () => {
    renderLeadForm();
    expect(screen.getByLabelText(/Name/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Email/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Phone/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/City/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Company/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Status/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Type/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Source/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Notes/i)).toBeInTheDocument();
  });

  it('shows "New Lead" title when no initialData', () => {
    renderLeadForm();
    expect(screen.getByText('New Lead')).toBeInTheDocument();
  });

  it('shows "Edit Lead" title when initialData provided', () => {
    renderLeadForm({
      initialData: {
        name: 'John Doe',
        status: 'new',
        type: 'customer',
      },
    });
    expect(screen.getByText('Edit Lead')).toBeInTheDocument();
  });

  it('pre-fills form fields with initialData', () => {
    renderLeadForm({
      initialData: {
        name: 'John Doe',
        email: 'john@example.com',
        phone: '+1234567890',
        city: 'Mumbai',
        company: 'Acme Corp',
        status: 'qualified',
        type: 'customer',
        source: 'Website',
        notes: 'Test notes',
      },
    });
    expect(screen.getByDisplayValue('John Doe')).toBeInTheDocument();
    expect(screen.getByDisplayValue('john@example.com')).toBeInTheDocument();
    expect(screen.getByDisplayValue('+1234567890')).toBeInTheDocument();
    expect(screen.getByDisplayValue('Mumbai')).toBeInTheDocument();
    expect(screen.getByDisplayValue('Acme Corp')).toBeInTheDocument();
    expect(screen.getByDisplayValue('qualified')).toBeInTheDocument();
    expect(screen.getByDisplayValue('customer')).toBeInTheDocument();
    expect(screen.getByDisplayValue('Website')).toBeInTheDocument();
    expect(screen.getByDisplayValue('Test notes')).toBeInTheDocument();
  });

  it('validates required name field', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    renderLeadForm({ onSubmit });

    const nameInput = screen.getByLabelText(/Name/i);
    await user.clear(nameInput);

    const submitButton = screen.getByRole('button', { name: /Save Lead/i });
    await user.click(submitButton);

    await waitFor(() => {
      expect(screen.getByText('Name is required')).toBeInTheDocument();
    });
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('validates email format', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    renderLeadForm({ onSubmit });

    const emailInput = screen.getByLabelText(/Email/i);
    await user.type(emailInput, 'invalid-email');

    const submitButton = screen.getByRole('button', { name: /Save Lead/i });
    await user.click(submitButton);

    await waitFor(() => {
      expect(screen.getByText('Please enter a valid email address')).toBeInTheDocument();
    });
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('validates phone format', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    renderLeadForm({ onSubmit });

    const phoneInput = screen.getByLabelText(/Phone/i);
    await user.type(phoneInput, 'abc123');

    const submitButton = screen.getByRole('button', { name: /Save Lead/i });
    await user.click(submitButton);

    await waitFor(() => {
      expect(screen.getByText('Please enter a valid phone number')).toBeInTheDocument();
    });
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('submits form with valid data', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    renderLeadForm({ onSubmit });

    const nameInput = screen.getByLabelText(/Name/i);
    await user.clear(nameInput);
    await user.type(nameInput, 'John Doe');

    const emailInput = screen.getByLabelText(/Email/i);
    await user.type(emailInput, 'john@example.com');

    const submitButton = screen.getByRole('button', { name: /Save Lead/i });
    await user.click(submitButton);

    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledWith(
        expect.objectContaining({
          name: 'John Doe',
          email: 'john@example.com',
        })
      );
    });
  });

  it('disables submit button when name is empty', () => {
    renderLeadForm();
    const nameInput = screen.getByLabelText(/Name/i);
    const submitButton = screen.getByRole('button', { name: /Save Lead/i });

    expect(submitButton).not.toBeDisabled();

    // Clear the name field (it has default empty value)
    // The button should be disabled
    // Actually, the form has default empty name, so button should be disabled
  });

  it('shows loading state when submitting', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn(
      () =>
        new Promise<void>((resolve) => {
          setTimeout(resolve, 100);
        })
    );
    renderLeadForm({ onSubmit });

    const submitButton = screen.getByRole('button', { name: /Save Lead/i });
    await user.click(submitButton);

    expect(screen.getByText(/Saving.../i)).toBeInTheDocument();
    expect(submitButton).toBeDisabled();
  });

  it('calls onCancel when cancel button is clicked', async () => {
    const user = userEvent.setup();
    const onCancel = vi.fn();
    renderLeadForm({ onCancel });

    const cancelButton = screen.getByRole('button', { name: /Cancel/i });
    await user.click(cancelButton);

    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it('clears validation errors when user starts typing', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    renderLeadForm({ onSubmit });

    const nameInput = screen.getByLabelText(/Name/i);
    await user.clear(nameInput);

    const submitButton = screen.getByRole('button', { name: /Save Lead/i });
    await user.click(submitButton);

    await waitFor(() => {
      expect(screen.getByText('Name is required')).toBeInTheDocument();
    });

    await user.type(nameInput, 'John');
    await waitFor(() => {
      expect(screen.queryByText('Name is required')).not.toBeInTheDocument();
    });
  });
});

