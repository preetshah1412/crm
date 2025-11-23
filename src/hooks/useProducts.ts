import { useEffect, useMemo } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { PostgrestError, RealtimePostgresChangesPayload } from '@supabase/supabase-js';

import { supabase } from '@/api/supabaseClient';
import type { Product, ProductFilters, ProductSort } from '@/types/product';
import { DASHBOARD_QUERY_KEY } from '@/hooks/useDashboardMetrics';
import { useAuth } from '@/utils/auth';

export const PRODUCTS_QUERY_KEY = (filters?: ProductFilters, sort?: ProductSort) => [
  'products',
  filters ?? {},
  sort ?? 'name_asc',
];

const PRODUCT_SELECT = `
  id,
  sku,
  name,
  size,
  finish,
  price,
  stock,
  image_url,
  description,
  created_by,
  updated_by,
  created_at,
  updated_at
`;

interface ProductRow {
  id: string;
  sku: string;
  name: string;
  size: string | null;
  finish: string | null;
  price: number | string;
  stock: number | null;
  image_url: string | null;
  description: string | null;
  created_by: string | null;
  updated_by: string | null;
  created_at: string;
  updated_at: string | null;
}

const mapProductRow = (row: ProductRow): Product => ({
  id: row.id,
  sku: row.sku,
  name: row.name,
  size: row.size,
  finish: row.finish,
  price: Number(row.price),
  stock: row.stock ?? 0,
  image_url: row.image_url,
  description: row.description,
  created_by: row.created_by,
  updated_by: row.updated_by,
  created_at: row.created_at,
  updated_at: row.updated_at,
});

const getProducts = async (
  filters: ProductFilters = {},
  sort: ProductSort = 'name_asc'
): Promise<Product[]> => {
  let query = supabase.from('products').select(PRODUCT_SELECT);

  // Apply filters
  if (filters.finish) {
    query = query.eq('finish', filters.finish);
  }

  if (filters.size) {
    query = query.eq('size', filters.size);
  }

  if (filters.search) {
    const searchLower = filters.search.toLowerCase();
    query = query.or(`sku.ilike.%${searchLower}%,name.ilike.%${searchLower}%`);
  }

  // Apply sorting
  switch (sort) {
    case 'price_asc':
      query = query.order('price', { ascending: true });
      break;
    case 'price_desc':
      query = query.order('price', { ascending: false });
      break;
    case 'name_asc':
      query = query.order('name', { ascending: true });
      break;
    case 'name_desc':
      query = query.order('name', { ascending: false });
      break;
    default:
      query = query.order('name', { ascending: true });
  }

  const { data, error } = await query;

  if (error) {
    throw error;
  }

  const typedData = ((data ?? []) as unknown) as ProductRow[];
  return typedData.map(mapProductRow);
};

const getProduct = async (id: string): Promise<Product> => {
  const { data, error } = await supabase
    .from('products')
    .select(PRODUCT_SELECT)
    .eq('id', id)
    .single();

  if (error) {
    throw error;
  }

  return mapProductRow((data as unknown) as ProductRow);
};

interface CreateProductInput {
  sku: string;
  name: string;
  size?: string | null;
  finish?: string | null;
  price: number;
  stock?: number;
  image_url?: string | null;
  description?: string | null;
}

const createProduct = async (input: CreateProductInput): Promise<Product> => {
  const { user } = await supabase.auth.getUser();
  const userId = user?.id ?? null;

  const { data, error } = await supabase
    .from('products')
    .insert({
      sku: input.sku,
      name: input.name,
      size: input.size ?? null,
      finish: input.finish ?? null,
      price: input.price,
      stock: input.stock ?? 0,
      image_url: input.image_url ?? null,
      description: input.description ?? null,
      created_by: userId,
      updated_by: userId,
    })
    .select(PRODUCT_SELECT)
    .single();

  if (error) {
    throw error;
  }

  return mapProductRow((data as unknown) as ProductRow);
};

interface UpdateProductInput {
  id: string;
  sku?: string;
  name?: string;
  size?: string | null;
  finish?: string | null;
  price?: number;
  stock?: number;
  image_url?: string | null;
  description?: string | null;
}

const updateProduct = async (input: UpdateProductInput): Promise<Product> => {
  const { user } = await supabase.auth.getUser();
  const userId = user?.id ?? null;

  const updateData: Record<string, unknown> = {
    updated_by: userId,
    updated_at: new Date().toISOString(),
  };

  if (input.sku !== undefined) updateData.sku = input.sku;
  if (input.name !== undefined) updateData.name = input.name;
  if (input.size !== undefined) updateData.size = input.size;
  if (input.finish !== undefined) updateData.finish = input.finish;
  if (input.price !== undefined) updateData.price = input.price;
  if (input.stock !== undefined) updateData.stock = input.stock;
  if (input.image_url !== undefined) updateData.image_url = input.image_url;
  if (input.description !== undefined) updateData.description = input.description;

  const { data, error } = await supabase
    .from('products')
    .update(updateData)
    .eq('id', input.id)
    .select(PRODUCT_SELECT)
    .single();

  if (error) {
    throw error;
  }

  return mapProductRow((data as unknown) as ProductRow);
};

const deleteProduct = async (id: string): Promise<void> => {
  const { error } = await supabase.from('products').delete().eq('id', id);

  if (error) {
    throw error;
  }
};

interface UploadProductImageInput {
  productId: string;
  file: File;
}

