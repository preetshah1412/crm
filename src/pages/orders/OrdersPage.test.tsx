import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { BrowserRouter } from 'react-router-dom';

import OrdersPage from './OrdersPage';
import type { Order } from '@/types/order';
import { exportOrdersToCsv } from '@/utils/csvOrders';

vi.mock('@/utils/csvOrders', () => ({
  exportOrdersToCsv: vi.fn(),
}));

const mockUseOrders = vi.fn();
const mockUseAuth = vi.fn();
const mockToast = {
  success: vi.fn(),
  error: vi.fn(),
  info: vi.fn(),
};

vi.mock('@/hooks/useOrders', () => ({
  useOrders: (...args: unknown[]) => mockUseOrders(...args),
}));

vi.mock('@/utils/toast', () => ({
  toast: mockToast,
}));

vi.mock('@/utils/auth', () => ({
  useAuth: (...args: unknown[]) => mockUseAuth(...args),
}));

const sampleOrders: Order[] = [
  {
    id: 'order-1',
    opportunity_id: 'opp-1',
    user_id: 'user-1',
    order_date: '2025-01-15T10:00:00Z',
    status: 'confirmed',
    total_amount: 12000,
    currency: 'INR',
    notes: null,
    created_at: '2025-01-15T10:00:00Z',
    updated_at: null,
    opportunity: {
      id: 'opp-1',
      title: 'Sample Opportunity',
      lead: {
        id: 'lead-1',
        contact: {
          id: 'contact-1',
          name: 'John Doe',
          company: 'Acme Corp',
          email: 'john@acme.com',
        },
      },
    },
  },
  {
    id: 'order-2',
    opportunity_id: null,
    user_id: 'user-1',
    order_date: '2025-01-16T10:00:00Z',
    status: 'draft',
    total_amount: 8000,
    currency: 'INR',
    notes: 'Pending confirmation',
    created_at: '2025-01-16T10:00:00Z',
    updated_at: null,
    opportunity: null,
  },
];

const renderOrdersPage = (isAdmin: boolean = false) => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  mockUseAuth.mockReturnValue({ role: isAdmin ? 'admin' : 'sales' });

  return render(
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <OrdersPage />
      </BrowserRouter>
    </QueryClientProvider>
  );
};

