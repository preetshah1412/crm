import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import type { PostgrestError } from '@supabase/supabase-js';

import { supabase } from '@/api/supabaseClient';
import type { Organization, OrganizationUpdateInput } from '@/types/organization';

export const ORGANIZATION_QUERY_KEY = ['organization'];

const getOrganization = async (): Promise<Organization | null> => {
  const { data, error } = await supabase
    .from('organization')
    .select('*')
    .limit(1)
    .maybeSingle();

  if (error && error.code !== 'PGRST116') {
    throw error;
  }

  if (!data) {
    return null;
  }

  return {
    id: data.id,
    name: data.name,
    address: data.address,
    city: data.city,
    state: data.state,
    pincode: data.pincode,
    gstin: data.gstin,
    logo_url: data.logo_url,
    created_at: data.created_at,
    updated_at: data.updated_at,
  };
};

const updateOrganization = async (input: OrganizationUpdateInput): Promise<Organization> => {
  // Get existing or create new
  const existing = await getOrganization();

  if (existing) {
    const updateData: Record<string, unknown> = {};
    if (input.name !== undefined) updateData.name = input.name;
    if (input.address !== undefined) updateData.address = input.address;
    if (input.city !== undefined) updateData.city = input.city;
    if (input.state !== undefined) updateData.state = input.state;
    if (input.pincode !== undefined) updateData.pincode = input.pincode;
    if (input.gstin !== undefined) updateData.gstin = input.gstin;
    if (input.logo_url !== undefined) updateData.logo_url = input.logo_url;

    const { error } = await supabase
      .from('organization')
      .update(updateData)
      .eq('id', existing.id);

    if (error) {
      throw error;
    }
  } else {
    const { data, error } = await supabase
      .from('organization')
      .insert({
        name: input.name ?? 'My Company',
        address: input.address ?? null,
        city: input.city ?? null,
        state: input.state ?? null,
        pincode: input.pincode ?? null,
        gstin: input.gstin ?? null,
        logo_url: input.logo_url ?? null,
      })
      .select()
      .single();

    if (error) {
      throw error;
    }

    return {
      id: data.id,
      name: data.name,
      address: data.address,
      city: data.city,
      state: data.state,
      pincode: data.pincode,
      gstin: data.gstin,
      logo_url: data.logo_url,
      created_at: data.created_at,
      updated_at: data.updated_at,
    };
  }

  return getOrganization() as Promise<Organization>;
};

export const useOrganization = () => {
  const queryClient = useQueryClient();

  const query = useQuery<Organization | null, PostgrestError>({
    queryKey: ORGANIZATION_QUERY_KEY,
    queryFn: getOrganization,
    staleTime: 60_000,
  });

  const updateMutation = useMutation<Organization, PostgrestError, OrganizationUpdateInput>({
    mutationFn: updateOrganization,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ORGANIZATION_QUERY_KEY });
    },
  });

  return {
    organization: query.data,
    isLoading: query.isLoading,
    error: query.error,
    updateOrganization: updateMutation,
  };
};

