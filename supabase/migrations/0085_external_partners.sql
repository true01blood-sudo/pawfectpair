-- ──────────────────────────────────────────
-- 0085: external_partners — parteneriate externe (telemedicină
-- veterinară pentru PetSOS, asigurători pentru /asigurare), discutate
-- în chat ca alternativă la a opera noi noi platforma insasi servicii
-- reglementate (telemedicină veterinară, intermediere de asigurări —
-- IDD). Platforma doar afișează carduri cu link extern (afiliere/
-- recomandare) către parteneri deja licențiați — nicio plată nu trece
-- prin aplicație pentru aceste module.
--
-- /asigurare avea deja o secțiune "Compară asigurători" cu un array
-- hardcodat (Omniasig/Groupama/Allianz, prețuri "orientative") fără
-- niciun link real — pur informativ, fără nicio sansa de comision.
-- Migrația asta o înlocuiește cu parteneri reali, administrabili din
-- /admin/parteneri, cu URL afiliat real.
-- ──────────────────────────────────────────

create table if not exists public.external_partners (
  id          uuid primary key default gen_random_uuid(),
  category    text not null check (category in ('telemedicina', 'asigurare')),
  name        text not null,
  description text check (description is null or char_length(description) <= 300),
  logo_emoji  text not null default '🤝',
  cta_label   text not null default 'Vezi oferta',
  url         text not null check (url ~ '^https?://'),
  active      boolean not null default true,
  sort_order  integer not null default 0,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

alter table public.external_partners enable row level security;

drop policy if exists "Partners are viewable by everyone" on public.external_partners;
create policy "Partners are viewable by everyone"
  on public.external_partners for select
  using (active = true or public.is_admin());

drop policy if exists "Admins manage all partners" on public.external_partners;
create policy "Admins manage all partners"
  on public.external_partners for all
  using (public.is_admin())
  with check (public.is_admin());

create index if not exists external_partners_category_idx
  on public.external_partners (category, active, sort_order);
