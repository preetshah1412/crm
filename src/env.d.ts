/// <reference types="vite/client" />

/**
 * Environment variable type definitions for Vite
 * Only VITE_ prefixed variables are exposed to the frontend
 */
interface ImportMetaEnv {
  /**
   * Supabase project URL
   * Get from: Supabase Dashboard → Settings → API → Project URL
   */
  readonly VITE_SUPABASE_URL: string;

  /**
   * Supabase anonymous/public key
   * Get from: Supabase Dashboard → Settings → API → anon/public key
   * This key is safe to expose in frontend code
   */
  readonly VITE_SUPABASE_ANON_KEY: string;

  /**
   * Build mode: 'development' | 'production' | 'test'
   * Automatically set by Vite
   */
  readonly MODE: string;

  /**
   * Node environment (build-time only)
   * Automatically set by Vite
   */
  readonly NODE_ENV: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}

