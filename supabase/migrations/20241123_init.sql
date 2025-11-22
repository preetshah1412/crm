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
