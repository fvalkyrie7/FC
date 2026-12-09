-- =============================================================================
-- Table privileges for the Supabase API roles.
-- Newer Supabase projects no longer auto-grant table access to anon/authenticated,
-- so queries fail with "permission denied for table ..." before row-level security
-- is even evaluated. These grants only open the door; the RLS policies in
-- 20261209000000_store_schema.sql still decide which rows each shopper can see.
-- Safe to re-run.
-- =============================================================================

grant usage on schema public to anon, authenticated;

-- Public catalogue: anyone can read (drafts are hidden by RLS).
grant select on
  public.markets, public.market_countries, public.fx_rates, public.shipping_rates,
  public.categories, public.collections, public.materials, public.artisans,
  public.products, public.product_materials, public.product_images,
  public.product_variants, public.product_prices, public.product_market_prices
to anon, authenticated;

-- Catalogue writes: granted to `authenticated`, but the "admin write" RLS policy
-- only lets profiles.is_admin users through.
grant insert, update, delete on
  public.markets, public.market_countries, public.fx_rates, public.shipping_rates,
  public.categories, public.collections, public.materials, public.artisans,
  public.products, public.product_materials, public.product_images,
  public.product_variants, public.product_prices
to authenticated;

-- Customer data: each shopper only ever sees their own rows (RLS).
-- profiles UPDATE is already limited to specific columns in the main migration.
grant select on public.profiles to authenticated;
grant select, insert, update, delete on public.addresses, public.wishlist_items to authenticated;
grant select, update on public.orders to authenticated;   -- update = admin-only via RLS
grant select on public.order_items to authenticated;      -- orders are created via place_order()

-- Settings: admin-only via RLS.
grant select, insert, update, delete on public.app_settings to authenticated;
