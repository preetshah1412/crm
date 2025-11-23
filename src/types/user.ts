export type UserRole = 'admin' | 'sales';

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  phone: string | null;
  avatar_url: string | null;
  disabled: boolean;
  created_at: string;
  updated_at: string | null;
}

export interface UserCreateInput {
  name: string;
  email: string;
  password: string;
  role: UserRole;
  phone?: string | null;
}

export interface UserUpdateInput {
  id: string;
  name?: string;
  role?: UserRole;
  phone?: string | null;
  disabled?: boolean;
  avatar_url?: string | null;
}

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  role: UserRole;
  avatar_url: string | null;
}

export interface UserProfileUpdateInput {
  name?: string;
  phone?: string | null;
  avatar_url?: string | null;
}

