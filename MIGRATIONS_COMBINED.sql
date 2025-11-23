-- Enable extensions
create extension if not exists "uuid-ossp";
create extension if not exists "pgcrypto";

-- Updated_at helper
create or replace function public.handle_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;

-- Helper to resolve admin role
create or replace function public.is_admin(user_id uuid)
returns boolean
language sql
stable
as $$
  select exists(select 1 from public.users where id = user_id and role = 'admin');
$$;

-- Auto profile creation when auth user registers
create or replace function public.create_profile_for_auth()
returns trigger
language plpgsql
as $$
begin
  insert into public.users (id, name, email, role, phone)
  values (
    new.id,
    coalesce((new.raw_user_meta_data->>'name'), split_part(new.email, '@', 1)),
    new.email,
    coalesce((new.raw_user_meta_data->>'role')::text, 'sales'),
    new.raw_user_meta_data->>'phone'
  )
  on conflict (id) do update
  set name = excluded.name,
      email = excluded.email,
      phone = excluded.phone;
  return new;
end;
$$;

drop trigger if exists create_profile_after_signup on auth.users;

create trigger create_profile_after_signup
after insert on auth.users
for each row execute procedure public.create_profile_for_auth();

-- USERS synced to auth.users
create table if not exists public.users (
    id uuid primary key references auth.users(id) on delete cascade,
    name text not null,
    email text unique not null,
    role text not null check (role in ('admin', 'sales')),
    phone text,
    created_at timestamptz not null default timezone('utc', now()),
    updated_at timestamptz not null default timezone('utc', now())
);

create trigger users_set_updated_at
before update on public.users
for each row execute procedure public.handle_updated_at();

-- CONTACTS
create table if not exists public.contacts (
    id uuid primary key default uuid_generate_v4(),
    name text not null,
    company text,
    type text not null check (type in ('customer', 'architect')),
    email text,
    phone text,
    city text,
    notes text,
    owner_id uuid references public.users(id) on delete set null,
    created_at timestamptz not null default timezone('utc', now()),
    updated_at timestamptz not null default timezone('utc', now())
);

create trigger contacts_set_updated_at
before update on public.contacts
for each row execute procedure public.handle_updated_at();

-- ARCHITECTURE FIRMS
create table if not exists public.architecture_firms (
    id uuid primary key default uuid_generate_v4(),
    name text not null,
    address text,
    contact_person text,
    created_by uuid references public.users(id) on delete set null,
    created_at timestamptz not null default timezone('utc', now()),
    updated_at timestamptz not null default timezone('utc', now())
);

create trigger architecture_firms_set_updated_at
before update on public.architecture_firms
for each row execute procedure public.handle_updated_at();

-- PROJECTS
create table if not exists public.projects (
    id uuid primary key default uuid_generate_v4(),
    title text not null,
    architecture_firm_id uuid references public.architecture_firms(id) on delete cascade,
    address text,
    tags text[] default '{}'::text[],
    drawings text[] default '{}'::text[],
    status text default 'planning',
    created_by uuid references public.users(id) on delete set null,
    created_at timestamptz not null default timezone('utc', now()),
    updated_at timestamptz not null default timezone('utc', now())
);

create trigger projects_set_updated_at
before update on public.projects
for each row execute procedure public.handle_updated_at();

-- LEAD ↔ PROJECT pivot
create table if not exists public.lead_projects (
    id uuid primary key default uuid_generate_v4(),
    lead_id uuid not null references public.leads(id) on delete cascade,
    project_id uuid not null references public.projects(id) on delete cascade,
    created_at timestamptz not null default timezone('utc', now()),
    unique (lead_id, project_id)
);

-- PRODUCTS
create table if not exists public.products (
    id uuid primary key default uuid_generate_v4(),
    sku text unique not null,
    name text not null,
    size text,
    finish text,
    price numeric(12,2) not null,
    stock integer default 0,
    image_url text,
    created_by uuid references public.users(id) on delete set null,
    updated_by uuid references public.users(id) on delete set null,
    created_at timestamptz not null default timezone('utc', now()),
    updated_at timestamptz not null default timezone('utc', now())
);

create trigger products_set_updated_at
before update on public.products
for each row execute procedure public.handle_updated_at();

-- LEADS
create table if not exists public.leads (
    id uuid primary key default uuid_generate_v4(),
    contact_id uuid references public.contacts(id) on delete cascade,
    source text,
    status text not null default 'new' check (status in ('new','contacted','qualified','proposal','won','lost')),
    assigned_to uuid references public.users(id) on delete set null,
    created_by uuid references public.users(id) on delete set null,
    created_at timestamptz not null default timezone('utc', now()),
    updated_at timestamptz not null default timezone('utc', now())
);

create trigger leads_set_updated_at
before update on public.leads
for each row execute procedure public.handle_updated_at();

