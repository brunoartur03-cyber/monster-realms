-- Clean-room Foundation v2. Apply ONLY to a new, empty, isolated Supabase database.
-- No inherited SQL, legacy records or credentials are required.
begin;
create schema mr_private;
revoke all on schema mr_private from public,anon,authenticated;
create table mr_private.profiles (
 id uuid primary key references auth.users(id) on delete cascade,
 code text unique not null default upper(left(replace(gen_random_uuid()::text,'-',''),16)),
 nick text not null default 'Jogador' check(char_length(nick) between 1 and 14),
 chr text not null default 'm' check(char_length(chr) between 1 and 64),
 since timestamptz not null default now(),
 seen timestamptz not null default now()
);
create table mr_private.saves (
 user_id uuid primary key references auth.users(id) on delete cascade,
 revision bigint not null check(revision>0),
 data jsonb not null check(jsonb_typeof(data)='object' and octet_length(data::text)<=2097152),
 updated_at timestamptz not null default now()
);
create table mr_private.save_history (
 user_id uuid not null references auth.users(id) on delete cascade,
 revision bigint not null check(revision>0),
 data jsonb not null check(jsonb_typeof(data)='object' and octet_length(data::text)<=2097152),
 updated_at timestamptz not null,
 primary key(user_id,revision)
);
create table mr_private.bans (
 user_id uuid primary key references auth.users(id) on delete cascade,
 reason text not null, expires_at timestamptz
);
create table mr_private.friends (
 a uuid not null references mr_private.profiles(id) on delete cascade,
 b uuid not null references mr_private.profiles(id) on delete cascade,
 requester uuid not null, accepted boolean not null default false,
 created_at timestamptz not null default now(),
 primary key(a,b), check(a<b), check(requester in (a,b))
);
create index mr_friends_b_idx on mr_private.friends(b);
create table mr_private.messages (
 id bigint generated always as identity primary key,
 sender uuid not null references mr_private.profiles(id) on delete cascade,
 recipient uuid not null references mr_private.profiles(id) on delete cascade,
 msg text not null check(char_length(msg) between 1 and 200),
 sent_at timestamptz not null default now(), check(sender<>recipient)
);
create index mr_messages_pair_idx on mr_private.messages(sender,recipient,id);
create index mr_messages_rate_idx on mr_private.messages(sender,sent_at);
-- Future competitive data is deliberately unreachable from the browser.
create table mr_private.card_catalog (
 id text primary key, definition jsonb not null check(jsonb_typeof(definition)='object'),
 rules_version integer not null check(rules_version>0)
);
create table mr_private.inventory (
 user_id uuid references auth.users(id) on delete cascade,
 card_id text references mr_private.card_catalog(id), quantity integer not null check(quantity>=0),
 primary key(user_id,card_id)
);
create table mr_private.wallet (
 user_id uuid primary key references auth.users(id) on delete cascade,
 coins bigint not null default 0 check(coins>=0)
);
create table mr_private.ledger (
 id bigint generated always as identity primary key,
 user_id uuid not null references auth.users(id) on delete cascade,
 event_key text not null, amount bigint not null check(amount<>0),
 created_at timestamptz not null default now(), unique(user_id,event_key)
);
create table mr_private.decks (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references auth.users(id) on delete cascade,
 label text not null check(char_length(label) between 1 and 40),
 cards jsonb not null check(jsonb_typeof(cards)='array'),
 rules_version integer not null check(rules_version>0)
);
create table mr_private.matches (
 id uuid primary key default gen_random_uuid(),
 a uuid not null references auth.users(id) on delete cascade,
 b uuid references auth.users(id) on delete cascade,
 rules_version integer not null check(rules_version>0),
 state jsonb not null check(jsonb_typeof(state)='object'),
 revision bigint not null default 0 check(revision>=0),
 status text not null default 'active' check(status in ('active','finished','cancelled')),
 created_at timestamptz not null default now(), check(a<>b)
);
create table mr_private.match_actions (
 match_id uuid references mr_private.matches(id) on delete cascade,
 revision bigint check(revision>0),
 actor uuid not null references auth.users(id) on delete cascade,
 action jsonb not null check(jsonb_typeof(action)='object'),
 primary key(match_id,revision)
);
create table mr_private.seasons (
 id bigint generated always as identity primary key, starts_at timestamptz not null,
 ends_at timestamptz not null, check(ends_at>starts_at)
);
create table mr_private.ranking (
 season_id bigint references mr_private.seasons(id),
 user_id uuid references auth.users(id) on delete cascade,
 mode text check(mode in ('deck','pvp')), rating integer not null default 1000 check(rating>=0),
 wins integer not null default 0 check(wins>=0), losses integer not null default 0 check(losses>=0),
 primary key(season_id,user_id,mode)
);
create table mr_private.rewards (
 season_id bigint references mr_private.seasons(id),
 user_id uuid references auth.users(id) on delete cascade,
 mode text check(mode in ('deck','pvp')), coins bigint not null check(coins>=0),
 claimed_at timestamptz, primary key(season_id,user_id,mode)
);
do $$ declare t record; begin
 for t in select tablename from pg_tables where schemaname='mr_private' loop
 execute format('alter table mr_private.%I enable row level security',t.tablename);
 end loop;
