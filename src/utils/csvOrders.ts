import type { Order } from '@/types/order';
import { downloadCsv } from './csv';

export const exportOrdersToCsv = (orders: Order[], filename?: string) => {
  const rows = orders.map((order) => {
    const customerName =
      order.opportunity?.lead?.contact?.name ??
      order.opportunity?.lead?.contact?.company ??
      'Unknown';

    return {
      'Order #': order.id.slice(0, 8),
      'Opportunity #': order.opportunity_id ? order.opportunity_id.slice(0, 8) : '',
      Customer: customerName,
      'Order Date': new Date(order.order_date).toLocaleDateString('en-IN'),
      Status: order.status,
      'Total Amount': order.total_amount,
      Currency: order.currency,
      'Item Count': order.items?.length ?? 0,
    };
  });

  const headers = [
    'Order #',
    'Opportunity #',
    'Customer',
    'Order Date',
    'Status',
    'Total Amount',
    'Currency',
    'Item Count',
  ];

  const csvFilename = filename ?? `orders-${new Date().toISOString().slice(0, 10)}.csv`;
  downloadCsv(csvFilename, rows, headers);
};


