-- Monster Realms / Foundation: inventory of database objects (read-only).
-- Run against the authorized SOURCE project in SQL Editor, or via an authorized
-- connection. No game records, auth.users rows, secrets, or function bodies
-- are selected. Keep the output private. It is not a database backup.
-- Expected PostgreSQL 15+; do not deploy this as a migration.
begin transaction read only;
with app_rel as (
  select c.oid, n.nspname as schema_name, c.relname as object_name,
         c.relkind, c.relrowsecurity, c.relforcerowsecurity
  from pg_catalog.pg_class c
  join pg_catalog.pg_namespace n on n.oid = c.relnamespace
  where n.nspname = 'public' and c.relkind in ('r','p','v','m','S','f')
), inventory as (
  select 'relation'::text as kind, schema_name, object_name,
    jsonb_build_object('kind',relkind,'rls',relrowsecurity,'force_rls',relforcerowsecurity) as detail
  from app_rel
  union all
  select 'column', r.schema_name, r.object_name || '.' || a.attname,
    jsonb_build_object('type',pg_catalog.format_type(a.atttypid,a.atttypmod),
      'nullable',not a.attnotnull,'identity',a.attidentity,'generated',a.attgenerated,
      'has_default',a.atthasdef)
  from app_rel r join pg_catalog.pg_attribute a on a.attrelid = r.oid
  where a.attnum > 0 and not a.attisdropped
  union all
  select 'constraint',r.schema_name,r.object_name || '.' || c.conname,
    jsonb_build_object('type',c.contype,'validated',c.convalidated)
  from app_rel r join pg_catalog.pg_constraint c on c.conrelid=r.oid
  union all
  select 'index',r.schema_name,r.object_name || '.' || i.relname,
    jsonb_build_object('unique',x.indisunique,'valid',x.indisvalid)
  from app_rel r join pg_catalog.pg_index x on x.indrelid=r.oid
  join pg_catalog.pg_class i on i.oid=x.indexrelid
  union all
  select 'policy',schemaname,tablename || '.' || policyname,
    jsonb_build_object('command',cmd,'roles',roles,'permissive',permissive,
      'has_using',qual is not null,'has_with_check',with_check is not null)
  from pg_catalog.pg_policies where schemaname in ('public','auth','storage')
  union all
  select 'routine',n.nspname,p.proname || '(' || pg_catalog.pg_get_function_identity_arguments(p.oid) || ')',
    jsonb_build_object('security_definer',p.prosecdef,'kind',p.prokind,
      'anon_execute',pg_catalog.has_function_privilege('anon',p.oid,'EXECUTE'),
      'authenticated_execute',pg_catalog.has_function_privilege('authenticated',p.oid,'EXECUTE'))
  from pg_catalog.pg_proc p join pg_catalog.pg_namespace n on n.oid=p.pronamespace
  where n.nspname='public'
  union all
  select 'trigger',r.schema_name,r.object_name || '.' || t.tgname,
    jsonb_build_object('enabled',t.tgenabled)
  from app_rel r join pg_catalog.pg_trigger t on t.tgrelid=r.oid
  where not t.tgisinternal
  union all
  select 'grant',table_schema,table_name,
    jsonb_build_object('grantee',grantee,'privilege',privilege_type)
  from information_schema.table_privileges
  where table_schema='public' and grantee in ('anon','authenticated','PUBLIC','service_role')
  union all
  select 'extension',n.nspname,e.extname,jsonb_build_object('version',e.extversion)
  from pg_catalog.pg_extension e join pg_catalog.pg_namespace n on n.oid=e.extnamespace
  union all
  select 'schema',nspname,nspname,'{}'::jsonb from pg_catalog.pg_namespace
  where nspname not like 'pg_%' and nspname <> 'information_schema'
)
select kind,schema_name,object_name,detail from inventory
order by kind,schema_name,object_name,detail::text;
commit;