end $$;
revoke all on all tables in schema mr_private from public,anon,authenticated;
revoke all on all sequences in schema mr_private from public,anon,authenticated;

create function mr_private.require_user() returns uuid language plpgsql stable security invoker set search_path='' as $$
declare u uuid:=auth.uid();
begin
 if u is null then raise exception 'Login necessário' using errcode='42501'; end if;
 if exists(select 1 from mr_private.bans b where b.user_id=u and (b.expires_at is null or b.expires_at>now())) then
 raise exception 'Conta suspensa' using errcode='42501'; end if;
 return u;
end $$;
create function mr_private.ensure_profile(u uuid) returns void language sql security invoker set search_path='' as $$
 insert into mr_private.profiles(id) values(u) on conflict(id) do nothing;
$$;
-- All exposed write RPCs derive identity from auth.uid(), never caller parameters.
create function public.mr_load_progress() returns jsonb language plpgsql security definer set search_path='' as $$
declare u uuid:=mr_private.require_user(); v jsonb;
begin
 select jsonb_build_object('data',s.data,'revision',s.revision,'updated_at',s.updated_at) into v
 from mr_private.saves s where s.user_id=u;
 return v;
end $$;
create function public.mr_save_progress(p_data jsonb,p_expected bigint) returns jsonb language plpgsql security definer set search_path='' as $$
declare u uuid:=mr_private.require_user(); s mr_private.saves%rowtype; k text; v jsonb;
begin
 if p_expected is null or p_expected<0 or p_data is null or jsonb_typeof(p_data)<>'object' or octet_length(p_data::text)>2097152 then
 raise exception 'Save inválido' using errcode='22023'; end if;
 if p_data->'mr' is distinct from '1'::jsonb or jsonb_typeof(p_data->'ls') is distinct from 'object' or (p_data-'mr'-'ls')<>'{}'::jsonb then
 raise exception 'Formato de save inválido' using errcode='22023'; end if;
 for k,v in select key,value from jsonb_each(p_data->'ls') loop
 if (k not in ('mr_pf1','mr_cam2') and k !~ '^mr_deck3_[A-Za-z0-9_-]{1,50}
 raise exception 'Chave de save inválida' using errcode='22023'; end if;
 end loop;
 -- Serialize all writes for a user, including the first insert.
 perform pg_advisory_xact_lock(hashtextextended(u::text,0));
 select * into s from mr_private.saves where user_id=u;
 if coalesce(s.revision,0)<>p_expected then
 return jsonb_build_object('ok',false,'conflict',true,'revision',coalesce(s.revision,0));
 end if;
 if s.revision is not null and s.data=p_data then
 return jsonb_build_object('ok',true,'revision',s.revision,'updated_at',s.updated_at);
 end if;
 if s.revision is not null then
 if s.updated_at>clock_timestamp()-interval '2 seconds' then raise exception 'Aguarde para salvar novamente' using errcode='22023'; end if;
 insert into mr_private.save_history values(s.user_id,s.revision,s.data,s.updated_at);
 end if;
 insert into mr_private.saves(user_id,revision,data,updated_at)
 values(u,p_expected+1,p_data,clock_timestamp())
 on conflict(user_id) do update set revision=excluded.revision,data=excluded.data,updated_at=excluded.updated_at
 returning * into s;
 delete from mr_private.save_history where user_id=u and revision<=s.revision-20;
 return jsonb_build_object('ok',true,'revision',s.revision,'updated_at',s.updated_at);
end $$;
-- History metadata only; restoration uses compare-and-swap through save_progress.
create function public.mr_progress_history() returns jsonb language plpgsql security definer set search_path='' as $$
declare u uuid:=mr_private.require_user();
begin return coalesce((select jsonb_agg(jsonb_build_object('revision',h.revision,'updated_at',h.updated_at) order by h.revision desc)
 from mr_private.save_history h where h.user_id=u),'[]'::jsonb); end $$;
create function public.mr_progress_version(p_revision bigint) returns jsonb language plpgsql security definer set search_path='' as $$
declare u uuid:=mr_private.require_user(); v jsonb;
begin select jsonb_build_object('data',h.data,'revision',h.revision,'updated_at',h.updated_at) into v
 from mr_private.save_history h where h.user_id=u and h.revision=p_revision; return v; end $$;
create function mr_private.profile_json(p mr_private.profiles,u uuid) returns jsonb language sql stable security invoker set search_path='' as $$
 select jsonb_build_object('id',p.id,'code',p.code,'nick',p.nick,'chr',p.chr,'frame','',
 'since',p.since,'online',p.seen>now()-interval '3 minutes','on',p.seen>now()-interval '3 minutes',
 'me',p.id=u,'games',0,'gw',0,'friend',coalesce((select case when f.accepted then 'ok' when f.requester=u then 'sent' else 'got' end
 from mr_private.friends f where f.a=least(p.id,u) and f.b=greatest(p.id,u)),'')) ;
$$;
create function public.mr_me(p_nick text,p_chr text,p_games int,p_gw int) returns jsonb language plpgsql security definer set search_path='' as $$
declare u uuid:=mr_private.require_user(); p mr_private.profiles%rowtype;
begin
 perform mr_private.ensure_profile(u);
 update mr_private.profiles set nick=left(coalesce(nullif(btrim(p_nick),''),'Jogador'),14),
 chr=left(coalesce(nullif(btrim(p_chr),''),'m'),64),seen=now() where id=u returning * into p;
 -- Local counters are intentionally not trusted for public statistics.
 return mr_private.profile_json(p,u);
end $$;
create function public.mr_profile(p_user uuid) returns jsonb language plpgsql security definer set search_path='' as $$
declare u uuid:=mr_private.require_user(); p mr_private.profiles%rowtype;
begin select * into p from mr_private.profiles where id=p_user;
 if not found then raise exception 'Perfil indisponível'; end if;
 return mr_private.profile_json(p,u); end $$;
create function public.mr_friend_add_id(p_user uuid) returns text language plpgsql security definer set search_path='' as $$
declare u uuid:=mr_private.require_user(); n int;
begin
 if p_user is null or p_user=u then raise exception 'Jogador inválido'; end if;
 perform mr_private.ensure_profile(u);
 perform 1 from mr_private.profiles where id=u for update;
 if not exists(select 1 from mr_private.profiles where id=p_user) then raise exception 'Jogador indisponível'; end if;
 select count(*) into n from mr_private.friends where a=u or b=u;
 if n>=200 then raise exception 'Limite de amizades atingido'; end if;
 insert into mr_private.friends(a,b,requester) values(least(u,p_user),greatest(u,p_user),u) on conflict do nothing;
 if not found then return 'Já existe amizade ou pedido'; end if;
 return 'Pedido enviado';
end $$;
create function public.mr_friend_add(p_query text) returns text language plpgsql security definer set search_path='' as $$
declare u uuid:=mr_private.require_user(); ids uuid[];
begin
 if p_query is null or char_length(btrim(p_query)) not between 1 and 40 then raise exception 'Busca inválida'; end if;
 select array_agg(id) into ids from (select id from mr_private.profiles where id<>u and
 (code=upper(ltrim(btrim(p_query),'#')) or lower(nick)=lower(btrim(p_query))) limit 2) p;
 if coalesce(cardinality(ids),0)<>1 then return 'Jogador não encontrado ou nick ambíguo; use o ID'; end if;
 return public.mr_friend_add_id(ids[1]);
end $$;
create function public.mr_friend_answer(p_user uuid,p_ok boolean) returns text language plpgsql security definer set search_path='' as $$
declare u uuid:=mr_private.require_user();
begin
 if p_user is null or p_user=u or p_ok is null then raise exception 'Pedido inválido'; end if;
 if p_ok then
 update mr_private.friends set accepted=true where a=least(u,p_user) and b=greatest(u,p_user) and requester=p_user and not accepted;
 if not found then raise exception 'Pedido não recebido'; end if;
 return 'Amizade aceita';
 end if;
 delete from mr_private.friends where a=least(u,p_user) and b=greatest(u,p_user);
 return 'Pedido ou amizade removido';
end $$;
create function public.mr_friends_list() returns jsonb language plpgsql security definer set search_path='' as $$
declare u uuid:=mr_private.require_user(); p mr_private.profiles%rowtype; l jsonb;
begin
 perform mr_private.ensure_profile(u); select * into p from mr_private.profiles where id=u;
 select coalesce(jsonb_agg(mr_private.profile_json(q,u)||jsonb_build_object('st',case when f.accepted then 'ok' when f.requester=u then 'sent' else 'got' end) order by q.nick),'[]'::jsonb)
 into l from mr_private.friends f join mr_private.profiles q on q.id=case when f.a=u then f.b else f.a end where f.a=u or f.b=u;
 return jsonb_build_object('me',mr_private.profile_json(p,u),'list',l);
end $$;
-- Do not open chat before moderation, reporting and blocking have been implemented.
-- Competitive endpoints fail closed until the original game rules are authoritative on the server.
do $$ declare f record; begin
 for f in select p.oid::regprocedure as sig from pg_proc p join pg_namespace n on n.oid=p.pronamespace
 where (n.nspname='mr_private') or (n.nspname='public' and p.proname in
 ('mr_load_progress','mr_save_progress','mr_progress_history','mr_progress_version','mr_me','mr_profile','mr_friend_add_id','mr_friend_add','mr_friend_answer','mr_friends_list')) loop
 execute format('revoke execute on function %s from public,anon,authenticated',f.sig);
 end loop;
end $$;
grant execute on function public.mr_load_progress(),public.mr_save_progress(jsonb,bigint),public.mr_progress_history(),public.mr_progress_version(bigint),
 public.mr_me(text,text,int,int),public.mr_profile(uuid),public.mr_friend_add_id(uuid),public.mr_friend_add(text),
 public.mr_friend_answer(uuid,boolean),public.mr_friends_list() to authenticated;
commit;
) or jsonb_typeof(v)<>'string' then
 raise exception 'Chave de save inválida' using errcode='22023'; end if;
 end loop;
 -- Serialize all writes for a user, including the first insert.
 perform pg_advisory_xact_lock(hashtextextended(u::text,0));
 select * into s from mr_private.saves where user_id=u;
 if coalesce(s.revision,0)<>p_expected then
 return jsonb_build_object('ok',false,'conflict',true,'revision',coalesce(s.revision,0));
 end if;
 if s.revision is not null and s.data=p_data then
 return jsonb_build_object('ok',true,'revision',s.revision,'updated_at',s.updated_at);
 end if;
 if s.revision is not null then
 if s.updated_at>clock_timestamp()-interval '2 seconds' then raise exception 'Aguarde para salvar novamente' using errcode='22023'; end if;
 insert into mr_private.save_history values(s.user_id,s.revision,s.data,s.updated_at);
 end if;
 insert into mr_private.saves(user_id,revision,data,updated_at)
 values(u,p_expected+1,p_data,clock_timestamp())
 on conflict(user_id) do update set revision=excluded.revision,data=excluded.data,updated_at=excluded.updated_at
 returning * into s;
 delete from mr_private.save_history where user_id=u and revision<=s.revision-20;
 return jsonb_build_object('ok',true,'revision',s.revision,'updated_at',s.updated_at);
