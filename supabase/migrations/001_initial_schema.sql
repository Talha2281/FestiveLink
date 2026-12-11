-- FestiveLink Initial Database Schema (PostgreSQL / Supabase)
-- Supports Christmas cards initially and extensible template categories (Birthday, Eid, Wedding, etc.)

create extension if not exists "pgcrypto";

-- 1. Profiles (linked to Supabase Auth users)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text unique not null,
  full_name text not null default 'Administrator',
  role text not null default 'customer' check (role in ('admin', 'customer')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. Themes (Template-based theme registry across celebration categories)
create table if not exists public.themes (
  id text primary key,
  slug text unique not null,
  category text not null default 'christmas',
  name text not null,
  subtitle text not null,
  description text not null,
  is_premium boolean not null default false,
  palette jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 3. Packages (Configurable pricing tiers for manual Fiverr/Upwork/direct orders)
create table if not exists public.packages (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null check (slug in ('basic', 'standard', 'premium')),
  name text not null,
  audience_label text not null,
  price_usd numeric(10, 2) not null check (price_usd >= 0),
  billing_label text not null default 'per personalized card',
  features jsonb not null default '[]'::jsonb,
  allows_premium_themes boolean not null default false,
  allows_music boolean not null default false,
  allows_photo_upload boolean not null default false,
  is_featured boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 4. Orders (Manual Fiverr/Upwork/direct customer orders managed by Admin)
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_reference text unique not null,
  marketplace_source text not null default 'fiverr' check (marketplace_source in ('fiverr', 'upwork', 'direct')),
  customer_name text not null,
  customer_email text,
  package_slug text not null references public.packages(slug),
  order_status text not null default 'pending' check (order_status in ('pending', 'in_progress', 'completed', 'delivered', 'cancelled')),
  delivery_deadline date,
  notes text not null default '',
  amount_usd numeric(10, 2) not null default 0,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 5. Cards (Publicly shareable animated greeting cards with unguessable slug IDs)
create table if not exists public.cards (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null check (char_length(slug) >= 8),
  order_id uuid references public.orders(id) on delete set null,
  category text not null default 'christmas',
  theme_id text not null references public.themes(id),
  card_title text not null,
  recipient_name text not null,
  sender_name text not null,
  message text not null,
  background_style text not null default 'velvet-gradient',
  animation_style text not null default 'snowfall',
  music_track text not null default 'silent-night',
  layout_style text,
  font_style text,
  card_3d_style text,
  language text,
  photo_mode text,
  photo_frame text,
  photo_url text,
  secondary_photo_url text,
  status text not null default 'active' check (status in ('active', 'inactive', 'expired')),
  expires_at timestamptz not null default (now() + interval '90 days'),
  view_count integer not null default 0,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 6. Payment Records (Future-ready separation between order workflow and payment verification)
create table if not exists public.payment_records (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  provider text not null default 'manual_marketplace' check (provider in ('manual_marketplace', 'stripe', 'payoneer', 'wise', 'other')),
  external_transaction_id text,
  amount_usd numeric(10, 2) not null check (amount_usd >= 0),
  currency text not null default 'USD',
  payment_status text not null default 'unpaid' check (payment_status in ('unpaid', 'pending_verification', 'paid', 'refunded')),
  verified_by uuid references public.profiles(id) on delete set null,
  verified_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Indexes for fast public card lookup and admin filtering
create index if not exists idx_cards_slug on public.cards(slug);
create index if not exists idx_cards_status_expires on public.cards(status, expires_at);
create index if not exists idx_orders_status on public.orders(order_status);
create index if not exists idx_orders_created_at on public.orders(created_at desc);
create index if not exists idx_payment_records_order_id on public.payment_records(order_id);

-- Automatic updated_at timestamp trigger
create or replace function public.handle_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists set_updated_at_profiles on public.profiles;
create trigger set_updated_at_profiles before update on public.profiles for each row execute function public.handle_updated_at();

drop trigger if exists set_updated_at_themes on public.themes;
create trigger set_updated_at_themes before update on public.themes for each row execute function public.handle_updated_at();

drop trigger if exists set_updated_at_packages on public.packages;
create trigger set_updated_at_packages before update on public.packages for each row execute function public.handle_updated_at();

drop trigger if exists set_updated_at_orders on public.orders;
create trigger set_updated_at_orders before update on public.orders for each row execute function public.handle_updated_at();

drop trigger if exists set_updated_at_cards on public.cards;
create trigger set_updated_at_cards before update on public.cards for each row execute function public.handle_updated_at();

drop trigger if exists set_updated_at_payment_records on public.payment_records;
create trigger set_updated_at_payment_records before update on public.payment_records for each row execute function public.handle_updated_at();

-- Seed initial 3 configurable packages
insert into public.packages (slug, name, audience_label, price_usd, features, allows_premium_themes, allows_music, allows_photo_upload, is_featured)
values
  ('basic', 'Basic', 'For quick personal greetings', 5.00, '["1 personalized animated card", "Classic or Winter theme", "Name & message customization", "Unique shareable URL (90 days)"]'::jsonb, false, false, false, false),
  ('standard', 'Standard', 'For memorable family & client gifting', 10.00, '["Everything in Basic", "All 4 luxury & cute themes", "Full snowfall & light animations", "Interactive background music toggle"]'::jsonb, true, true, false, true),
  ('premium', 'Premium', 'For bespoke keepsake celebrations', 20.00, '["Everything in Standard", "Custom photo portrait upload", "Extended 1-year active link", "Priority marketplace delivery"]'::jsonb, true, true, true, false)
on conflict (slug) do nothing;