create table if not exists public.opportunities (
    id uuid primary key default uuid_generate_v4(),
    lead_id uuid references public.leads(id) on delete cascade,
    title text not null,
    stage text not null default 'New' check (stage in ('New','Contacted','Quote Sent','Negotiation','Won','Lost')),
    expected_close_date date,
    total_amount numeric(12,2) not null default 0,
    assigned_to uuid references public.users(id) on delete set null,
    created_by uuid references public.users(id) on delete set null,
    created_at timestamptz not null default timezone('utc', now()),
    updated_at timestamptz not null default timezone('utc', now())
);

create trigger opportunities_set_updated_at
before update on public.opportunities
for each row execute procedure public.handle_updated_at();

create table if not exists public.opportunity_items (
    id uuid primary key default uuid_generate_v4(),
    opportunity_id uuid references public.opportunities(id) on delete cascade,
    product_id uuid references public.products(id) on delete restrict,
    qty integer not null check (qty > 0),
    unit_price numeric(12,2) not null,
    created_at timestamptz not null default timezone('utc', now()),
    updated_at timestamptz not null default timezone('utc', now())
);

create trigger opportunity_items_set_updated_at
before update on public.opportunity_items
for each row execute procedure public.handle_updated_at();

-- ORDERS
create table if not exists public.orders (
    id uuid primary key default uuid_generate_v4(),
    opportunity_id uuid references public.opportunities(id) on delete set null,
    order_date date not null default current_date,
    status text not null default 'draft' check (status in ('draft','pending','fulfilled','cancelled')),
    total_amount numeric(12,2) not null,
    created_by uuid references public.users(id) on delete set null,
    created_at timestamptz not null default timezone('utc', now()),
    updated_at timestamptz not null default timezone('utc', now())
);

create trigger orders_set_updated_at
before update on public.orders
for each row execute procedure public.handle_updated_at();

-- CALL LOGS
create table if not exists public.call_logs (
    id uuid primary key default uuid_generate_v4(),
    user_id uuid references public.users(id) on delete cascade,
    contact_id uuid references public.contacts(id) on delete cascade,
    opportunity_id uuid references public.opportunities(id) on delete cascade,
    datetime timestamptz not null,
    duration integer,
    notes text,
    recording_link text,
    created_at timestamptz not null default timezone('utc', now()),
    updated_at timestamptz not null default timezone('utc', now())
);

create trigger call_logs_set_updated_at
before update on public.call_logs
for each row execute procedure public.handle_updated_at();

-- TASKS
create table if not exists public.tasks (
    id uuid primary key default uuid_generate_v4(),
    created_by uuid references public.users(id) on delete set null,
    assigned_to uuid references public.users(id) on delete set null,
    lead_id uuid references public.leads(id) on delete cascade,
    opportunity_id uuid references public.opportunities(id) on delete cascade,
    project_id uuid references public.projects(id) on delete cascade,
    description text not null,
    due_date date,
    status text not null default 'pending' check (status in ('pending','in_progress','done')),
    created_at timestamptz not null default timezone('utc', now()),
    updated_at timestamptz not null default timezone('utc', now())
);

create trigger tasks_set_updated_at
before update on public.tasks
for each row execute procedure public.handle_updated_at();

-- Helpful indexes
create index if not exists contacts_owner_idx on public.contacts(owner_id);
create index if not exists leads_assigned_idx on public.leads(assigned_to);
create index if not exists opportunities_stage_idx on public.opportunities(stage);
create index if not exists opportunity_items_opportunity_idx on public.opportunity_items(opportunity_id);
create index if not exists orders_opportunity_idx on public.orders(opportunity_id);
create index if not exists call_logs_user_idx on public.call_logs(user_id);
create index if not exists tasks_assigned_idx on public.tasks(assigned_to);

-- Storage bucket for drawings/specs
insert into storage.buckets (id, name, public)
values ('drawings', 'drawings', false)
on conflict (id) do nothing;
-- Dashboard views for aggregated metrics
create or replace view public.dashboard_monthly_revenue_view as
select
  date_trunc('month', order_date)::date as month,
  sum(total_amount) as revenue
from public.orders
group by 1
order by 1;

create or replace view public.dashboard_pipeline_view as
select
  stage,
  count(*) as deal_count,
  coalesce(sum(total_amount), 0) as total_amount
from public.opportunities
group by stage;

create or replace view public.dashboard_top_products_view as
select
  p.id,
  p.name,
  p.sku,
  coalesce(sum(oi.qty * oi.unit_price), 0) as revenue
from public.opportunity_items oi
join public.products p on p.id = oi.product_id
group by p.id, p.name, p.sku
order by revenue desc;

