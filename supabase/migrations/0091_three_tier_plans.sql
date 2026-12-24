-- ──────────────────────────────────────────
-- 0091: trecere de la 2 la 3 niveluri de plan utilizator — Free / Basic / PetCare+.
--
-- Inlocuieste decizia de produs din 0075 ("2 niveluri, nu 4"): acum sunt 3.
-- Free ramane gratuit permanent: doar SOS si PetMatch. Adoptii, Magazin
-- (petmarket) si PetWell, care pana acum erau incluse gratuit, trec la
-- noul nivel Basic (5,99e/an). Premium (coloana ramane 'premium' ca sa
-- nu rupem promotia de lansare din 0075/backfill-ul deja rulat si
-- webhook-ul Stripe existent — in UI e redenumit "PetCare+", acelasi nume
-- folosit deja in Stripe product_data din lib/stripe.ts) ramane 19,99e/an
-- cu acces total la toate modulele.
--
-- Userii care au deja 'premium' din promotia de lansare raman neafectati.
-- Userii 'free' care foloseau pana acum Adoptii/Magazin/PetWell gratuit
-- vor vedea aceste module blocate doar dupa ce aplicatia mobila e
-- actualizata si republicata din Play Store cu noul gating (tier 'basic'
-- in mobile/lib/modules.ts) — aceasta migratie schimba doar schema/
-- constrangerea, nu afecteaza accesul userilor existenti retroactiv.
--
-- Providerii de plata noi (ceruti explicit de user, pe langa Stripe
-- deja functional): paypal si bank_transfer (confirmare manuala, fara
-- API/webhook — adminul marcheaza manual transferul ca primit).
-- Netopia exista deja ca rand in subscription_payment_providers (0076),
-- doar adaptorul de checkout lipsea — se adauga separat in cod.
-- ──────────────────────────────────────────

alter table public.profiles drop constraint if exists profiles_plan_check;
alter table public.profiles add constraint profiles_plan_check
  check (plan in ('free', 'basic', 'premium'));

alter table public.subscription_payment_providers drop constraint if exists subscription_payment_providers_provider_check;
alter table public.subscription_payment_providers add constraint subscription_payment_providers_provider_check
  check (provider in ('stripe', 'payu', 'netopia', 'revolut', 'paypal', 'bank_transfer'));

insert into public.subscription_payment_providers (provider)
values ('paypal'), ('bank_transfer')
on conflict (provider) do nothing;

-- Transferuri bancare in asteptare de confirmare manuala din /admin/plati.
-- Nu are webhook — userul initiaza cererea (vede datele bancare + cod de
-- referinta unic), face transferul in afara aplicatiei, iar adminul
-- confirma manual dupa ce vede banii in cont, moment in care planul
-- profilului e actualizat (vezi actions.ts, functia confirmBankTransfer).
create table if not exists public.pending_bank_transfers (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  plan text not null check (plan in ('basic', 'premium')),
  reference_code text not null unique,
  amount_eur numeric(6,2) not null,
  status text not null default 'pending' check (status in ('pending', 'confirmed', 'rejected')),
  admin_note text,
  created_at timestamptz not null default now(),
  confirmed_at timestamptz,
  confirmed_by uuid references public.profiles(id)
);

alter table public.pending_bank_transfers enable row level security;

drop policy if exists "Users view their own bank transfers" on public.pending_bank_transfers;
create policy "Users view their own bank transfers"
  on public.pending_bank_transfers for select
  using (auth.uid() = user_id);

drop policy if exists "Users create their own bank transfer requests" on public.pending_bank_transfers;
create policy "Users create their own bank transfer requests"
  on public.pending_bank_transfers for insert
  with check (auth.uid() = user_id and status = 'pending');

drop policy if exists "Admin manages bank transfers" on public.pending_bank_transfers;
create policy "Admin manages bank transfers"
  on public.pending_bank_transfers for all
  using (public.is_admin())
  with check (public.is_admin());
