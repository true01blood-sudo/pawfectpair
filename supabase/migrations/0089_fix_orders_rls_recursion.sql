-- ──────────────────────────────────────────
-- 0089: repara "infinite recursion detected in policy for relation orders"
-- (42P17) — orice SELECT/UPDATE pe public.orders pica, inclusiv din admin
-- (Unified Logs arata eroarea repetata pe /rest/v1/orders).
--
-- Cauza: un ciclu intre politicile RLS pe orders si order_items.
--   - orders (0030_petmarket.sql): "Sellers view/update orders with their
--     products" interogheaza direct order_items (si products).
--   - order_items (0001_init.sql): "Buyers view their own order items" /
--     "...insert items..." interogheaza direct orders (buyer_id).
-- Evaluarea politicii pe orders declanseaza RLS pe order_items, care la
-- randul ei declanseaza din nou RLS pe orders -> bucla infinita.
--
-- Fix: aceleasi verificari, dar prin functii security definer (acelasi
-- tipar ca is_admin() din 0019) -- interogarile din interiorul functiei
-- nu mai re-declanseaza RLS pe cealalta tabela, deci ciclul se rupe.
--
-- Scris, dar MIGRATIA NU A FOST RULATA de Claude - doar userul o poate
-- aplica (npx supabase db push --remote).
-- ──────────────────────────────────────────

create or replace function public.order_buyer_id(p_order_id uuid)
returns uuid
language sql
security definer
stable
set search_path = public
as $$
  select buyer_id from public.orders where id = p_order_id;
$$;

create or replace function public.order_has_seller_product(p_order_id uuid, p_seller_id uuid)
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (
    select 1 from public.order_items oi
    join public.products p on p.id = oi.product_id
    where oi.order_id = p_order_id and p.seller_id = p_seller_id
  );
$$;

-- order_items: foloseste helper-ul in loc de subquery direct pe orders
drop policy if exists "Buyers view their own order items" on public.order_items;
create policy "Buyers view their own order items"
  on public.order_items for select
  using (auth.uid() = public.order_buyer_id(order_id));

drop policy if exists "Buyers insert items into their own orders" on public.order_items;
create policy "Buyers insert items into their own orders"
  on public.order_items for insert
  with check (auth.uid() = public.order_buyer_id(order_id));

-- orders: foloseste helper-ul in loc de subquery direct pe order_items/products
drop policy if exists "Sellers view orders with their products" on public.orders;
create policy "Sellers view orders with their products"
  on public.orders for select
  using (public.order_has_seller_product(id, auth.uid()));

drop policy if exists "Sellers update orders with their products" on public.orders;
create policy "Sellers update orders with their products"
  on public.orders for update
  using (public.order_has_seller_product(id, auth.uid()));
