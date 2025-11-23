export type LeadStatus = 'new' | 'contacted' | 'qualified' | 'proposal' | 'won' | 'lost';
export type LeadType = 'customer' | 'architect';

export interface LeadContact {
  id: string;
  name: string;
  company: string | null;
  email: string | null;
  phone: string | null;
  city: string | null;
  type: LeadType;
}

export interface LeadRecord {
  id: string;
  status: LeadStatus;
  source: string | null;
  created_at: string;
  updated_at: string | null;
  contact: LeadContact | null;
}

export interface LeadFilters {
  city?: string;
  company?: string;
  status?: LeadStatus;
  search?: string;
}

export interface LeadTimelineEntry {
  id: string;
  type: 'call' | 'task';
  title: string;
  description?: string | null;
  datetime: string;
  userName?: string | null;
}

export interface LeadAttachment {
  id: string;
  file_name: string;
  file_path: string;
  created_at: string;
  uploaded_by: string | null;
}

export interface LeadDetail extends LeadRecord {
  notes?: string | null;
  timeline: LeadTimelineEntry[];
  attachments: LeadAttachment[];
  projects: Array<{ id: string; title: string; status: string | null; total_amount?: number }>;
}