end $$;
-- History metadata only; restoration uses compare-and-swap through save_progress.
create function public.mr_progress_history() returns jsonb language plpgsql security definer set search_path='' as $$
declare u uuid:=mr_private.require_user();
begin return coalesce((select jsonb_agg(jsonb_build_object('revision',h.revision,'updated_at',h.updated_at) order by h.revision desc)
 from mr_private.save_history h where h.user_id=u),'[]'::jsonb); end $$;
create function public.mr_progress_version(p_revision bigint) returns jsonb language plpgsql security definer set search_path='' as $$
declare u uuid:=mr_private.require_user(); v jsonb;
begin select jsonb_build_object('data',h.data,'revision',h.revision,'updated_at',h.updated_at) into v
 from mr_private.save_history h where h.user_id=u and h.revision=p_revision; return v; end $$;
create function mr_private.profile_json(p mr_private.profiles,u uuid) returns jsonb language sql stable security invoker set search_path='' as $$
 select jsonb_build_object('id',p.id,'code',p.code,'nick',p.nick,'chr',p.chr,'frame','',
 'since',p.since,'online',p.seen>now()-interval '3 minutes','on',p.seen>now()-interval '3 minutes',
 'me',p.id=u,'games',0,'gw',0,'friend',coalesce((select case when f.accepted then 'ok' when f.requester=u then 'sent' else 'got' end
 from mr_private.friends f where f.a=least(p.id,u) and f.b=greatest(p.id,u)),'')) ;
