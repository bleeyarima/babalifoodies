-- Babali Foodies by Almat: initial Supabase schema.
-- Run in Supabase SQL Editor. Test on a new project before production use.
create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  phone text,
  role text not null default 'customer' check (role in ('customer','admin','owner','staff')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'full_name', ''))
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
for each row execute procedure public.handle_new_user();

create or replace function public.is_babali_admin()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.profiles p
    where p.id = (select auth.uid()) and p.role in ('admin','owner')
  );
$$;

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  description text not null,
  category text not null,
  price_kobo bigint not null check (price_kobo > 0),
  image_url text,
  halal_status text not null default 'pending' check (halal_status in ('pending','approved','rejected','suspended')),
  is_published boolean not null default false,
  is_featured boolean not null default false,
  ingredients text[] not null default '{}',
  allergen_notes text,
  supplier_reference text,
  halal_reviewed_by uuid references public.profiles(id),
  halal_reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.delivery_zones (
  id uuid primary key default gen_random_uuid(),
  zone_name text not null unique,
  fee_kobo bigint not null default 0 check (fee_kobo >= 0),
  is_active boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  customer_name text not null,
  email text not null,
  phone text not null,
  fulfilment text not null check (fulfilment in ('pickup','delivery')),
  delivery_address text,
  delivery_zone_id uuid references public.delivery_zones(id),
  delivery_fee_kobo bigint not null default 0,
  subtotal_kobo bigint not null check (subtotal_kobo >= 0),
  total_kobo bigint not null check (total_kobo > 0),
  currency text not null default 'NGN',
  notes text,
  status text not null default 'awaiting_payment',
  payment_status text not null default 'pending' check (payment_status in ('pending','paid','failed','refunded','partially_refunded')),
  payment_reference text unique,
  paid_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  product_name text not null,
  quantity integer not null check (quantity between 1 and 20),
  unit_price_kobo bigint not null check (unit_price_kobo > 0),
  line_total_kobo bigint not null check (line_total_kobo > 0),
  created_at timestamptz not null default now()
);

create table if not exists public.enquiries (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text not null,
  phone text not null,
  subject text not null,
  message text not null,
  status text not null default 'new' check (status in ('new','reviewing','contacted','closed')),
  created_at timestamptz not null default now()
);

create table if not exists public.reservations (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text not null,
  phone text not null,
  reservation_date date not null,
  reservation_time text not null,
  guest_count integer not null check (guest_count between 1 and 30),
  notes text,
  status text not null default 'pending' check (status in ('pending','confirmed','declined','cancelled')),
  created_at timestamptz not null default now()
);

create index if not exists products_public_menu_idx on public.products (is_published, halal_status, category);
create index if not exists orders_created_at_idx on public.orders (created_at desc);
create index if not exists orders_payment_reference_idx on public.orders (payment_reference);
create index if not exists enquiries_created_at_idx on public.enquiries (created_at desc);
create index if not exists reservations_date_idx on public.reservations (reservation_date, reservation_time);

-- Enable RLS on every table exposed through the Data API.
alter table public.profiles enable row level security;
alter table public.products enable row level security;
alter table public.delivery_zones enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.enquiries enable row level security;
alter table public.reservations enable row level security;

-- Profiles: users can read their own profile and update only explicitly granted columns.
revoke all on public.profiles from anon, authenticated;
grant select on public.profiles to authenticated;
grant update (full_name, phone) on public.profiles to authenticated;
create policy "Users read own profile or admin reads all" on public.profiles
for select to authenticated using (id = (select auth.uid()) or (select public.is_babali_admin()));
create policy "Users update own profile" on public.profiles
for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));

-- Menu: visitors can read only published halal-approved items.
grant select on public.products to anon, authenticated;
grant insert, update, delete on public.products to authenticated;
create policy "Public reads published halal menu" on public.products
for select to anon, authenticated using (is_published = true and halal_status = 'approved');
create policy "Admins manage products" on public.products
for all to authenticated using ((select public.is_babali_admin())) with check ((select public.is_babali_admin()));

-- Delivery zones are not public; checkout resolves the fee server-side with the service key.
revoke all on public.delivery_zones from anon, authenticated;

