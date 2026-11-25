-- ──────────────────────────────────────────
-- 0083: listing_claims — flux "revendică anunțul" pentru vets și
-- business_listings (0070), ambele cu user_id nulabil, construite
-- explicit ca "anunț importat, revendicabil" (vezi comentariile din
-- 0070 și 0074). Fără asta, niciun cabinet/magazin/centru/trainer
-- importat din OSM/ACh.ro nu poate fi gestionat de adevăratul
-- proprietar — și fără un proprietar real, nu există cui să-i vindem
-- vreun pachet de promovare mai târziu.
--
-- Doar infrastructura de verificare aici (cerere + telefon + dovadă
-- opțională + aprobare manuală admin) — fără niciun mecanism de plată,
-- la cererea explicită a userului. Pachetele de promovare/boost se
-- construiesc separat, peste listări deja revendicate.
--
-- Bonus fix: public.vets nu avea NICIO politică RLS pentru admin (doar
-- select public + owner-all) — acțiunea admin deleteVet() din
-- admin/actions.ts rula deci pe 0 rânduri pentru orice cabinet pe care
-- adminul nu îl deținea el însuși. Adăugăm politica lipsă aici, fiindcă
-- fără ea nici aprobarea unei revendicări n-ar putea seta vets.user_id.
-- ──────────────────────────────────────────

drop policy if exists "Admins manage all vets" on public.vets;
create policy "Admins manage all vets"
  on public.vets for all
  using (public.is_admin())
  with check (public.is_admin());

create table if not exists public.listing_claims (
  id                   uuid primary key default gen_random_uuid(),
  listing_type         text not null check (listing_type in ('vet', 'business_listing')),
  vet_id               uuid references public.vets (id) on delete cascade,
  business_listing_id  uuid references public.business_listings (id) on delete cascade,
  claimant_id          uuid not null references public.profiles (id) on delete cascade,
  contact_phone        text not null check (char_length(trim(contact_phone)) between 6 and 20),
  note                 text check (note is null or char_length(note) <= 600),
  proof_url            text,
  status               text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  admin_note           text,
  reviewed_by          uuid references public.profiles (id),
  reviewed_at          timestamptz,
  created_at           timestamptz not null default now(),
  constraint listing_claims_target_check check (
    (listing_type = 'vet' and vet_id is not null and business_listing_id is null)
    or
    (listing_type = 'business_listing' and business_listing_id is not null and vet_id is null)
  )
);

alter table public.listing_claims enable row level security;

drop policy if exists "Claimants view their own claims" on public.listing_claims;
create policy "Claimants view their own claims"
  on public.listing_claims for select
  using (auth.uid() = claimant_id or public.is_admin());

drop policy if exists "Claimants create their own claims" on public.listing_claims;
create policy "Claimants create their own claims"
  on public.listing_claims for insert
  with check (auth.uid() = claimant_id);

drop policy if exists "Admins manage all claims" on public.listing_claims;
create policy "Admins manage all claims"
  on public.listing_claims for all
  using (public.is_admin())
  with check (public.is_admin());

-- Un user nu poate trimite de mai multe ori o cerere pentru același
-- anunț cât timp are deja una în așteptare (nu blochează persoane
-- diferite care revendică același anunț — admin arbitrează acel caz).
create unique index if not exists listing_claims_pending_vet_unique
  on public.listing_claims (vet_id, claimant_id)
  where status = 'pending' and vet_id is not null;

create unique index if not exists listing_claims_pending_business_unique
  on public.listing_claims (business_listing_id, claimant_id)
  where status = 'pending' and business_listing_id is not null;

create index if not exists listing_claims_status_idx
  on public.listing_claims (status, created_at desc);
