import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { BrowserRouter } from 'react-router-dom';

import ProductForm, { type ProductFormData } from './ProductForm';
import type { Product } from '@/types/product';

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

const sampleProduct: Product = {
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
};

const renderProductForm = (props?: {
  onSubmit?: (data: ProductFormData) => Promise<void>;
  onCancel?: () => void;
  initialData?: Partial<Product>;
  onImageUpload?: (file: File) => Promise<string>;
  onImageDelete?: (imageUrl: string) => Promise<void>;
}) => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <ProductForm
          onSubmit={props?.onSubmit || vi.fn().mockResolvedValue(undefined)}
          onCancel={props?.onCancel}
          initialData={props?.initialData}
          onImageUpload={props?.onImageUpload}
          onImageDelete={props?.onImageDelete}
        />
      </BrowserRouter>
    </QueryClientProvider>
  );
};

describe('ProductForm', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders form fields', () => {
    renderProductForm();
    expect(screen.getByLabelText(/SKU/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Product Name/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Size/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Finish/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Price/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Stock/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Description/i)).toBeInTheDocument();
  });

  it('shows "New Product" title when no initialData', () => {
    renderProductForm();
    expect(screen.getByText('New Product')).toBeInTheDocument();
  });

  it('shows "Edit Product" title when initialData provided', () => {
    renderProductForm({
      initialData: {
        id: 'prod-1',
        sku: 'TILE-001',
        name: 'Premium Marble Tile',
        price: 850,
        stock: 50,
        created_at: '2025-01-15T10:00:00Z',
        updated_at: null,
      },
    });
    expect(screen.getByText('Edit Product')).toBeInTheDocument();
  });

  it('pre-fills form fields with initialData', () => {
    renderProductForm({
      initialData: sampleProduct,
    });
    expect(screen.getByDisplayValue('TILE-001')).toBeInTheDocument();
    expect(screen.getByDisplayValue('Premium Marble Tile')).toBeInTheDocument();
    expect(screen.getByDisplayValue('60x60cm')).toBeInTheDocument();
    expect(screen.getByDisplayValue('Polished')).toBeInTheDocument();
    expect(screen.getByDisplayValue('850')).toBeInTheDocument();
    expect(screen.getByDisplayValue('50')).toBeInTheDocument();
    expect(screen.getByDisplayValue('High-quality marble tile')).toBeInTheDocument();
  });

  it('validates required SKU field', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    renderProductForm({ onSubmit });

    const skuInput = screen.getByLabelText(/SKU/i);
    await user.clear(skuInput);

    const submitButton = screen.getByRole('button', { name: /Create Product|Update Product/i });
    await user.click(submitButton);

    await waitFor(() => {
      expect(screen.getByText('SKU is required')).toBeInTheDocument();
    });
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('validates required name field', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    renderProductForm({ onSubmit });

    const nameInput = screen.getByLabelText(/Product Name/i);
    await user.clear(nameInput);

    const submitButton = screen.getByRole('button', { name: /Create Product|Update Product/i });
    await user.click(submitButton);

    await waitFor(() => {
      expect(screen.getByText('Product name is required')).toBeInTheDocument();
    });
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('validates price is not negative', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    renderProductForm({ onSubmit });

    const priceInput = screen.getByLabelText(/Price/i);
    await user.clear(priceInput);
    await user.type(priceInput, '-100');

    const submitButton = screen.getByRole('button', { name: /Create Product|Update Product/i });
    await user.click(submitButton);

    await waitFor(() => {
      expect(screen.getByText('Price must be greater than or equal to 0')).toBeInTheDocument();
    });
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('validates stock is not negative', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    renderProductForm({ onSubmit });

    const stockInput = screen.getByLabelText(/Stock/i);
    await user.clear(stockInput);
    await user.type(stockInput, '-10');

    const submitButton = screen.getByRole('button', { name: /Create Product|Update Product/i });
    await user.click(submitButton);

    await waitFor(() => {
      expect(screen.getByText('Stock must be greater than or equal to 0')).toBeInTheDocument();
    });
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('submits form with valid data', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    renderProductForm({ onSubmit });

    const skuInput = screen.getByLabelText(/SKU/i);
    await user.clear(skuInput);
    await user.type(skuInput, 'TILE-999');

    const nameInput = screen.getByLabelText(/Product Name/i);
    await user.clear(nameInput);
    await user.type(nameInput, 'Test Tile');

    const priceInput = screen.getByLabelText(/Price/i);
    await user.clear(priceInput);
    await user.type(priceInput, '500');

    const submitButton = screen.getByRole('button', { name: /Create Product/i });
    await user.click(submitButton);

    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledWith(
        expect.objectContaining({
          sku: 'TILE-999',
          name: 'Test Tile',
          price: 500,
        })
      );
    });
  });

  it('disables submit button when required fields are empty', () => {
    renderProductForm();
    const skuInput = screen.getByLabelText(/SKU/i);
    const nameInput = screen.getByLabelText(/Product Name/i);
    const submitButton = screen.getByRole('button', { name: /Create Product|Update Product/i });

    // Clear both required fields
    skuInput.value = '';
    nameInput.value = '';

    expect(submitButton).toBeDisabled();
  });

  it('shows loading state when submitting', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn(
      () =>
        new Promise<void>((resolve) => {
          setTimeout(resolve, 100);
        })
    );
    renderProductForm({ onSubmit });

    const submitButton = screen.getByRole('button', { name: /Create Product|Update Product/i });
    await user.click(submitButton);

    expect(screen.getByText(/Saving.../i)).toBeInTheDocument();
    expect(submitButton).toBeDisabled();
  });

  it('calls onCancel when cancel button is clicked', async () => {
    const user = userEvent.setup();
    const onCancel = vi.fn();
    renderProductForm({ onCancel });

    const cancelButton = screen.getByRole('button', { name: /Cancel/i });
    await user.click(cancelButton);

    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it('shows image upload component when onImageUpload is provided', () => {
    const onImageUpload = vi.fn().mockResolvedValue('https://example.com/image.jpg');
    renderProductForm({ onImageUpload });
    // Image upload should be visible
    expect(screen.queryByText(/Click to upload/i)).toBeInTheDocument();
  });

  it('does not show image upload component when onImageUpload is not provided', () => {
    renderProductForm();
    // Image upload should not be visible for new products
    expect(screen.queryByText(/Click to upload/i)).not.toBeInTheDocument();
  });

  it('clears validation errors when user starts typing', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    renderProductForm({ onSubmit });

    const skuInput = screen.getByLabelText(/SKU/i);
    await user.clear(skuInput);

    const submitButton = screen.getByRole('button', { name: /Create Product|Update Product/i });
    await user.click(submitButton);

    await waitFor(() => {
      expect(screen.getByText('SKU is required')).toBeInTheDocument();
    });

    await user.type(skuInput, 'TILE-999');
    await waitFor(() => {
      expect(screen.queryByText('SKU is required')).not.toBeInTheDocument();
    });
  });
});