-- Orders and items are accessed only by administrators and trusted server routes.
revoke all on public.orders from anon, authenticated;
revoke all on public.order_items from anon, authenticated;
grant select on public.orders to authenticated;
grant select on public.order_items to authenticated;
create policy "Customers read their own orders" on public.orders for select to authenticated using (user_id = (select auth.uid()) or (select public.is_babali_admin()));
create policy "Customers read their own order items" on public.order_items for select to authenticated using (exists (select 1 from public.orders o where o.id = order_items.order_id and (o.user_id = (select auth.uid()) or (select public.is_babali_admin()))));
create policy "Admins read orders" on public.orders for select to authenticated using ((select public.is_babali_admin()));
create policy "Admins manage orders" on public.orders for all to authenticated using ((select public.is_babali_admin())) with check ((select public.is_babali_admin()));
create policy "Admins read order items" on public.order_items for select to authenticated using ((select public.is_babali_admin()));
create policy "Admins manage order items" on public.order_items for all to authenticated using ((select public.is_babali_admin())) with check ((select public.is_babali_admin()));

-- Enquiries and reservations are inserted through validated server routes. Admins read/manage them.
revoke all on public.enquiries from anon, authenticated;
revoke all on public.reservations from anon, authenticated;
create policy "Admins manage enquiries" on public.enquiries for all to authenticated using ((select public.is_babali_admin())) with check ((select public.is_babali_admin()));
create policy "Admins manage reservations" on public.reservations for all to authenticated using ((select public.is_babali_admin())) with check ((select public.is_babali_admin()));

grant usage on schema public to anon, authenticated;

-- IMPORTANT: After creating your own account, promote it to owner using the SQL below.
-- Replace the email with the exact email used to register:
-- update public.profiles p set role = 'owner'
-- from auth.users u where u.id = p.id and u.email = 'YOUR_ADMIN_EMAIL';

