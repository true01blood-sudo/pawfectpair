-- ──────────────────────────────────────────
-- 0090: repara doua breșe de auto-escaladare gasite in audit-ul de
-- securitate rapid de azi, aceeasi clasa de bug ca cea reparata deja
-- in 0063 (self-confirm pe vet_appointments/trainer_bookings): o
-- politica RLS de UPDATE avea `using` dar nu restrictiona cu `with check`
-- toate coloanele sensibile, deci orice parte putea scrie orice valoare
-- pe randul ei propriu, nu doar tranzitiile permise.
--
-- Scris, dar MIGRATIA NU A FOST RULATA de Claude - doar userul o poate
-- aplica (npx supabase db push --remote), la fel ca la 0088/0089.
--
-- 1) profiles: "Users can update their own profile" (0001_init.sql)
--    pinea doar coloana `role`, dar `is_banned`/`is_verified`
--    (0039_profiles_ban_verify.sql) si `admin_modules`
--    (0079_admin_staff_roles.sql) au fost adaugate dupa si nu au fost
--    niciodata incluse in `with check`. Orice user autentificat putea
--    sa-si dea UPDATE propriul rand din client (cu anon key, vizibil
--    public) si sa seteze is_banned=false (se dezbana singur),
--    is_verified=true (isi falsifica badge-ul verificat), sau - cel mai
--    grav - orice cont cu rol 'staff' (chiar si cu un singur modul
--    acordat) isi putea adauga in admin_modules toate celelalte module,
--    inclusiv 'plati' (acces la cheile secrete ale providerilor de plata)
--    si 'utilizatori', fara nicio verificare server-side suplimentara in
--    web/src/lib/admin-access.ts.
--
-- 2) orders: "Buyers view and manage their own orders" (0001_init.sql,
--    `for all`) nu restrictiona deloc `status`/`payment_status`
--    (adaugate ulterior in 0040_checkout_payment.sql). Un cumparator
--    putea sa-si seteze singur comanda pe status='completed' si
--    payment_status='paid' direct din client, falsificand o plata (ex.
--    pe ramburs/transfer bancar) fara ca vanzatorul sau un admin sa
--    confirme vreodata.
--
-- 3) orders (bonus, gasit separat in timpul fix-ului de mai sus, nu de
--    agentul de audit): "Sellers update orders with their products"
--    (0089_fix_orders_rls_recursion.sql) are `using` dar NU are deloc
--    `with check` - Postgres refoloseste `using` pentru randul nou, deci
--    un vanzator putea scrie orice coloana (inclusiv total_cents,
--    payment_status, buyer_id) pe o comanda care contine orice produs
--    de-al lui, nu doar sa avanseze status-ul. Restrictionat acum la
--    tranzitiile de status pe care le ofera deja UI-ul vanzatorului.
-- ──────────────────────────────────────────

-- 1) profiles ----------------------------------------------------------

drop policy if exists "Users can update their own profile" on public.profiles;
create policy "Users can update their own profile"
  on public.profiles for update
  using (auth.uid() = id)
  with check (
    auth.uid() = id
    and role = (select role from public.profiles where id = auth.uid())
    and is_banned = (select is_banned from public.profiles where id = auth.uid())
    and is_verified = (select is_verified from public.profiles where id = auth.uid())
    and admin_modules = (select admin_modules from public.profiles where id = auth.uid())
  );

-- 2) orders — cumparatori -----------------------------------------------

drop policy if exists "Buyers view and manage their own orders" on public.orders;

create policy "Buyers view their own orders"
  on public.orders for select
  using (auth.uid() = buyer_id);

create policy "Buyers insert their own orders"
  on public.orders for insert
  with check (auth.uid() = buyer_id);

create policy "Buyers update their own orders"
  on public.orders for update
  using (auth.uid() = buyer_id)
  with check (
    auth.uid() = buyer_id
    and status in ('pending', 'cancelled')
    and payment_status = 'pending'
  );

-- 3) orders — vanzatori (restrictioneaza policy-ul fara with check din 0089) --

drop policy if exists "Sellers update orders with their products" on public.orders;
create policy "Sellers update orders with their products"
  on public.orders for update
  using (public.order_has_seller_product(id, auth.uid()))
  with check (
    public.order_has_seller_product(id, auth.uid())
    and status in ('shipped', 'completed', 'cancelled')
  );
