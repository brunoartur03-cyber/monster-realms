# Foundation — migration and backup gates

Status: source access blocked; no live database export or restore has been completed.

## Source inventory
- index.html has the same Git blob in upstream, main and beta at inspection time.
- Existing SQL: ligas.sql (PvP and leagues), protecao.sql (anti-cheat), social.sql (profiles, friends and chat). social1/2/3.sql are split variants; *_web.sql and HTML pages are alternate delivery artifacts. Do not apply all copies in sequence.
- These scripts reference base tables such as mr_players and mr_rank_decks. They are not a verified complete baseline.
- Run inventory_readonly.sql on the authorized source, keep the results private, and compare with the eventual schema export. It inventories public relations, columns, constraints, indexes, RLS flags, policy metadata, routines, grants and triggers; it does not export data, policy expressions, routine bodies, or full definitions.

## Backup and beta restoration
1. Confirm source project and administrative access, then record backup date and source revision.
2. Export schema, roles and data using the current official Supabase migration guide. Keep full dumps encrypted outside Git, with restricted access. Review schema and roles for secrets before committing any reviewed migration.
3. Inventory Storage objects and OAuth, Realtime, functions, scheduled tasks, webhooks and other platform settings separately. Do not copy production secrets to beta.
4. Create an independent beta project in the approved organization and region after any cost approval. Restore the reviewed schema only; use synthetic test accounts and records. Do not trigger production integrations.
5. Configure beta-specific URL, public key, OAuth callback and deployment. Refuse release while the beta points to production.
6. Compare schema and permission inventories; test two-account isolation, progress sync, offline conflicts, ranking, PvP and social functions. Review RLS, grants, SECURITY DEFINER functions and server-side validation.
7. Verify a full backup restore in an appropriately restricted environment before considering production cutover. Preserve existing user identifiers and reconcile writes during any approved final cutover. Do not publish or replace the official site during this phase.

Official documentation:
- https://supabase.com/docs/guides/platform/migrating-within-supabase/backup-restore
- https://supabase.com/docs/guides/platform/backups
- https://supabase.com/docs/guides/platform/clone-project
