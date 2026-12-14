-- Test ONLY on an empty disposable database after 01_schema.sql.
-- Everything in this test is rolled back. No real players or records.
begin;
insert into auth.users(id,email) values
('aaaaaaaa-0000-4000-8000-000000000001','foundation-test-a@example.invalid'),
('bbbbbbbb-0000-4000-8000-000000000002','foundation-test-b@example.invalid');
do $$ begin
 if has_schema_privilege('authenticated','mr_private','USAGE') then raise exception 'private schema exposed'; end if;
 if has_function_privilege('anon','public.mr_load_progress()','EXECUTE') then raise exception 'anon save load exposed'; end if;
 if has_function_privilege('anon','public.mr_save_progress(jsonb,bigint)','EXECUTE') then raise exception 'anon write exposed'; end if;
 if has_function_privilege('authenticated','mr_private.require_user()','EXECUTE') then raise exception 'helper exposed'; end if;
 if exists(select 1 from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='mr_private' and c.relkind='r' and not c.relrowsecurity) then raise exception 'missing RLS'; end if;
end $$;
set local role authenticated;
select set_config('request.jwt.claim.sub','aaaaaaaa-0000-4000-8000-000000000001',true);
select set_config('request.jwt.claims','{"sub":"aaaaaaaa-0000-4000-8000-000000000001","role":"authenticated"}',true);
do $$ declare r jsonb; begin
 if public.mr_load_progress() is not null then raise exception 'unexpected initial save'; end if;
 r:=public.mr_save_progress('{"mr":1,"ls":{"mr_pf1":"first"}}',0);
 if r->>'ok'<>'true' or r->>'revision'<>'1' then raise exception 'first save failed: %',r; end if;
 r:=public.mr_save_progress('{"mr":1,"ls":{"mr_pf1":"first"}}',1);
 if r->>'revision'<>'1' then raise exception 'identical save not idempotent'; end if;
 -- Retry an initial commit whose HTTP response was lost: no new history or revision.
 r:=public.mr_save_progress('{"mr":1,"ls":{"mr_pf1":"first"}}',0);
 if r->>'ok' is distinct from 'true' or r->>'revision' is distinct from '1' then raise exception 'lost response retry failed: %',r; end if;
 if public.mr_progress_history() is distinct from '[]'::jsonb then raise exception 'retry created history'; end if;
 r:=public.mr_save_progress('{"mr":1,"ls":{"mr_pf1":"stale"}}',0);
 if r->>'conflict'<>'true' then raise exception 'stale save accepted'; end if;
 begin
 perform public.mr_save_progress('{"mr":1,"ls":{"mr_auth":"secret"}}',1);
 raise exception 'credential key accepted';
 exception when sqlstate '22023' then null; end;
 -- Reject wrong types and invalid deck suffixes, not only token keys.
 begin
 perform public.mr_save_progress('{"mr":1,"ls":{"mr_pf1":123}}',1);
 raise exception 'non-string save accepted';
 exception when sqlstate '22023' then null; end;
 begin
 perform public.mr_save_progress('{"mr":1,"ls":{"mr_deck3_X!":"deck"}}',1);
 raise exception 'invalid deck key accepted';
 exception when sqlstate '22023' then null; end;
 begin
 perform public.mr_save_progress('{"mr":1,"ls":{"mr_deck3_":"deck"}}',1);
 raise exception 'empty deck suffix accepted';
 exception when sqlstate '22023' then null; end;
 if public.mr_load_progress()#>>'{data,ls,mr_pf1}'<>'first' then raise exception 'rejected save changed progress'; end if;
 r:=public.mr_me('Alice','m',999,999);
 if r->>'games'<>'0' or r->>'gw'<>'0' then raise exception 'forged public statistics accepted'; end if;
end $$;
reset role;
-- Simulate elapsed time without sleeping.
update mr_private.saves set updated_at=now()-interval '5 seconds' where user_id='aaaaaaaa-0000-4000-8000-000000000001';
set local role authenticated;
do $$ declare r jsonb; begin
 r:=public.mr_save_progress('{"mr":1,"ls":{"mr_pf1":"second","mr_deck3_Ab_1":"deck"}}',1);
 if r->>'revision'<>'2' then raise exception 'second version failed'; end if;
 r:=public.mr_save_progress('{"mr":1,"ls":{"mr_pf1":"second","mr_deck3_Ab_1":"deck"}}',1);
 if r->>'ok' is distinct from 'true' or r->>'revision' is distinct from '2' then raise exception 'second commit retry failed: %',r; end if;
 if jsonb_array_length(public.mr_progress_history())<>1 then raise exception 'retry duplicated previous save'; end if;
 r:=public.mr_save_progress('{"mr":1,"ls":{"mr_pf1":"second","mr_deck3_Ab_1":"deck"}}',0);
 if r->>'conflict' is distinct from 'true' then raise exception 'older expected revision accepted'; end if;
 r:=public.mr_progress_version(1);
 if r#>>'{data,ls,mr_pf1}'<>'first' then raise exception 'previous save missing'; end if;
end $$;
select set_config('request.jwt.claim.sub','bbbbbbbb-0000-4000-8000-000000000002',true);
select set_config('request.jwt.claims','{"sub":"bbbbbbbb-0000-4000-8000-000000000002","role":"authenticated"}',true);
do $$ begin
 if public.mr_load_progress() is not null or public.mr_progress_version(1) is not null then raise exception 'cross-user save disclosure'; end if;
 if public.mr_progress_history()<>'[]'::jsonb then raise exception 'cross-user history disclosure'; end if;
 perform public.mr_me('Bob','m',0,0);
 perform public.mr_friend_add_id('aaaaaaaa-0000-4000-8000-000000000001');
 begin
 perform public.mr_friend_answer('aaaaaaaa-0000-4000-8000-000000000001',true);
 raise exception 'sender accepted own request';
 exception when raise_exception then
 if sqlerrm='sender accepted own request' then raise; end if;
 end;
end $$;
select set_config('request.jwt.claim.sub','aaaaaaaa-0000-4000-8000-000000000001',true);
select set_config('request.jwt.claims','{"sub":"aaaaaaaa-0000-4000-8000-000000000001","role":"authenticated"}',true);
do $$ declare r jsonb; begin
 perform public.mr_friend_answer('bbbbbbbb-0000-4000-8000-000000000002',true);
 r:=public.mr_friends_list();
 if r#>>'{list,0,st}'<>'ok' then raise exception 'friend acceptance failed'; end if;
 if public.mr_load_progress()#>>'{data,ls,mr_pf1}'<>'second' then raise exception 'latest save corrupted'; end if;
end $$;
reset role;
rollback;
