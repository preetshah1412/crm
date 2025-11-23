import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import type { PostgrestError } from '@supabase/supabase-js';

import { supabase } from '@/api/supabaseClient';
import type { UserProfile, UserProfileUpdateInput } from '@/types/user';
import { useAuth } from '@/utils/auth';

export const CURRENT_USER_QUERY_KEY = ['current-user'];

const getCurrentUser = async (userId: string): Promise<UserProfile> => {
  const { data, error } = await supabase
    .from('users')
    .select('id, name, email, phone, role, avatar_url')
    .eq('id', userId)
    .single();

  if (error) {
    throw error;
  }

  return {
    id: data.id,
    name: data.name,
    email: data.email,
    phone: data.phone,
    role: data.role,
    avatar_url: data.avatar_url,
  };
};

const updateCurrentUser = async (userId: string, input: UserProfileUpdateInput): Promise<UserProfile> => {
  const updateData: Record<string, unknown> = {};

  if (input.name !== undefined) updateData.name = input.name;
  if (input.phone !== undefined) updateData.phone = input.phone;
  if (input.avatar_url !== undefined) updateData.avatar_url = input.avatar_url;

  const { error } = await supabase.from('users').update(updateData).eq('id', userId);

  if (error) {
    throw error;
  }

  // Also update auth user metadata
  if (input.name !== undefined) {
    await supabase.auth.updateUser({
      data: { name: input.name },
    });
  }

  return getCurrentUser(userId);
};

export const useCurrentUser = () => {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const query = useQuery<UserProfile, PostgrestError>({
    queryKey: CURRENT_USER_QUERY_KEY,
    queryFn: () => getCurrentUser(user!.id),
    enabled: !!user,
    staleTime: 30_000,
  });

  const updateMutation = useMutation<UserProfile, PostgrestError, UserProfileUpdateInput>({
    mutationFn: (input) => updateCurrentUser(user!.id, input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: CURRENT_USER_QUERY_KEY });
    },
  });

  return {
    profile: query.data,
    isLoading: query.isLoading,
    error: query.error,
    updateProfile: updateMutation,
  };
};