$$;
create function public.mr_me(p_nick text,p_chr text,p_games int,p_gw int) returns jsonb language plpgsql security definer set search_path='' as $$
declare u uuid:=mr_private.require_user(); p mr_private.profiles%rowtype;
begin
 perform mr_private.ensure_profile(u);
 update mr_private.profiles set nick=left(coalesce(nullif(btrim(p_nick),''),'Jogador'),14),
 chr=left(coalesce(nullif(btrim(p_chr),''),'m'),64),seen=now() where id=u returning * into p;
 -- Local counters are intentionally not trusted for public statistics.
 return mr_private.profile_json(p,u);
end $$;
create function public.mr_profile(p_user uuid) returns jsonb language plpgsql security definer set search_path='' as $$
declare u uuid:=mr_private.require_user(); p mr_private.profiles%rowtype;
begin select * into p from mr_private.profiles where id=p_user;
 if not found then raise exception 'Perfil indisponível'; end if;
 return mr_private.profile_json(p,u); end $$;
create function public.mr_friend_add_id(p_user uuid) returns text language plpgsql security definer set search_path='' as $$
declare u uuid:=mr_private.require_user(); n int;
begin
 if p_user is null or p_user=u then raise exception 'Jogador inválido'; end if;
 perform mr_private.ensure_profile(u);
 perform 1 from mr_private.profiles where id=u for update;
 if not exists(select 1 from mr_private.profiles where id=p_user) then raise exception 'Jogador indisponível'; end if;
 select count(*) into n from mr_private.friends where a=u or b=u;
 if n>=200 then raise exception 'Limite de amizades atingido'; end if;
 insert into mr_private.friends(a,b,requester) values(least(u,p_user),greatest(u,p_user),u) on conflict do nothing;
 if not found then return 'Já existe amizade ou pedido'; end if;
 return 'Pedido enviado';