-- Lead attachments metadata
create table if not exists public.lead_attachments (
  id uuid primary key default uuid_generate_v4(),
  lead_id uuid references public.leads(id) on delete cascade,
  file_name text not null,
  file_path text not null,
  uploaded_by uuid references public.users(id) on delete set null,
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists lead_attachments_lead_id_idx on public.lead_attachments(lead_id);

-- Storage bucket for lead files
insert into storage.buckets (id, name, public)
values ('lead-attachments', 'lead-attachments', false)
on conflict (id) do nothing;
-- Additional indexes for leads filtering
create index if not exists leads_status_idx on public.leads(status);
create index if not exists contacts_city_idx on public.contacts(city);
create index if not exists contacts_company_idx on public.contacts(company);

-- Timeline helper view for lead/contact related call logs
create or replace view public.lead_call_logs_view as
select
  l.id as lead_id,
  cl.id as call_id,
  cl.datetime,
  cl.notes,
  u.name as owner_name
from public.leads l
join public.contacts c on c.id = l.contact_id
join public.call_logs cl on cl.contact_id = c.id
left join public.users u on u.id = cl.user_id;
-- Add notes field to leads table
alter table public.leads
add column if not exists notes text;

-- Add description field to products table
alter table public.products
add column if not exists description text;

-- Add indexes for filtering and sorting
create index if not exists products_finish_idx on public.products(finish);
create index if not exists products_size_idx on public.products(size);
create index if not exists products_price_idx on public.products(price);
create index if not exists products_sku_idx on public.products(sku);

-- Storage bucket for product images
insert into storage.buckets (id, name, public)
values ('product-images', 'product-images', true)
on conflict (id) do nothing;


-- Create order_items table
create table if not exists public.order_items (
  id uuid primary key default uuid_generate_v4(),
  order_id uuid references public.orders(id) on delete cascade,
  product_id uuid references public.products(id) on delete restrict,
  sku text,
  name text,
  qty integer not null check (qty > 0),
  unit_price numeric(12,2) not null default 0,
  line_total numeric(12,2) not null default 0,
  created_at timestamptz not null default timezone('utc', now())
);

-- Create indexes
create index if not exists order_items_order_id_idx on public.order_items(order_id);
create index if not exists order_items_product_id_idx on public.order_items(product_id);


-- Create order_logs table for history tracking
create table if not exists public.order_logs (
  id uuid primary key default uuid_generate_v4(),
  order_id uuid references public.orders(id) on delete cascade,
  user_id uuid references public.users(id) on delete set null,
  status_from text,
  status_to text,
  notes text,
  created_at timestamptz not null default timezone('utc', now())
);

-- Create indexes
create index if not exists order_logs_order_id_idx on public.order_logs(order_id);
create index if not exists order_logs_user_id_idx on public.order_logs(user_id);
create index if not exists order_logs_created_at_idx on public.order_logs(created_at);


-- Create orders table (if it doesn't exist or enhance existing)
-- Note: Orders table already exists in 20241123_init.sql, this migration enhances it

-- Add missing columns to orders table if they don't exist
alter table public.orders
add column if not exists user_id uuid references public.users(id) on delete set null;

alter table public.orders
add column if not exists notes text;

alter table public.orders
add column if not exists currency text default 'INR';

-- Update order_date to be timestamptz if it's currently date
do $$
begin
  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'orders' and column_name = 'order_date' and data_type = 'date'
  ) then
    alter table public.orders
    alter column order_date type timestamptz using order_date::timestamptz;
  end if;
end $$;

-- Set default for order_date if not set
alter table public.orders
alter column order_date set default now();

-- Update status enum to match requirements
alter table public.orders
drop constraint if exists orders_status_check;

alter table public.orders
add constraint orders_status_check check (status in ('draft','confirmed','shipped','completed','cancelled'));

-- Create indexes
create index if not exists orders_order_date_idx on public.orders(order_date);
create index if not exists orders_status_idx on public.orders(status);
create index if not exists orders_opportunity_id_idx on public.orders(opportunity_id);
create index if not exists orders_user_id_idx on public.orders(user_id);

-- Add trigger for updated_at if not exists
drop trigger if exists orders_set_updated_at on public.orders;
create trigger orders_set_updated_at
before update on public.orders
for each row execute procedure public.handle_updated_at();


-- Create calls table for logging calls & meetings
create extension if not exists "uuid-ossp";

create table if not exists public.calls (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid references public.users(id) on delete set null,
  lead_id uuid references public.leads(id) on delete set null,
  opportunity_id uuid references public.opportunities(id) on delete set null,
  title text,
  datetime timestamptz not null,
  duration_seconds integer default 0,
  type text check (type in ('call','meeting')) default 'call',
  direction text check (direction in ('inbound','outbound')) default 'outbound',
  notes text,
  recording_path text, -- Supabase storage path or external link
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create index if not exists calls_datetime_idx on public.calls(datetime);
create index if not exists calls_lead_id_idx on public.calls(lead_id);
create index if not exists calls_opportunity_id_idx on public.calls(opportunity_id);
create index if not exists calls_user_id_idx on public.calls(user_id);

create trigger calls_set_updated_at
before update on public.calls
for each row execute procedure public.handle_updated_at();

-- Storage bucket for call recordings
insert into storage.buckets (id, name, public)
values ('call-recordings', 'call-recordings', false)
on conflict (id) do nothing;

-- Reports views for comprehensive analytics

-- Revenue Monthly View (with date filtering support)
create or replace view public.revenue_monthly_view as
select
  date_trunc('month', o.order_date)::date as month,
  count(distinct o.id) as order_count,
  sum(o.total_amount) as revenue,
  avg(o.total_amount) as avg_order_value,
  count(distinct o.opportunity_id) as opportunities_converted
from public.orders o
where o.status != 'cancelled'
group by 1
order by 1 desc;

-- Pipeline Stage View (current state)
create or replace view public.pipeline_stage_view as
select
  o.stage,
  count(*) as deal_count,
  coalesce(sum(o.total_amount), 0) as total_amount,
  avg(o.total_amount) as avg_deal_value,
  min(o.expected_close_date) as earliest_close,
  max(o.expected_close_date) as latest_close
from public.opportunities o
group by o.stage
order by 
  case o.stage
    when 'New' then 1
    when 'Contacted' then 2
    when 'Quote Sent' then 3
    when 'Negotiation' then 4
    when 'Won' then 5
    when 'Lost' then 6
  end;

-- Product Performance View (with date filtering support)
create or replace view public.product_performance_view as
select
  p.id,
  p.sku,
  p.name,
  p.price as unit_price,
  count(distinct oi.opportunity_id) as opportunity_count,
  count(distinct o.id) as order_count,
  sum(oi.qty) as total_quantity_sold,
  sum(oi.qty * oi.unit_price) as total_revenue,
  avg(oi.unit_price) as avg_selling_price,
  sum(oi.qty * oi.unit_price) / nullif(count(distinct oi.opportunity_id), 0) as revenue_per_opportunity
from public.products p
left join public.opportunity_items oi on oi.product_id = p.id
left join public.opportunities opp on opp.id = oi.opportunity_id
left join public.orders o on o.opportunity_id = opp.id and o.status != 'cancelled'
group by p.id, p.sku, p.name, p.price
having count(distinct oi.opportunity_id) > 0 or count(distinct o.id) > 0
order by total_revenue desc nulls last;

-- Lead Funnel View (conversion by status)
create or replace view public.lead_funnel_view as
select
  l.status,
  count(*) as lead_count,
  count(distinct o.id) as opportunities_created,
  count(distinct ord.id) as orders_created,
  round(
    (count(distinct o.id)::numeric / nullif(count(*), 0)) * 100,
    2
  ) as conversion_to_opportunity_pct,
  round(
    (count(distinct ord.id)::numeric / nullif(count(*), 0)) * 100,
    2
  ) as conversion_to_order_pct,
  round(
    (count(distinct ord.id)::numeric / nullif(count(distinct o.id), 0)) * 100,
    2
  ) as opportunity_to_order_pct
from public.leads l
left join public.opportunities o on o.lead_id = l.id
left join public.orders ord on ord.opportunity_id = o.id and ord.status != 'cancelled'
group by l.status
order by 
  case l.status
    when 'new' then 1
    when 'contacted' then 2
    when 'qualified' then 3
    when 'proposal' then 4
    when 'won' then 5
    when 'lost' then 6
  end;

-- User Activity View (sales rep performance)
create or replace view public.user_activity_view as
select
  u.id,
  u.name,
  u.email,
  count(distinct l.id) as leads_assigned,
  count(distinct o.id) as opportunities_assigned,
  count(distinct ord.id) as orders_created,
  coalesce(sum(ord.total_amount), 0) as total_revenue,
  count(distinct c.id) as calls_made,
  sum(c.duration_seconds) as total_call_duration_seconds,
  round(avg(c.duration_seconds), 0) as avg_call_duration_seconds,
  count(distinct case when c.type = 'meeting' then c.id end) as meetings_count
from public.users u
left join public.leads l on l.assigned_to = u.id
left join public.opportunities o on o.assigned_to = u.id
left join public.orders ord on ord.user_id = u.id and ord.status != 'cancelled'
left join public.calls c on c.user_id = u.id
group by u.id, u.name, u.email
having count(distinct l.id) > 0 
   or count(distinct o.id) > 0 
   or count(distinct ord.id) > 0
   or count(distinct c.id) > 0
order by total_revenue desc nulls last;

-- Calls Summary View (with date filtering support)
create or replace view public.calls_summary_view as
select
  u.id as user_id,
  u.name as user_name,
  u.email as user_email,
  count(*) as total_calls,
  count(case when c.type = 'call' then 1 end) as calls_count,
  count(case when c.type = 'meeting' then 1 end) as meetings_count,
  count(case when c.direction = 'inbound' then 1 end) as inbound_count,
  count(case when c.direction = 'outbound' then 1 end) as outbound_count,
  sum(c.duration_seconds) as total_duration_seconds,
  round(avg(c.duration_seconds), 0) as avg_duration_seconds,
  count(case when c.recording_path is not null then 1 end) as recordings_count
from public.calls c
left join public.users u on u.id = c.user_id
group by u.id, u.name, u.email
order by total_calls desc;

-- Indexes for performance
create index if not exists orders_order_date_status_idx on public.orders(order_date, status);
create index if not exists opportunities_stage_created_idx on public.opportunities(stage, created_at);
create index if not exists leads_status_created_idx on public.leads(status, created_at);
create index if not exists calls_datetime_type_idx on public.calls(datetime, type);
create index if not exists calls_user_id_datetime_idx on public.calls(user_id, datetime);

-- Settings enhancements: avatars, organization, preferences

-- Add avatar_url to users table
alter table public.users
add column if not exists avatar_url text;

-- Add disabled flag to users
alter table public.users
add column if not exists disabled boolean default false;

-- Create organization table
create table if not exists public.organization (
  id uuid primary key default uuid_generate_v4(),
  name text not null,
  address text,
  city text,
  state text,
  pincode text,
  gstin text,
  logo_url text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

-- Create preferences table (user-specific)
create table if not exists public.user_preferences (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid references public.users(id) on delete cascade unique,
  theme text default 'light' check (theme in ('light', 'dark', 'system')),
  language text default 'en',
  email_notifications boolean default true,
  push_notifications boolean default false,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create trigger user_preferences_set_updated_at
before update on public.user_preferences
for each row execute procedure public.handle_updated_at();

-- Storage bucket for avatars
insert into storage.buckets (id, name, public)
values ('avatars', 'avatars', true)
on conflict (id) do nothing;

-- Storage bucket for organization logos
insert into storage.buckets (id, name, public)
values ('organization-logos', 'organization-logos', true)
on conflict (id) do nothing;

-- Indexes
create index if not exists users_role_idx on public.users(role);
create index if not exists users_disabled_idx on public.users(disabled);
create index if not exists user_preferences_user_id_idx on public.user_preferences(user_id);

-- RLS Audit and Policy Suggestions for Tile CRM
-- 
-- IMPORTANT: Review and test these policies in a development environment before applying to production.
-- These policies enforce role-based access control (RBAC) and data isolation.
--
-- To apply:
--   1. Review each policy below
--   2. Test in development/staging
--   3. Apply via: supabase db push
--   4. Or manually run: psql <connection_string> < 20241202_rls_audit_suggestions.sql
--
-- To rollback:
--   See SUPABASE_RLS_GUIDE.md for rollback instructions

-- Enable RLS on all tables
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.contacts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.leads ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.opportunities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.opportunity_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.calls ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.architecture_firms ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.organization ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_preferences ENABLE ROW LEVEL SECURITY;

-- ============================================================================
-- USERS TABLE POLICIES
-- ============================================================================

-- Users can read their own profile
CREATE POLICY "Users can read own profile"
ON public.users FOR SELECT
USING (auth.uid() = id);

-- Users can update their own profile (except role and disabled status)
CREATE POLICY "Users can update own profile"
ON public.users FOR UPDATE
USING (auth.uid() = id)
WITH CHECK (
  auth.uid() = id AND
  -- Prevent users from changing their own role or disabled status
  (role IS NOT DISTINCT FROM (SELECT role FROM public.users WHERE id = auth.uid())) AND
  (disabled IS NOT DISTINCT FROM (SELECT disabled FROM public.users WHERE id = auth.uid()))
);

-- Admins can read all users
CREATE POLICY "Admins can read all users"
ON public.users FOR SELECT
USING (public.is_admin(auth.uid()));

-- Admins can update all users
CREATE POLICY "Admins can update all users"
ON public.users FOR UPDATE
USING (public.is_admin(auth.uid()))
WITH CHECK (public.is_admin(auth.uid()));

-- Admins can insert users (for user creation via admin panel)
CREATE POLICY "Admins can insert users"
ON public.users FOR INSERT
WITH CHECK (public.is_admin(auth.uid()));

-- ============================================================================
-- CONTACTS TABLE POLICIES
-- ============================================================================

-- Users can read contacts they own
CREATE POLICY "Users can read own contacts"
ON public.contacts FOR SELECT
USING (owner_id = auth.uid());

-- Admins can read all contacts
CREATE POLICY "Admins can read all contacts"
ON public.contacts FOR SELECT
USING (public.is_admin(auth.uid()));

-- Users can create contacts (assigned to themselves)
CREATE POLICY "Users can create contacts"
ON public.contacts FOR INSERT
WITH CHECK (owner_id = auth.uid());

-- Users can update contacts they own
CREATE POLICY "Users can update own contacts"
ON public.contacts FOR UPDATE
USING (owner_id = auth.uid())
WITH CHECK (owner_id = auth.uid());

-- Admins can update all contacts
CREATE POLICY "Admins can update all contacts"
ON public.contacts FOR UPDATE
USING (public.is_admin(auth.uid()))
WITH CHECK (public.is_admin(auth.uid()));

-- Users can delete contacts they own
CREATE POLICY "Users can delete own contacts"
ON public.contacts FOR DELETE
USING (owner_id = auth.uid());

-- Admins can delete all contacts
CREATE POLICY "Admins can delete all contacts"
ON public.contacts FOR DELETE
USING (public.is_admin(auth.uid()));

-- ============================================================================
-- LEADS TABLE POLICIES
-- ============================================================================

-- Users can read leads assigned to them
CREATE POLICY "Users can read assigned leads"
ON public.leads FOR SELECT
USING (assigned_to = auth.uid() OR created_by = auth.uid());

-- Admins can read all leads
CREATE POLICY "Admins can read all leads"
ON public.leads FOR SELECT
USING (public.is_admin(auth.uid()));

-- Users can create leads (assigned to themselves or others if admin)
CREATE POLICY "Users can create leads"
ON public.leads FOR INSERT
WITH CHECK (
  created_by = auth.uid() AND
  (assigned_to = auth.uid() OR public.is_admin(auth.uid()))
);

-- Users can update leads assigned to them
CREATE POLICY "Users can update assigned leads"
ON public.leads FOR UPDATE
USING (assigned_to = auth.uid() OR created_by = auth.uid())
WITH CHECK (assigned_to = auth.uid() OR created_by = auth.uid() OR public.is_admin(auth.uid()));

-- Admins can update all leads
CREATE POLICY "Admins can update all leads"
ON public.leads FOR UPDATE
USING (public.is_admin(auth.uid()))
WITH CHECK (public.is_admin(auth.uid()));

-- Users can delete leads they created
CREATE POLICY "Users can delete own leads"
ON public.leads FOR DELETE
USING (created_by = auth.uid());

-- Admins can delete all leads
CREATE POLICY "Admins can delete all leads"
ON public.leads FOR DELETE
USING (public.is_admin(auth.uid()));

-- ============================================================================
-- OPPORTUNITIES TABLE POLICIES
-- ============================================================================

-- Users can read opportunities assigned to them
CREATE POLICY "Users can read assigned opportunities"
ON public.opportunities FOR SELECT
USING (assigned_to = auth.uid() OR created_by = auth.uid());

-- Admins can read all opportunities
CREATE POLICY "Admins can read all opportunities"
ON public.opportunities FOR SELECT
USING (public.is_admin(auth.uid()));

-- Users can create opportunities
CREATE POLICY "Users can create opportunities"
ON public.opportunities FOR INSERT
WITH CHECK (
  created_by = auth.uid() AND
  (assigned_to = auth.uid() OR public.is_admin(auth.uid()))
);

-- Users can update opportunities assigned to them
CREATE POLICY "Users can update assigned opportunities"
ON public.opportunities FOR UPDATE
USING (assigned_to = auth.uid() OR created_by = auth.uid())
WITH CHECK (assigned_to = auth.uid() OR created_by = auth.uid() OR public.is_admin(auth.uid()));

-- Admins can update all opportunities
CREATE POLICY "Admins can update all opportunities"
ON public.opportunities FOR UPDATE
USING (public.is_admin(auth.uid()))
WITH CHECK (public.is_admin(auth.uid()));

-- Users can delete opportunities they created
CREATE POLICY "Users can delete own opportunities"
ON public.opportunities FOR DELETE
USING (created_by = auth.uid());

-- Admins can delete all opportunities
CREATE POLICY "Admins can delete all opportunities"
ON public.opportunities FOR DELETE
USING (public.is_admin(auth.uid()));

-- ============================================================================
-- OPPORTUNITY_ITEMS TABLE POLICIES
-- ============================================================================

-- Users can read items for opportunities they have access to
CREATE POLICY "Users can read opportunity items"
ON public.opportunity_items FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM public.opportunities o
    WHERE o.id = opportunity_items.opportunity_id
    AND (o.assigned_to = auth.uid() OR o.created_by = auth.uid() OR public.is_admin(auth.uid()))
  )
);

-- Users can create items for opportunities they have access to
CREATE POLICY "Users can create opportunity items"
ON public.opportunity_items FOR INSERT
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.opportunities o
    WHERE o.id = opportunity_items.opportunity_id
    AND (o.assigned_to = auth.uid() OR o.created_by = auth.uid() OR public.is_admin(auth.uid()))
  )
);

