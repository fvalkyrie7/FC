-- =============================================================================
-- Manila Rewoven: store schema
-- Catalog, markets & regional pricing, customers, orders, recommendations.
-- Run in the Supabase SQL editor (or `supabase db push`), then run seed.sql.
-- =============================================================================

create extension if not exists pgcrypto;

-- -----------------------------------------------------------------------------
-- Markets and regional pricing
-- A market is a selling region with its own currency, tax rules and prices.
-- Each product has an explicit price per market (product_prices). If a market
-- has no explicit price, we fall back to the PH price converted with fx_rates
-- and rounded to the market's price_rounding step.
-- -----------------------------------------------------------------------------

create table public.markets (
  code            text primary key,                 -- 'PH', 'US', 'EU' ...
  name            text not null,
  currency_code   char(3) not null,                 -- ISO 4217
  currency_symbol text not null,
  locale          text not null default 'en-PH',    -- for Intl.NumberFormat
  tax_inclusive   boolean not null default true,    -- prices shown incl. tax
  tax_rate        numeric(5,4) not null default 0,  -- e.g. 0.12 for PH VAT
  price_rounding  numeric(12,2) not null default 1, -- fallback rounding step
  is_default      boolean not null default false,
  is_active       boolean not null default true,
  sort_order      int not null default 0
);
create unique index markets_one_default on public.markets (is_default) where is_default;

-- Maps a shopper's country (from IP / chosen) to a market.
create table public.market_countries (
  country_code char(2) primary key,
  country_name text not null,
  market_code  text not null references public.markets(code) on update cascade
);

-- Fallback FX: 1 PHP = rate units of currency.
create table public.fx_rates (
  currency_code char(3) primary key,
  rate_from_php numeric(14,6) not null check (rate_from_php > 0),
  updated_at    timestamptz not null default now()
);

create table public.shipping_rates (
  id              uuid primary key default gen_random_uuid(),
  market_code     text not null references public.markets(code) on update cascade,
  name            text not null,                 -- 'Standard', 'Express'
  amount          numeric(12,2) not null check (amount >= 0),
  free_over       numeric(12,2),                 -- free when subtotal >= this
  est_days_min    int not null,
  est_days_max    int not null,
  is_active       boolean not null default true,
  sort_order      int not null default 0
);

-- -----------------------------------------------------------------------------
-- Catalog
-- -----------------------------------------------------------------------------

create table public.categories (
  id         uuid primary key default gen_random_uuid(),
  slug       text not null unique,
  name       text not null,
  parent_id  uuid references public.categories(id),
  sort_order int not null default 0
);

-- Drops (e.g. "Drop 01") and editorial edits.
create table public.collections (
  id          uuid primary key default gen_random_uuid(),
  slug        text not null unique,
  name        text not null,
  kind        text not null default 'drop' check (kind in ('drop','edit')),
  tagline     text,
  description text,
  hero_image  text,
  launch_at   timestamptz,
  is_active   boolean not null default true
);

create table public.materials (
  id            uuid primary key default gen_random_uuid(),
  slug          text not null unique,
  name          text not null,
  origin        text,          -- region / source
  description   text,
  is_upcycled   boolean not null default false  -- reclaimed vs. new natural fibre
);

create table public.artisans (
  id         uuid primary key default gen_random_uuid(),
  slug       text not null unique,
  name       text not null,
  community  text,
  region     text,
  craft      text,
  bio        text,
  image      text
);

create table public.products (
  id                uuid primary key default gen_random_uuid(),
  slug              text not null unique,
  name              text not null,
  subtitle          text,
  description       text not null,
  story             text,                 -- provenance narrative
  upcycled_from     text,                 -- what it was before
  category_id       uuid not null references public.categories(id),
  collection_id     uuid references public.collections(id),
  artisan_id        uuid references public.artisans(id),
  fit               text check (fit in ('women','men','unisex')),
  is_one_of_a_kind  boolean not null default false,
  hours_to_make     int,
  care              text,
  status            text not null default 'active' check (status in ('draft','active','archived')),
  is_featured       boolean not null default false,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  search            tsvector generated always as (
                      to_tsvector('english', coalesce(name,'') || ' ' || coalesce(subtitle,'') || ' ' || coalesce(description,'') || ' ' || coalesce(upcycled_from,''))
                    ) stored
);
create index products_search_idx on public.products using gin (search);
create index products_category_idx on public.products (category_id);
create index products_collection_idx on public.products (collection_id);

