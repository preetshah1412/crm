import { useEffect } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { PostgrestError, RealtimePostgresChangesPayload } from '@supabase/supabase-js';

import { supabase } from '@/api/supabaseClient';
import type { LeadDetail, LeadRecord, LeadAttachment, LeadTimelineEntry } from '@/types/lead';
import { LEADS_QUERY_KEY } from '@/hooks/useLeads';
import { DASHBOARD_QUERY_KEY } from '@/hooks/useDashboardMetrics';
import { OPPORTUNITIES_QUERY_KEY } from '@/hooks/useOpportunities';
import { useAuth } from '@/utils/auth';

export const LEAD_DETAIL_QUERY_KEY = (id: string) => ['lead-detail', id];
export const LEAD_OPPORTUNITIES_QUERY_KEY = (id: string) => ['lead-opportunities', id];
export const LEAD_ATTACHMENTS_QUERY_KEY = (id: string) => ['lead-attachments', id];

const LEAD_DETAIL_SELECT = `
  id,
  status,
  source,
  notes,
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

interface LeadDetailRow {
  id: string;
  status: string;
  source: string | null;
  notes: string | null;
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

const mapLeadDetailRow = (row: LeadDetailRow): LeadRecord => ({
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
      type: ((row.contact as { type?: string })?.type as LeadRecord['contact']['type']) ?? 'customer',
    }
    : null,
});

const getLeadDetail = async (id: string): Promise<LeadDetail> => {
  const { data, error } = await supabase
    .from('leads')
    .select(LEAD_DETAIL_SELECT)
    .eq('id', id)
    .single();

  if (error) {
    throw error;
  }

  const leadRow = (data as unknown) as LeadDetailRow;
  const lead = mapLeadDetailRow(leadRow);

  // Fetch opportunities
  const { data: oppData, error: oppError } = await supabase
    .from('opportunities')
    .select('id, title, stage, total_amount, created_at')
    .eq('lead_id', id)
    .order('created_at', { ascending: false });

  if (oppError && oppError.code !== 'PGRST116') {
    throw oppError;
  }

  if (oppError) {
    throw oppError;
  }

  // Fetch attachments
  const { data: attachData, error: attachError } = await supabase
    .from('lead_attachments')
    .select('id, file_name, file_path, created_at, uploaded_by')
    .eq('lead_id', id)
    .order('created_at', { ascending: false });

  if (attachError) {
    throw attachError;
  }

  // Fetch timeline entries (from calls and tasks)
  const { data: callsData, error: callsError } = await supabase
    .from('calls')
    .select('id, datetime, notes, user:user_id(name)')
    .eq('lead_id', id)
    .order('datetime', { ascending: false })
    .limit(10);

  if (callsError && callsError.code !== 'PGRST116') {
    // PGRST116 = no rows returned, which is fine
    throw callsError;
  }

  const { data: tasksData, error: tasksError } = await supabase
    .from('tasks')
    .select('id, description, due_date, status, created_at, user:users!tasks_created_by_fkey(name)')
    .eq('lead_id', id)
    .order('created_at', { ascending: false })
    .limit(10);

  if (tasksError && tasksError.code !== 'PGRST116') {
    throw tasksError;
  }

  // Build timeline
  const timeline: LeadTimelineEntry[] = [];

  // Add lead created event
  timeline.push({
    id: `lead-created-${lead.id}`,
    type: 'call',
    title: 'Lead created',
    description: null,
    datetime: lead.created_at,
    userName: null,
  });

  // Add lead updated event if updated
  if (lead.updated_at && lead.updated_at !== lead.created_at) {
    timeline.push({
      id: `lead-updated-${lead.id}`,
      type: 'call',
      title: 'Lead updated',
      description: null,
      datetime: lead.updated_at,
      userName: null,
    });
  }

  // Add calls
  if (callsData) {
    callsData.forEach((call) => {
      timeline.push({
        id: `call-${call.id}`,
        type: 'call',
        title: 'Call logged',
        description: call.notes,
        datetime: call.datetime,
        userName: (call.user as { name: string } | null)?.name ?? null,
      });
    });
  }

  // Add tasks
  if (tasksData) {
    tasksData.forEach((task) => {
      timeline.push({
        id: `task-${task.id}`,
        type: 'task',
        title: task.description,
        description: task.status,
        datetime: task.created_at,
        userName: (task.user as { name: string } | null)?.name ?? null,
      });
    });
  }

  // Add attachment events
  if (attachData) {
    attachData.forEach((attach) => {
      timeline.push({
        id: `attach-${attach.id}`,
        type: 'call',
        title: 'File uploaded',
        description: attach.file_name,
        datetime: attach.created_at,
        userName: null,
      });
    });
  }

  // Sort timeline by datetime descending
  timeline.sort((a, b) => new Date(b.datetime).getTime() - new Date(a.datetime).getTime());

  return {
    ...lead,
    notes: leadRow.notes,
    timeline,
    attachments: (attachData ?? []).map((attach) => ({
      id: attach.id,
      file_name: attach.file_name,
      file_path: attach.file_path,
      created_at: attach.created_at,
      uploaded_by: attach.uploaded_by,
    })),
    projects: (oppData ?? []).map((opp) => ({
      id: opp.id,
      title: opp.title,
      status: opp.stage,
      total_amount: Number(opp.total_amount ?? 0),
    })),
  };
};

const getLeadOpportunities = async (leadId: string) => {
  const { data, error } = await supabase
    .from('opportunities')
    .select('id, title, stage, total_amount, created_at')
    .eq('lead_id', leadId)
    .order('created_at', { ascending: false });

  if (error) {
    throw error;
  }

  return data ?? [];
};

const getLeadAttachments = async (leadId: string): Promise<LeadAttachment[]> => {
  const { data, error } = await supabase
    .from('lead_attachments')
    .select('id, file_name, file_path, created_at, uploaded_by')
    .eq('lead_id', leadId)
    .order('created_at', { ascending: false });

  if (error) {
    throw error;
  }

  return (data ?? []).map((attach) => ({
    id: attach.id,
    file_name: attach.file_name,
    file_path: attach.file_path,
    created_at: attach.created_at,
    uploaded_by: attach.uploaded_by,
  }));
};

interface UpdateLeadInput {
  id: string;
  status?: LeadRecord['status'];
  source?: string | null;
  notes?: string | null;
  name?: string;
  email?: string;
  phone?: string;
  city?: string;
  company?: string;
}

const updateLead = async (input: UpdateLeadInput): Promise<LeadDetail> => {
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
  if (input.notes !== undefined) leadUpdate.notes = input.notes;

  const { error: leadError } = await supabase
    .from('leads')
    .update(leadUpdate)
    .eq('id', input.id);

  if (leadError) {
    throw leadError;
  }

  // Return updated lead detail
  return getLeadDetail(input.id);
};

interface AddAttachmentInput {
  leadId: string;
  file: File;
}

const addAttachment = async (input: AddAttachmentInput): Promise<LeadAttachment> => {
  const { data: { user } } = await supabase.auth.getUser();
  const userId = user?.id;

  // Generate unique file path: leadId/uuid_filename.ext
  const fileExt = input.file.name.split('.').pop();
  const fileName = `${crypto.randomUUID()}_${input.file.name}`;
  const filePath = `${input.leadId}/${fileName}`;

  // Upload to storage
  const { error: uploadError } = await supabase.storage
    .from('lead-attachments')
    .upload(filePath, input.file, {
      cacheControl: '3600',
      upsert: false,
    });

  if (uploadError) {
    throw uploadError;
  }

  // Insert metadata
  const { data, error: insertError } = await supabase
    .from('lead_attachments')
    .insert({
      lead_id: input.leadId,
      file_name: input.file.name,
      file_path: filePath,
      uploaded_by: userId,
    })
    .select('id, file_name, file_path, created_at, uploaded_by')
    .single();

  if (insertError) {
    // Clean up uploaded file if metadata insert fails
    await supabase.storage.from('lead-attachments').remove([filePath]);
    throw insertError;
  }

  return {
    id: data.id,
    file_name: data.file_name,
    file_path: data.file_path,
    created_at: data.created_at,
    uploaded_by: data.uploaded_by,
  };
};

const deleteAttachment = async (attachmentId: string, filePath: string): Promise<void> => {
  // Delete from storage
  const { error: storageError } = await supabase.storage
    .from('lead-attachments')
    .remove([filePath]);

  if (storageError) {
    // Continue even if storage deletion fails (file might already be deleted)
    console.warn('Failed to delete file from storage:', storageError);
  }

  // Delete metadata
  const { error: deleteError } = await supabase
    .from('lead_attachments')
    .delete()
    .eq('id', attachmentId);

  if (deleteError) {
    throw deleteError;
  }
};

export interface UseLeadDetailResult {
  leadDetail: LeadDetail | undefined;
  isLoading: boolean;
  error: PostgrestError | null;
  refetch: () => Promise<LeadDetail>;
  updateLead: ReturnType<typeof useMutation<LeadDetail, PostgrestError, UpdateLeadInput>>;
  addAttachment: ReturnType<typeof useMutation<LeadAttachment, PostgrestError, AddAttachmentInput>>;
  deleteAttachment: ReturnType<typeof useMutation<void, PostgrestError, { attachmentId: string; filePath: string }>>;
}

export const useLeadDetail = (id: string): UseLeadDetailResult => {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const queryKey = LEAD_DETAIL_QUERY_KEY(id);

  const query = useQuery({
    queryKey,
    queryFn: () => getLeadDetail(id),
    enabled: !!id,
    staleTime: 30_000,
  });

  // Realtime subscription for lead updates
  useEffect(() => {
    if (!id) return;

    const channel = supabase
      .channel(`lead-detail-${id}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'leads', filter: `id=eq.${id}` },
        (payload: RealtimePostgresChangesPayload<Record<string, unknown>>) => {
          if (payload.eventType === 'UPDATE' || payload.eventType === 'INSERT') {
            queryClient.invalidateQueries({ queryKey });
            queryClient.invalidateQueries({ queryKey: LEADS_QUERY_KEY({}) });
            queryClient.invalidateQueries({ queryKey: DASHBOARD_QUERY_KEY });
          }
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'lead_attachments', filter: `lead_id=eq.${id}` },
        (payload: RealtimePostgresChangesPayload<Record<string, unknown>>) => {
          if (payload.eventType === 'INSERT' || payload.eventType === 'DELETE') {
            queryClient.invalidateQueries({ queryKey });
            queryClient.invalidateQueries({ queryKey: LEAD_ATTACHMENTS_QUERY_KEY(id) });
          }
        }
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [id, queryClient, queryKey]);

  const updateLeadMutation = useMutation<LeadDetail, PostgrestError, UpdateLeadInput>({
    mutationFn: updateLead,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey });
      queryClient.invalidateQueries({ queryKey: LEADS_QUERY_KEY({}) });
      queryClient.invalidateQueries({ queryKey: DASHBOARD_QUERY_KEY });
      queryClient.invalidateQueries({ queryKey: OPPORTUNITIES_QUERY_KEY });
    },
  });

  const addAttachmentMutation = useMutation<LeadAttachment, PostgrestError, AddAttachmentInput>({
    mutationFn: addAttachment,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey });
      queryClient.invalidateQueries({ queryKey: LEAD_ATTACHMENTS_QUERY_KEY(id) });
    },
  });

  const deleteAttachmentMutation = useMutation<void, PostgrestError, { attachmentId: string; filePath: string }>({
    mutationFn: ({ attachmentId, filePath }) => deleteAttachment(attachmentId, filePath),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey });
      queryClient.invalidateQueries({ queryKey: LEAD_ATTACHMENTS_QUERY_KEY(id) });
    },
  });

  return {
    leadDetail: query.data,
    isLoading: query.isLoading,
    error: (query.error as PostgrestError | null) ?? null,
    refetch: async () => {
      const refreshed = await queryClient.fetchQuery({
        queryKey,
        queryFn: () => getLeadDetail(id),
      });
      return refreshed;
    },
    updateLead: updateLeadMutation,
    addAttachment: addAttachmentMutation,
    deleteAttachment: deleteAttachmentMutation,
  };
};