-- Users can update items for opportunities they have access to
CREATE POLICY "Users can update opportunity items"
ON public.opportunity_items FOR UPDATE
USING (
  EXISTS (
    SELECT 1 FROM public.opportunities o
    WHERE o.id = opportunity_items.opportunity_id
    AND (o.assigned_to = auth.uid() OR o.created_by = auth.uid() OR public.is_admin(auth.uid()))
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.opportunities o
    WHERE o.id = opportunity_items.opportunity_id
    AND (o.assigned_to = auth.uid() OR o.created_by = auth.uid() OR public.is_admin(auth.uid()))
  )
);

-- Users can delete items for opportunities they have access to
CREATE POLICY "Users can delete opportunity items"
ON public.opportunity_items FOR DELETE
USING (
  EXISTS (
    SELECT 1 FROM public.opportunities o
    WHERE o.id = opportunity_items.opportunity_id
    AND (o.assigned_to = auth.uid() OR o.created_by = auth.uid() OR public.is_admin(auth.uid()))
  )
);

-- ============================================================================
-- PRODUCTS TABLE POLICIES
-- ============================================================================

-- All authenticated users can read products (public read)
CREATE POLICY "Authenticated users can read products"
ON public.products FOR SELECT
USING (auth.role() = 'authenticated');

