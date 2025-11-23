export interface Organization {
  id: string;
  name: string;
  address: string | null;
  city: string | null;
  state: string | null;
  pincode: string | null;
  gstin: string | null;
  logo_url: string | null;
  created_at: string;
  updated_at: string | null;
}

export interface OrganizationUpdateInput {
  name?: string;
  address?: string | null;
  city?: string | null;
  state?: string | null;
  pincode?: string | null;
  gstin?: string | null;
  logo_url?: string | null;
}