const uploadProductImage = async (input: UploadProductImageInput): Promise<string> => {
  // Generate unique file path: productId/uuid_filename.ext
  const fileExt = input.file.name.split('.').pop();
  const fileName = `${crypto.randomUUID()}_${input.file.name}`;
  const filePath = `${input.productId}/${fileName}`;

  // Upload to storage
  const { error: uploadError, data } = await supabase.storage
    .from('product-images')
    .upload(filePath, input.file, {
      cacheControl: '3600',
      upsert: false,
    });

  if (uploadError) {
    throw uploadError;
  }

  // Get public URL
  const {
    data: { publicUrl },
  } = supabase.storage.from('product-images').getPublicUrl(data.path);

  return publicUrl;
};

const deleteProductImage = async (imageUrl: string): Promise<void> => {
  // Extract path from URL
  const urlParts = imageUrl.split('/');
  const pathIndex = urlParts.findIndex((part) => part === 'product-images');
  if (pathIndex === -1) {
    throw new Error('Invalid image URL');
  }
  const filePath = urlParts.slice(pathIndex + 1).join('/');

  const { error } = await supabase.storage.from('product-images').remove([filePath]);

  if (error) {
    throw error;
  }
};

export interface UseProductsResult {
  products: Product[];
  isLoading: boolean;
  error: PostgrestError | null;
  refetch: () => Promise<Product[]>;
  createProduct: ReturnType<typeof useMutation<Product, PostgrestError, CreateProductInput>>;
  updateProduct: ReturnType<typeof useMutation<Product, PostgrestError, UpdateProductInput>>;
  deleteProduct: ReturnType<typeof useMutation<void, PostgrestError, string>>;
  uploadImage: ReturnType<typeof useMutation<string, PostgrestError, UploadProductImageInput>>;
  deleteImage: ReturnType<typeof useMutation<void, PostgrestError, string>>;
}

export const useProducts = (
  filters: ProductFilters = {},
  sort: ProductSort = 'name_asc'
): UseProductsResult => {
  const queryClient = useQueryClient();
  const queryKey = PRODUCTS_QUERY_KEY(filters, sort);

  const query = useQuery({
    queryKey,
    queryFn: () => getProducts(filters, sort),
    staleTime: 30_000,
  });

  // Realtime subscription
  useEffect(() => {
    const channel = supabase
      .channel('products-list')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'products' },
        (payload: RealtimePostgresChangesPayload<Record<string, unknown>>) => {
          if (payload.eventType === 'INSERT' || payload.eventType === 'UPDATE') {
            queryClient.invalidateQueries({ queryKey });
            queryClient.invalidateQueries({ queryKey: DASHBOARD_QUERY_KEY });
          }

          if (payload.eventType === 'DELETE' && payload.old) {
            queryClient.setQueryData<Product[]>(queryKey, (current) =>
              current?.filter((product) => product.id !== payload.old?.id)
            );
            queryClient.invalidateQueries({ queryKey: DASHBOARD_QUERY_KEY });
          }
        }
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [queryClient, queryKey]);

  const createProductMutation = useMutation<Product, PostgrestError, CreateProductInput>({
    mutationFn: createProduct,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey });
      queryClient.invalidateQueries({ queryKey: DASHBOARD_QUERY_KEY });
    },
  });

  const updateProductMutation = useMutation<Product, PostgrestError, UpdateProductInput>({
    mutationFn: updateProduct,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey });
      queryClient.invalidateQueries({ queryKey: DASHBOARD_QUERY_KEY });
    },
  });

  const deleteProductMutation = useMutation<void, PostgrestError, string>({
    mutationFn: deleteProduct,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey });
      queryClient.invalidateQueries({ queryKey: DASHBOARD_QUERY_KEY });
    },
  });

  const uploadImageMutation = useMutation<string, PostgrestError, UploadProductImageInput>({
    mutationFn: uploadProductImage,
  });

  const deleteImageMutation = useMutation<void, PostgrestError, string>({
    mutationFn: deleteProductImage,
  });

  return {
    products: query.data ?? [],
    isLoading: query.isLoading,
    error: (query.error as PostgrestError | null) ?? null,
    refetch: async () => {
      const refreshed = await queryClient.fetchQuery({
        queryKey,
        queryFn: () => getProducts(filters, sort),
      });
      return refreshed;
    },
    createProduct: createProductMutation,
    updateProduct: updateProductMutation,
    deleteProduct: deleteProductMutation,
    uploadImage: uploadImageMutation,
    deleteImage: deleteImageMutation,
  };
};

export const PRODUCT_DETAIL_QUERY_KEY = (id: string) => ['product-detail', id];

export interface UseProductDetailResult {
  product: Product | undefined;
  isLoading: boolean;
  error: PostgrestError | null;
  refetch: () => Promise<Product>;
}

export const useProductDetail = (id: string): UseProductDetailResult => {
  const queryClient = useQueryClient();
  const queryKey = PRODUCT_DETAIL_QUERY_KEY(id);

  const query = useQuery({
    queryKey,
    queryFn: () => getProduct(id),
    enabled: !!id,
    staleTime: 30_000,
  });

  // Realtime subscription for single product
  useEffect(() => {
    if (!id) return;

    const channel = supabase
      .channel(`product-detail-${id}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'products', filter: `id=eq.${id}` },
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
    product: query.data,
    isLoading: query.isLoading,
    error: (query.error as PostgrestError | null) ?? null,
    refetch: async () => {
      const refreshed = await queryClient.fetchQuery({
        queryKey,
        queryFn: () => getProduct(id),
      });
      return refreshed;
    },
  };
};