create table public.product_materials (
  product_id  uuid not null references public.products(id) on delete cascade,
  material_id uuid not null references public.materials(id),
  share_pct   int check (share_pct between 0 and 100),
  primary key (product_id, material_id)
);

create table public.product_images (
  id         uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  url        text not null,
  alt        text not null default '',
  sort_order int not null default 0
);

-- Sizes / sellable units. One-of-a-kind pieces have one variant with stock 1.
create table public.product_variants (
  id         uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  sku        text not null unique,
  size       text not null default 'One Size',
  stock      int not null default 0 check (stock >= 0),
  weight_g   int,
  sort_order int not null default 0
);

-- Explicit price per product per market (in that market's currency).
create table public.product_prices (
  product_id        uuid not null references public.products(id) on delete cascade,
  market_code       text not null references public.markets(code) on update cascade,
  amount            numeric(12,2) not null check (amount >= 0),
  compare_at_amount numeric(12,2),        -- strike-through price for sales
  primary key (product_id, market_code)
);

-- Resolved price for every active product in every active market.
create or replace view public.product_market_prices
with (security_invoker = true) as
select
  p.id   as product_id,
  m.code as market_code,
  m.currency_code,
  coalesce(
    pp.amount,
    ceil((ph.amount * fx.rate_from_php) / m.price_rounding) * m.price_rounding
  ) as amount,
  pp.compare_at_amount,
  (pp.amount is null) as is_converted
from public.products p
cross join public.markets m
left join public.product_prices pp on pp.product_id = p.id and pp.market_code = m.code
left join public.product_prices ph on ph.product_id = p.id and ph.market_code = 'PH'
left join public.fx_rates fx on fx.currency_code = m.currency_code
where m.is_active;

-- -----------------------------------------------------------------------------
-- Customers
-- -----------------------------------------------------------------------------

create table public.profiles (
  id               uuid primary key references auth.users(id) on delete cascade,
  email            text,
  full_name        text,
  avatar_url       text,
  phone            text,
  market_code      text references public.markets(code) on update cascade,
  marketing_opt_in boolean not null default false,
  is_admin         boolean not null default false,
  created_at       timestamptz not null default now()
);

create table public.addresses (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references auth.users(id) on delete cascade,
  full_name    text not null,
  line1        text not null,
  line2        text,
  city         text not null,
  region       text,
  postal_code  text,
  country_code char(2) not null,
  phone        text,
  is_default   boolean not null default false,
  created_at   timestamptz not null default now()
);

create table public.wishlist_items (
  user_id    uuid not null references auth.users(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, product_id)
);

-- New Google (or any) sign-up -> profile row, filled from the OAuth metadata.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, full_name, avatar_url)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name'),
    coalesce(new.raw_user_meta_data->>'avatar_url', new.raw_user_meta_data->>'picture')
  )
  on conflict (id) do nothing;
  return new;
end $$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce((select is_admin from public.profiles where id = auth.uid()), false);
$$;

-- -----------------------------------------------------------------------------
-- Orders
-- -----------------------------------------------------------------------------

create sequence public.order_number_seq start 1001;

create table public.orders (
  id               uuid primary key default gen_random_uuid(),
  order_number     text not null unique default ('MR-' || nextval('public.order_number_seq')),
  user_id          uuid references auth.users(id) on delete set null,
  email            text,
  market_code      text not null references public.markets(code) on update cascade,
  currency_code    char(3) not null,
  status           text not null default 'pending_payment'
                     check (status in ('pending_payment','paid','processing','shipped','delivered','cancelled','refunded')),
  subtotal         numeric(12,2) not null,
  shipping_total   numeric(12,2) not null default 0,
  tax_total        numeric(12,2) not null default 0,  -- tax included in prices, for display
  discount_total   numeric(12,2) not null default 0,
  total            numeric(12,2) not null,
  shipping_method  text,
  shipping_address jsonb,
  placed_at        timestamptz not null default now(),
  paid_at          timestamptz,
  shipped_at       timestamptz,
  notes            text
);
create index orders_user_idx on public.orders (user_id, placed_at desc);

create table public.order_items (
  id           uuid primary key default gen_random_uuid(),
  order_id     uuid not null references public.orders(id) on delete cascade,
  product_id   uuid references public.products(id) on delete set null,
  variant_id   uuid references public.product_variants(id) on delete set null,
  product_name text not null,
  size         text,
  image_url    text,
  unit_price   numeric(12,2) not null,
  quantity     int not null check (quantity > 0),
  line_total   numeric(12,2) not null
);
create index order_items_order_idx on public.order_items (order_id);
create index order_items_product_idx on public.order_items (product_id);

