import { useEffect } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { PostgrestError } from '@supabase/supabase-js';
import type { RealtimePostgresChangesPayload } from '@supabase/supabase-js';

import { supabase } from '@/api/supabaseClient';
import type { LeadRecord, LeadFilters } from '@/types/lead';
import { DASHBOARD_QUERY_KEY } from '@/hooks/useDashboardMetrics';
import { OPPORTUNITIES_QUERY_KEY } from '@/hooks/useOpportunities';

export const LEADS_QUERY_KEY = (filters: LeadFilters) => ['leads', filters];

const LEAD_SELECT = `
  id,
  status,
  source,
  created_at,
  updated_at,
  contact:contact_id (
    id,
    name,
    company,
    email,
    phone,
    city,
    type
  )
`;

interface LeadRow {
  id: string;
  status: string;
  source: string | null;
  created_at: string;
  updated_at: string | null;
  contact: {
    id: string;
    name: string;
    company: string | null;
    email: string | null;
    phone: string | null;
    city: string | null;
    type: string;
  } | null;
}

const mapLeadRow = (row: LeadRow): LeadRecord => ({
  id: row.id,
  status: (row.status as LeadRecord['status']) ?? 'new',
  source: row.source,
  created_at: row.created_at,
  updated_at: row.updated_at,
  contact: row.contact
    ? {
        id: row.contact.id,
        name: row.contact.name,
        company: row.contact.company,
        email: row.contact.email,
        phone: row.contact.phone,
        city: row.contact.city,
        type: (row.contact.type as LeadRecord['contact']['type']) ?? 'customer',
      }
    : null,
});

const getLeads = async (filters: LeadFilters = {}): Promise<LeadRecord[]> => {
  let query = supabase
    .from('leads')
    .select(LEAD_SELECT)
    .order('created_at', { ascending: false });

  // Apply filters
  if (filters.status) {
    query = query.eq('status', filters.status);
  }

  // Note: Supabase doesn't support direct filtering on nested relations with the dot notation.
  // We'll fetch all leads and filter client-side for city and company.
  // For search, we'll also do client-side filtering for better flexibility.
  const { data, error } = await query;

  if (error) {
    throw error;
  }

  let typedData = ((data ?? []) as unknown) as LeadRow[];
  let leads = typedData.map(mapLeadRow);

  // Apply client-side filters for nested relation fields
  if (filters.city) {
    leads = leads.filter((lead) => lead.contact?.city === filters.city);
  }

  if (filters.company) {
    const companyLower = filters.company.toLowerCase();
    leads = leads.filter(
      (lead) => lead.contact?.company?.toLowerCase().includes(companyLower)
    );
  }

  if (filters.search) {
    const searchLower = filters.search.toLowerCase();
    leads = leads.filter((lead) => {
      const name = lead.contact?.name?.toLowerCase() ?? '';
      const email = lead.contact?.email?.toLowerCase() ?? '';
      const phone = lead.contact?.phone?.toLowerCase() ?? '';
      return (
        name.includes(searchLower) ||
        email.includes(searchLower) ||
        phone.includes(searchLower)
      );
    });
  }

  return leads;
};

interface CreateLeadInput {
  name: string;
  email?: string;
  phone?: string;
  city?: string;
  company?: string;
  status?: LeadRecord['status'];
  source?: string;
  type?: 'customer' | 'architect';
  notes?: string;
}

const createLead = async (input: CreateLeadInput): Promise<LeadRecord> => {
  // First create the contact
  const { data: contactData, error: contactError } = await supabase
    .from('contacts')
    .insert({
      name: input.name,
      email: input.email ?? null,
      phone: input.phone ?? null,
      city: input.city ?? null,
      company: input.company ?? null,
      type: input.type ?? 'customer',
    })
    .select('id')
    .single();

  if (contactError) {
    throw contactError;
  }

  // Then create the lead
  const { data: leadData, error: leadError } = await supabase
    .from('leads')
    .insert({
      contact_id: contactData.id,
      status: input.status ?? 'new',
      source: input.source ?? null,
      notes: input.notes ?? null,
    })
    .select(LEAD_SELECT)
    .single();

  if (leadError) {
    throw leadError;
  }

  return mapLeadRow((leadData as unknown) as LeadRow);
};

interface UpdateLeadInput {
  id: string;
  status?: LeadRecord['status'];
  source?: string | null;
  name?: string;
  email?: string;
  phone?: string;
  city?: string;
  company?: string;
}

