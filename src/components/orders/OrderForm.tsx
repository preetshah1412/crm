import { useState, useEffect, useMemo } from 'react';
import { Plus, X, Trash2 } from 'lucide-react';

import type { Order, OrderItem as OrderItemType } from '@/types/order';
import type { Product } from '@/types/product';
import { useProducts } from '@/hooks/useProducts';

interface OrderFormProps {
  onSubmit: (data: OrderFormData) => Promise<void>;
  onCancel?: () => void;
  initialData?: Partial<Order>;
  opportunityId?: string | null;
  opportunityItems?: Array<{
    product_id?: string | null;
    qty: number;
    unit_price: number;
    sku?: string | null;
    name?: string | null;
  }>;
}

export interface OrderFormData {
  opportunity_id?: string | null;
  status: string;
  notes?: string | null;
  items: Array<{
    product_id?: string | null;
    sku?: string | null;
    name?: string | null;
    qty: number;
    unit_price: number;
  }>;
}

const currencyFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 2,
});

interface OrderItemForm {
  id: string;
  product_id: string | null;
  sku: string | null;
  name: string | null;
  qty: number;
  unit_price: number;
}

export const OrderForm = ({
  onSubmit,
  onCancel,
  initialData,
  opportunityId,
  opportunityItems,
}: OrderFormProps) => {
  const { products } = useProducts({}, 'name_asc');
  const [status, setStatus] = useState<string>(initialData?.status ?? 'draft');
  const [notes, setNotes] = useState<string>(initialData?.notes ?? '');
  const [items, setItems] = useState<OrderItemForm[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Initialize items from initialData or opportunityItems
  useEffect(() => {
    if (initialData?.items && initialData.items.length > 0) {
      setItems(
        initialData.items.map((item) => ({
          id: item.id,
          product_id: item.product_id,
          sku: item.sku,
          name: item.name,
          qty: item.qty,
          unit_price: item.unit_price,
        }))
      );
    } else if (opportunityItems && opportunityItems.length > 0) {
      setItems(
        opportunityItems.map((item, idx) => ({
          id: `new-${idx}`,
          product_id: item.product_id ?? null,
          sku: item.sku ?? null,
          name: item.name ?? null,
          qty: item.qty,
          unit_price: item.unit_price,
        }))
      );
    } else {
      setItems([
        {
          id: 'new-0',
          product_id: null,
          sku: null,
          name: null,
          qty: 1,
          unit_price: 0,
        },
      ]);
    }
  }, [initialData, opportunityItems]);

  const total = useMemo(() => {
    return items.reduce((sum, item) => sum + item.qty * item.unit_price, 0);
  }, [items]);

  const validate = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (items.length === 0) {
      newErrors.items = 'At least one item is required';
    }

    items.forEach((item, idx) => {
      if (!item.product_id && (!item.sku || !item.name)) {
        newErrors[`item-${idx}-product`] = 'Product or SKU/Name is required';
      }

      if (item.qty <= 0) {
        newErrors[`item-${idx}-qty`] = 'Quantity must be greater than 0';
      }

      if (item.unit_price < 0) {
        newErrors[`item-${idx}-price`] = 'Price must be greater than or equal to 0';
      }
    });

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (!validate()) {
      return;
    }

    setIsSubmitting(true);
    try {
      await onSubmit({
        opportunity_id: opportunityId ?? initialData?.opportunity_id ?? null,
        status,
        notes: notes.trim() || null,
        items: items.map((item) => ({
          product_id: item.product_id,
          sku: item.sku,
          name: item.name,
          qty: item.qty,
          unit_price: item.unit_price,
        })),
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleAddItem = () => {
    setItems([
      ...items,
      {
        id: `new-${Date.now()}`,
        product_id: null,
        sku: null,
        name: null,
        qty: 1,
        unit_price: 0,
      },
    ]);
  };

  const handleRemoveItem = (id: string) => {
    if (items.length > 1) {
      setItems(items.filter((item) => item.id !== id));
    }
  };

  const handleItemChange = (id: string, field: keyof OrderItemForm, value: unknown) => {
    setItems(
      items.map((item) => {
        if (item.id !== id) return item;

        const updated = { ...item, [field]: value };

        // If product is selected, populate SKU and name
        if (field === 'product_id' && value) {
          const product = products.find((p) => p.id === value);
          if (product) {
            updated.sku = product.sku;
            updated.name = product.name;
            updated.unit_price = product.price;
          }
        }

        return updated;
      })
    );

    // Clear errors for this field
    const errorKey = `item-${items.findIndex((i) => i.id === id)}-${field}`;
    if (errors[errorKey]) {
      setErrors((prev) => {
        const newErrors = { ...prev };
        delete newErrors[errorKey];
        return newErrors;
      });
    }
  };

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-lg">
      <h2 className="text-xl font-semibold text-slate-900 mb-4">
        {initialData?.id ? 'Edit Order' : 'New Order'}
      </h2>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Status */}
        <div>
          <label htmlFor="status" className="block text-sm font-medium text-slate-700 mb-1">
            Status
          </label>
          <select
            id="status"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500"
          >
            <option value="draft">Draft</option>
            <option value="confirmed">Confirmed</option>
            <option value="shipped">Shipped</option>
            <option value="completed">Completed</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </div>

        {/* Order Items */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <label className="block text-sm font-medium text-slate-700">Order Items</label>
            <button
              type="button"
              onClick={handleAddItem}
              className="flex items-center gap-1 text-sm text-brand-600 hover:text-brand-700"
            >
              <Plus className="h-4 w-4" />
              Add Item
            </button>
          </div>

          {errors.items && <p className="text-sm text-red-600 mb-2">{errors.items}</p>}

          <div className="space-y-3">
            {items.map((item, idx) => (
              <div
                key={item.id}
                className="grid grid-cols-12 gap-3 rounded-lg border border-slate-200 bg-slate-50 p-3"
              >
                {/* Product Select */}
                <div className="col-span-12 md:col-span-4">
                  <label className="block text-xs font-medium text-slate-600 mb-1">Product</label>
                  <select
                    value={item.product_id ?? ''}
                    onChange={(e) => handleItemChange(item.id, 'product_id', e.target.value || null)}
                    className="w-full rounded-lg border border-slate-300 px-2 py-1.5 text-sm focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500"
                  >
                    <option value="">Select Product</option>
                    {products.map((product) => (
                      <option key={product.id} value={product.id}>
                        {product.sku} - {product.name}
                      </option>
                    ))}
                  </select>
                  {errors[`item-${idx}-product`] && (
                    <p className="mt-1 text-xs text-red-600">{errors[`item-${idx}-product`]}</p>
                  )}
                </div>

                {/* Manual SKU/Name (if no product selected) */}
                {!item.product_id && (
                  <>
                    <div className="col-span-12 md:col-span-2">
                      <label className="block text-xs font-medium text-slate-600 mb-1">SKU</label>
                      <input
                        type="text"
                        value={item.sku ?? ''}
                        onChange={(e) => handleItemChange(item.id, 'sku', e.target.value || null)}
                        placeholder="SKU"
                        className="w-full rounded-lg border border-slate-300 px-2 py-1.5 text-sm focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500"
                      />
                    </div>
                    <div className="col-span-12 md:col-span-2">
                      <label className="block text-xs font-medium text-slate-600 mb-1">Name</label>
                      <input
                        type="text"
                        value={item.name ?? ''}
                        onChange={(e) => handleItemChange(item.id, 'name', e.target.value || null)}
                        placeholder="Product Name"
                        className="w-full rounded-lg border border-slate-300 px-2 py-1.5 text-sm focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500"
                      />
                    </div>
                  </>
                )}

                {/* Quantity */}
                <div className="col-span-12 md:col-span-2">
                  <label className="block text-xs font-medium text-slate-600 mb-1">Qty</label>
                  <input
                    type="number"
                    min="1"
                    value={item.qty}
                    onChange={(e) => handleItemChange(item.id, 'qty', Number(e.target.value) || 1)}
                    className="w-full rounded-lg border border-slate-300 px-2 py-1.5 text-sm focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500"
                  />
                  {errors[`item-${idx}-qty`] && (
                    <p className="mt-1 text-xs text-red-600">{errors[`item-${idx}-qty`]}</p>
                  )}
                </div>

                {/* Unit Price */}
                <div className="col-span-12 md:col-span-2">
                  <label className="block text-xs font-medium text-slate-600 mb-1">Unit Price</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={item.unit_price}
                    onChange={(e) => handleItemChange(item.id, 'unit_price', Number(e.target.value) || 0)}
                    className="w-full rounded-lg border border-slate-300 px-2 py-1.5 text-sm focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500"
                  />
                  {errors[`item-${idx}-price`] && (
                    <p className="mt-1 text-xs text-red-600">{errors[`item-${idx}-price`]}</p>
                  )}
                </div>

                {/* Line Total */}
                <div className="col-span-12 md:col-span-1 flex items-end">
                  <div className="w-full">
                    <label className="block text-xs font-medium text-slate-600 mb-1">Total</label>
                    <p className="text-sm font-semibold text-slate-900">
                      {currencyFormatter.format(item.qty * item.unit_price)}
                    </p>
                  </div>
                </div>

                {/* Remove Button */}
                <div className="col-span-12 md:col-span-1 flex items-end">
                  {items.length > 1 && (
                    <button
                      type="button"
                      onClick={() => handleRemoveItem(item.id)}
                      className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                      title="Remove item"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Total */}
        <div className="border-t border-slate-200 pt-4">
          <div className="flex items-center justify-between">
            <span className="text-lg font-semibold text-slate-900">Total Amount</span>
            <span className="text-xl font-bold text-slate-900">{currencyFormatter.format(total)}</span>
          </div>
        </div>

        {/* Notes */}
        <div>
          <label htmlFor="notes" className="block text-sm font-medium text-slate-700 mb-1">
            Notes
          </label>
          <textarea
            id="notes"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows={3}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500"
            placeholder="Additional notes..."
          />
        </div>

        {/* Actions */}
        <div className="flex items-center justify-end gap-3 pt-4">
          {onCancel && (
            <button
              type="button"
              onClick={onCancel}
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
          )}
          <button
            type="submit"
            disabled={isSubmitting || items.length === 0}
            className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isSubmitting ? 'Saving...' : initialData?.id ? 'Update Order' : 'Create Order'}
          </button>
        </div>
      </form>
    </div>
  );
};

export default OrderForm;