create table public.app_settings (
  key   text primary key,
  value jsonb not null
);

-- -----------------------------------------------------------------------------
-- Functions used by the site
-- -----------------------------------------------------------------------------

-- Country code -> market code (default market if unmapped).
create or replace function public.resolve_market(p_country text)
returns text language sql stable as $$
  select coalesce(
    (select mc.market_code from public.market_countries mc
       join public.markets m on m.code = mc.market_code and m.is_active
      where mc.country_code = upper(p_country)),
    (select code from public.markets where is_default limit 1)
  );
$$;

-- Personalised picks for the signed-in shopper, based on what they bought.
-- Scores each in-stock product they don't own by shared category, materials,
-- collection and artisan, and says why it was picked. Falls back to featured
-- and newest pieces for shoppers with no orders.
create or replace function public.recommend_products(p_market text, p_limit int default 8)
returns table (product_id uuid, score numeric, reason text)
language sql stable security invoker set search_path = public as $$
  with bought as (
    select distinct oi.product_id
    from public.order_items oi
    join public.orders o on o.id = oi.order_id
    where o.user_id = auth.uid()
      and o.status not in ('cancelled','refunded')
      and oi.product_id is not null
  ),
  bought_p as (
    select p.* from public.products p join bought b on b.product_id = p.id
  ),
  candidates as (
    select p.*
    from public.products p
    where p.status = 'active'
      and p.id not in (select product_id from bought)
      and exists (select 1 from public.product_variants v where v.product_id = p.id and v.stock > 0)
  ),
  scored as (
    select
      c.id,
      bp.name as because_of,
      (case when c.category_id = bp.category_id then 3 else 0 end)
      + (case when c.collection_id is not null and c.collection_id = bp.collection_id then 2 else 0 end)
      + (case when c.artisan_id is not null and c.artisan_id = bp.artisan_id then 1.5 else 0 end)
      + 2 * (select count(*) from public.product_materials cm
              join public.product_materials bm on bm.material_id = cm.material_id
             where cm.product_id = c.id and bm.product_id = bp.id)
      + (case when c.fit = bp.fit then 0.5 else 0 end)
      as s,
      (select m.name from public.product_materials cm
         join public.product_materials bm on bm.material_id = cm.material_id
         join public.materials m on m.id = cm.material_id
        where cm.product_id = c.id and bm.product_id = bp.id limit 1) as shared_material
    from candidates c cross join bought_p bp
  ),
  best as (
    select distinct on (id) id, s, because_of, shared_material
    from scored where s > 0
    order by id, s desc
  ),
  totals as (
    select id, sum(s) as total from scored group by id
  ),
  personal as (
    select b.id as product_id,
           t.total + (case when p.is_featured then 0.25 else 0 end) as score,
           case when b.shared_material is not null
                then 'Shares ' || b.shared_material || ' with your ' || b.because_of
                else 'Because you bought the ' || b.because_of end as reason
    from best b join totals t on t.id = b.id join public.products p on p.id = b.id
  ),
  fallback as (
    select c.id as product_id,
           (case when c.is_featured then 1 else 0 end)::numeric as score,
           case when c.is_featured then 'Featured this season' else 'New in' end as reason
    from candidates c
    where c.id not in (select product_id from personal)
  )
  select product_id, score, reason from (
    select product_id, score, reason, 0 as tier from personal
    union all
    select product_id, score, reason, 1 as tier from fallback
  ) u
  where exists (select 1 from public.product_market_prices pmp
                 where pmp.product_id = u.product_id and pmp.market_code = p_market and pmp.amount is not null)
  order by tier, score desc, product_id
  limit p_limit;
$$;

-- Checkout. Prices come from the database for the chosen market, never from the
-- browser. Stock is locked and decremented, so a one-of-a-kind piece can only
-- be bought once. Order is created as pending_payment; a payment webhook
-- (PayMongo / Stripe) should flip it to 'paid'.
-- p_items: [{"variant_id": "...", "quantity": 1}, ...]
create or replace function public.place_order(
  p_market           text,
  p_items            jsonb,
  p_shipping_rate_id uuid,
  p_shipping_address jsonb
) returns table (order_id uuid, order_number text)
language plpgsql security definer set search_path = public as $$
declare
  v_user     uuid := auth.uid();
  v_market   public.markets%rowtype;
  v_rate     public.shipping_rates%rowtype;
  v_order    public.orders%rowtype;
  v_item     jsonb;
  v_variant  public.product_variants%rowtype;
  v_product  public.products%rowtype;
  v_price    numeric(12,2);
  v_qty      int;
  v_subtotal numeric(12,2) := 0;
  v_shipping numeric(12,2);
  v_image    text;
