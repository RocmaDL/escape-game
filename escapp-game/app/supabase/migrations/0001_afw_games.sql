-- L’Afterwork : état des parties (serveur seulement, clé secrète).
-- RLS activée sans politique : aucun accès depuis le navigateur.

create table if not exists public.afw_games (
  code        text primary key check (code ~ '^[A-Z2-9]{6}$'),
  state       jsonb       not null,
  version     integer     not null default 0,
  next_due_at timestamptz,             -- prochain événement programmé (pour /api/tick)
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create index if not exists afw_games_next_due_idx on public.afw_games (next_due_at) where next_due_at is not null;
create index if not exists afw_games_updated_idx  on public.afw_games (updated_at);

alter table public.afw_games enable row level security;

-- Limitation de débit partagée entre instances.
create table if not exists public.afw_rate (
  key          text primary key,
  hits         integer     not null default 0,
  window_start timestamptz not null default now()
);
alter table public.afw_rate enable row level security;

-- Ménage : parties inactives depuis 7 jours (à brancher sur pg_cron).
-- select cron.schedule('afw-menage', '17 4 * * *', $$delete from public.afw_games where updated_at < now() - interval '7 days'$$);

-- Horloge des notifications quand tous les écrans sont fermés (à lancer une fois, après le déploiement,
-- en remplaçant l’URL et le jeton ; le jeton est aussi AFW_TICK_SECRET côté Vercel) :
-- create extension if not exists pg_cron; create extension if not exists pg_net;
-- select cron.schedule('afw-tick', '* * * * *', $$
--   select net.http_post(url := 'https://<domaine>/api/tick', headers := jsonb_build_object('x-afw-tick', '<jeton>'))
-- $$);
