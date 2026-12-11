-- FestiveLink Row Level Security (RLS), Safe Public RPC & Storage Policies

alter table public.profiles enable row level security;
alter table public.themes enable row level security;
alter table public.packages enable row level security;
alter table public.orders enable row level security;
alter table public.cards enable row level security;
alter table public.payment_records enable row level security;

-- Helper function: checks if the current authenticated user has admin role
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and role = 'admin'
  );
$$;

-- Profiles: users can view own profile; admins can view/manage all
create policy "Users view own profile" on public.profiles
  for select using (auth.uid() = id or public.is_admin());

create policy "Admins manage profiles" on public.profiles
  for all using (public.is_admin()) with check (public.is_admin());

-- Themes & Packages: publicly readable, admin-only writable
create policy "Public read themes" on public.themes
  for select using (true);

create policy "Admin write themes" on public.themes
  for all using (public.is_admin()) with check (public.is_admin());

create policy "Public read packages" on public.packages
  for select using (true);

create policy "Admin write packages" on public.packages
  for all using (public.is_admin()) with check (public.is_admin());

-- Orders & Payment Records: strictly admin-only (never exposed to public)
create policy "Admin manage orders" on public.orders
  for all using (public.is_admin()) with check (public.is_admin());

create policy "Admin manage payment records" on public.payment_records
  for all using (public.is_admin()) with check (public.is_admin());

-- Cards: admin has full access; public MUST use get_public_card_by_slug RPC so table listing is blocked
create policy "Admin manage cards" on public.cards
  for all using (public.is_admin()) with check (public.is_admin());

-- Safe public RPC: retrieves ONLY public display fields for a single active, non-expired card
create or replace function public.get_public_card_by_slug(p_slug text)
returns table (
  slug text,
  category text,
  theme_id text,
  card_title text,
  recipient_name text,
  sender_name text,
  message text,
  background_style text,
  animation_style text,
  music_track text,
  layout_style text,
  font_style text,
  card_3d_style text,
  language text,
  photo_mode text,
  photo_frame text,
  photo_url text,
  secondary_photo_url text,
  expires_at timestamptz,
  created_at timestamptz
)
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.cards
  set view_count = view_count + 1
  where public.cards.slug = p_slug
    and public.cards.status = 'active'
    and public.cards.expires_at > now();

  return query
  select
    c.slug,
    c.category,
    c.theme_id,
    c.card_title,
    c.recipient_name,
    c.sender_name,
    c.message,
    c.background_style,
    c.animation_style,
    c.music_track,
    c.layout_style,
    c.font_style,
    c.card_3d_style,
    c.language,
    c.photo_mode,
    c.photo_frame,
    c.photo_url,
    c.secondary_photo_url,
    c.expires_at,
    c.created_at
  from public.cards c
  where c.slug = p_slug
    and c.status = 'active'
    and c.expires_at > now()
  limit 1;
end;
$$;

grant execute on function public.get_public_card_by_slug(text) to anon, authenticated;

-- Storage bucket for optional customer photos (JPEG, PNG, WebP up to 5 MB)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'card-photos',
  'card-photos',
  true,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do nothing;

create policy "Public read card photos" on storage.objects
  for select using (bucket_id = 'card-photos');

create policy "Admin upload card photos" on storage.objects
  for insert with check (bucket_id = 'card-photos' and public.is_admin());

create policy "Admin delete card photos" on storage.objects
  for delete using (bucket_id = 'card-photos' and public.is_admin());