-- Additional business-module foundations for subsequent releases.
create table if not exists public.suppliers (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  contact_name text,
  email text,
  phone text,
  sourcing_category text,
  evidence_reference text,
  halal_review_status text not null default 'pending' check (halal_review_status in ('pending','approved','rejected','expired')),
  review_notes text,
  reviewed_by uuid references public.profiles(id),
  reviewed_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.meal_plans (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text,
  price_kobo bigint not null check (price_kobo > 0),
  billing_interval text not null check (billing_interval in ('weekly','monthly')),
  is_published boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  meal_plan_id uuid not null references public.meal_plans(id),
  status text not null default 'pending' check (status in ('pending','active','paused','cancelled','expired')),
  started_at timestamptz,
  next_billing_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.corporate_accounts (
  id uuid primary key default gen_random_uuid(),
  company_name text not null,
  registration_number text,
  contact_name text not null,
  email text not null,
  phone text not null,
  created_by uuid references auth.users(id) on delete set null,
  status text not null default 'prospect' check (status in ('prospect','active','inactive')),
  created_at timestamptz not null default now()
);

create table if not exists public.catering_requests (
  id uuid primary key default gen_random_uuid(),
  corporate_account_id uuid references public.corporate_accounts(id) on delete set null,
  contact_name text not null,
  email text not null,
  phone text not null,
  event_type text not null,
  event_date date,
  event_location text,
  guest_count integer check (guest_count > 0),
  food_requirements text,
  dietary_requirements text,
  status text not null default 'new' check (status in ('new','reviewing','quoted','approved','in_progress','completed','declined')),
  created_at timestamptz not null default now()
);

create table if not exists public.quotations (
  id uuid primary key default gen_random_uuid(),
  catering_request_id uuid references public.catering_requests(id) on delete set null,
  corporate_account_id uuid references public.corporate_accounts(id) on delete set null,
  quotation_number text not null unique,
  currency text not null default 'NGN',
  subtotal_kobo bigint not null default 0,
  total_kobo bigint not null default 0,
  status text not null default 'draft' check (status in ('draft','sent','accepted','rejected','expired')),
  valid_until date,
  created_at timestamptz not null default now()
);

create table if not exists public.quotation_items (
  id uuid primary key default gen_random_uuid(),
  quotation_id uuid not null references public.quotations(id) on delete cascade,
  description text not null,
  quantity numeric(12,2) not null default 1 check (quantity > 0),
  unit_price_kobo bigint not null default 0,
  line_total_kobo bigint not null default 0
);

create table if not exists public.courses (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  slug text not null unique,
  description text,
  duration_label text,
  fee_kobo bigint check (fee_kobo is null or fee_kobo >= 0),
  is_published boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.course_enrollments (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses(id),
  student_id uuid not null references auth.users(id) on delete cascade,
  status text not null default 'applied' check (status in ('applied','accepted','active','completed','withdrawn')),
  created_at timestamptz not null default now(),
  unique (course_id, student_id)
);

create table if not exists public.studio_spaces (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text,
  facilities text[] not null default '{}',
  capacity integer check (capacity is null or capacity > 0),
  hourly_rate_kobo bigint check (hourly_rate_kobo is null or hourly_rate_kobo >= 0),
  is_published boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.studio_bookings (
  id uuid primary key default gen_random_uuid(),
  studio_space_id uuid not null references public.studio_spaces(id),
  customer_name text not null,
  email text not null,
  phone text not null,
  start_at timestamptz not null,
  end_at timestamptz not null,
  purpose text,
  quoted_total_kobo bigint,
  status text not null default 'pending' check (status in ('pending','quoted','confirmed','declined','cancelled','completed')),
  created_at timestamptz not null default now(),
  check (end_at > start_at)
);

create table if not exists public.consulting_enquiries (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  organization text,
  email text not null,
  phone text not null,
  service_requested text not null,
  project_description text,
  status text not null default 'new' check (status in ('new','reviewing','contacted','converted','closed')),
  created_at timestamptz not null default now()
);

create table if not exists public.partnership_requests (
  id uuid primary key default gen_random_uuid(),
  organization text,
  contact_name text not null,
  email text not null,
  phone text not null,
  proposal text not null,
  status text not null default 'new' check (status in ('new','reviewing','contacted','approved','declined','closed')),
  created_at timestamptz not null default now()
);

create table if not exists public.articles (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  slug text not null unique,
  excerpt text,
  body text,
  cover_image_url text,
  status text not null default 'draft' check (status in ('draft','published','archived')),
  published_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.gallery_items (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  media_url text not null,
  media_type text not null default 'image' check (media_type in ('image','video')),
  category text,
  is_published boolean not null default false,
  created_at timestamptz not null default now()
);

-- Secure all future-module tables by default. Public catalogues are opt-in only.
do $$
declare t text;
begin
  foreach t in array array['suppliers','meal_plans','subscriptions','corporate_accounts','catering_requests','quotations','quotation_items','courses','course_enrollments','studio_spaces','studio_bookings','consulting_enquiries','partnership_requests','articles','gallery_items'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format('create policy %I on public.%I for all to authenticated using ((select public.is_babali_admin())) with check ((select public.is_babali_admin()))', 'Admins manage ' || t, t);
  end loop;
end $$;

-- Public read access is limited to published catalogues and articles.
grant select on public.meal_plans, public.courses, public.studio_spaces, public.articles, public.gallery_items to anon, authenticated;
create policy "Public reads published meal plans" on public.meal_plans for select to anon, authenticated using (is_published = true);
create policy "Public reads published courses" on public.courses for select to anon, authenticated using (is_published = true);
create policy "Public reads published studio spaces" on public.studio_spaces for select to anon, authenticated using (is_published = true);
create policy "Public reads published articles" on public.articles for select to anon, authenticated using (status = 'published');
create policy "Public reads published gallery" on public.gallery_items for select to anon, authenticated using (is_published = true);

-- Customers can see their own subscriptions and course enrolments, but cannot change their status.
grant select on public.subscriptions, public.course_enrollments to authenticated;
create policy "Customers read own subscriptions" on public.subscriptions for select to authenticated using (user_id = (select auth.uid()) or (select public.is_babali_admin()));
create policy "Students read own enrolments" on public.course_enrollments for select to authenticated using (student_id = (select auth.uid()) or (select public.is_babali_admin()));