end $$;
create function public.mr_friend_add(p_query text) returns text language plpgsql security definer set search_path='' as $$
declare u uuid:=mr_private.require_user(); ids uuid[];
begin
 if p_query is null or char_length(btrim(p_query)) not between 1 and 40 then raise exception 'Busca inválida'; end if;
 select array_agg(id) into ids from (select id from mr_private.profiles where id<>u and
 (code=upper(ltrim(btrim(p_query),'#')) or lower(nick)=lower(btrim(p_query))) limit 2) p;
 if coalesce(cardinality(ids),0)<>1 then return 'Jogador não encontrado ou nick ambíguo; use o ID'; end if;
 return public.mr_friend_add_id(ids[1]);
end $$;
create function public.mr_friend_answer(p_user uuid,p_ok boolean) returns text language plpgsql security definer set search_path='' as $$
declare u uuid:=mr_private.require_user();
begin
 if p_user is null or p_user=u or p_ok is null then raise exception 'Pedido inválido'; end if;
 if p_ok then
 update mr_private.friends set accepted=true where a=least(u,p_user) and b=greatest(u,p_user) and requester=p_user and not accepted;
 if not found then raise exception 'Pedido não recebido'; end if;
 return 'Amizade aceita';
 end if;
 delete from mr_private.friends where a=least(u,p_user) and b=greatest(u,p_user);
 return 'Pedido ou amizade removido';
