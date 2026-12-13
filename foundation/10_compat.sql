-- Apply AFTER 00_base.sql -> ligas.sql -> protecao.sql -> social.sql.
-- Experimental compatibility layer, NOT approved for public competitive play.
begin;
create function public.mr_save_deck(p_nick text,p_chr text,p_el text,p_cards jsonb) returns json
language plpgsql security definer set search_path='' as $$
declare u uuid := auth.uid(); sid int;
begin
 if u is null or public.mr_banned(u) then raise exception 'login required or account suspended'; end if;
 if p_cards is null or jsonb_typeof(p_cards)<>'array' then raise exception 'invalid cards'; end if;
 if jsonb_array_length(p_cards)<>30 or octet_length(p_cards::text)>32768 then raise exception 'invalid deck'; end if;
 if p_chr is null or p_el is null or length(p_chr)>64 or length(p_el)>64 then raise exception 'invalid character'; end if;
 sid:=public.mr_tick();
 insert into public.mr_rank_decks(user_id,season,nick,chr,el,cards)
 values(u,sid,left(coalesce(nullif(trim(p_nick),''),'Jogador'),14),p_chr,p_el,p_cards)
 on conflict(user_id) do update set nick=excluded.nick,chr=excluded.chr,el=excluded.el,cards=excluded.cards,updated_at=now();
 return json_build_object('ok',true);
end $$;
create function public.mr_start_match(p_defender uuid) returns json
language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid(); sid int; d public.mr_rank_decks; mid uuid;
begin
 if u is null or public.mr_banned(u) then raise exception 'login required or account suspended'; end if;
 if p_defender is null or p_defender=u or public.mr_banned(p_defender) then raise exception 'invalid opponent'; end if;
 sid:=public.mr_tick();
 select * into d from public.mr_rank_decks where user_id=p_defender;
 if not found then raise exception 'deck unavailable'; end if;
 if not exists(select 1 from public.mr_rank_decks where user_id=u) then raise exception 'save deck first'; end if;
 if exists(select 1 from public.mr_matches where challenger=u and finished_at is null and started_at>now()-interval '30 seconds') then raise exception 'wait before starting another match'; end if;
 insert into public.mr_matches(season,challenger,defender) values(sid,u,p_defender) returning id into mid;
 return json_build_object('match',mid,'cards',d.cards,'chr',d.chr,'nick',d.nick);
end $$;
-- Fail closed: browser-reported wins are not authoritative.
create function public.mr_finish_match(p_match uuid,p_win boolean) returns json
language plpgsql security invoker set search_path='' as $$
begin raise exception 'Competitive results disabled pending server validation'; end $$;
create function public.mr_claim_rewards() returns json
language plpgsql security invoker set search_path='' as $$
begin raise exception 'Rewards disabled pending server wallet validation'; end $$;
-- Remove default access to every Monster Realms RPC; grant only documented surface.
do $$
declare f record;
begin
 for f in select p.oid::regprocedure as sig from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and left(p.proname,3)='mr_' loop
 execute format('revoke execute on function %s from public, anon, authenticated',f.sig);
 end loop;
end $$;
grant execute on function public.mr_ranking(),public.mr_pvp_ranking() to anon,authenticated;
grant execute on function public.mr_save_deck(text,text,text,jsonb),public.mr_start_match(uuid),
 public.mr_finish_match(uuid,boolean),public.mr_claim_rewards(),
 public.mr_me(text,text,int,int),public.mr_friends_list(),public.mr_chat_list(text,bigint),
 public.mr_chat_send(text,text),public.mr_profile(uuid),public.mr_friend_add(text),
 public.mr_friend_add_id(uuid),public.mr_friend_answer(uuid,boolean),public.mr_set_frame(text)
 to authenticated;
-- PvP start/join/report not granted yet. No admin RPC exposed to browser.
commit;