-- Only admins can create products
CREATE POLICY "Admins can create products"
ON public.products FOR INSERT
WITH CHECK (public.is_admin(auth.uid()));

-- Only admins can update products
CREATE POLICY "Admins can update products"
ON public.products FOR UPDATE
USING (public.is_admin(auth.uid()))
WITH CHECK (public.is_admin(auth.uid()));

-- Only admins can delete products
CREATE POLICY "Admins can delete products"
ON public.products FOR DELETE
USING (public.is_admin(auth.uid()));

-- ============================================================================
-- ORDERS TABLE POLICIES
-- ============================================================================

-- Users can read orders they created or related to their opportunities
CREATE POLICY "Users can read own orders"
ON public.orders FOR SELECT
USING (
  user_id = auth.uid() OR
  created_by = auth.uid() OR
  EXISTS (
    SELECT 1 FROM public.opportunities o
    WHERE o.id = orders.opportunity_id
    AND (o.assigned_to = auth.uid() OR o.created_by = auth.uid())
  )
);

-- Admins can read all orders
CREATE POLICY "Admins can read all orders"
ON public.orders FOR SELECT
USING (public.is_admin(auth.uid()));

-- Users can create orders
CREATE POLICY "Users can create orders"
ON public.orders FOR INSERT
WITH CHECK (
  user_id = auth.uid() OR
  created_by = auth.uid() OR
  public.is_admin(auth.uid())
);