end $$;
create function public.mr_friends_list() returns jsonb language plpgsql security definer set search_path='' as $$
declare u uuid:=mr_private.require_user(); p mr_private.profiles%rowtype; l jsonb;
begin
 perform mr_private.ensure_profile(u); select * into p from mr_private.profiles where id=u;
 select coalesce(jsonb_agg(mr_private.profile_json(q,u)||jsonb_build_object('st',case when f.accepted then 'ok' when f.requester=u then 'sent' else 'got' end) order by q.nick),'[]'::jsonb)
 into l from mr_private.friends f join mr_private.profiles q on q.id=case when f.a=u then f.b else f.a end where f.a=u or f.b=u;
 return jsonb_build_object('me',mr_private.profile_json(p,u),'list',l);
end $$;
-- Do not open chat before moderation, reporting and blocking have been implemented.
-- Competitive endpoints fail closed until the original game rules are authoritative on the server.
do $$ declare f record; begin
 for f in select p.oid::regprocedure as sig from pg_proc p join pg_namespace n on n.oid=p.pronamespace
 where (n.nspname='mr_private') or (n.nspname='public' and p.proname in
 ('mr_load_progress','mr_save_progress','mr_progress_history','mr_progress_version','mr_me','mr_profile','mr_friend_add_id','mr_friend_add','mr_friend_answer','mr_friends_list')) loop
 execute format('revoke execute on function %s from public,anon,authenticated',f.sig);
 end loop;
end $$;
grant execute on function public.mr_load_progress(),public.mr_save_progress(jsonb,bigint),public.mr_progress_history(),public.mr_progress_version(bigint),
 public.mr_me(text,text,int,int),public.mr_profile(uuid),public.mr_friend_add_id(uuid),public.mr_friend_add(text),
 public.mr_friend_answer(uuid,boolean),public.mr_friends_list() to authenticated;
commit;
