-- Hesma Collection — Supabase schema
-- Run this in your Supabase project's SQL editor (Database → SQL Editor).

create extension if not exists "pgcrypto";

-- ────────────────────────────────────────────────────────────
-- Products
-- ────────────────────────────────────────────────────────────
create table if not exists products (
  id           uuid primary key default gen_random_uuid(),
  name         text not null,
  category     text not null,
  price        numeric not null,
  mrp          numeric not null default 0,
  images       text[] not null default '{}',
  description  text default '',
  sku          text,
  stock        integer not null default 0,
  featured     boolean not null default false,
  new_arrival  boolean not null default false,
  buy1get2     boolean not null default false,
  rating       numeric default 4.7,
  reviews      integer default 0,
  created_at   timestamptz not null default now()
);

-- ────────────────────────────────────────────────────────────
-- Coupons
-- ────────────────────────────────────────────────────────────
create table if not exists coupons (
  code         text primary key,
  type         text not null check (type in ('percent', 'flat')),
  value        numeric not null,
  min_order    numeric not null default 0,
  active       boolean not null default true,
  description  text default '',
  created_at   timestamptz not null default now()
);

-- ────────────────────────────────────────────────────────────
-- Orders
-- ────────────────────────────────────────────────────────────
create table if not exists orders (
  id             text primary key,                 -- e.g. HES123456
  user_id        uuid references auth.users(id),
  items          jsonb not null,                    -- [{productId,name,price,qty,image}]
  shipping       jsonb not null,                    -- {name,email,phone,address1,city,state,pincode}
  payment_method text not null,                      -- 'cod' | 'online'
  payment_status text not null default 'Pending',
  subtotal       numeric not null,
  discount       numeric not null default 0,
  shipping_fee   numeric not null default 0,
  cod_fee        numeric not null default 0,
  total          numeric not null,
  coupon         text,
  status         text not null default 'Placed',
  confirmation_sent_at timestamptz,                  -- set once the order emails go out
  razorpay_order_id   text unique,
  razorpay_payment_id text,
  created_at     timestamptz not null default now()
);

-- ────────────────────────────────────────────────────────────
-- Store settings (single row)
-- ────────────────────────────────────────────────────────────
create table if not exists settings (
  id                        int primary key default 1,
  store_name                text not null default 'Hesma Collection',
  support_email             text not null default 'care@hesmacollection.com',
  support_phone             text not null default '+91 98765 43210',
  address                   text not null default '14 Ivory Lane, Zaveri Bazaar, Mumbai, MH 400002',
  cod_enabled               boolean not null default true,
  cod_extra_fee             numeric not null default 0,
  online_payment_enabled    boolean not null default true,
  payment_provider          text not null default 'razorpay',
  razorpay_key_id           text default '',
  stripe_publishable_key    text default '',
  free_shipping_threshold   numeric not null default 999,
  shipping_fee              numeric not null default 79,
  constraint singleton check (id = 1)
);
insert into settings (id) values (1) on conflict (id) do nothing;

-- ────────────────────────────────────────────────────────────
-- Contact / enquiry messages
-- ────────────────────────────────────────────────────────────
create table if not exists messages (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  email       text not null,
  message     text not null,
  created_at  timestamptz not null default now()
);

-- ────────────────────────────────────────────────────────────
-- Row Level Security
-- ────────────────────────────────────────────────────────────
alter table products enable row level security;
alter table coupons enable row level security;
alter table orders enable row level security;
alter table settings enable row level security;
alter table messages enable row level security;

-- Public (anon) can read products, active coupons, and settings — needed for the storefront.
create policy "public read products" on products for select using (true);
create policy "public read coupons" on coupons for select using (true);
create policy "public read settings" on settings for select using (true);

-- Orders are written by the server only (app/api/orders). Anyone can send a message.
create policy "public insert messages" on messages for insert with check (true);

-- Orders hold names, phone numbers and addresses, so they get no public policy.
-- The admin panel and Track Order read them through the server.
revoke all on table orders from anon, authenticated;

-- Writes to products/coupons/settings and order status updates should go through
-- the service-role key from a server route (see app/api/admin/*), not the anon key,
-- since RLS above only grants public read + order/message insert.

-- Remembers when a reset email was last sent to an address, so nobody can
-- flood a customer with them. Addresses are stored scrambled.
create table if not exists password_reset_requests (
  email_hash text primary key,
  sent_at    timestamptz not null default now()
);
alter table password_reset_requests enable row level security;
revoke all on table password_reset_requests from anon, authenticated;
