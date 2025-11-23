export type CallType = 'call' | 'meeting';
export type CallDirection = 'inbound' | 'outbound';

export interface Call {
  id: string;
  user_id: string | null;
  lead_id: string | null;
  opportunity_id: string | null;
  title: string | null;
  datetime: string;
  duration_seconds: number;
  type: CallType;
  direction: CallDirection;
  notes: string | null;
  recording_path: string | null;
  created_at: string;
  updated_at: string | null;
  user?: {
    id: string;
    name: string | null;
    email: string;
  } | null;
  lead?: {
    id: string;
    contact?: {
      id: string;
      name: string;
      company: string | null;
    } | null;
  } | null;
  opportunity?: {
    id: string;
    title: string;
  } | null;
}

export interface CallFilters {
  from?: string; // ISO date string
  to?: string; // ISO date string
  leadId?: string;
  opportunityId?: string;
  userId?: string;
  type?: CallType;
  direction?: CallDirection;
  search?: string; // Search by title or notes
  page?: number;
  perPage?: number;
}

export interface CallCreateInput {
  user_id?: string | null;
  lead_id?: string | null;
  opportunity_id?: string | null;
  title: string;
  datetime: string;
  duration_seconds?: number;
  type?: CallType;
  direction?: CallDirection;
  notes?: string | null;
  recording_path?: string | null;
}

export interface CallUpdateInput {
  id: string;
  title?: string;
  datetime?: string;
  duration_seconds?: number;
  type?: CallType;
  direction?: CallDirection;
  notes?: string | null;
  recording_path?: string | null;
  lead_id?: string | null;
  opportunity_id?: string | null;
}