-- Users can update orders they created
CREATE POLICY "Users can update own orders"
ON public.orders FOR UPDATE
USING (created_by = auth.uid() OR user_id = auth.uid())
WITH CHECK (created_by = auth.uid() OR user_id = auth.uid() OR public.is_admin(auth.uid()));

-- Admins can update all orders
CREATE POLICY "Admins can update all orders"
ON public.orders FOR UPDATE
USING (public.is_admin(auth.uid()))
WITH CHECK (public.is_admin(auth.uid()));

-- Users can delete orders they created
CREATE POLICY "Users can delete own orders"
ON public.orders FOR DELETE
USING (created_by = auth.uid());

-- Admins can delete all orders
CREATE POLICY "Admins can delete all orders"
ON public.orders FOR DELETE
USING (public.is_admin(auth.uid()));

-- ============================================================================
-- ORDER_ITEMS TABLE POLICIES
-- ============================================================================

-- Users can read items for orders they have access to
CREATE POLICY "Users can read order items"
ON public.order_items FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM public.orders o
    WHERE o.id = order_items.order_id
    AND (
      o.user_id = auth.uid() OR
      o.created_by = auth.uid() OR
      public.is_admin(auth.uid())
    )
  )
);

-- Users can create items for orders they have access to
CREATE POLICY "Users can create order items"
ON public.order_items FOR INSERT
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.orders o
    WHERE o.id = order_items.order_id
    AND (
      o.user_id = auth.uid() OR
      o.created_by = auth.uid() OR
      public.is_admin(auth.uid())
    )
  )
);

