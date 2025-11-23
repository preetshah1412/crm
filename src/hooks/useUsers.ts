import { useEffect } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { PostgrestError, RealtimePostgresChangesPayload } from '@supabase/supabase-js';

import { supabase } from '@/api/supabaseClient';
import type { User, UserCreateInput, UserUpdateInput } from '@/types/user';

export const USERS_QUERY_KEY = (filters?: { search?: string; role?: string }) => [
  'users',
  filters ?? {},
];

const USER_SELECT = `
  id,
  name,
  email,
  role,
  phone,
  avatar_url,
  disabled,
  created_at,
  updated_at
`;

interface UserRow {
  id: string;
  name: string;
  email: string;
  role: string;
  phone: string | null;
  avatar_url: string | null;
  disabled: boolean | null;
  created_at: string;
  updated_at: string | null;
}

const mapUserRow = (row: UserRow): User => ({
  id: row.id,
  name: row.name,
  email: row.email,
  role: (row.role as User['role']) ?? 'sales',
  phone: row.phone,
  avatar_url: row.avatar_url,
  disabled: row.disabled ?? false,
  created_at: row.created_at,
  updated_at: row.updated_at,
});

const listUsers = async (filters?: { search?: string; role?: string }): Promise<User[]> => {
  let query = supabase.from('users').select(USER_SELECT);

  if (filters?.role) {
    query = query.eq('role', filters.role);
  }

  if (filters?.search) {
    const searchLower = filters.search.toLowerCase();
    query = query.or(`name.ilike.%${searchLower}%,email.ilike.%${searchLower}%`);
  }

  query = query.order('created_at', { ascending: false });

  const { data, error } = await query;

  if (error) {
    throw error;
  }

  const typedData = ((data ?? []) as unknown) as UserRow[];
  return typedData.map(mapUserRow);
};

const getUser = async (id: string): Promise<User> => {
  const { data, error } = await supabase
    .from('users')
    .select(USER_SELECT)
    .eq('id', id)
    .single();

  if (error) {
    throw error;
  }

  return mapUserRow((data as unknown) as UserRow);
};

// Note: Creating users requires admin API. For MVP, we'll use a simpler approach
// that creates auth user and profile separately. In production, use Supabase Admin API
// via an edge function or backend service.
const createUser = async (input: UserCreateInput): Promise<User> => {
  // This is a simplified version. In production, use Supabase Admin API
  // For now, we'll create via signup and then update role
  const { data: authData, error: authError } = await supabase.auth.signUp({
    email: input.email,
    password: input.password,
    options: {
      data: {
        name: input.name,
        role: input.role,
        phone: input.phone,
      },
    },
  });

  if (authError) {
    throw authError;
  }

  if (!authData.user) {
    throw new Error('Failed to create user');
  }

  // Wait a moment for trigger to create profile
  await new Promise((resolve) => setTimeout(resolve, 500));

  // Update the profile with correct role
  const { error: updateError } = await supabase
    .from('users')
    .update({
      role: input.role,
      phone: input.phone,
      name: input.name,
    })
    .eq('id', authData.user.id);

  if (updateError) {
    throw updateError;
  }

  return getUser(authData.user.id);
};

const updateUser = async (input: UserUpdateInput): Promise<User> => {
  const updateData: Record<string, unknown> = {};

  if (input.name !== undefined) updateData.name = input.name;
  if (input.role !== undefined) updateData.role = input.role;
  if (input.phone !== undefined) updateData.phone = input.phone;
  if (input.disabled !== undefined) updateData.disabled = input.disabled;
  if (input.avatar_url !== undefined) updateData.avatar_url = input.avatar_url;

  const { error } = await supabase.from('users').update(updateData).eq('id', input.id);

  if (error) {
    throw error;
  }

  // Update auth metadata if name or role changed
  if (input.name !== undefined || input.role !== undefined) {
    const metadata: Record<string, unknown> = {};
    if (input.name !== undefined) metadata.name = input.name;
    if (input.role !== undefined) metadata.role = input.role;

    await supabase.auth.updateUser({
      data: metadata,
    });
  }

  return getUser(input.id);
};

const deleteUser = async (id: string): Promise<void> => {
  // Note: This will cascade delete the user profile due to foreign key
  // The auth user will need to be deleted via Admin API in production
  // For MVP, we'll just disable the user
  const { error } = await supabase.from('users').update({ disabled: true }).eq('id', id);

  if (error) {
    throw error;
  }
};

export interface UseUsersResult {
  users: User[];
  isLoading: boolean;
  error: PostgrestError | null;
  refetch: () => Promise<User[]>;
  createUser: ReturnType<typeof useMutation<User, PostgrestError, UserCreateInput>>;
  updateUser: ReturnType<typeof useMutation<User, PostgrestError, UserUpdateInput>>;
  deleteUser: ReturnType<typeof useMutation<void, PostgrestError, string>>;
}

export const useUsers = (filters?: { search?: string; role?: string }): UseUsersResult => {
  const queryClient = useQueryClient();
  const queryKey = USERS_QUERY_KEY(filters);

  const query = useQuery({
    queryKey,
    queryFn: () => listUsers(filters),
    staleTime: 30_000,
  });

  // Realtime subscription
  useEffect(() => {
    const channel = supabase
      .channel('users-list')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'users' },
        (payload: RealtimePostgresChangesPayload<Record<string, unknown>>) => {
          if (payload.eventType === 'INSERT' || payload.eventType === 'UPDATE') {
            queryClient.invalidateQueries({ queryKey });
          }

          if (payload.eventType === 'DELETE' && payload.old) {
            queryClient.setQueryData<User[]>(queryKey, (current) =>
              current?.filter((user) => user.id !== payload.old?.id)
            );
          }
        }
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [queryClient, queryKey]);

  const createUserMutation = useMutation<User, PostgrestError, UserCreateInput>({
    mutationFn: createUser,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey });
    },
  });

  const updateUserMutation = useMutation<User, PostgrestError, UserUpdateInput>({
    mutationFn: updateUser,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey });
    },
  });

  const deleteUserMutation = useMutation<void, PostgrestError, string>({
    mutationFn: deleteUser,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey });
    },
  });

  return {
    users: query.data ?? [],
    isLoading: query.isLoading,
    error: (query.error as PostgrestError | null) ?? null,
    refetch: async () => {
      const refreshed = await queryClient.fetchQuery({
        queryKey,
        queryFn: () => listUsers(filters),
      });
      return refreshed;
    },
    createUser: createUserMutation,
    updateUser: updateUserMutation,
    deleteUser: deleteUserMutation,
  };
};