describe('OrdersPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockUseOrders.mockReturnValue({
      orders: sampleOrders,
      total: sampleOrders.length,
      isLoading: false,
      error: null,
      refetch: vi.fn().mockResolvedValue({ orders: sampleOrders, total: sampleOrders.length }),
      createOrder: {
        mutateAsync: vi.fn().mockImplementation((order) =>
          Promise.resolve({ ...order, id: `new-order-${Date.now()}` })
        ),
      },
      updateOrder: { mutateAsync: vi.fn() },
      deleteOrder: { mutateAsync: vi.fn() },
      changeStatus: { mutateAsync: vi.fn() },
    });
  });

  it('renders orders table correctly', () => {
    renderOrdersPage();
    expect(screen.getByTestId('orders-table')).toBeInTheDocument();
    expect(screen.getByText('order-1'.slice(0, 8))).toBeInTheDocument();
    expect(screen.getByText('John Doe')).toBeInTheDocument();
  });

  it('shows "New Order" button for admin users', () => {
    renderOrdersPage(true);
    expect(screen.getByRole('button', { name: /New Order/i })).toBeInTheDocument();
  });

  it('does not show "New Order" button for sales users', () => {
    renderOrdersPage(false);
    expect(screen.queryByRole('button', { name: /New Order/i })).not.toBeInTheDocument();
  });

  it('filters orders by status', async () => {
    const user = userEvent.setup();
    renderOrdersPage();

    const statusFilter = screen.getByLabelText(/Status/i);
    await user.selectOptions(statusFilter, 'confirmed');

    expect(mockUseOrders).toHaveBeenCalledWith(
      expect.objectContaining({ status: 'confirmed' })
    );
  });

  it('searches orders by query', async () => {
    const user = userEvent.setup();
    renderOrdersPage();

    const searchInput = screen.getByPlaceholderText(/Search by order ID/i);
    await user.type(searchInput, 'order-1');

    await waitFor(() => {
      expect(mockUseOrders).toHaveBeenCalledWith(
        expect.objectContaining({ query: 'order-1' })
      );
    });
  });

  it('handles CSV export', async () => {
    const user = userEvent.setup();
    renderOrdersPage();

    const exportButton = screen.getByRole('button', { name: /Export CSV/i });
    await user.click(exportButton);

    expect(exportOrdersToCsv).toHaveBeenCalledWith(sampleOrders);
    expect(mockToast.success).toHaveBeenCalledWith(
      expect.objectContaining({ title: 'Export successful' })
    );
  });

  it('shows pagination controls when multiple pages', () => {
    mockUseOrders.mockReturnValue({
      orders: sampleOrders,
      total: 50,
      isLoading: false,
      error: null,
      refetch: vi.fn(),
      createOrder: { mutateAsync: vi.fn() },
      updateOrder: { mutateAsync: vi.fn() },
      deleteOrder: { mutateAsync: vi.fn() },
      changeStatus: { mutateAsync: vi.fn() },
    });

    renderOrdersPage();
    expect(screen.getByText(/Page 1 of/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Previous/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Next/i })).toBeInTheDocument();
  });

  it('changes page when pagination buttons are clicked', async () => {
    const user = userEvent.setup();
    mockUseOrders.mockReturnValue({
      orders: sampleOrders,
      total: 50,
      isLoading: false,
      error: null,
      refetch: vi.fn(),
      createOrder: { mutateAsync: vi.fn() },
      updateOrder: { mutateAsync: vi.fn() },
      deleteOrder: { mutateAsync: vi.fn() },
      changeStatus: { mutateAsync: vi.fn() },
    });

    renderOrdersPage();

    const nextButton = screen.getByRole('button', { name: /Next/i });
    await user.click(nextButton);

    expect(mockUseOrders).toHaveBeenCalledWith(
      expect.objectContaining({ page: 2 })
    );
  });

  it('shows loading state', () => {
    mockUseOrders.mockReturnValue({
      orders: [],
      total: 0,
      isLoading: true,
      error: null,
      refetch: vi.fn(),
      createOrder: { mutateAsync: vi.fn() },
      updateOrder: { mutateAsync: vi.fn() },
      deleteOrder: { mutateAsync: vi.fn() },
      changeStatus: { mutateAsync: vi.fn() },
    });

    renderOrdersPage();
    expect(screen.getByText(/Loading orders/i)).toBeInTheDocument();
  });

  it('shows error state', () => {
    mockUseOrders.mockReturnValue({
      orders: [],
      total: 0,
      isLoading: false,
      error: new Error('Failed to fetch'),
      refetch: vi.fn(),
      createOrder: { mutateAsync: vi.fn() },
      updateOrder: { mutateAsync: vi.fn() },
      deleteOrder: { mutateAsync: vi.fn() },
      changeStatus: { mutateAsync: vi.fn() },
    });

    renderOrdersPage();
    expect(screen.getByText(/Error loading orders/i)).toBeInTheDocument();
  });

  it('shows empty state when no orders', () => {
    mockUseOrders.mockReturnValue({
      orders: [],
      total: 0,
      isLoading: false,
      error: null,
      refetch: vi.fn(),
      createOrder: { mutateAsync: vi.fn() },
      updateOrder: { mutateAsync: vi.fn() },
      deleteOrder: { mutateAsync: vi.fn() },
      changeStatus: { mutateAsync: vi.fn() },
    });

    renderOrdersPage();
    expect(screen.getByText(/No orders found/i)).toBeInTheDocument();
  });
});

