import { useEffect } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { PostgrestError, RealtimePostgresChangesPayload } from '@supabase/supabase-js';

import { supabase } from '@/api/supabaseClient';
import type { Call, CallFilters, CallCreateInput, CallUpdateInput } from '@/types/call';
import { DASHBOARD_QUERY_KEY } from '@/hooks/useDashboardMetrics';
import { LEADS_QUERY_KEY } from '@/hooks/useLeads';
import { OPPORTUNITIES_QUERY_KEY } from '@/hooks/useOpportunities';

export const CALLS_QUERY_KEY = (filters: CallFilters) => ['calls', filters];
export const CALL_DETAIL_QUERY_KEY = (id: string) => ['call', id];

const CALL_SELECT = `
  id,
  user_id,
  lead_id,
  opportunity_id,
  title,
  datetime,
  duration_seconds,
  type,
  direction,
  notes,
  recording_path,
  created_at,
  updated_at,
  user:user_id (
    id,
    name,
    email
  ),
  lead:lead_id (
    id,
    contact:contact_id (
      id,
      name,
      company
    )
  ),
  opportunity:opportunity_id (
    id,
    title
  )
`;

interface CallRow {
  id: string;
  user_id: string | null;
  lead_id: string | null;
  opportunity_id: string | null;
  title: string | null;
  datetime: string;
  duration_seconds: number | null;
  type: string;
  direction: string;
  notes: string | null;
  recording_path: string | null;
  created_at: string;
  updated_at: string | null;
  user: {
    id: string;
    name: string | null;
    email: string;
  } | null;
  lead: {
    id: string;
    contact: {
      id: string;
      name: string;
      company: string | null;
    } | null;
  } | null;
  opportunity: {
    id: string;
    title: string;
  } | null;
}

const mapCallRow = (row: CallRow): Call => ({
  id: row.id,
  user_id: row.user_id,
  lead_id: row.lead_id,
  opportunity_id: row.opportunity_id,
  title: row.title,
  datetime: row.datetime,
  duration_seconds: row.duration_seconds ?? 0,
  type: (row.type as Call['type']) ?? 'call',
  direction: (row.direction as Call['direction']) ?? 'outbound',
  notes: row.notes,
  recording_path: row.recording_path,
  created_at: row.created_at,
  updated_at: row.updated_at,
  user: row.user
    ? {
        id: row.user.id,
        name: row.user.name,
        email: row.user.email,
      }
    : null,
  lead: row.lead
    ? {
        id: row.lead.id,
        contact: row.lead.contact
          ? {
              id: row.lead.contact.id,
              name: row.lead.contact.name,
              company: row.lead.contact.company,
            }
          : null,
      }
    : null,
  opportunity: row.opportunity
    ? {
        id: row.opportunity.id,
        title: row.opportunity.title,
      }
    : null,
});

interface CallsListResponse {
  calls: Call[];
  total: number;
}

const listCalls = async (filters: CallFilters = {}): Promise<CallsListResponse> => {
  const page = filters.page ?? 1;
  const perPage = filters.perPage ?? 50;
  const from = (page - 1) * perPage;

  let query = supabase.from('calls').select(CALL_SELECT, { count: 'exact' });

  // Apply filters
  if (filters.from) {
    query = query.gte('datetime', filters.from);
  }

  if (filters.to) {
    query = query.lte('datetime', filters.to);
  }

  if (filters.leadId) {
    query = query.eq('lead_id', filters.leadId);
  }

  if (filters.opportunityId) {
    query = query.eq('opportunity_id', filters.opportunityId);
  }

  if (filters.userId) {
    query = query.eq('user_id', filters.userId);
  }

  if (filters.type) {
    query = query.eq('type', filters.type);
  }

  if (filters.direction) {
    query = query.eq('direction', filters.direction);
  }

  if (filters.search) {
    const searchLower = filters.search.toLowerCase();
    query = query.or(`title.ilike.%${searchLower}%,notes.ilike.%${searchLower}%`);
  }

  // Apply pagination
  query = query
    .order('datetime', { ascending: false })
    .range(from, from + perPage - 1);

  const { data, error, count } = await query;

  if (error) {
    throw error;
  }

  const typedData = ((data ?? []) as unknown) as CallRow[];
  return {
    calls: typedData.map(mapCallRow),
    total: count ?? 0,
  };
};

const getCall = async (id: string): Promise<Call> => {
  const { data, error } = await supabase
    .from('calls')
    .select(CALL_SELECT)
    .eq('id', id)
    .single();

  if (error) {
    throw error;
  }

  return mapCallRow((data as unknown) as CallRow);
};

const createCall = async (input: CallCreateInput): Promise<Call> => {
  const { data: { user } } = await supabase.auth.getUser();
  const userId = user?.id ?? null;

  const { data, error } = await supabase
    .from('calls')
    .insert({
      user_id: input.user_id ?? userId,
      lead_id: input.lead_id ?? null,
      opportunity_id: input.opportunity_id ?? null,
      title: input.title,
      datetime: input.datetime,
      duration_seconds: input.duration_seconds ?? 0,
      type: input.type ?? 'call',
      direction: input.direction ?? 'outbound',
      notes: input.notes ?? null,
      recording_path: input.recording_path ?? null,
    })
    .select(CALL_SELECT)
    .single();

  if (error) {
    throw error;
  }

  return mapCallRow((data as unknown) as CallRow);
};

