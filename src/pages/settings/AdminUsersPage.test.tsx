import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { BrowserRouter } from 'react-router-dom';

import AdminUsersPage from './AdminUsersPage';
import { useUsers } from '@/hooks/useUsers';
import { useAuth } from '@/utils/auth';

vi.mock('@/hooks/useUsers', () => ({
  useUsers: vi.fn(),
}));

vi.mock('@/utils/auth', () => ({
  useAuth: vi.fn(),
}));

vi.mock('@/utils/toast', () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
  },
}));

const mockUsers = [
  {
    id: 'user-1',
    name: 'John Doe',
    email: 'john@example.com',
    role: 'admin' as const,
    phone: '+91 1234567890',
    avatar_url: null,
    disabled: false,
    created_at: '2025-01-01T10:00:00Z',
    updated_at: null,
  },
  {
    id: 'user-2',
    name: 'Jane Smith',
    email: 'jane@example.com',
    role: 'sales' as const,
    phone: null,
    avatar_url: null,
    disabled: false,
    created_at: '2025-01-02T10:00:00Z',
    updated_at: null,
  },
];

const renderAdminUsersPage = () => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  (useAuth as ReturnType<typeof vi.fn>).mockReturnValue({ role: 'admin' });

  return render(
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <AdminUsersPage />
      </BrowserRouter>
    </QueryClientProvider>
  );
};

describe('AdminUsersPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    (useUsers as ReturnType<typeof vi.fn>).mockReturnValue({
      users: mockUsers,
      isLoading: false,
      error: null,
      createUser: {
        mutateAsync: vi.fn().mockResolvedValue(mockUsers[0]),
      },
      updateUser: {
        mutateAsync: vi.fn().mockResolvedValue(mockUsers[0]),
      },
      deleteUser: {
        mutateAsync: vi.fn().mockResolvedValue(undefined),
      },
    });
  });

  it('renders users table', () => {
    renderAdminUsersPage();
    expect(screen.getByTestId('users-table')).toBeInTheDocument();
    expect(screen.getByText('John Doe')).toBeInTheDocument();
    expect(screen.getByText('Jane Smith')).toBeInTheDocument();
  });

  it('opens new user form when button is clicked', async () => {
    const user = userEvent.setup();
    renderAdminUsersPage();

    await user.click(screen.getByRole('button', { name: /New User/i }));
    expect(screen.getByText('New User')).toBeInTheDocument();
  });

  it('filters users by search', async () => {
    const user = userEvent.setup();
    renderAdminUsersPage();

    const searchInput = screen.getByPlaceholderText(/Search by name or email/i);
    await user.type(searchInput, 'john');

    await waitFor(() => {
      expect(useUsers).toHaveBeenCalledWith(
        expect.objectContaining({ search: 'john' })
      );
    });
  });

  it('filters users by role', async () => {
    const user = userEvent.setup();
    renderAdminUsersPage();

    const roleFilter = screen.getByLabelText(/Role/i);
    await user.selectOptions(roleFilter, 'admin');

    await waitFor(() => {
      expect(useUsers).toHaveBeenCalledWith(
        expect.objectContaining({ role: 'admin' })
      );
    });
  });

  it('shows loading state', () => {
    (useUsers as ReturnType<typeof vi.fn>).mockReturnValue({
      users: [],
      isLoading: true,
      error: null,
      createUser: { mutateAsync: vi.fn() },
      updateUser: { mutateAsync: vi.fn() },
      deleteUser: { mutateAsync: vi.fn() },
    });
    renderAdminUsersPage();
    expect(screen.getByText(/Loading users/i)).toBeInTheDocument();
  });
});