-- Users can update items for orders they have access to
CREATE POLICY "Users can update order items"
ON public.order_items FOR UPDATE
USING (
  EXISTS (
    SELECT 1 FROM public.orders o
    WHERE o.id = order_items.order_id
    AND (
      o.user_id = auth.uid() OR
      o.created_by = auth.uid() OR
      public.is_admin(auth.uid())
    )
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.orders o
    WHERE o.id = order_items.order_id
    AND (
      o.user_id = auth.uid() OR
      o.created_by = auth.uid() OR
      public.is_admin(auth.uid())
    )
  )
);

-- Users can delete items for orders they have access to
CREATE POLICY "Users can delete order items"
ON public.order_items FOR DELETE
USING (
  EXISTS (
    SELECT 1 FROM public.orders o
    WHERE o.id = order_items.order_id
    AND (
      o.user_id = auth.uid() OR
      o.created_by = auth.uid() OR
      public.is_admin(auth.uid())
    )
  )
);

-- ============================================================================
-- CALLS TABLE POLICIES
-- ============================================================================

-- Users can read calls they created or are assigned to
CREATE POLICY "Users can read own calls"
ON public.calls FOR SELECT
USING (user_id = auth.uid());

-- Admins can read all calls
CREATE POLICY "Admins can read all calls"
ON public.calls FOR SELECT
USING (public.is_admin(auth.uid()));

-- Users can create calls (assigned to themselves)
CREATE POLICY "Users can create calls"
ON public.calls FOR INSERT
WITH CHECK (user_id = auth.uid());

