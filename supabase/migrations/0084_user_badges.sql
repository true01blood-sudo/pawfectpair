-- ──────────────────────────────────────────
-- 0084: user_badges — insigne de gamification (discutate în chat,
-- confirmate de user): Fondator/Early Adopter (cohortă fixă, pe baza
-- ordinii de înregistrare), vechime cont (1/2/3 ani) și implicare
-- (Activ/Super Activ/Legendă, plus Salvator pentru PetResQ).
--
-- Insignele sunt permanente odată câștigate (istoric de realizări, nu
-- stare curentă) — recalculate zilnic prin pg_cron (deja activat de
-- 0078), cu `on conflict do nothing`, deci nu se pot pierde, doar
-- adăuga. Fără UI pentru a le retrage automat — un admin poate șterge
-- manual un rând din user_badges dacă e nevoie (eroare / abuz).
--
-- Pragurile (100 / 1000 pentru cohortă, 20/100/500 pentru scor, 3
-- cazuri pentru Salvator) sunt alese pentru dimensiunea actuală a
-- platformei — ajustabile oricând printr-o migrare ulterioară care
-- re-creează funcția, fără să afecteze insignele deja acordate.
-- ──────────────────────────────────────────

create table if not exists public.user_badges (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references public.profiles (id) on delete cascade,
  badge_key  text not null check (badge_key in (
    'fondator', 'early_adopter',
    'vechime_1y', 'vechime_2y', 'vechime_3y',
    'activ', 'super_activ', 'legenda',
    'salvator'
  )),
  earned_at  timestamptz not null default now(),
  unique (user_id, badge_key)
);

alter table public.user_badges enable row level security;

drop policy if exists "Badges are viewable by everyone" on public.user_badges;
create policy "Badges are viewable by everyone"
  on public.user_badges for select
  using (true);

drop policy if exists "Admins manage all badges" on public.user_badges;
create policy "Admins manage all badges"
  on public.user_badges for all
  using (public.is_admin())
  with check (public.is_admin());

create index if not exists user_badges_user_idx on public.user_badges (user_id);

create or replace function public.recompute_user_badges()
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  -- Cohortă Fondator/Early Adopter — reciproc exclusive, pe rank-ul de
  -- înregistrare; fixă în timp, nu se mai poate câștiga de nimeni nou
  -- odată ce pragul e depășit.
  insert into public.user_badges (user_id, badge_key)
  select id, 'fondator'
  from (select id, row_number() over (order by created_at asc) as rn from public.profiles) ranked
  where rn <= 100
  on conflict (user_id, badge_key) do nothing;

  insert into public.user_badges (user_id, badge_key)
  select id, 'early_adopter'
  from (select id, row_number() over (order by created_at asc) as rn from public.profiles) ranked
  where rn between 101 and 1000
  on conflict (user_id, badge_key) do nothing;

  -- Vechime cont — progresivă, oricine ajunge la prag o primește.
  insert into public.user_badges (user_id, badge_key)
  select id, 'vechime_1y' from public.profiles where created_at <= now() - interval '1 year'
  on conflict (user_id, badge_key) do nothing;

  insert into public.user_badges (user_id, badge_key)
  select id, 'vechime_2y' from public.profiles where created_at <= now() - interval '2 years'
  on conflict (user_id, badge_key) do nothing;

  insert into public.user_badges (user_id, badge_key)
  select id, 'vechime_3y' from public.profiles where created_at <= now() - interval '3 years'
  on conflict (user_id, badge_key) do nothing;

  -- Scor de implicare = sumă interacțiuni reale pe toate modulele +
  -- pondere triplă pentru cazuri PetResQ raportate (semnal de ajutor
  -- comunitar, nu doar folosire a aplicației).
  with scores as (
    select
      p.id as user_id,
      coalesce((select count(*) from public.social_posts sp where sp.author_id = p.id), 0) +
      coalesce((select count(*) from public.social_post_comments sc where sc.author_id = p.id), 0) +
      coalesce((select count(*) from public.forum_posts fp where fp.author_id = p.id), 0) +
      coalesce((select count(*) from public.forum_comments fc where fc.author_id = p.id), 0) +
      coalesce((select count(*) from public.vet_reviews vr where vr.user_id = p.id), 0) +
      coalesce((select count(*) from public.petday_reviews pr where pr.user_id = p.id), 0) +
      coalesce((select count(*) from public.breeding_reviews br where br.user_id = p.id), 0) +
      coalesce((select count(*) from public.vet_appointments va where va.owner_id = p.id), 0) +
      coalesce((select count(*) from public.trainer_bookings tb where tb.owner_id = p.id), 0) +
      coalesce((select count(*) from public.petday_bookings pb where pb.owner_id = p.id), 0) +
      coalesce((select count(*) from public.pets pt where pt.owner_id = p.id), 0) +
      3 * coalesce((select count(*) from public.resq_cases rc where rc.reporter_id = p.id), 0)
        as score,
      coalesce((select count(*) from public.resq_cases rc2 where rc2.reporter_id = p.id), 0) as resq_count
    from public.profiles p
  )
  insert into public.user_badges (user_id, badge_key)
  select user_id, 'activ' from scores where score >= 20
  union all
  select user_id, 'super_activ' from scores where score >= 100
  union all
  select user_id, 'legenda' from scores where score >= 500
  union all
  select user_id, 'salvator' from scores where resq_count >= 3
  on conflict (user_id, badge_key) do nothing;
end;
$$;

select cron.schedule(
  'recompute-user-badges',
  '0 4 * * *', -- zilnic la 04:00 UTC
  $$ select public.recompute_user_badges(); $$
);

-- Rulare imediată, o singură dată — populează retroactiv insignele
-- pentru toți userii deja înregistrați.
select public.recompute_user_badges();
