export type OpportunityStage =
  | 'New'
  | 'Contacted'
  | 'Quote Sent'
  | 'Negotiation'
  | 'Won'
  | 'Lost';

export const OPPORTUNITY_STAGES: OpportunityStage[] = [
  'New',
  'Contacted',
  'Quote Sent',
  'Negotiation',
  'Won',
  'Lost',
];

export interface ContactSummary {
  id: string;
  name: string;
  company: string | null;
  email: string | null;
  phone: string | null;
  city: string | null;
}

export interface LeadSummary {
  id: string;
  contact: ContactSummary | null;
}

export interface ProductSummary {
  id: string;
  sku: string;
  name: string;
}

export interface OpportunityItem {
  id: string;
  qty: number;
  unit_price: number;
  product: ProductSummary | null;
}

export interface Opportunity {
  id: string;
  title: string;
  stage: OpportunityStage;
  expected_close_date: string | null;
  total_amount: number;
  assigned_to: string | null;
  created_by: string | null;
  updated_at?: string | null;
  lead: LeadSummary | null;
  items: OpportunityItem[];
}

export type StageUpdateInput = {
  id: string;
  stage: OpportunityStage;
};
