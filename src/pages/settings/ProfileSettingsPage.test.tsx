import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { BrowserRouter } from 'react-router-dom';

import ProfileSettingsPage from './ProfileSettingsPage';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { uploadAvatar } from '@/utils/avatar';

vi.mock('@/hooks/useCurrentUser', () => ({
  useCurrentUser: vi.fn(),
}));

vi.mock('@/utils/avatar', () => ({
  uploadAvatar: vi.fn(),
  deleteAvatar: vi.fn(),
  validateAvatarFile: vi.fn(),
}));

vi.mock('@/utils/toast', () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
  },
}));

const mockProfile = {
  id: 'user-1',
  name: 'John Doe',
  email: 'john@example.com',
  phone: '+91 1234567890',
  role: 'sales' as const,
  avatar_url: null,
};

const renderProfileSettingsPage = () => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <ProfileSettingsPage />
      </BrowserRouter>
    </QueryClientProvider>
  );
};

describe('ProfileSettingsPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    (useCurrentUser as ReturnType<typeof vi.fn>).mockReturnValue({
      profile: mockProfile,
      isLoading: false,
      error: null,
      updateProfile: {
        mutateAsync: vi.fn().mockResolvedValue(mockProfile),
      },
    });
  });

  it('renders profile form with user data', () => {
    renderProfileSettingsPage();
    expect(screen.getByDisplayValue('John Doe')).toBeInTheDocument();
    expect(screen.getByDisplayValue('john@example.com')).toBeInTheDocument();
    expect(screen.getByDisplayValue('+91 1234567890')).toBeInTheDocument();
  });

  it('shows loading state', () => {
    (useCurrentUser as ReturnType<typeof vi.fn>).mockReturnValue({
      profile: null,
      isLoading: true,
      error: null,
      updateProfile: { mutateAsync: vi.fn() },
    });
    renderProfileSettingsPage();
    expect(screen.getByText(/Loading/i)).toBeInTheDocument();
  });

  it('updates profile on form submit', async () => {
    const user = userEvent.setup();
    const updateProfileMock = vi.fn().mockResolvedValue(mockProfile);
    (useCurrentUser as ReturnType<typeof vi.fn>).mockReturnValue({
      profile: mockProfile,
      isLoading: false,
      error: null,
      updateProfile: { mutateAsync: updateProfileMock },
    });

    renderProfileSettingsPage();

    const nameInput = screen.getByDisplayValue('John Doe');
    await user.clear(nameInput);
    await user.type(nameInput, 'Jane Doe');

    await user.click(screen.getByRole('button', { name: /Save Changes/i }));

    await waitFor(() => {
      expect(updateProfileMock).toHaveBeenCalledWith(
        expect.objectContaining({
          name: 'Jane Doe',
        })
      );
    });
  });

  it('validates required fields', async () => {
    const user = userEvent.setup();
    renderProfileSettingsPage();

    const nameInput = screen.getByDisplayValue('John Doe');
    await user.clear(nameInput);

    await user.click(screen.getByRole('button', { name: /Save Changes/i }));

    expect(screen.getByText(/Name is required/i)).toBeInTheDocument();
  });
});

