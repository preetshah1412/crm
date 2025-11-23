import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, within, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { BrowserRouter } from 'react-router-dom';

import ProductsPage from './ProductsPage';
import type { Product } from '@/types/product';

const {
  mockUseProducts,
  mockUseAuth,
  mockToast,
  realtimeListeners,
  channel,
  PRODUCTS_QUERY_KEY,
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
    mockUseProducts: vi.fn(),
    mockUseAuth: vi.fn(),
    mockToast: {
      success: vi.fn(),
      error: vi.fn(),
      info: vi.fn(),
      subscribe: vi.fn().mockReturnValue(() => {}),
      push: vi.fn(),
    },
    PRODUCTS_QUERY_KEY: ['products'] as const,
  };
});

vi.mock('@/hooks/useProducts', () => ({
  useProducts: (...args: unknown[]) => mockUseProducts(...args),
  PRODUCTS_QUERY_KEY,
}));

vi.mock('@/utils/auth', () => ({
  useAuth: (...args: unknown[]) => mockUseAuth(...args),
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

const sampleProducts: Product[] = [
  {
    id: 'prod-1',
    sku: 'TILE-001',
    name: 'Premium Marble Tile',
    size: '60x60cm',
    finish: 'Polished',
    price: 850.0,
    stock: 50,
    image_url: 'https://example.com/image1.jpg',
    description: 'High-quality marble tile',
    created_by: null,
    updated_by: null,
    created_at: '2025-01-15T10:00:00Z',
    updated_at: null,
  },
  {
    id: 'prod-2',
    sku: 'TILE-002',
    name: 'Ceramic Tile',
    size: '30x30cm',
    finish: 'Matte',
    price: 250.0,
    stock: 100,
    image_url: null,
    description: null,
    created_by: null,
    updated_by: null,
    created_at: '2025-01-14T10:00:00Z',
    updated_at: null,
  },
  {
    id: 'prod-3',
    sku: 'TILE-003',
    name: 'Granite Tile',
    size: '60x60cm',
    finish: 'Polished',
    price: 1200.0,
    stock: 5,
    image_url: null,
    description: null,
    created_by: null,
    updated_by: null,
    created_at: '2025-01-13T10:00:00Z',
    updated_at: null,
  },
];

const renderProductsPage = () => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <ProductsPage />
      </BrowserRouter>
    </QueryClientProvider>
  );
};

beforeEach(() => {
  vi.clearAllMocks();
  mockUseAuth.mockReturnValue({
    user: { id: 'user-1', email: 'admin@example.com' },
    role: 'admin',
    loading: false,
    initialized: true,
  });
  mockUseProducts.mockReturnValue({
    products: sampleProducts,
    isLoading: false,
    error: null,
    refetch: vi.fn(),
    createProduct: {
      mutateAsync: vi.fn().mockResolvedValue(sampleProducts[0]),
      isLoading: false,
      error: null,
    },
    updateProduct: {
      mutateAsync: vi.fn(),
      isLoading: false,
      error: null,
    },
    deleteProduct: {
      mutateAsync: vi.fn(),
      isLoading: false,
      error: null,
    },
    uploadImage: {
      mutateAsync: vi.fn(),
      isLoading: false,
      error: null,
    },
    deleteImage: {
      mutateAsync: vi.fn(),
      isLoading: false,
      error: null,
    },
  });
});

describe('ProductsPage', () => {
  it('renders page header and title', () => {
    renderProductsPage();
    expect(screen.getByText('Products')).toBeInTheDocument();
    expect(screen.getByText(/Manage tile SKUs, pricing, and stock levels/i)).toBeInTheDocument();
  });

  it('renders "New Product" button for admin users', () => {
    renderProductsPage();
    expect(screen.getByRole('button', { name: /New Product/i })).toBeInTheDocument();
  });

  it('does not render "New Product" button for non-admin users', () => {
    mockUseAuth.mockReturnValue({
      user: { id: 'user-1', email: 'sales@example.com' },
      role: 'sales',
      loading: false,
      initialized: true,
    });
    renderProductsPage();
    expect(screen.queryByRole('button', { name: /New Product/i })).not.toBeInTheDocument();
  });

  it('renders search input', () => {
    renderProductsPage();
    const searchInput = screen.getByPlaceholderText(/Search by SKU or name/i);
    expect(searchInput).toBeInTheDocument();
  });

  it('renders filter dropdowns for finish and size', () => {
    renderProductsPage();
    expect(screen.getByLabelText(/Finish/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Size/i)).toBeInTheDocument();
  });

  it('renders sort dropdown', () => {
    renderProductsPage();
    expect(screen.getByLabelText(/Sort By/i)).toBeInTheDocument();
  });

  it('renders all products in the grid', () => {
    renderProductsPage();
    expect(screen.getByText('Premium Marble Tile')).toBeInTheDocument();
    expect(screen.getByText('Ceramic Tile')).toBeInTheDocument();
    expect(screen.getByText('Granite Tile')).toBeInTheDocument();
  });

  it('renders product details correctly', () => {
    renderProductsPage();
    expect(screen.getByText('TILE-001')).toBeInTheDocument();
    expect(screen.getByText('60x60cm')).toBeInTheDocument();
    expect(screen.getByText('Polished')).toBeInTheDocument();
  });

  it('renders stock badges', () => {
    renderProductsPage();
    expect(screen.getByText(/50 in stock/i)).toBeInTheDocument();
    expect(screen.getByText(/100 in stock/i)).toBeInTheDocument();
    expect(screen.getByText(/5 in stock/i)).toBeInTheDocument();
  });

  it('updates search input value when typed', async () => {
    const user = userEvent.setup();
    renderProductsPage();
    const searchInput = screen.getByPlaceholderText(/Search by SKU or name/i);
    await user.type(searchInput, 'Marble');
    expect(searchInput).toHaveValue('Marble');
  });

  it('filters products by finish', async () => {
    const user = userEvent.setup();
    renderProductsPage();
    const finishFilter = screen.getByLabelText(/Finish/i);
    await user.selectOptions(finishFilter, 'Polished');
    expect(finishFilter).toHaveValue('Polished');
  });

  it('filters products by size', async () => {
    const user = userEvent.setup();
    renderProductsPage();
    const sizeFilter = screen.getByLabelText(/Size/i);
    await user.selectOptions(sizeFilter, '60x60cm');
    expect(sizeFilter).toHaveValue('60x60cm');
  });

  it('changes sort order', async () => {
    const user = userEvent.setup();
    renderProductsPage();
    const sortSelect = screen.getByLabelText(/Sort By/i);
    await user.selectOptions(sortSelect, 'price_desc');
    expect(sortSelect).toHaveValue('price_desc');
  });

  it('opens ProductForm when "New Product" button is clicked', async () => {
    const user = userEvent.setup();
    renderProductsPage();
    const newProductButton = screen.getByRole('button', { name: /New Product/i });
    await user.click(newProductButton);
    expect(screen.getByText('New Product')).toBeInTheDocument();
  });

  it('closes ProductForm when cancel is clicked', async () => {
    const user = userEvent.setup();
    renderProductsPage();
    const newProductButton = screen.getByRole('button', { name: /New Product/i });
    await user.click(newProductButton);
    const cancelButton = screen.getByRole('button', { name: /Cancel/i });
    await user.click(cancelButton);
    await waitFor(() => {
      expect(screen.queryByText('New Product')).not.toBeInTheDocument();
    });
  });

  it('shows loading state', () => {
    mockUseProducts.mockReturnValue({
      products: [],
      isLoading: true,
      error: null,
      refetch: vi.fn(),
      createProduct: { mutateAsync: vi.fn(), isLoading: false, error: null },
      updateProduct: { mutateAsync: vi.fn(), isLoading: false, error: null },
      deleteProduct: { mutateAsync: vi.fn(), isLoading: false, error: null },
      uploadImage: { mutateAsync: vi.fn(), isLoading: false, error: null },
      deleteImage: { mutateAsync: vi.fn(), isLoading: false, error: null },
    });
    renderProductsPage();
    expect(screen.getByText(/Loading products/i)).toBeInTheDocument();
  });

  it('shows error state', () => {
    mockUseProducts.mockReturnValue({
      products: [],
      isLoading: false,
      error: { message: 'Failed to load products' } as any,
      refetch: vi.fn(),
      createProduct: { mutateAsync: vi.fn(), isLoading: false, error: null },
      updateProduct: { mutateAsync: vi.fn(), isLoading: false, error: null },
      deleteProduct: { mutateAsync: vi.fn(), isLoading: false, error: null },
      uploadImage: { mutateAsync: vi.fn(), isLoading: false, error: null },
      deleteImage: { mutateAsync: vi.fn(), isLoading: false, error: null },
    });
    renderProductsPage();
    expect(screen.getByText(/Error loading products/i)).toBeInTheDocument();
    expect(screen.getByText('Failed to load products')).toBeInTheDocument();
  });

  it('shows empty state when no products found', () => {
    mockUseProducts.mockReturnValue({
      products: [],
      isLoading: false,
      error: null,
      refetch: vi.fn(),
      createProduct: { mutateAsync: vi.fn(), isLoading: false, error: null },
      updateProduct: { mutateAsync: vi.fn(), isLoading: false, error: null },
      deleteProduct: { mutateAsync: vi.fn(), isLoading: false, error: null },
      uploadImage: { mutateAsync: vi.fn(), isLoading: false, error: null },
      deleteImage: { mutateAsync: vi.fn(), isLoading: false, error: null },
    });
    renderProductsPage();
    expect(screen.getByText(/No products found/i)).toBeInTheDocument();
  });

  it('sets up realtime subscription', () => {
    renderProductsPage();
    expect(channel.on).toHaveBeenCalled();
    expect(channel.subscribe).toHaveBeenCalled();
  });
});


