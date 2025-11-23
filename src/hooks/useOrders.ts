import { useEffect } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { PostgrestError, RealtimePostgresChangesPayload } from '@supabase/supabase-js';

import { supabase } from '@/api/supabaseClient';
import type {
  Order,
  OrderItem,
  OrderLog,
  OrderFilters,
  OrderCreateInput,
  OrderUpdateInput,
} from '@/types/order';
import { DASHBOARD_QUERY_KEY } from '@/hooks/useDashboardMetrics';
import { OPPORTUNITIES_QUERY_KEY } from '@/hooks/useOpportunities';
import { useAuth } from '@/utils/auth';

export const ORDERS_QUERY_KEY = (filters: OrderFilters) => ['orders', filters];

const ORDER_SELECT = `
  id,
  opportunity_id,
  user_id,
  order_date,
  status,
  total_amount,
  currency,
  notes,
  created_at,
  updated_at,
  opportunity:opportunity_id (
    id,
    title,
    lead:lead_id (
      id,
      contact:contact_id (
        id,
        name,
        company,
        email
      )
    )
  )
`;

interface OrderRow {
  id: string;
  opportunity_id: string | null;
  user_id: string | null;
  order_date: string;
  status: string;
  total_amount: number | string;
  currency: string;
  notes: string | null;
  created_at: string;
  updated_at: string | null;
  opportunity: {
    id: string;
    title: string;
    lead: {
      id: string;
      contact: {
        id: string;
        name: string;
        company: string | null;
        email: string | null;
      } | null;
    } | null;
  } | null;
}

const mapOrderRow = (row: OrderRow): Order => ({
  id: row.id,
  opportunity_id: row.opportunity_id,
  user_id: row.user_id,
  order_date: row.order_date,
  status: (row.status as Order['status']) ?? 'draft',
  total_amount: Number(row.total_amount ?? 0),
  currency: row.currency ?? 'INR',
  notes: row.notes,
  created_at: row.created_at,
  updated_at: row.updated_at,
  opportunity: row.opportunity
    ? {
        id: row.opportunity.id,
        title: row.opportunity.title,
        lead: row.opportunity.lead
          ? {
              id: row.opportunity.lead.id,
              contact: row.opportunity.lead.contact
                ? {
                    id: row.opportunity.lead.contact.id,
                    name: row.opportunity.lead.contact.name,
                    company: row.opportunity.lead.contact.company,
                    email: row.opportunity.lead.contact.email,
                  }
                : null,
            }
          : null,
      }
    : null,
});

interface OrdersListResponse {
  orders: Order[];
  total: number;
}

const listOrders = async (filters: OrderFilters = {}): Promise<OrdersListResponse> => {
  const page = filters.page ?? 1;
  const perPage = filters.perPage ?? 50;
  const from = (page - 1) * perPage;

  let query = supabase.from('orders').select(ORDER_SELECT, { count: 'exact' });

  // Apply filters
  if (filters.status) {
    query = query.eq('status', filters.status);
  }

  if (filters.from) {
    query = query.gte('order_date', filters.from);
  }

  if (filters.to) {
    query = query.lte('order_date', filters.to);
  }

  if (filters.query) {
    const searchLower = filters.query.toLowerCase();
    query = query.or(
      `id.ilike.%${searchLower}%,opportunity_id.ilike.%${searchLower}%,opportunity:opportunity_id.lead:lead_id.contact:contact_id.name.ilike.%${searchLower}%`
    );
  }

  // Apply pagination
  query = query
    .order('order_date', { ascending: false })
    .range(from, from + perPage - 1);

  const { data, error, count } = await query;

  if (error) {
    throw error;
  }

  const typedData = ((data ?? []) as unknown) as OrderRow[];
  return {
    orders: typedData.map(mapOrderRow),
    total: count ?? 0,
  };
};

const getOrder = async (id: string): Promise<Order> => {
  // Fetch order with items and logs
  const { data: orderData, error: orderError } = await supabase
    .from('orders')
    .select(ORDER_SELECT)
    .eq('id', id)
    .single();

  if (orderError) {
    throw orderError;
  }

  const order = mapOrderRow((orderData as unknown) as OrderRow);

  // Fetch order items
  const { data: itemsData, error: itemsError } = await supabase
    .from('order_items')
    .select('*')
    .eq('order_id', id)
    .order('created_at', { ascending: true });

  if (itemsError && itemsError.code !== 'PGRST116') {
    throw itemsError;
  }

  // Fetch order logs
  const { data: logsData, error: logsError } = await supabase
    .from('order_logs')
    .select(`
      *,
      user:user_id (
        id,
        name,
        email
      )
    `)
    .eq('order_id', id)
    .order('created_at', { ascending: false });

  if (logsError && logsError.code !== 'PGRST116') {
    throw logsError;
  }

  return {
    ...order,
    items: (itemsData ?? []).map((item) => ({
      id: item.id,
      order_id: item.order_id,
      product_id: item.product_id,
      sku: item.sku,
      name: item.name,
      qty: item.qty,
      unit_price: Number(item.unit_price),
      line_total: Number(item.line_total),
      created_at: item.created_at,
    })),
    logs: (logsData ?? []).map((log) => ({
      id: log.id,
      order_id: log.order_id,
      user_id: log.user_id,
      status_from: log.status_from,
      status_to: log.status_to,
      notes: log.notes,
      created_at: log.created_at,
      user: log.user
        ? {
            id: log.user.id,
            name: log.user.name,
            email: log.user.email,
          }
        : null,
    })),
  };
};

