import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { BrowserRouter } from 'react-router-dom';

import UserForm, { type UserFormData } from './UserForm';

const mockOnSubmit = vi.fn();
const mockOnCancel = vi.fn();

const renderUserForm = (props?: {
  onSubmit?: (data: UserFormData) => Promise<void>;
  onCancel?: () => void;
  initialData?: Partial<UserFormData>;
}) => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <UserForm
          onSubmit={props?.onSubmit || mockOnSubmit}
          onCancel={props?.onCancel || mockOnCancel}
          initialData={props?.initialData}
        />
      </BrowserRouter>
    </QueryClientProvider>
  );
};

describe('UserForm', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders form fields for new user', () => {
    renderUserForm();
    expect(screen.getByLabelText(/Name/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Email/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Password/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Role/i)).toBeInTheDocument();
  });

  it('pre-fills form for edit mode', () => {
    renderUserForm({
      initialData: {
        id: 'user-1',
        name: 'John Doe',
        email: 'john@example.com',
        role: 'admin',
        phone: '+91 1234567890',
      },
    });

    expect(screen.getByDisplayValue('John Doe')).toBeInTheDocument();
    expect(screen.getByDisplayValue('john@example.com')).toBeInTheDocument();
    expect(screen.getByDisplayValue('admin')).toBeInTheDocument();
    expect(screen.queryByLabelText(/Password/i)).not.toBeInTheDocument();
  });

  it('validates required fields', async () => {
    const user = userEvent.setup();
    renderUserForm();

    await user.click(screen.getByRole('button', { name: /Create User/i }));

    expect(screen.getByText(/Name is required/i)).toBeInTheDocument();
    expect(screen.getByText(/Email is required/i)).toBeInTheDocument();
    expect(screen.getByText(/Password is required/i)).toBeInTheDocument();
    expect(mockOnSubmit).not.toHaveBeenCalled();
  });

  it('validates password length', async () => {
    const user = userEvent.setup();
    renderUserForm();

    await user.type(screen.getByLabelText(/Name/i), 'John Doe');
    await user.type(screen.getByLabelText(/Email/i), 'john@example.com');
    await user.type(screen.getByLabelText(/Password/i), '123');

    await user.click(screen.getByRole('button', { name: /Create User/i }));

    expect(screen.getByText(/Password must be at least 6 characters/i)).toBeInTheDocument();
    expect(mockOnSubmit).not.toHaveBeenCalled();
  });

  it('calls onSubmit with form data on successful submission', async () => {
    const user = userEvent.setup();
    renderUserForm();

    await user.type(screen.getByLabelText(/Name/i), 'John Doe');
    await user.type(screen.getByLabelText(/Email/i), 'john@example.com');
    await user.type(screen.getByLabelText(/Password/i), 'password123');
    await user.selectOptions(screen.getByLabelText(/Role/i), 'admin');

    await user.click(screen.getByRole('button', { name: /Create User/i }));

    await waitFor(() => {
      expect(mockOnSubmit).toHaveBeenCalledWith(
        expect.objectContaining({
          name: 'John Doe',
          email: 'john@example.com',
          password: 'password123',
          role: 'admin',
        })
      );
    });
  });

  it('calls onCancel when cancel button is clicked', async () => {
    const user = userEvent.setup();
    renderUserForm();

    await user.click(screen.getByRole('button', { name: /Cancel/i }));
    expect(mockOnCancel).toHaveBeenCalledTimes(1);
  });
});