const updateCall = async (input: CallUpdateInput): Promise<Call> => {
  const updateData: Record<string, unknown> = {
    updated_at: new Date().toISOString(),
  };

  if (input.title !== undefined) updateData.title = input.title;
  if (input.datetime !== undefined) updateData.datetime = input.datetime;
  if (input.duration_seconds !== undefined) updateData.duration_seconds = input.duration_seconds;
  if (input.type !== undefined) updateData.type = input.type;
  if (input.direction !== undefined) updateData.direction = input.direction;
  if (input.notes !== undefined) updateData.notes = input.notes;
  if (input.recording_path !== undefined) updateData.recording_path = input.recording_path;
  if (input.lead_id !== undefined) updateData.lead_id = input.lead_id;
  if (input.opportunity_id !== undefined) updateData.opportunity_id = input.opportunity_id;

  const { error } = await supabase
    .from('calls')
    .update(updateData)
    .eq('id', input.id);

  if (error) {
    throw error;
  }

  return getCall(input.id);
};

const deleteCall = async (id: string): Promise<void> => {
  const { error } = await supabase.from('calls').delete().eq('id', id);

  if (error) {
    throw error;
  }
};

export interface UseCallsResult {
  calls: Call[];
  total: number;
  isLoading: boolean;
  error: PostgrestError | null;
  refetch: () => Promise<CallsListResponse>;
  createCall: ReturnType<typeof useMutation<Call, PostgrestError, CallCreateInput>>;
  updateCall: ReturnType<typeof useMutation<Call, PostgrestError, CallUpdateInput>>;
  deleteCall: ReturnType<typeof useMutation<void, PostgrestError, string>>;
}

export const useCalls = (filters: CallFilters = {}): UseCallsResult => {
  const queryClient = useQueryClient();
  const queryKey = CALLS_QUERY_KEY(filters);

  const query = useQuery({
    queryKey,
    queryFn: () => listCalls(filters),
    staleTime: 30_000,
  });

  // Realtime subscription
  useEffect(() => {
    const channel = supabase
      .channel('calls-list')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'calls' },
        (payload: RealtimePostgresChangesPayload<Record<string, unknown>>) => {
          if (payload.eventType === 'INSERT' || payload.eventType === 'UPDATE') {
            queryClient.invalidateQueries({ queryKey });
            queryClient.invalidateQueries({ queryKey: DASHBOARD_QUERY_KEY });
            queryClient.invalidateQueries({ queryKey: LEADS_QUERY_KEY({}) });
            queryClient.invalidateQueries({ queryKey: OPPORTUNITIES_QUERY_KEY });
          }

          if (payload.eventType === 'DELETE' && payload.old) {
            queryClient.setQueryData<CallsListResponse>(queryKey, (current) => {
              if (!current) return current;
              return {
                ...current,
                calls: current.calls.filter((call) => call.id !== payload.old?.id),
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

  const createCallMutation = useMutation<Call, PostgrestError, CallCreateInput>({
    mutationFn: createCall,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey });
      queryClient.invalidateQueries({ queryKey: DASHBOARD_QUERY_KEY });
      queryClient.invalidateQueries({ queryKey: LEADS_QUERY_KEY({}) });
      queryClient.invalidateQueries({ queryKey: OPPORTUNITIES_QUERY_KEY });
    },
  });

  const updateCallMutation = useMutation<Call, PostgrestError, CallUpdateInput>({
    mutationFn: updateCall,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey });
      queryClient.invalidateQueries({ queryKey: DASHBOARD_QUERY_KEY });
      queryClient.invalidateQueries({ queryKey: LEADS_QUERY_KEY({}) });
      queryClient.invalidateQueries({ queryKey: OPPORTUNITIES_QUERY_KEY });
    },
  });

  const deleteCallMutation = useMutation<void, PostgrestError, string>({
    mutationFn: deleteCall,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey });
      queryClient.invalidateQueries({ queryKey: DASHBOARD_QUERY_KEY });
    },
  });

  return {
    calls: query.data?.calls ?? [],
    total: query.data?.total ?? 0,
    isLoading: query.isLoading,
    error: (query.error as PostgrestError | null) ?? null,
    refetch: async () => {
      const refreshed = await queryClient.fetchQuery({
        queryKey,
        queryFn: () => listCalls(filters),
      });
      return refreshed;
    },
    createCall: createCallMutation,
    updateCall: updateCallMutation,
    deleteCall: deleteCallMutation,
  };
};

export interface UseCallDetailResult {
  call: Call | undefined;
  isLoading: boolean;
  error: PostgrestError | null;
  refetch: () => Promise<Call>;
}

export const useCallDetail = (id: string): UseCallDetailResult => {
  const queryClient = useQueryClient();
  const queryKey = CALL_DETAIL_QUERY_KEY(id);

  const query = useQuery({
    queryKey,
    queryFn: () => getCall(id),
    enabled: !!id,
    staleTime: 30_000,
  });

  // Realtime subscription for single call
  useEffect(() => {
    if (!id) return;

    const channel = supabase
      .channel(`call-detail-${id}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'calls', filter: `id=eq.${id}` },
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
    call: query.data,
    isLoading: query.isLoading,
    error: (query.error as PostgrestError | null) ?? null,
    refetch: async () => {
      const refreshed = await queryClient.fetchQuery({
        queryKey,
        queryFn: () => getCall(id),
      });
      return refreshed;
    },
  };
};

