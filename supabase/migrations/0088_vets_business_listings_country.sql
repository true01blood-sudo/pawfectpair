-- ──────────────────────────────────────────
-- 0088: coloana "country" pe public.vets si public.business_listings —
-- pregatire pentru extinderea importului dincolo de Romania (prima
-- tara noua: Elvetia), fara sa amestecam datele in UI-ul actual, gandit
-- si scris doar pentru Romania (ex. /veterinari, /aproape, useVets).
--
-- Toate randurile existente sunt din Romania — default + backfill pe
-- 'RO', coloana NOT NULL de la inceput (nu lasam randuri fara tara).
--
-- Scris, dar MIGRATIA NU A FOST RULATA de Claude — doar userul o poate
-- aplica (npx supabase db push --remote), acelasi motiv ca la toate
-- migratiile din acest proiect: scrierea in baza de date de productie
-- necesita aprobarea lui explicita.
-- ──────────────────────────────────────────

alter table public.vets add column if not exists country text;
update public.vets set country = 'RO' where country is null;
alter table public.vets alter column country set default 'RO';
alter table public.vets alter column country set not null;
create index if not exists vets_country_idx on public.vets (country);

alter table public.business_listings add column if not exists country text;
update public.business_listings set country = 'RO' where country is null;
alter table public.business_listings alter column country set default 'RO';
alter table public.business_listings alter column country set not null;
create index if not exists business_listings_country_idx on public.business_listings (country);
