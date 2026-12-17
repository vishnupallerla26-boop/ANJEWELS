-- Run in Supabase SQL editor. Enable RLS before production.
create type public.user_role as enum ('customer','admin');
create type public.order_status as enum ('pending_payment','paid','processing','shipped','delivered','cancelled','refunded');
create table public.profiles (
 id uuid primary key references auth.users(id) on delete cascade,
 full_name text, phone text, role public.user_role not null default 'customer',
 created_at timestamptz not null default now()
);
create table public.categories (
 id uuid primary key default gen_random_uuid(), name text not null unique,
 slug text not null unique, active boolean not null default true
);
create table public.products (
 id uuid primary key default gen_random_uuid(), name text not null, slug text unique,
 description text, category_id uuid references public.categories(id),
 price_paise integer not null check(price_paise>=0),
 compare_at_paise integer check(compare_at_paise>=0),
 stock integer not null default 0 check(stock>=0),
 material text, finish text, occasion text, active boolean not null default true,
 featured boolean not null default false, created_at timestamptz not null default now()
);
create table public.product_images (
 id uuid primary key default gen_random_uuid(), product_id uuid not null references public.products(id) on delete cascade,
 storage_path text not null, alt_text text, sort_order integer not null default 0
);
create table public.wishlists (
 user_id uuid not null references public.profiles(id) on delete cascade,
 product_id uuid not null references public.products(id) on delete cascade,
 created_at timestamptz not null default now(), primary key(user_id,product_id)
);
create table public.carts (
 id uuid primary key default gen_random_uuid(), user_id uuid references public.profiles(id) on delete cascade,
 session_id text, updated_at timestamptz not null default now(),
 check(user_id is not null or session_id is not null)
);
create table public.cart_items (
 id uuid primary key default gen_random_uuid(), cart_id uuid not null references public.carts(id) on delete cascade,
 product_id uuid not null references public.products(id), quantity integer not null check(quantity>0),
 unique(cart_id,product_id)
);
create table public.orders (
 id uuid primary key default gen_random_uuid(), user_id uuid references public.profiles(id),
 order_number text not null unique, status public.order_status not null default 'pending_payment',
 subtotal_paise integer not null, shipping_paise integer not null default 0, discount_paise integer not null default 0,
 total_paise integer not null, currency text not null default 'INR',
 razorpay_order_id text unique, razorpay_payment_id text unique,
 shipping_name text not null, shipping_phone text not null, shipping_email text,
 address_line1 text not null, address_line2 text, city text not null, state text not null, pincode text not null,
 tracking_number text, tracking_url text, created_at timestamptz not null default now()
);
create table public.order_items (
 id uuid primary key default gen_random_uuid(), order_id uuid not null references public.orders(id) on delete cascade,
 product_id uuid references public.products(id), product_name text not null, unit_price_paise integer not null,
 quantity integer not null check(quantity>0)
);
create table public.coupons (
 id uuid primary key default gen_random_uuid(), code text not null unique, percent_off numeric(5,2),
 amount_off_paise integer, active boolean not null default true, starts_at timestamptz, expires_at timestamptz,
 usage_limit integer, used_count integer not null default 0
);
create table public.newsletter_subscribers (
 id uuid primary key default gen_random_uuid(), email text not null unique,
 subscribed_at timestamptz not null default now()
);
create table public.order_events (
 id uuid primary key default gen_random_uuid(), order_id uuid not null references public.orders(id) on delete cascade,
 status public.order_status not null, note text, created_at timestamptz not null default now()
);
-- Helper: admin checks must be used in RLS policies and server routes.
create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path=public
as $$ select exists(select 1 from public.profiles where id=auth.uid() and role='admin') $$;
alter table public.profiles enable row level security;
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.product_images enable row level security;
alter table public.wishlists enable row level security;
alter table public.carts enable row level security;
alter table public.cart_items enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.coupons enable row level security;
alter table public.newsletter_subscribers enable row level security;
alter table public.order_events enable row level security;
create policy "profiles own read" on public.profiles for select using (id=auth.uid() or public.is_admin());
create policy "profiles own update" on public.profiles for update using (id=auth.uid()) with check (id=auth.uid());
create policy "public active categories" on public.categories for select using (active=true or public.is_admin());
create policy "public active products" on public.products for select using (active=true or public.is_admin());
create policy "public product images" on public.product_images for select using (exists(select 1 from public.products p where p.id=product_id and p.active=true) or public.is_admin());
create policy "admin category management" on public.categories for all using(public.is_admin()) with check(public.is_admin());
create policy "admin product management" on public.products for all using(public.is_admin()) with check(public.is_admin());
create policy "admin image management" on public.product_images for all using(public.is_admin()) with check(public.is_admin());
create policy "wishlist own" on public.wishlists for all using(user_id=auth.uid()) with check(user_id=auth.uid());
create policy "cart owner" on public.carts for all using(user_id=auth.uid()) with check(user_id=auth.uid());
create policy "cart items owner" on public.cart_items for all using(exists(select 1 from public.carts c where c.id=cart_id and c.user_id=auth.uid())) with check(exists(select 1 from public.carts c where c.id=cart_id and c.user_id=auth.uid()));
create policy "orders own read" on public.orders for select using(user_id=auth.uid() or public.is_admin());
create policy "admin order update" on public.orders for update using(public.is_admin()) with check(public.is_admin());
create policy "order items own read" on public.order_items for select using(exists(select 1 from public.orders o where o.id=order_id and (o.user_id=auth.uid() or public.is_admin())));
create policy "admin order item management" on public.order_items for all using(public.is_admin()) with check(public.is_admin());
create policy "admin coupons" on public.coupons for all using(public.is_admin()) with check(public.is_admin());
create policy "admin order events" on public.order_events for all using(public.is_admin()) with check(public.is_admin());
-- Add signup trigger to create a customer profile, and Storage policies for product-images before launch.
