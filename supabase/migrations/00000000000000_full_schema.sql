-- ============================================================================
-- TILE CRM - COMPLETE DATABASE SCHEMA
-- ============================================================================
-- This is a single, clean migration containing the complete database schema
-- for the Tile CRM MVP. All tables, views, functions, triggers, and RLS
-- policies are included in the correct dependency order.
--
-- Usage:
--   supabase db reset
--   supabase db push
--   node supabase/seeds/seed_demo_data.js
-- ============================================================================

-- ============================================================================
-- 1. EXTENSIONS
-- ============================================================================

create extension if not exists "uuid-ossp";
create extension if not exists "pgcrypto";

-- ============================================================================
-- 2. TABLES (Base tables first)
-- ============================================================================

-- USERS (synced to auth.users)
-- Must be first because other tables reference it
create table if not exists public.users (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null,
  email text unique not null,
  role text not null check (role in ('admin', 'sales')),
  phone text,
  avatar_url text,
  disabled boolean default false,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

-- ============================================================================
-- 3. FUNCTIONS (That depend on users)
-- ============================================================================

-- Updated_at helper function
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
-- Depends on public.users table
create or replace function public.is_admin(user_id uuid)
returns boolean
language sql
stable
security definer
as $$
  select exists(select 1 from public.users where id = user_id and role = 'admin');
$$;

-- Auto profile creation when auth user registers
-- SECURITY DEFINER is crucial here so it runs with admin privileges
-- regardless of who triggers it (e.g. anon user signing up)
create or replace function public.create_profile_for_auth()
returns trigger
language plpgsql
security definer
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

-- Trigger for auto profile creation
drop trigger if exists create_profile_after_signup on auth.users;
create trigger create_profile_after_signup
after insert on auth.users
for each row execute procedure public.create_profile_for_auth();

-- ============================================================================
-- 4. OTHER TABLES (In dependency order)
-- ============================================================================

-- CONTACTS
create table if not exists public.contacts (
  id uuid primary key default uuid_generate_v4(),
  name text not null,
  company text,
  type text not null check (type in ('customer', 'architect')),
  email text unique, -- Added unique constraint for upsert compatibility
  phone text,
  city text,
  notes text,
  owner_id uuid references public.users(id) on delete set null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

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
  description text,
  created_by uuid references public.users(id) on delete set null,
  updated_by uuid references public.users(id) on delete set null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

-- LEADS
create table if not exists public.leads (
  id uuid primary key default uuid_generate_v4(),
  contact_id uuid references public.contacts(id) on delete cascade,
  source text,
  status text not null default 'new' check (status in ('new','contacted','qualified','proposal','won','lost')),
  notes text,
  assigned_to uuid references public.users(id) on delete set null,
  created_by uuid references public.users(id) on delete set null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

-- LEAD ATTACHMENTS
create table if not exists public.lead_attachments (
  id uuid primary key default uuid_generate_v4(),
  lead_id uuid references public.leads(id) on delete cascade,
  file_name text not null,
  file_path text not null,
  uploaded_by uuid references public.users(id) on delete set null,
  created_at timestamptz not null default timezone('utc', now())
);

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

-- LEAD ↔ PROJECT pivot
create table if not exists public.lead_projects (
  id uuid primary key default uuid_generate_v4(),
  lead_id uuid not null references public.leads(id) on delete cascade,
  project_id uuid not null references public.projects(id) on delete cascade,
  created_at timestamptz not null default timezone('utc', now()),
  unique (lead_id, project_id)
);

-- OPPORTUNITIES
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

-- OPPORTUNITY ITEMS
create table if not exists public.opportunity_items (
  id uuid primary key default uuid_generate_v4(),
  opportunity_id uuid references public.opportunities(id) on delete cascade,
  product_id uuid references public.products(id) on delete restrict,
  qty integer not null check (qty > 0),
  unit_price numeric(12,2) not null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

-- ORDERS
create table if not exists public.orders (
  id uuid primary key default uuid_generate_v4(),
  opportunity_id uuid references public.opportunities(id) on delete set null,
  order_date timestamptz not null default now(),
  status text not null default 'draft' check (status in ('draft','confirmed','shipped','completed','cancelled')),
  total_amount numeric(12,2) not null,
  user_id uuid references public.users(id) on delete set null,
  notes text,
  currency text default 'INR',
  created_by uuid references public.users(id) on delete set null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

-- ORDER ITEMS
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

-- ORDER LOGS
create table if not exists public.order_logs (
  id uuid primary key default uuid_generate_v4(),
  order_id uuid references public.orders(id) on delete cascade,
  user_id uuid references public.users(id) on delete set null,
  status_from text,
  status_to text,
  notes text,
  created_at timestamptz not null default timezone('utc', now())
);

-- CALLS (new table for calls & meetings)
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
  recording_path text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- CALL LOGS (legacy table, kept for compatibility)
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

-- ORGANIZATION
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

-- USER PREFERENCES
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

-- ============================================================================
-- 5. VIEWS
-- ============================================================================

-- Dashboard views
create or replace view public.dashboard_monthly_revenue_view as
select
  date_trunc('month', order_date)::date as month,
  sum(total_amount) as revenue
from public.orders
where status != 'cancelled'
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

-- Reports views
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

-- Lead timeline helper view
-- UPDATED to use 'calls' table instead of 'call_logs'
create or replace view public.lead_call_logs_view as
select
  l.id as lead_id,
  c.id as call_id,
  c.datetime,
  c.notes,
  u.name as owner_name
from public.leads l
join public.calls c on c.lead_id = l.id
left join public.users u on u.id = c.user_id;

-- Call calendar view
create or replace view public.call_calendar_view as
select
  c.id,
  c.user_id,
  c.lead_id,
  c.opportunity_id,
  c.title,
  c.datetime,
  c.duration_seconds,
  c.type,
  c.direction,
  u.name as user_name,
  l.id as lead_exists,
  o.id as opportunity_exists
from public.calls c
left join public.users u on u.id = c.user_id
left join public.leads l on l.id = c.lead_id
left join public.opportunities o on o.id = c.opportunity_id;

-- ============================================================================
-- 6. INDEXES
-- ============================================================================

-- Users indexes
create index if not exists users_role_idx on public.users(role);
create index if not exists users_disabled_idx on public.users(disabled);

-- Contacts indexes
create index if not exists contacts_owner_idx on public.contacts(owner_id);
create index if not exists contacts_city_idx on public.contacts(city);
create index if not exists contacts_company_idx on public.contacts(company);

-- Leads indexes
create index if not exists leads_assigned_idx on public.leads(assigned_to);
create index if not exists leads_status_idx on public.leads(status);
create index if not exists leads_status_created_idx on public.leads(status, created_at);

-- Lead attachments indexes
create index if not exists lead_attachments_lead_id_idx on public.lead_attachments(lead_id);

-- Products indexes
create index if not exists products_finish_idx on public.products(finish);
create index if not exists products_size_idx on public.products(size);
create index if not exists products_price_idx on public.products(price);
create index if not exists products_sku_idx on public.products(sku);

-- Opportunities indexes
create index if not exists opportunities_stage_idx on public.opportunities(stage);
create index if not exists opportunities_stage_created_idx on public.opportunities(stage, created_at);

-- Opportunity items indexes
create index if not exists opportunity_items_opportunity_idx on public.opportunity_items(opportunity_id);

-- Orders indexes
create index if not exists orders_opportunity_idx on public.orders(opportunity_id);
create index if not exists orders_order_date_idx on public.orders(order_date);
create index if not exists orders_status_idx on public.orders(status);
create index if not exists orders_user_id_idx on public.orders(user_id);
create index if not exists orders_order_date_status_idx on public.orders(order_date, status);

-- Order items indexes
create index if not exists order_items_order_id_idx on public.order_items(order_id);
create index if not exists order_items_product_id_idx on public.order_items(product_id);

-- Order logs indexes
create index if not exists order_logs_order_id_idx on public.order_logs(order_id);
create index if not exists order_logs_user_id_idx on public.order_logs(user_id);
create index if not exists order_logs_created_at_idx on public.order_logs(created_at);

-- Calls indexes
create index if not exists calls_datetime_idx on public.calls(datetime);
create index if not exists calls_lead_id_idx on public.calls(lead_id);
create index if not exists calls_opportunity_id_idx on public.calls(opportunity_id);
create index if not exists calls_user_id_idx on public.calls(user_id);
create index if not exists calls_datetime_type_idx on public.calls(datetime, type);
create index if not exists calls_user_id_datetime_idx on public.calls(user_id, datetime);

-- Call logs indexes
create index if not exists call_logs_user_idx on public.call_logs(user_id);

-- Tasks indexes
create index if not exists tasks_assigned_idx on public.tasks(assigned_to);

-- User preferences indexes
create index if not exists user_preferences_user_id_idx on public.user_preferences(user_id);

-- ============================================================================
-- 7. TRIGGERS
-- ============================================================================

create trigger users_set_updated_at
before update on public.users
for each row execute procedure public.handle_updated_at();

create trigger contacts_set_updated_at
before update on public.contacts
for each row execute procedure public.handle_updated_at();

create trigger architecture_firms_set_updated_at
before update on public.architecture_firms
for each row execute procedure public.handle_updated_at();

create trigger products_set_updated_at
before update on public.products
for each row execute procedure public.handle_updated_at();

create trigger leads_set_updated_at
before update on public.leads
for each row execute procedure public.handle_updated_at();

create trigger projects_set_updated_at
before update on public.projects
for each row execute procedure public.handle_updated_at();

create trigger opportunities_set_updated_at
before update on public.opportunities
for each row execute procedure public.handle_updated_at();

create trigger opportunity_items_set_updated_at
before update on public.opportunity_items
for each row execute procedure public.handle_updated_at();

create trigger orders_set_updated_at
before update on public.orders
for each row execute procedure public.handle_updated_at();

create trigger call_logs_set_updated_at
before update on public.call_logs
for each row execute procedure public.handle_updated_at();

create trigger calls_set_updated_at
before update on public.calls
for each row execute procedure public.handle_updated_at();

create trigger tasks_set_updated_at
before update on public.tasks
for each row execute procedure public.handle_updated_at();

create trigger user_preferences_set_updated_at
before update on public.user_preferences
for each row execute procedure public.handle_updated_at();

-- ============================================================================
-- 8. ROW LEVEL SECURITY (RLS)
-- ============================================================================

-- Enable RLS on all tables
alter table public.users enable row level security;
alter table public.contacts enable row level security;
alter table public.leads enable row level security;
alter table public.lead_attachments enable row level security;
alter table public.opportunities enable row level security;
alter table public.opportunity_items enable row level security;
alter table public.products enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.order_logs enable row level security;
alter table public.calls enable row level security;
alter table public.call_logs enable row level security;
alter table public.tasks enable row level security;
alter table public.projects enable row level security;
alter table public.lead_projects enable row level security;
alter table public.architecture_firms enable row level security;
alter table public.organization enable row level security;
alter table public.user_preferences enable row level security;

-- USERS TABLE POLICIES
create policy "Users can read own profile"
on public.users for select
using (auth.uid() = id);

create policy "Users can update own profile"
on public.users for update
using (auth.uid() = id)
with check (
  auth.uid() = id and
  (role is not distinct from (select role from public.users where id = auth.uid())) and
  (disabled is not distinct from (select disabled from public.users where id = auth.uid()))
);

create policy "Admins can read all users"
on public.users for select
using (public.is_admin(auth.uid()));

create policy "Admins can update all users"
on public.users for update
using (public.is_admin(auth.uid()))
with check (public.is_admin(auth.uid()));

create policy "Admins can insert users"
on public.users for insert
with check (public.is_admin(auth.uid()));

-- CONTACTS TABLE POLICIES
create policy "Users can read own contacts"
on public.contacts for select
using (owner_id = auth.uid());

create policy "Admins can read all contacts"
on public.contacts for select
using (public.is_admin(auth.uid()));

create policy "Users can create contacts"
on public.contacts for insert
with check (owner_id = auth.uid());

create policy "Users can update own contacts"
on public.contacts for update
using (owner_id = auth.uid())
with check (owner_id = auth.uid());

create policy "Admins can update all contacts"
on public.contacts for update
using (public.is_admin(auth.uid()))
with check (public.is_admin(auth.uid()));

create policy "Users can delete own contacts"
on public.contacts for delete
using (owner_id = auth.uid());

create policy "Admins can delete all contacts"
on public.contacts for delete
using (public.is_admin(auth.uid()));

-- LEADS TABLE POLICIES
create policy "Users can read assigned leads"
on public.leads for select
using (assigned_to = auth.uid() or created_by = auth.uid());

create policy "Admins can read all leads"
on public.leads for select
using (public.is_admin(auth.uid()));

create policy "Users can create leads"
on public.leads for insert
with check (
  created_by = auth.uid() and
  (assigned_to = auth.uid() or public.is_admin(auth.uid()))
);

create policy "Users can update assigned leads"
on public.leads for update
using (assigned_to = auth.uid() or created_by = auth.uid())
with check (assigned_to = auth.uid() or created_by = auth.uid() or public.is_admin(auth.uid()));

create policy "Admins can update all leads"
on public.leads for update
using (public.is_admin(auth.uid()))
with check (public.is_admin(auth.uid()));

create policy "Users can delete own leads"
on public.leads for delete
using (created_by = auth.uid());

create policy "Admins can delete all leads"
on public.leads for delete
using (public.is_admin(auth.uid()));

-- LEAD_ATTACHMENTS TABLE POLICIES
create policy "Users can read lead attachments"
on public.lead_attachments for select
using (
  exists (
    select 1 from public.leads l
    where l.id = lead_attachments.lead_id
    and (l.assigned_to = auth.uid() or l.created_by = auth.uid() or public.is_admin(auth.uid()))
  )
);

create policy "Users can create lead attachments"
on public.lead_attachments for insert
with check (
  exists (
    select 1 from public.leads l
    where l.id = lead_attachments.lead_id
    and (l.assigned_to = auth.uid() or l.created_by = auth.uid() or public.is_admin(auth.uid()))
  )
);

create policy "Users can delete lead attachments"
on public.lead_attachments for delete
using (
  exists (
    select 1 from public.leads l
    where l.id = lead_attachments.lead_id
    and (l.assigned_to = auth.uid() or l.created_by = auth.uid() or public.is_admin(auth.uid()))
  )
);

-- OPPORTUNITIES TABLE POLICIES
create policy "Users can read assigned opportunities"
on public.opportunities for select
using (assigned_to = auth.uid() or created_by = auth.uid());

create policy "Admins can read all opportunities"
on public.opportunities for select
using (public.is_admin(auth.uid()));

create policy "Users can create opportunities"
on public.opportunities for insert
with check (created_by = auth.uid());

create policy "Users can update assigned opportunities"
on public.opportunities for update
using (assigned_to = auth.uid() or created_by = auth.uid())
with check (assigned_to = auth.uid() or created_by = auth.uid() or public.is_admin(auth.uid()));

create policy "Admins can update all opportunities"
on public.opportunities for update
using (public.is_admin(auth.uid()))
with check (public.is_admin(auth.uid()));

create policy "Users can delete own opportunities"
on public.opportunities for delete
using (created_by = auth.uid());

create policy "Admins can delete all opportunities"
on public.opportunities for delete
using (public.is_admin(auth.uid()));

-- OPPORTUNITY_ITEMS TABLE POLICIES
create policy "Users can read opportunity items"
on public.opportunity_items for select
using (
  exists (
    select 1 from public.opportunities o
    where o.id = opportunity_items.opportunity_id
    and (o.assigned_to = auth.uid() or o.created_by = auth.uid() or public.is_admin(auth.uid()))
  )
);

create policy "Users can manage opportunity items"
on public.opportunity_items for all
using (
  exists (
    select 1 from public.opportunities o
    where o.id = opportunity_items.opportunity_id
    and (o.assigned_to = auth.uid() or o.created_by = auth.uid() or public.is_admin(auth.uid()))
  )
);

-- PRODUCTS TABLE POLICIES
create policy "Everyone can read products"
on public.products for select
using (true);

create policy "Admins can manage products"
on public.products for all
using (public.is_admin(auth.uid()))
with check (public.is_admin(auth.uid()));

-- ORDERS TABLE POLICIES
create policy "Users can read assigned orders"
on public.orders for select
using (user_id = auth.uid() or created_by = auth.uid());

create policy "Admins can read all orders"
on public.orders for select
using (public.is_admin(auth.uid()));

create policy "Users can create orders"
on public.orders for insert
with check (created_by = auth.uid());

create policy "Users can update assigned orders"
on public.orders for update
using (user_id = auth.uid() or created_by = auth.uid())
with check (user_id = auth.uid() or created_by = auth.uid() or public.is_admin(auth.uid()));

create policy "Admins can update all orders"
on public.orders for update
using (public.is_admin(auth.uid()))
with check (public.is_admin(auth.uid()));

-- ORDER_ITEMS TABLE POLICIES
create policy "Users can read order items"
on public.order_items for select
using (
  exists (
    select 1 from public.orders o
    where o.id = order_items.order_id
    and (o.user_id = auth.uid() or o.created_by = auth.uid() or public.is_admin(auth.uid()))
  )
);

create policy "Users can manage order items"
on public.order_items for all
using (
  exists (
    select 1 from public.orders o
    where o.id = order_items.order_id
    and (o.user_id = auth.uid() or o.created_by = auth.uid() or public.is_admin(auth.uid()))
  )
);

-- CALLS TABLE POLICIES
create policy "Users can read own calls"
on public.calls for select
using (user_id = auth.uid());

create policy "Admins can read all calls"
on public.calls for select
using (public.is_admin(auth.uid()));

create policy "Users can create calls"
on public.calls for insert
with check (user_id = auth.uid());

create policy "Users can update own calls"
on public.calls for update
using (user_id = auth.uid())
with check (user_id = auth.uid());

create policy "Admins can update all calls"
on public.calls for update
using (public.is_admin(auth.uid()))
with check (public.is_admin(auth.uid()));

create policy "Users can delete own calls"
on public.calls for delete
using (user_id = auth.uid());

create policy "Admins can delete all calls"
on public.calls for delete
using (public.is_admin(auth.uid()));

-- TASKS TABLE POLICIES
create policy "Users can read assigned tasks"
on public.tasks for select
using (assigned_to = auth.uid() or created_by = auth.uid());

create policy "Admins can read all tasks"
on public.tasks for select
using (public.is_admin(auth.uid()));

create policy "Users can create tasks"
on public.tasks for insert
with check (created_by = auth.uid());

create policy "Users can update assigned tasks"
on public.tasks for update
using (assigned_to = auth.uid() or created_by = auth.uid())
with check (assigned_to = auth.uid() or created_by = auth.uid() or public.is_admin(auth.uid()));

-- ORGANIZATION TABLE POLICIES
create policy "Everyone can read organization"
on public.organization for select
using (true);

create policy "Admins can manage organization"
on public.organization for all
using (public.is_admin(auth.uid()))
with check (public.is_admin(auth.uid()));

-- USER_PREFERENCES TABLE POLICIES
create policy "Users can read own preferences"
on public.user_preferences for select
using (user_id = auth.uid());

create policy "Users can manage own preferences"
on public.user_preferences for all
using (user_id = auth.uid())
with check (user_id = auth.uid());

-- ============================================================================
-- 9. STORAGE BUCKETS
-- ============================================================================

insert into storage.buckets (id, name, public)
values 
  ('product-images', 'product-images', true),
  ('lead-attachments', 'lead-attachments', false),
  ('order-documents', 'order-documents', false),
  ('call-recordings', 'call-recordings', false),
  ('drawings', 'drawings', false),
  ('avatars', 'avatars', true),
  ('organization-logos', 'organization-logos', true)
on conflict (id) do nothing;

-- ============================================================================
-- 10. FINAL PERMISSIONS (Safety Net)
-- ============================================================================
-- Ensure service_role has access to everything created
grant all on all tables in schema public to service_role;
grant all on all functions in schema public to service_role;
grant all on all sequences in schema public to service_role;
