-- ANJEWELS persistent storage migration (replaces local store.json, products.json, and data/uploads)
-- Run in Supabase SQL Editor before deploying to Vercel.

create sequence if not exists public.store_order_seq start with 1001 increment by 1;

create table if not exists public.store_products (
  id text primary key,
  name text not null,
  category text not null,
  price integer not null check (price >= 0),
  compare_at integer check (compare_at >= 0),
  image text not null,
  images jsonb not null default '[]'::jsonb,
  description text not null default '',
  stock integer not null default 0 check (stock >= 0),
  material text not null default 'Premium alloy',
  finish text not null default 'Gold tone',
  occasion text not null default 'Festive & celebration',
  featured boolean not null default false,
  tag text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_store_products_category on public.store_products (category);
create index if not exists idx_store_products_created_at on public.store_products (created_at desc);

create table if not exists public.store_coupons (
  id text primary key,
  code text not null unique,
  type text not null check (type in ('percent', 'flat')),
  value integer not null check (value > 0),
  min_order integer not null default 0 check (min_order >= 0),
  active boolean not null default true,
  description text not null default '',
  created_at timestamptz not null default now()
);

create table if not exists public.store_orders (
  id text primary key,
  order_number text not null unique,
  user_id uuid references auth.users(id) on delete set null,
  status text not null default 'pending_payment'
    check (status in ('pending_payment','paid','processing','shipped','delivered','cancelled','refunded')),
  subtotal integer not null check (subtotal >= 0),
  discount integer not null default 0 check (discount >= 0),
  shipping integer not null default 0 check (shipping >= 0),
  total integer not null check (total >= 0),
  coupon_code text,
  payment_method text not null default 'upi'
    check (payment_method in ('upi','card','netbanking','razorpay')),
  razorpay_order_id text unique,
  razorpay_payment_id text unique,
  shipping_address jsonb not null,
  tracking_number text,
  tracking_url text,
  notification_status jsonb not null default '{"whatsappReady":false,"emailReceiptPrepared":false}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_store_orders_user_id on public.store_orders (user_id);
create index if not exists idx_store_orders_created_at on public.store_orders (created_at desc);

create table if not exists public.store_order_items (
  id uuid primary key default gen_random_uuid(),
  order_id text not null references public.store_orders(id) on delete cascade,
  product_id text not null,
  product_name text not null,
  category text not null,
  image text not null,
  unit_price integer not null check (unit_price >= 0),
  quantity integer not null check (quantity > 0)
);

create index if not exists idx_store_order_items_order_id on public.store_order_items (order_id);

create table if not exists public.store_order_events (
  id uuid primary key default gen_random_uuid(),
  order_id text not null references public.store_orders(id) on delete cascade,
  status text not null
    check (status in ('pending_payment','paid','processing','shipped','delivered','cancelled','refunded')),
  note text not null default '',
  created_at timestamptz not null default now()
);

create index if not exists idx_store_order_events_order_id on public.store_order_events (order_id);

create table if not exists public.store_subscribers (
  id text primary key,
  email text not null unique,
  subscribed_at timestamptz not null default now()
);

create table if not exists public.store_inquiries (
  id text primary key,
  name text not null,
  email text not null,
  phone text,
  message text not null,
  created_at timestamptz not null default now()
);

-- Race-free order number generator
create or replace function public.next_anj_order_number()
returns text
language sql
security definer
set search_path = public
as $$
  select 'ANJ-' || nextval('public.store_order_seq')::text;
$$;

-- Atomic stock validation & deduction to prevent overselling under concurrent requests
create or replace function public.deduct_store_stock(p_items jsonb)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  item jsonb;
  v_product_id text;
  v_qty integer;
  v_stock integer;
  v_name text;
begin
  for item in select * from jsonb_array_elements(p_items)
  loop
    v_product_id := item->>'productId';
    v_qty := (item->>'quantity')::integer;

    if v_product_id is null or v_qty is null or v_qty <= 0 then
      raise exception 'Invalid order item payload';
    end if;

    select stock, name into v_stock, v_name
    from public.store_products
    where id = v_product_id
    for update;

    if not found then
      raise exception 'Product % is no longer available.', v_product_id;
    end if;

    if v_stock < v_qty then
      raise exception 'Only % unit(s) available for %.', v_stock, v_name;
    end if;

    update public.store_products
    set stock = stock - v_qty,
        updated_at = now()
    where id = v_product_id;
  end loop;
end;
$$;

-- Row Level Security & Grants
grant usage on schema public to anon, authenticated;
grant select on public.store_products to anon, authenticated;
grant select on public.store_coupons to anon, authenticated;
grant select on public.store_orders, public.store_order_items, public.store_order_events to authenticated;

alter table public.store_products enable row level security;
alter table public.store_coupons enable row level security;
alter table public.store_orders enable row level security;
alter table public.store_order_items enable row level security;
alter table public.store_order_events enable row level security;
alter table public.store_subscribers enable row level security;
alter table public.store_inquiries enable row level security;

drop policy if exists "store_products public read" on public.store_products;
create policy "store_products public read"
  on public.store_products for select
  using (true);

drop policy if exists "store_coupons public read active" on public.store_coupons;
create policy "store_coupons public read active"
  on public.store_coupons for select
  using (active = true or public.is_admin());

drop policy if exists "store_orders own read" on public.store_orders;
create policy "store_orders own read"
  on public.store_orders for select
  using (
    user_id = auth.uid()
    or lower(coalesce(shipping_address->>'email', '')) = lower(coalesce(auth.jwt()->>'email', ''))
    or public.is_admin()
  );

drop policy if exists "store_order_items own read" on public.store_order_items;
create policy "store_order_items own read"
  on public.store_order_items for select
  using (
    exists (
      select 1 from public.store_orders o
      where o.id = order_id
        and (
          o.user_id = auth.uid()
          or lower(coalesce(o.shipping_address->>'email', '')) = lower(coalesce(auth.jwt()->>'email', ''))
          or public.is_admin()
        )
    )
  );

drop policy if exists "store_order_events own read" on public.store_order_events;
create policy "store_order_events own read"
  on public.store_order_events for select
  using (
    exists (
      select 1 from public.store_orders o
      where o.id = order_id
        and (
          o.user_id = auth.uid()
          or lower(coalesce(o.shipping_address->>'email', '')) = lower(coalesce(auth.jwt()->>'email', ''))
          or public.is_admin()
        )
    )
  );

-- Seed default coupons safely
insert into public.store_coupons (id, code, type, value, min_order, active, description)
values
  ('c1', 'WELCOME10', 'percent', 10, 0, true, '10% off on your order'),
  ('c2', 'BRIDAL15', 'percent', 15, 3500, true, '15% off on orders ₹3,500+'),
  ('c3', 'FESTIVE500', 'flat', 500, 3999, true, 'Flat ₹500 off on orders ₹3,999+')
on conflict (id) do nothing;

-- Supabase Storage bucket for product images
insert into storage.buckets (id, name, public)
values ('product-images', 'product-images', true)
on conflict (id) do update set public = true;

drop policy if exists "Public read product-images" on storage.objects;
create policy "Public read product-images"
  on storage.objects for select
  using (bucket_id = 'product-images');
