import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ShoppingCart } from 'lucide-react';

import type { Opportunity } from '@/types/opportunity';
import { useOrders } from '@/hooks/useOrders';
import { useOpportunities } from '@/hooks/useOpportunities';
import OrderForm, { type OrderFormData } from './OrderForm';
import { toast } from '@/utils/toast';

interface ConvertOpportunityButtonProps {
  opportunity: Opportunity;
}

export const ConvertOpportunityButton = ({ opportunity }: ConvertOpportunityButtonProps) => {
  const navigate = useNavigate();
  const [showModal, setShowModal] = useState(false);
  const { createOrder } = useOrders();
  const { updateStage } = useOpportunities();

  const handleConvert = async (data: OrderFormData) => {
    try {
      // Create order from opportunity
      const newOrder = await createOrder.mutateAsync({
        opportunity_id: opportunity.id,
        status: 'confirmed',
        notes: data.notes,
        items: data.items.map((item) => ({
          product_id: item.product_id,
          sku: item.sku,
          name: item.name,
          qty: item.qty,
          unit_price: item.unit_price,
        })),
      });

      // Optionally update opportunity stage to "Won"
      if (opportunity.stage !== 'Won') {
        try {
          await updateStage.mutateAsync({
            id: opportunity.id,
            stage: 'Won',
          });
        } catch (err) {
          console.warn('Failed to update opportunity stage:', err);
          // Don't fail the whole operation if this fails
        }
      }

      toast.success({
        title: 'Order created',
        description: `Order has been created from opportunity "${opportunity.title}".`,
      });

      setShowModal(false);
      navigate(`/orders/${newOrder.id}`);
    } catch (err) {
      toast.error({
        title: 'Failed to create order',
        description: err instanceof Error ? err.message : 'An error occurred',
      });
    }
  };

  // Prepare opportunity items for the form
  const opportunityItems = opportunity.items.map((item) => ({
    product_id: item.product?.id ?? null,
    sku: item.product?.sku ?? null,
    name: item.product?.name ?? null,
    qty: item.qty,
    unit_price: item.unit_price,
  }));

  return (
    <>
      <button
        type="button"
        onClick={() => setShowModal(true)}
        className="flex w-full items-center gap-2 text-sm text-slate-600 hover:bg-slate-50 px-4 py-2 text-left"
      >
        <ShoppingCart className="h-4 w-4" />
        Convert to Order
      </button>

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 p-4">
          <div className="w-full max-w-4xl max-h-[90vh] overflow-y-auto">
            <OrderForm
              onSubmit={handleConvert}
              onCancel={() => setShowModal(false)}
              opportunityId={opportunity.id}
              opportunityItems={opportunityItems}
            />
          </div>
        </div>
      )}
    </>
  );
};

export default ConvertOpportunityButton;