-- Users can update calls they created
CREATE POLICY "Users can update own calls"
ON public.calls FOR UPDATE
USING (user_id = auth.uid())
WITH CHECK (user_id = auth.uid());

-- Admins can update all calls
CREATE POLICY "Admins can update all calls"
ON public.calls FOR UPDATE
USING (public.is_admin(auth.uid()))
WITH CHECK (public.is_admin(auth.uid()));

-- Users can delete calls they created
CREATE POLICY "Users can delete own calls"
ON public.calls FOR DELETE
USING (user_id = auth.uid());

-- Admins can delete all calls
CREATE POLICY "Admins can delete all calls"
ON public.calls FOR DELETE
USING (public.is_admin(auth.uid()));

-- ============================================================================
-- TASKS TABLE POLICIES
-- ============================================================================

-- Users can read tasks assigned to them or created by them
CREATE POLICY "Users can read assigned tasks"
ON public.tasks FOR SELECT
USING (assigned_to = auth.uid() OR created_by = auth.uid());

-- Admins can read all tasks
CREATE POLICY "Admins can read all tasks"
ON public.tasks FOR SELECT
USING (public.is_admin(auth.uid()));

-- Users can create tasks
CREATE POLICY "Users can create tasks"
ON public.tasks FOR INSERT
WITH CHECK (created_by = auth.uid());

-- Users can update tasks assigned to them
CREATE POLICY "Users can update assigned tasks"
ON public.tasks FOR UPDATE
USING (assigned_to = auth.uid() OR created_by = auth.uid())
WITH CHECK (assigned_to = auth.uid() OR created_by = auth.uid() OR public.is_admin(auth.uid()));

-- Admins can update all tasks
CREATE POLICY "Admins can update all tasks"
ON public.tasks FOR UPDATE
USING (public.is_admin(auth.uid()))
WITH CHECK (public.is_admin(auth.uid()));

-- Users can delete tasks they created
CREATE POLICY "Users can delete own tasks"
ON public.tasks FOR DELETE
USING (created_by = auth.uid());

-- Admins can delete all tasks
CREATE POLICY "Admins can delete all tasks"
ON public.tasks FOR DELETE
USING (public.is_admin(auth.uid()));

-- ============================================================================
-- PROJECTS TABLE POLICIES
-- ============================================================================

-- Users can read projects they created
CREATE POLICY "Users can read own projects"
ON public.projects FOR SELECT
USING (created_by = auth.uid());

-- Admins can read all projects
CREATE POLICY "Admins can read all projects"
ON public.projects FOR SELECT
USING (public.is_admin(auth.uid()));

-- Users can create projects
CREATE POLICY "Users can create projects"
ON public.projects FOR INSERT
WITH CHECK (created_by = auth.uid());

-- Users can update projects they created
CREATE POLICY "Users can update own projects"
ON public.projects FOR UPDATE
USING (created_by = auth.uid())
WITH CHECK (created_by = auth.uid());

-- Admins can update all projects
CREATE POLICY "Admins can update all projects"
ON public.projects FOR UPDATE
USING (public.is_admin(auth.uid()))
WITH CHECK (public.is_admin(auth.uid()));

-- Users can delete projects they created
CREATE POLICY "Users can delete own projects"
ON public.projects FOR DELETE
USING (created_by = auth.uid());

-- Admins can delete all projects
CREATE POLICY "Admins can delete all projects"
ON public.projects FOR DELETE
USING (public.is_admin(auth.uid()));

-- ============================================================================
-- ORGANIZATION TABLE POLICIES
-- ============================================================================

-- All authenticated users can read organization (single row)
CREATE POLICY "Authenticated users can read organization"
ON public.organization FOR SELECT
USING (auth.role() = 'authenticated');

-- Only admins can update organization
CREATE POLICY "Admins can update organization"
ON public.organization FOR UPDATE
USING (public.is_admin(auth.uid()))
WITH CHECK (public.is_admin(auth.uid()));

-- Only admins can insert organization (initial setup)
CREATE POLICY "Admins can insert organization"
ON public.organization FOR INSERT
WITH CHECK (public.is_admin(auth.uid()));

-- ============================================================================
-- USER_PREFERENCES TABLE POLICIES
-- ============================================================================

-- Users can read their own preferences
CREATE POLICY "Users can read own preferences"
ON public.user_preferences FOR SELECT
USING (user_id = auth.uid());

-- Users can insert their own preferences
CREATE POLICY "Users can insert own preferences"
ON public.user_preferences FOR INSERT
WITH CHECK (user_id = auth.uid());

-- Users can update their own preferences
CREATE POLICY "Users can update own preferences"
ON public.user_preferences FOR UPDATE
USING (user_id = auth.uid())
WITH CHECK (user_id = auth.uid());

-- Users can delete their own preferences
CREATE POLICY "Users can delete own preferences"
ON public.user_preferences FOR DELETE
USING (user_id = auth.uid());