const createOrder = async (input: OrderCreateInput): Promise<Order> => {
  const { user } = await supabase.auth.getUser();
  const userId = user?.id ?? null;

  // Calculate total from items
  const totalAmount = input.items.reduce(
    (sum, item) => sum + item.qty * item.unit_price,
    0
  );

  // Create order
  const { data: orderData, error: orderError } = await supabase
    .from('orders')
    .insert({
      opportunity_id: input.opportunity_id ?? null,
      user_id: input.user_id ?? userId,
      order_date: input.order_date ?? new Date().toISOString(),
      status: input.status ?? 'draft',
      total_amount: totalAmount,
      currency: 'INR',
      notes: input.notes ?? null,
    })
    .select(ORDER_SELECT)
    .single();

  if (orderError) {
    throw orderError;
  }

  const orderId = (orderData as { id: string }).id;

  // Create order items
  const itemsToInsert = input.items.map((item) => ({
    order_id: orderId,
    product_id: item.product_id ?? null,
    sku: item.sku ?? null,
    name: item.name ?? null,
    qty: item.qty,
    unit_price: item.unit_price,
    line_total: item.qty * item.unit_price,
  }));

  const { error: itemsError } = await supabase.from('order_items').insert(itemsToInsert);

  if (itemsError) {
    // Clean up order if items insert fails
    await supabase.from('orders').delete().eq('id', orderId);
    throw itemsError;
  }

  // Create initial log entry
  if (input.status) {
    await supabase.from('order_logs').insert({
      order_id: orderId,
      user_id: userId,
      status_to: input.status,
      notes: 'Order created',
    });
  }

  // Return full order
  return getOrder(orderId);
};

const updateOrder = async (input: OrderUpdateInput): Promise<Order> => {
  const { user } = await supabase.auth.getUser();
  const userId = user?.id ?? null;

  const updateData: Record<string, unknown> = {
    updated_at: new Date().toISOString(),
  };

  if (input.status !== undefined) {
    // Get current status before update
    const { data: currentOrder } = await supabase
      .from('orders')
      .select('status')
      .eq('id', input.id)
      .single();

    updateData.status = input.status;

    // Log status change
    if (currentOrder && currentOrder.status !== input.status) {
      await supabase.from('order_logs').insert({
        order_id: input.id,
        user_id: userId,
        status_from: currentOrder.status,
        status_to: input.status,
        notes: input.notes ?? null,
      });
    }
  }

  if (input.notes !== undefined && input.status === undefined) {
    updateData.notes = input.notes;
  }

  // Update items if provided
  if (input.items) {
    // Delete existing items
    await supabase.from('order_items').delete().eq('order_id', input.id);

    // Insert new items
    const itemsToInsert = input.items.map((item) => ({
      order_id: input.id,
      product_id: item.product_id ?? null,
      sku: item.sku ?? null,
      name: item.name ?? null,
      qty: item.qty,
      unit_price: item.unit_price,
      line_total: item.qty * item.unit_price,
    }));

    const { error: itemsError } = await supabase.from('order_items').insert(itemsToInsert);

    if (itemsError) {
      throw itemsError;
    }

    // Recalculate total
    const totalAmount = input.items.reduce(
      (sum, item) => sum + item.qty * item.unit_price,
      0
    );
    updateData.total_amount = totalAmount;
  }

  const { error: updateError } = await supabase
    .from('orders')
    .update(updateData)
    .eq('id', input.id);

  if (updateError) {
    throw updateError;
  }

  return getOrder(input.id);
};

const deleteOrder = async (id: string): Promise<void> => {
  const { error } = await supabase.from('orders').delete().eq('id', id);

  if (error) {
    throw error;
  }
};

const changeOrderStatus = async (id: string, newStatus: Order['status']): Promise<Order> => {
  return updateOrder({ id, status: newStatus });
};

