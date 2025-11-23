import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { BrowserRouter } from 'react-router-dom';

import OrderForm, { type OrderFormData } from './OrderForm';
import { useProducts } from '@/hooks/useProducts';

vi.mock('@/hooks/useProducts', () => ({
  useProducts: vi.fn(),
}));

const mockOnSubmit = vi.fn();
const mockOnCancel = vi.fn();

const mockProducts = [
  {
    id: 'prod-1',
    sku: 'TILE-001',
    name: 'Ceramic White',
    size: '60x60',
    finish: 'Glossy',
    price: 1200,
    stock: 50,
    image_url: null,
    description: null,
    created_by: null,
    updated_by: null,
    created_at: '2025-01-01T10:00:00Z',
    updated_at: null,
  },
  {
    id: 'prod-2',
    sku: 'TILE-002',
    name: 'Porcelain Grey',
    size: '30x60',
    finish: 'Matte',
    price: 1500,
    stock: 10,
    image_url: null,
    description: null,
    created_by: null,
    updated_by: null,
    created_at: '2025-01-02T10:00:00Z',
    updated_at: null,
  },
];

const renderOrderForm = (props?: {
  onSubmit?: (data: OrderFormData) => Promise<void>;
  onCancel?: () => void;
  initialData?: Partial<OrderFormData>;
  opportunityId?: string | null;
  opportunityItems?: Array<{
    product_id?: string | null;
    qty: number;
    unit_price: number;
    sku?: string | null;
    name?: string | null;
  }>;
}) => {
  (useProducts as ReturnType<typeof vi.fn>).mockReturnValue({
    products: mockProducts,
    isLoading: false,
    error: null,
  });

  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <OrderForm
          onSubmit={props?.onSubmit || mockOnSubmit}
          onCancel={props?.onCancel || mockOnCancel}
          initialData={props?.initialData}
          opportunityId={props?.opportunityId}
          opportunityItems={props?.opportunityItems}
        />
      </BrowserRouter>
    </QueryClientProvider>
  );
};