begin
  if v_user is null then
    raise exception 'Please sign in to check out' using errcode = '28000';
  end if;
  select * into v_market from public.markets where code = p_market and is_active;
  if not found then raise exception 'Unknown market %', p_market; end if;
  if p_items is null or jsonb_array_length(p_items) = 0 then
    raise exception 'Your bag is empty';
  end if;
  select * into v_rate from public.shipping_rates
   where id = p_shipping_rate_id and market_code = p_market and is_active;
  if not found then raise exception 'Choose a shipping option'; end if;

  insert into public.orders (user_id, email, market_code, currency_code, subtotal, total, shipping_method, shipping_address)
  values (v_user, (select email from auth.users where id = v_user), p_market, v_market.currency_code, 0, 0, v_rate.name, p_shipping_address)
  returning * into v_order;

  for v_item in select * from jsonb_array_elements(p_items) loop
    v_qty := greatest(1, coalesce((v_item->>'quantity')::int, 1));
    select * into v_variant from public.product_variants
     where id = (v_item->>'variant_id')::uuid for update;
    if not found then raise exception 'An item in your bag is no longer available'; end if;
    select * into v_product from public.products where id = v_variant.product_id and status = 'active';
    if not found then raise exception 'An item in your bag is no longer available'; end if;
    if v_variant.stock < v_qty then
      raise exception '% (%) has just sold out', v_product.name, v_variant.size;
    end if;
    select amount into v_price from public.product_market_prices
     where product_id = v_product.id and market_code = p_market;
    if v_price is null then raise exception '% is not sold in this market', v_product.name; end if;
    select url into v_image from public.product_images where product_id = v_product.id order by sort_order limit 1;

    update public.product_variants set stock = stock - v_qty where id = v_variant.id;
    insert into public.order_items (order_id, product_id, variant_id, product_name, size, image_url, unit_price, quantity, line_total)
    values (v_order.id, v_product.id, v_variant.id, v_product.name, v_variant.size, v_image, v_price, v_qty, v_price * v_qty);
    v_subtotal := v_subtotal + v_price * v_qty;
  end loop;

  v_shipping := case when v_rate.free_over is not null and v_subtotal >= v_rate.free_over then 0 else v_rate.amount end;

  update public.orders set
    subtotal       = v_subtotal,
    shipping_total = v_shipping,
    tax_total      = case when v_market.tax_inclusive
                          then round((v_subtotal + v_shipping) * v_market.tax_rate / (1 + v_market.tax_rate), 2)
                          else round((v_subtotal + v_shipping) * v_market.tax_rate, 2) end,
    total          = case when v_market.tax_inclusive
                          then v_subtotal + v_shipping
                          else round((v_subtotal + v_shipping) * (1 + v_market.tax_rate), 2) end
  where id = v_order.id;

  update public.profiles set market_code = p_market where id = v_user;

  return query select v_order.id, v_order.order_number;
end $$;

-- Demo helper: gives the signed-in shopper three sample past orders so the
-- account page and recommendations have something to show. Only works while
-- app_settings.demo_mode is true. Turn it off before launch.
create or replace function public.claim_demo_orders()
returns int language plpgsql security definer set search_path = public as $$
declare
  v_user  uuid := auth.uid();
  v_order uuid;
  v_n     int := 0;
  r       record;
  v_plan  jsonb := '[
    {"days_ago": 120, "status": "delivered", "items": ["patchwork-deadstock-barong-shirt"]},
    {"days_ago": 45,  "status": "delivered", "items": ["inabel-linen-resort-trousers", "upcycled-denim-tote"]},
    {"days_ago": 6,   "status": "shipped",   "items": ["capiz-shell-drop-earrings"]}
  ]';
  v_entry jsonb;
  v_sub   numeric(12,2);