export interface UseOrdersResult {
  orders: Order[];
  total: number;
  isLoading: boolean;
  error: PostgrestError | null;
  refetch: () => Promise<OrdersListResponse>;
  createOrder: ReturnType<typeof useMutation<Order, PostgrestError, OrderCreateInput>>;
  updateOrder: ReturnType<typeof useMutation<Order, PostgrestError, OrderUpdateInput>>;
  deleteOrder: ReturnType<typeof useMutation<void, PostgrestError, string>>;
  changeStatus: ReturnType<typeof useMutation<Order, PostgrestError, { id: string; status: Order['status'] }>>;
}

export const useOrders = (filters: OrderFilters = {}): UseOrdersResult => {
  const queryClient = useQueryClient();
  const queryKey = ORDERS_QUERY_KEY(filters);

  const query = useQuery({
    queryKey,
    queryFn: () => listOrders(filters),
    staleTime: 30_000,
  });

  // Realtime subscription
  useEffect(() => {
    const channel = supabase
      .channel('orders-list')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'orders' },
        (payload: RealtimePostgresChangesPayload<Record<string, unknown>>) => {
          if (payload.eventType === 'INSERT' || payload.eventType === 'UPDATE') {
            queryClient.invalidateQueries({ queryKey });
            queryClient.invalidateQueries({ queryKey: DASHBOARD_QUERY_KEY });
          }

          if (payload.eventType === 'DELETE' && payload.old) {
            queryClient.setQueryData<OrdersListResponse>(queryKey, (current) => {
              if (!current) return current;
              return {
                ...current,
                orders: current.orders.filter((order) => order.id !== payload.old?.id),
                total: current.total - 1,
              };
            });
            queryClient.invalidateQueries({ queryKey: DASHBOARD_QUERY_KEY });
          }
        }
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [queryClient, queryKey]);

  const createOrderMutation = useMutation<Order, PostgrestError, OrderCreateInput>({
    mutationFn: createOrder,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey });
      queryClient.invalidateQueries({ queryKey: DASHBOARD_QUERY_KEY });
      queryClient.invalidateQueries({ queryKey: OPPORTUNITIES_QUERY_KEY });
    },
  });

  const updateOrderMutation = useMutation<Order, PostgrestError, OrderUpdateInput>({
    mutationFn: updateOrder,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey });
      queryClient.invalidateQueries({ queryKey: DASHBOARD_QUERY_KEY });
      queryClient.invalidateQueries({ queryKey: OPPORTUNITIES_QUERY_KEY });
    },
  });

  const deleteOrderMutation = useMutation<void, PostgrestError, string>({
    mutationFn: deleteOrder,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey });
      queryClient.invalidateQueries({ queryKey: DASHBOARD_QUERY_KEY });
    },
  });

  const changeStatusMutation = useMutation<Order, PostgrestError, { id: string; status: Order['status'] }>({
    mutationFn: ({ id, status }) => changeOrderStatus(id, status),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey });
      queryClient.invalidateQueries({ queryKey: DASHBOARD_QUERY_KEY });
      queryClient.invalidateQueries({ queryKey: OPPORTUNITIES_QUERY_KEY });
    },
  });

  return {
    orders: query.data?.orders ?? [],
    total: query.data?.total ?? 0,
    isLoading: query.isLoading,
    error: (query.error as PostgrestError | null) ?? null,
    refetch: async () => {
      const refreshed = await queryClient.fetchQuery({
        queryKey,
        queryFn: () => listOrders(filters),
      });
      return refreshed;
    },
    createOrder: createOrderMutation,
    updateOrder: updateOrderMutation,
    deleteOrder: deleteOrderMutation,
    changeStatus: changeStatusMutation,
  };
};

export const ORDER_DETAIL_QUERY_KEY = (id: string) => ['order', id];

export interface UseOrderDetailResult {
  order: Order | undefined;
  isLoading: boolean;
  error: PostgrestError | null;
  refetch: () => Promise<Order>;
}

export const useOrderDetail = (id: string): UseOrderDetailResult => {
  const queryClient = useQueryClient();
  const queryKey = ORDER_DETAIL_QUERY_KEY(id);

  const query = useQuery({
    queryKey,
    queryFn: () => getOrder(id),
    enabled: !!id,
    staleTime: 30_000,
  });

  // Realtime subscription for single order
  useEffect(() => {
    if (!id) return;

    const channel = supabase
      .channel(`order-detail-${id}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'orders', filter: `id=eq.${id}` },
        () => {
          queryClient.invalidateQueries({ queryKey });
        }
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [id, queryClient, queryKey]);

  return {
    order: query.data,
    isLoading: query.isLoading,
    error: (query.error as PostgrestError | null) ?? null,
    refetch: async () => {
      const refreshed = await queryClient.fetchQuery({
        queryKey,
        queryFn: () => getOrder(id),
      });
      return refreshed;
    },
  };
};


