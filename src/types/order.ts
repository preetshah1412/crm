export type OrderStatus = 'draft' | 'confirmed' | 'shipped' | 'completed' | 'cancelled';

export const ORDER_STATUSES: OrderStatus[] = ['draft', 'confirmed', 'shipped', 'completed', 'cancelled'];

export interface OrderItem {
  id: string;
  order_id: string;
  product_id: string | null;
  sku: string | null;
  name: string | null;
  qty: number;
  unit_price: number;
  line_total: number;
  created_at: string;
}

export interface OrderLog {
  id: string;
  order_id: string;
  user_id: string | null;
  status_from: string | null;
  status_to: string | null;
  notes: string | null;
  created_at: string;
  user?: {
    id: string;
    name: string | null;
    email: string;
  } | null;
}

export interface Order {
  id: string;
  opportunity_id: string | null;
  user_id: string | null;
  order_date: string;
  status: OrderStatus;
  total_amount: number;
  currency: string;
  notes: string | null;
  created_at: string;
  updated_at: string | null;
  opportunity?: {
    id: string;
    title: string;
    lead?: {
      id: string;
      contact?: {
        id: string;
        name: string;
        company: string | null;
        email: string | null;
      } | null;
    } | null;
  } | null;
  items?: OrderItem[];
  logs?: OrderLog[];
}

export interface OrderFilters {
  status?: OrderStatus;
  from?: string; // ISO date string
  to?: string; // ISO date string
  query?: string; // Search by order id, opportunity id, or customer name
  page?: number;
  perPage?: number;
}

export interface OrderCreateInput {
  opportunity_id?: string | null;
  user_id?: string | null;
  order_date?: string;
  status?: OrderStatus;
  notes?: string | null;
  items: Array<{
    product_id?: string | null;
    sku?: string | null;
    name?: string | null;
    qty: number;
    unit_price: number;
  }>;
}

export interface OrderUpdateInput {
  id: string;
  status?: OrderStatus;
  notes?: string | null;
  items?: Array<{
    id?: string;
    product_id?: string | null;
    sku?: string | null;
    name?: string | null;
    qty: number;
    unit_price: number;
  }>;
}


