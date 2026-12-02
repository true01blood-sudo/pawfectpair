-- ──────────────────────────────────────────
-- 0087: boost_until — pachete de promovare limitate în timp pentru
-- furnizori (modulul 4/4 din planul de monetizare discutat). Un
-- rand cu boost_until in viitor apare primul in lista si cu badge-ul
-- "Promovat"; cand expira, redevine o listare normala, fara nicio
-- actiune manuala.
--
-- Per decizia explicita a userului (AskUserQuestion, acest fir de
-- discutie): DOAR infrastructura si logica de afisare aici — NICIUN
-- flux de activare, nici macar din /admin. Un boost se seteaza deocam-
-- data exclusiv printr-un UPDATE direct in baza de date (ex:
-- update public.vets set boost_until = now() + interval '7 days'
-- where id = '...'), facut de user, pana cand Stripe Connect permite
-- un checkout real pentru aceste pachete.
-- ──────────────────────────────────────────

alter table public.vets add column if not exists boost_until timestamptz;
alter table public.petday_listings add column if not exists boost_until timestamptz;
alter table public.edu_trainers add column if not exists boost_until timestamptz;
alter table public.business_listings add column if not exists boost_until timestamptz;

create index if not exists vets_boost_idx on public.vets (boost_until) where boost_until is not null;
create index if not exists petday_listings_boost_idx on public.petday_listings (boost_until) where boost_until is not null;
create index if not exists edu_trainers_boost_idx on public.edu_trainers (boost_until) where boost_until is not null;
create index if not exists business_listings_boost_idx on public.business_listings (boost_until) where boost_until is not null;