describe('OrderForm', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders form fields', () => {
    renderOrderForm();
    expect(screen.getByLabelText(/Status/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Order Items/i)).toBeInTheDocument();
    expect(screen.getByText(/Add Item/i)).toBeInTheDocument();
  });

  it('shows "New Order" title when no initialData', () => {
    renderOrderForm();
    expect(screen.getByText('New Order')).toBeInTheDocument();
  });

  it('shows "Edit Order" title when initialData provided', () => {
    renderOrderForm({
      initialData: {
        id: 'order-1',
        status: 'draft',
        total_amount: 1000,
        currency: 'INR',
      },
    });
    expect(screen.getByText('Edit Order')).toBeInTheDocument();
  });

  it('pre-fills form with initialData', () => {
    renderOrderForm({
      initialData: {
        id: 'order-1',
        status: 'confirmed',
        notes: 'Test notes',
        items: [
          {
            id: 'item-1',
            order_id: 'order-1',
            product_id: 'prod-1',
            sku: 'TILE-001',
            name: 'Ceramic White',
            qty: 5,
            unit_price: 1200,
            line_total: 6000,
            created_at: '2025-01-01T10:00:00Z',
          },
        ],
        total_amount: 6000,
        currency: 'INR',
      },
    });

    expect(screen.getByLabelText(/Status/i)).toHaveValue('confirmed');
    expect(screen.getByLabelText(/Notes/i)).toHaveValue('Test notes');
  });

  it('pre-fills form with opportunityItems', () => {
    renderOrderForm({
      opportunityItems: [
        {
          product_id: 'prod-1',
          qty: 3,
          unit_price: 1200,
          sku: 'TILE-001',
          name: 'Ceramic White',
        },
      ],
    });

    const qtyInput = screen.getByDisplayValue('3');
    expect(qtyInput).toBeInTheDocument();
  });

  it('validates required fields on submit', async () => {
    const user = userEvent.setup();
    renderOrderForm();

    // Remove all items except one with invalid data
    const qtyInput = screen.getByLabelText(/Qty/i);
    await user.clear(qtyInput);
    await user.type(qtyInput, '0');

    const submitButton = screen.getByRole('button', { name: /Create Order|Update Order/i });
    await user.click(submitButton);

    expect(screen.getByText(/Quantity must be greater than 0/i)).toBeInTheDocument();
    expect(mockOnSubmit).not.toHaveBeenCalled();
  });

  it('adds new item when "Add Item" is clicked', async () => {
    const user = userEvent.setup();
    renderOrderForm();

    const addButton = screen.getByRole('button', { name: /Add Item/i });
    await user.click(addButton);

    const qtyInputs = screen.getAllByLabelText(/Qty/i);
    expect(qtyInputs.length).toBeGreaterThan(1);
  });

  it('removes item when remove button is clicked', async () => {
    const user = userEvent.setup();
    renderOrderForm({
      initialData: {
        id: 'order-1',
        items: [
          {
            id: 'item-1',
            order_id: 'order-1',
            product_id: 'prod-1',
            sku: 'TILE-001',
            name: 'Ceramic White',
            qty: 5,
            unit_price: 1200,
            line_total: 6000,
            created_at: '2025-01-01T10:00:00Z',
          },
          {
            id: 'item-2',
            order_id: 'order-1',
            product_id: 'prod-2',
            sku: 'TILE-002',
            name: 'Porcelain Grey',
            qty: 3,
            unit_price: 1500,
            line_total: 4500,
            created_at: '2025-01-01T10:00:00Z',
          },
        ],
      },
    });

    const removeButtons = screen.getAllByTitle(/Remove item/i);
    await user.click(removeButtons[0]);

    await waitFor(() => {
      const qtyInputs = screen.getAllByLabelText(/Qty/i);
      expect(qtyInputs.length).toBe(1);
    });
  });

  it('populates product SKU and name when product is selected', async () => {
    const user = userEvent.setup();
    renderOrderForm();

    const productSelect = screen.getAllByLabelText(/Product/i)[0];
    await user.selectOptions(productSelect, 'prod-1');

    await waitFor(() => {
      expect(screen.getByDisplayValue('TILE-001')).toBeInTheDocument();
      expect(screen.getByDisplayValue('Ceramic White')).toBeInTheDocument();
    });
  });

  it('recalculates total when quantity or price changes', async () => {
    const user = userEvent.setup();
    renderOrderForm();

    const qtyInput = screen.getByLabelText(/Qty/i);
    await user.clear(qtyInput);
    await user.type(qtyInput, '5');

    const priceInput = screen.getByLabelText(/Unit Price/i);
    await user.clear(priceInput);
    await user.type(priceInput, '1000');

    await waitFor(() => {
      const totalElement = screen.getByText(/Total Amount/i).closest('div');
      expect(totalElement).toHaveTextContent('5,000');
    });
  });

  it('calls onSubmit with form data on successful submission', async () => {
    const user = userEvent.setup();
    renderOrderForm();

    // Select a product
    const productSelect = screen.getAllByLabelText(/Product/i)[0];
    await user.selectOptions(productSelect, 'prod-1');

    await waitFor(() => {
      expect(screen.getByDisplayValue('TILE-001')).toBeInTheDocument();
    });

    const submitButton = screen.getByRole('button', { name: /Create Order/i });
    await user.click(submitButton);

    await waitFor(() => {
      expect(mockOnSubmit).toHaveBeenCalledWith(
        expect.objectContaining({
          status: 'draft',
          items: expect.arrayContaining([
            expect.objectContaining({
              product_id: 'prod-1',
              sku: 'TILE-001',
              name: 'Ceramic White',
              qty: expect.any(Number),
              unit_price: expect.any(Number),
            }),
          ]),
        })
      );
    });
  });

  it('calls onCancel when cancel button is clicked', async () => {
    const user = userEvent.setup();
    renderOrderForm();

    const cancelButton = screen.getByRole('button', { name: /Cancel/i });
    await user.click(cancelButton);

    expect(mockOnCancel).toHaveBeenCalledTimes(1);
  });
});


