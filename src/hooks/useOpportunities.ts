import { useMemo } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { PostgrestError } from '@supabase/supabase-js';

import { supabase } from '@/api/supabaseClient';
import type { Opportunity, StageUpdateInput } from '@/types/opportunity';
import { OPPORTUNITY_STAGES } from '@/types/opportunity';

export const OPPORTUNITIES_QUERY_KEY = ['opportunities'];

const OPPORTUNITY_SELECT = `
  id,
  title,
  stage,
  expected_close_date,
  total_amount,
  assigned_to,
  created_by,
  updated_at,
  lead:lead_id (
    id,
    contact:contact_id (
      id,
      name,
      company,
      email,
      phone,
      city
    )
  ),
  items:opportunity_items (
    id,
    qty,
    unit_price,
    product:product_id (
      id,
      sku,
      name
    )
  )
`;

interface OpportunityRow {
  id: string;
  title: string;
  stage: string;
  expected_close_date: string | null;
  total_amount: number | null;
  assigned_to: string | null;
  created_by: string | null;
  updated_at: string | null;
  lead: {
    id: string;
    contact: {
      id: string;
      name: string;
      company: string | null;
      email: string | null;
      phone: string | null;
      city: string | null;
    } | null;
  } | null;
  items: Array<{
    id: string;
    qty: number;
    unit_price: number | null;
    product: {
      id: string;
      sku: string;
      name: string;
    } | null;
  }> | null;
}

const mapOpportunityRow = (row: OpportunityRow): Opportunity => ({
  id: row.id,
  title: row.title,
  stage: (row.stage as Opportunity['stage']) ?? 'New',
  expected_close_date: row.expected_close_date,
  total_amount: Number(row.total_amount ?? 0),
  assigned_to: row.assigned_to,
  created_by: row.created_by,
  updated_at: row.updated_at,
  lead: row.lead
    ? {
        id: row.lead.id,
        contact: row.lead.contact
          ? {
              id: row.lead.contact.id,
              name: row.lead.contact.name,
              company: row.lead.contact.company,
              email: row.lead.contact.email,
              phone: row.lead.contact.phone,
              city: row.lead.contact.city,
            }
          : null,
      }
    : null,
  items:
    row.items?.map((item) => ({
      id: item.id,
      qty: item.qty,
      unit_price: Number(item.unit_price ?? 0),
      product: item.product
        ? {
            id: item.product.id,
            sku: item.product.sku,
            name: item.product.name,
          }
        : null,
    })) ?? [],
});

const fetchOpportunities = async (): Promise<Opportunity[]> => {
  const { data, error } = await supabase
    .from('opportunities')
    .select(OPPORTUNITY_SELECT)
    .limit(200)
    .order('expected_close_date', { ascending: true, nullsFirst: false });

  if (error) {
    throw error;
  }

  const typedData = ((data ?? []) as unknown) as OpportunityRow[];
  return typedData.map(mapOpportunityRow);
};

const updateOpportunityStage = async ({ id, stage }: StageUpdateInput): Promise<void> => {
  const { error } = await supabase
    .from('opportunities')
    .update({ stage, updated_at: new Date().toISOString() })
    .eq('id', id);

  if (error) {
    throw error;
  }
};

export interface UseOpportunitiesResult {
  opportunities: Opportunity[];
  isLoading: boolean;
  error: PostgrestError | null;
  refetch: () => Promise<Opportunity[]>;
  updateStage: ReturnType<typeof useMutation<void, PostgrestError, StageUpdateInput>>;
}

export const useOpportunities = (): UseOpportunitiesResult => {
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: OPPORTUNITIES_QUERY_KEY,
    queryFn: fetchOpportunities,
    staleTime: 30_000,
  });

  const mutation = useMutation<void, PostgrestError, StageUpdateInput>({
    mutationFn: updateOpportunityStage,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: OPPORTUNITIES_QUERY_KEY });
    },
  });

  const sorted = useMemo(() => {
    if (!query.data) return [];
    const stageOrder = new Map(OPPORTUNITY_STAGES.map((stage, index) => [stage, index]));
    return [...query.data].sort((a, b) => {
      const stageComparison = (stageOrder.get(a.stage) ?? 0) - (stageOrder.get(b.stage) ?? 0);
      if (stageComparison !== 0) return stageComparison;
      const aDate = a.expected_close_date ? new Date(a.expected_close_date).getTime() : Infinity;
      const bDate = b.expected_close_date ? new Date(b.expected_close_date).getTime() : Infinity;
      return aDate - bDate;
    });
  }, [query.data]);

  return {
    opportunities: sorted,
    isLoading: query.isLoading,
    error: (query.error as PostgrestError | null) ?? null,
    refetch: async () => {
      const refreshed = await queryClient.fetchQuery({
        queryKey: OPPORTUNITIES_QUERY_KEY,
        queryFn: fetchOpportunities,
      });
      return refreshed;
    },
    updateStage: mutation,
  };
};

export type { Opportunity };
