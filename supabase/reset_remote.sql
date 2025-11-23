-- ============================================================================
-- SAFE RESET FOR REMOTE SUPABASE
-- ============================================================================
-- Run this script manually in the Supabase Dashboard → SQL Editor.
-- It safely resets the database state for a fresh migration and seed.
-- ============================================================================

-- 1. Drop and recreate public schema (removes all app tables, views, etc.)
drop schema if exists public cascade;
create schema public;

-- 2. Empty storage contents (cannot drop storage schema on hosted Supabase)
delete from storage.objects;
delete from storage.buckets;

-- 3. Clear auth users (wipe rows; do NOT drop auth schema)
delete from auth.users;

-- 4. Clear migration history so 'supabase db push' will re-run
delete from supabase_migrations.schema_migrations;

-- 5. Reset permissions AND Default Privileges (CRITICAL for service_role access)
grant usage on schema public to postgres, anon, authenticated, service_role;
grant all on schema public to postgres, anon, authenticated, service_role;
grant usage on schema storage to postgres, anon, authenticated, service_role;
grant all on schema storage to postgres, anon, authenticated, service_role;

-- Ensure future tables/functions are accessible
alter default privileges in schema public grant all on tables to postgres, anon, authenticated, service_role;
alter default privileges in schema public grant all on functions to postgres, anon, authenticated, service_role;
alter default privileges in schema public grant all on sequences to postgres, anon, authenticated, service_role;

-- ============================================================================
-- NEXT STEPS:
-- 1. Run: supabase db push
-- 2. Run: node supabase/seeds/seed_demo_data.js
-- ============================================================================
