-- ──────────────────────────────────────────
-- 0086: adaugă categoria 'donatii' la external_partners (0085) —
-- modulul 3/4 din planul de monetizare discutat. O secțiune de
-- donații e simplă și fără risc: link extern (Revolut/PayPal/Buy Me a
-- Coffee etc.), fără nicio procesare de plăți în platformă — exact
-- aceeași infrastructură deja construită pentru telemedicină/asigurări,
-- doar o categorie nouă, administrabilă din /admin/parteneri.
-- ──────────────────────────────────────────

alter table public.external_partners drop constraint if exists external_partners_category_check;
alter table public.external_partners add constraint external_partners_category_check
  check (category in ('telemedicina', 'asigurare', 'donatii'));