const updateLead = async (input: UpdateLeadInput): Promise<LeadRecord> => {
  // If contact fields are being updated, update the contact first
  if (input.name || input.email || input.phone || input.city || input.company) {
    const { data: leadData } = await supabase
      .from('leads')
      .select('contact_id')
      .eq('id', input.id)
      .single();

    if (leadData?.contact_id) {
      const contactUpdate: Record<string, unknown> = {};
      if (input.name !== undefined) contactUpdate.name = input.name;
      if (input.email !== undefined) contactUpdate.email = input.email;
      if (input.phone !== undefined) contactUpdate.phone = input.phone;
      if (input.city !== undefined) contactUpdate.city = input.city;
      if (input.company !== undefined) contactUpdate.company = input.company;

      const { error: contactError } = await supabase
        .from('contacts')
        .update(contactUpdate)
        .eq('id', leadData.contact_id);

      if (contactError) {
        throw contactError;
      }
    }
  }

  // Update the lead
  const leadUpdate: Record<string, unknown> = {
    updated_at: new Date().toISOString(),
  };
  if (input.status !== undefined) leadUpdate.status = input.status;
  if (input.source !== undefined) leadUpdate.source = input.source;

  const { data: leadData, error: leadError } = await supabase
    .from('leads')
    .update(leadUpdate)
    .eq('id', input.id)
    .select(LEAD_SELECT)
    .single();

  if (leadError) {
    throw leadError;
  }

  return mapLeadRow((leadData as unknown) as LeadRow);
};

const deleteLead = async (id: string): Promise<void> => {
  const { error } = await supabase.from('leads').delete().eq('id', id);

  if (error) {
    throw error;
  }
};

export interface UseLeadsResult {
  leads: LeadRecord[];
  isLoading: boolean;
  error: PostgrestError | null;
  refetch: () => Promise<LeadRecord[]>;
  createLead: ReturnType<typeof useMutation<LeadRecord, PostgrestError, CreateLeadInput>>;
  updateLead: ReturnType<typeof useMutation<LeadRecord, PostgrestError, UpdateLeadInput>>;
  deleteLead: ReturnType<typeof useMutation<void, PostgrestError, string>>;
}

export const useLeads = (filters: LeadFilters = {}): UseLeadsResult => {
  const queryClient = useQueryClient();
  const queryKey = LEADS_QUERY_KEY(filters);

  const query = useQuery({
    queryKey,
    queryFn: () => getLeads(filters),
    staleTime: 30_000,
  });

  // Realtime subscription
  useEffect(() => {
    const channel = supabase
      .channel('leads-list')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'leads' },
        (payload: RealtimePostgresChangesPayload<Record<string, unknown>>) => {
          if (payload.eventType === 'INSERT' || payload.eventType === 'UPDATE') {
            // Invalidate queries to refetch
            queryClient.invalidateQueries({ queryKey });
            queryClient.invalidateQueries({ queryKey: DASHBOARD_QUERY_KEY });
            queryClient.invalidateQueries({ queryKey: OPPORTUNITIES_QUERY_KEY });
          }

          if (payload.eventType === 'DELETE' && payload.old) {
            queryClient.setQueryData<LeadRecord[]>(queryKey, (current) =>
              current?.filter((lead) => lead.id !== payload.old?.id)
            );
            queryClient.invalidateQueries({ queryKey: DASHBOARD_QUERY_KEY });
            queryClient.invalidateQueries({ queryKey: OPPORTUNITIES_QUERY_KEY });
          }
        }
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [queryClient, queryKey]);

  const createLeadMutation = useMutation<LeadRecord, PostgrestError, CreateLeadInput>({
    mutationFn: createLead,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey });
      queryClient.invalidateQueries({ queryKey: DASHBOARD_QUERY_KEY });
      queryClient.invalidateQueries({ queryKey: OPPORTUNITIES_QUERY_KEY });
    },
  });

  const updateLeadMutation = useMutation<LeadRecord, PostgrestError, UpdateLeadInput>({
    mutationFn: updateLead,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey });
      queryClient.invalidateQueries({ queryKey: DASHBOARD_QUERY_KEY });
    },
  });

  const deleteLeadMutation = useMutation<void, PostgrestError, string>({
    mutationFn: deleteLead,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey });
      queryClient.invalidateQueries({ queryKey: DASHBOARD_QUERY_KEY });
      queryClient.invalidateQueries({ queryKey: OPPORTUNITIES_QUERY_KEY });
    },
  });

  return {
    leads: query.data ?? [],
    isLoading: query.isLoading,
    error: (query.error as PostgrestError | null) ?? null,
    refetch: async () => {
      const refreshed = await queryClient.fetchQuery({
        queryKey,
        queryFn: () => getLeads(filters),
      });
      return refreshed;
    },
    createLead: createLeadMutation,
    updateLead: updateLeadMutation,
    deleteLead: deleteLeadMutation,
  };
};

