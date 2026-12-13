-- Foundation Independent / bootstrap for an EMPTY isolated Supabase project only.
-- Apply before ligas.sql, protecao.sql and social.sql. No legacy data is imported.
begin;
create table public.mr_players (
 id uuid primary key references auth.users(id) on delete cascade,
 nick text not null default '' check (char_length(nick)<=14),
 data jsonb not null check (jsonb_typeof(data)='object' and octet_length(data::text)<=2097152),
 updated_at timestamptz not null default now()
);
create table public.mr_seasons (
 id integer primary key, starts_at timestamptz not null, ends_at timestamptz not null,
 check (ends_at>starts_at)
);
create table public.mr_rank_decks (
 user_id uuid primary key references auth.users(id) on delete cascade,
 season integer not null references public.mr_seasons(id),
 nick text not null default 'Jogador', chr text not null, el text not null,
 cards jsonb not null check (jsonb_typeof(cards)='array' and jsonb_array_length(cards)=30),
 rating integer not null default 1000 check(rating>=0),
 wins integer not null default 0 check(wins>=0), losses integer not null default 0 check(losses>=0),
 updated_at timestamptz not null default now()
);
create table public.mr_matches (
 id uuid primary key default gen_random_uuid(),
 season integer not null references public.mr_seasons(id),
 challenger uuid not null references auth.users(id) on delete cascade,
 defender uuid not null references auth.users(id) on delete cascade,
 started_at timestamptz not null default now(), finished_at timestamptz, result text, delta integer,
 check(challenger<>defender)
);
create index mr_matches_challenger_idx on public.mr_matches(challenger,started_at);
create table public.mr_rewards (
 season integer not null references public.mr_seasons(id),
 user_id uuid not null references auth.users(id) on delete cascade,
 place integer not null check(place>0), coins integer not null check(coins>=0),
 claimed boolean not null default false, primary key(season,user_id)
);
alter table public.mr_players enable row level security;
alter table public.mr_seasons enable row level security;
alter table public.mr_rank_decks enable row level security;
alter table public.mr_matches enable row level security;
alter table public.mr_rewards enable row level security;
revoke all on public.mr_players,public.mr_seasons,public.mr_rank_decks,public.mr_matches,public.mr_rewards from public,anon,authenticated;
grant select,insert,update on public.mr_players to authenticated;
create policy mr_players_ler on public.mr_players for select to authenticated using ((select auth.uid())=id);
create policy mr_players_criar on public.mr_players for insert to authenticated with check ((select auth.uid())=id);
create policy mr_players_mudar on public.mr_players for update to authenticated using ((select auth.uid())=id) with check ((select auth.uid())=id);
create function public.mr_save_timestamp() returns trigger language plpgsql set search_path='' as $$
begin new.updated_at := now(); return new; end $$;
revoke execute on function public.mr_save_timestamp() from public,anon,authenticated;
create trigger mr_save_timestamp before insert or update on public.mr_players for each row execute function public.mr_save_timestamp();
commit;