begin
  if v_user is null then raise exception 'Please sign in first'; end if;
  if coalesce((select value::text::boolean from public.app_settings where key = 'demo_mode'), false) = false then
    raise exception 'Demo mode is off';
  end if;
  if exists (select 1 from public.orders where user_id = v_user) then return 0; end if;

  for v_entry in select * from jsonb_array_elements(v_plan) loop
    insert into public.orders (user_id, email, market_code, currency_code, status, subtotal, total,
                               shipping_method, placed_at, paid_at, shipped_at, shipping_address, notes)
    values (v_user, (select email from auth.users where id = v_user), 'PH', 'PHP', v_entry->>'status', 0, 0,
            'Standard', now() - make_interval(days => (v_entry->>'days_ago')::int),
            now() - make_interval(days => (v_entry->>'days_ago')::int),
            now() - make_interval(days => greatest((v_entry->>'days_ago')::int - 2, 0)),
            '{"full_name":"Demo Shopper","line1":"12 Calle Real","city":"Makati","region":"Metro Manila","postal_code":"1226","country_code":"PH"}',
            'demo')
    returning id into v_order;

    for r in
      select p.id, p.name, v.id as variant_id, v.size, pr.amount,
             (select url from public.product_images i where i.product_id = p.id order by sort_order limit 1) as image
      from public.products p
      join lateral (select * from public.product_variants v where v.product_id = p.id order by sort_order limit 1) v on true
      join public.product_market_prices pr on pr.product_id = p.id and pr.market_code = 'PH'
      where p.slug in (select jsonb_array_elements_text(v_entry->'items'))
    loop
      insert into public.order_items (order_id, product_id, variant_id, product_name, size, image_url, unit_price, quantity, line_total)
      values (v_order, r.id, r.variant_id, r.name, r.size, r.image, r.amount, 1, r.amount);
    end loop;

    select coalesce(sum(line_total), 0) into v_sub from public.order_items where order_id = v_order;
    update public.orders set subtotal = v_sub, shipping_total = 0, total = v_sub,
           tax_total = round(v_sub * 0.12 / 1.12, 2)
     where id = v_order;
    v_n := v_n + 1;
  end loop;
  return v_n;
end $$;

-- -----------------------------------------------------------------------------
-- Row Level Security
-- Catalog: everyone can read. Only admins (profiles.is_admin) can write.
-- Customer data: each shopper sees only their own rows.
-- Orders are created only through place_order().
-- -----------------------------------------------------------------------------

do $$
declare t text;
begin
  foreach t in array array['markets','market_countries','fx_rates','shipping_rates','categories','collections',
                           'materials','artisans','products','product_materials','product_images',
                           'product_variants','product_prices']
  loop
    execute format('alter table public.%I enable row level security', t);
    execute format('create policy "public read" on public.%I for select to anon, authenticated using (true)', t);
    execute format('create policy "admin write" on public.%I for all to authenticated using (public.is_admin()) with check (public.is_admin())', t);
  end loop;
end $$;

-- Hide drafts from the public (admins still see everything).
drop policy "public read" on public.products;
create policy "public read" on public.products for select to anon, authenticated
  using (status <> 'draft' or public.is_admin());

alter table public.profiles enable row level security;
create policy "own profile read"   on public.profiles for select to authenticated using (id = auth.uid() or public.is_admin());
create policy "own profile update" on public.profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());
-- Shoppers can't make themselves admin.
revoke update on public.profiles from authenticated;
grant update (full_name, phone, market_code, marketing_opt_in, avatar_url) on public.profiles to authenticated;

alter table public.addresses enable row level security;
create policy "own addresses" on public.addresses for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

alter table public.wishlist_items enable row level security;
create policy "own wishlist" on public.wishlist_items for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

alter table public.orders enable row level security;
create policy "own orders" on public.orders for select to authenticated using (user_id = auth.uid() or public.is_admin());
create policy "admin orders" on public.orders for update to authenticated using (public.is_admin()) with check (public.is_admin());

alter table public.order_items enable row level security;
create policy "own order items" on public.order_items for select to authenticated
  using (exists (select 1 from public.orders o where o.id = order_id and (o.user_id = auth.uid() or public.is_admin())));

alter table public.app_settings enable row level security;
create policy "admin settings" on public.app_settings for all to authenticated using (public.is_admin()) with check (public.is_admin());

grant usage on sequence public.order_number_seq to authenticated;
grant execute on function public.resolve_market(text) to anon, authenticated;
grant execute on function public.recommend_products(text, int) to authenticated;
revoke execute on function public.place_order(text, jsonb, uuid, jsonb) from public, anon;
grant execute on function public.place_order(text, jsonb, uuid, jsonb) to authenticated;
revoke execute on function public.claim_demo_orders() from public, anon;
grant execute on function public.claim_demo_orders() to authenticated;
