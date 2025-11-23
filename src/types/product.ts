export interface Product {
  id: string;
  sku: string;
  name: string;
  size: string | null;
  finish: string | null;
  price: number;
  stock: number;
  image_url: string | null;
  created_by: string | null;
  updated_by: string | null;
  created_at: string;
  updated_at: string | null;
  description?: string | null;
}

export interface ProductFilters {
  finish?: string;
  size?: string;
  search?: string;
}

export type ProductSort = 'price_asc' | 'price_desc' | 'name_asc' | 'name_desc';

export interface ProductRevenue {
  id: string;
  sku: string;
  name: string;
  revenue: number;
}


