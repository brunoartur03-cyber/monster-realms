# Monster Realms — Foundation Rebuild v2 (independent beta)

**This is a clean database and cloud adapter reconstruction, not yet a complete production release.** The original game engine, art, cards and offline gameplay are retained in the untouched root index.html. The source is ~21.7 MB; modularizing gameplay is a later task. No original database or inherited SQL is required for this new foundation.

## What is implemented
- A standalone schema in a private namespace with profiles, versioned saves, bounded previous-save history (up to 19 previous revisions), friendship requests/consent, bans, and separate structures for cards, inventory, wallet, ledger, decks, authoritative matches/actions, seasons, ranking and rewards.
- Authentication-bound RPCs for personal progress and friends; no direct browser table grants. The cloud snapshot is deliberately untrusted for competitive statistics or economic rewards.
- Cloud adapter that excludes session tokens, prevents stale saves from overwriting a newer revision, requires first explicit save after login, and restores only permitted game keys. Google OAuth must be configured by the project owner.
- Competitive play, public chat, and Realtime multiplayer are explicitly disabled until server-side rules, moderation and room authorization are implemented. Table structures for those features are not working game features.
- The beta must be deployed on a dedicated origin; do not use a subpath of the official site or reuse its localStorage.

## Player recovery
- In Settings > Google account, signed-in players can open the progress history and choose from up to 19 previous cloud revisions.
- Recovery requires confirmation and writes with the current revision as a compare-and-swap guard before applying the returned cloud revision locally. Conflicts do not overwrite local progress. Browser automation exercises the recovery dialog against an isolated fake API; a real Supabase integration test is still required.

## Run tests
1. On the branch checkout run: `node --test foundation/rebuild/test_build.cjs`.
2. For disposable PostgreSQL 17 only, run `psql -v ON_ERROR_STOP=1 -f foundation/rebuild/ci_auth_mock.sql`, then `psql -v ON_ERROR_STOP=1 -f foundation/rebuild/01_schema.sql`, then `psql -v ON_ERROR_STOP=1 -f foundation/rebuild/test_schema.sql`. The auth mock is NEVER for a real Supabase project. Tests create fictional accounts and roll back.
3. The branch CI workflow runs these checks; it does not deploy or access real data.
4. On a verified new isolated Supabase project, apply **only** 01_schema.sql (do not combine with the earlier foundation or legacy SQL). Verify actual Supabase behavior, advisors, RLS, OAuth, REST RPC and two independent sessions. Confirm backup and recovery before launch.

## Build and deploy beta
```sh
node foundation/rebuild/build.cjs https://YOUR_NEW_REF.supabase.co sb_publishable_YOUR_PUBLIC_KEY https://your-dedicated-beta.example dist-rebuild
```
Only publish the generated directory to its dedicated origin. Configure the Google OAuth callback and approved redirect at Supabase; do not commit Google secrets, database passwords, service-role keys or player data. The original project's endpoint is refused. Test actual gameplay, mobile browsers, login/logout and recovery before external sharing.

## Known limits
- At reconstruction time the accessible Supabase project was listed active but both SQL read attempts timed out; no database migrations were applied and no beta deployed.
- Cloud saves cannot be trusted as currency or inventory. The authoritative rules engine, verified match outcomes, economy transactions, deck validation, multiplayer and moderation are pending. No real account migration, old player history, or tokens were copied.
- Local browser storage is now namespaced by account or guest; switching accounts reloads the page. Guest progress is separate and is not automatically imported. Actual browser isolation still requires end-to-end testing.
- The schema tests use a minimal auth shim; real Supabase integration, mobile browser interaction, and gameplay testing remain necessary. Passing syntax and unit tests is not proof of zero bugs.

References: https://supabase.com/docs/guides/database/postgres/row-level-security ; https://supabase.com/docs/guides/api/securing-your-api ; https://supabase.com/docs/guides/auth/social-login/auth-google

## Browser validation and storage protection
- The cloud adapter now verifies the actual browser storage write before uploading a snapshot. A quota or storage failure blocks the cloud request; an unresolved conflict no longer hides the logout button.
- Run `npm install --no-save --no-package-lock playwright@1.51.1`, `npx playwright install chromium webkit`, then `node foundation/rebuild/test_browser.cjs`. The test serves the real generated HTML on a temporary local origin; the API and OAuth callback are simulated. All other HTTP origins are blocked. No real credentials or player data are used.
- CI runs Chromium (desktop) and WebKit (iPhone viewport emulation). These checks cover guest persistence, account isolation, explicit save, local storage failure, cross-device conflict, previous-revision recovery and logout. Browser emulation is not equivalent to testing a physical iPhone or live Google OAuth.

## Core Stability & Progression (experimental)
- An identical retry with the immediately preceding expected revision acknowledges a committed save without a duplicate revision or history row. A different snapshot or an older revision still conflicts. This does not authorize inventory, rewards or currency from client snapshots.
- The adapter rejects unexpected jumps or rollbacks in save response revisions. The isolated browser test simulates the server committing a save but the client losing the HTTP response, and retries explicitly.
- The generated beta has a visible skip control for the opening cinematic, a media-error escape and a 12-second fallback once the game is rendered. The original index.html is not changed. Browser checks interact with the real skip control when the overlay is visible.
- Existing installations are not migrated by this clean-schema change; no live database deployment is performed. CI results and actual isolated Supabase OAuth/REST testing remain release gates.

## Battle Engine 2.0 — offline stability slice
- Generated independent beta only: coin timers and AI continuations are tied to their originating match and turn. Double turn requests and stale summon/spell selections are rejected. Selected monsters must remain alive, on the field and ready before attacking.
- The AI estimates retaliation using the existing combat rule: surviving stronger attackers retaliate only when not defending; defense guard is removed when switching to attack. No card stats or reward amounts were changed.
- New Node regression tests exercise the transformed engine using controlled timers and synthetic state. The existing Chromium/WebKit browser checks still exercise progress and account isolation. Dedicated real gameplay browser scenarios and live backend/competitive validation remain pending. No deployment or main changes.

## Battle Integrity 3 — pause and local progression
- Coin-choice and flip delays now use the original pause-aware sleep; duplicate AI choice scheduling is rejected and callbacks retain the originating match identity. A new match clears the prior surrender confirmation.
- Local result settlement is idempotent within a match, and level rewards require an integer unlocked level from 2 through the appropriate maximum. Existing XP thresholds, reward amounts and card statistics remain unchanged.
- Node regression tests and Chromium/WebKit scenarios cover the changes. Browser tests use simulated accounts and backend; no real Supabase or production deployment. Local progression remains untrusted for competitive rewards.

## Progress Recovery 4 — verified local restoration
- The generated beta suspends automatic cloud saves before applying a cloud snapshot, rejects unexpected top-level snapshot fields, writes changed values before removing stale keys, and verifies the complete local snapshot before acknowledging the restore or reloading.
- If a storage operation throws or silently fails, restoration attempts to recover and verify the previous local snapshot. If that recovery cannot be verified, the player sees an explicit warning not to save to the cloud. Autosave remains paused in either failure case.
- Five new Node regressions cover silent writes, partial restores, rollback verification failure, unexpected snapshot fields, and a cloud history restore that commits remotely but fails locally.
- This reduces storage-related data loss risk but cannot guarantee rollback when the device refuses all storage operations. Real Supabase testing and physical-device validation remain pending; the production game and database are unchanged.

## Battle Experience 5 — solo AI difficulty
- Settings > Dificuldade do duelo solo cycles Aprendiz, Normal and Veterano. The chosen difficulty persists in the local profile and is captured when a free solo match starts. Tutorial, tower and ranked mode rules are unchanged.
- Aprendiz varies among up to three eligible actions; Normal preserves the previous greedy strategy; Veterano prioritizes lethal guardian damage, threatening exposed monsters, survival and defensive summons under pressure. These are heuristics, not a perfect search engine. No extra cards, essence or monster stats are granted by these modes.
- Free solo victory awards 8 coins/20% level XP in Aprendiz, 10/25% in Normal, and 15/35% in Veterano; defeat retains 0 coins/10% XP. The result overlay states the mode and XP. These are provisional local-only balance values, not verified competitive currency.
- Five Node regression tests and an actual browser settings/persistence scenario were added. Full-match playtesting and balance tuning are still required. No main changes, deployment or real database writes.

## Strategic Decks 6

Free solo now supports a persisted opponent style setting (random, aggressive, guardian,
control, elemental, balanced, boss). Random excludes boss; an explicit style selects a
compatible existing guardian, avoiding mirror matches where possible. Six curated variants
reuse cards in their original elemental preset; other guardians retain their 30-card presets.
The deck builder enforces known cards, exactly 30 cards and at most three copies.
Style biases existing legal summon/spell scores and initial defense choices; difficulty,
card statistics, HP, energy and rewards are unchanged. Boss is a thematic opt-in profile,
not a campaign boss with new mechanics. The coin toss shows the chosen style and difficulty.
Tutorial, tower, ranked and online remain outside the new free-solo selection.
Node regression tests and Chromium/WebKit checks cover deck validation and setting persistence.
No production deployment or database migration is part of this update; gameplay balance
still needs manual playtesting.

## Battle Feedback 7 — tactical combat readability

The independent free-solo beta now shows a compact, elemental-colored battle cue with
the acting side, attack/spell/summon/turn, card name, direct attack damage and elemental
advantage/resistance/neutrality from the actual existing multiplier. The cue honors
the existing effects preference and reduced-motion settings, is noninteractive and
match-local, and does not change damage, HP, critical-hit mechanics, XP, cards or storage.
Existing guardian/monster ability notices remain in place. Veteran difficulty orders
eligible attackers by immediate legal attack score; target choice is still recomputed
by the existing engine. Other modes keep their rules. Generic projectile preparation
uses the actual attacking element and rejects stale match/scene timers.

Node regressions and a Chromium/WebKit browser scenario check the feedback, effects
toggle, isolation, viewport width and attack ordering. Full-match balance and physical
mobile device tests remain necessary. No database migration or production deployment.

## Battle Cinematic 8 — elemental attack and impact presentation

Free solo adds a noninteractive, transient effects layer over the existing battlefield.
It presents distinct elemental projectiles (including fire, ice, lightning, shadow,
water and other existing elements), melee slashes, targeted spell circles, summon
portals, guardian/monster skill sigils, damage/healing numbers and defeat dissolves.
When the game's Three.js camera is available, effects use its projected field coordinates;
otherwise they fall back to deterministic board-relative positions. No new character
models, sprites or rules are introduced. Existing effects and the 3D engine are preserved.

The new queue is match-local and expires automatically, with four active entries on
lower graphics settings and eight elsewhere. It does not intercept taps, create new
render loops, modify HP, change damage or store new player data. It honors the existing
effects toggle, paused state and reduced-motion preference. Numbers reflect actual
HP loss/capped healing observed at existing hit/heal/retaliation calls; direct HP
mutations elsewhere in the legacy engine are not all numbered. In-game feedback remains
separate. Node and actual-page browser regression checks cover visual events, bounds,
effect preference, reduced motion, mode isolation and existing progress safeguards.
Physical mobile testing and dedicated WebGL visual review are still required. No
production deployment, database migration, or changes to main.

## Arena Evolution 9 — responsive elemental arenas

Free solo retains the original five arena artworks and purchased field skins, and now
adds theme-aware edge lighting/depth plus a short, localized ambient reaction to the
existing elemental attacks, spells, summons and skills. The equipped skin remains
visible as a static background even when animated backgrounds are disabled. Nine
existing atmospheric variants have matching accents; no new field unlocks or art
assets have been added.

The selected camera angle and zoom remain the target, with eased position/look-at
transitions, reduced idle drift and shake, and monster label projection after camera
movement in free solo. New matches reset interpolation. Existing Three.js point
lights receive a bounded pulse instead of rapid random storm flicker in free solo.
Low graphics, disabled effects, pause and OS reduced motion stop the animated
background and arena particles and suppress arena reactions/drift; the original
monster animations and existing combat rules are preserved. Medium/high/ultra
graphics use adaptive ambient particle density with a narrow-screen cap. No new
continuous rendering loop or stored gameplay fields are required.

Node and browser tests cover the five themes, skin preservation, camera interpolation
and reset, visual reaction, density, noninteractive layers and reduced motion.
Physical-device/WebGL visual review and performance profiling remain necessary.
No changes to main, production, the database, card rules, progression or rewards.

## Battle Playtest 10 — complete solo duels and settlement

Free solo now resolves both phases of summon effects before deciding the final
outcome. The first death pass still removes defeated monsters and applies their
effects; the existing loss-first simultaneous-defeat rule remains unchanged.
The final result cannot be overwritten by a later cleanup. Other modes keep
their previous settlement timing. The end screen now reports actual guardian XP,
world XP, and elapsed turns beside the existing difficulty and XP percentage.
No card stats, XP formula, coin payouts, progression requirements, or schema were
changed.

The browser suite now also exercises six complete seeded duels per engine,
two at each difficulty, against six AI archetypes. The isolated test-only route
skips animation delays; the simulations use the actual legal engine actions
and AI, with rendering restored for the result screen. They check card and
field limits, turn transitions, complete outcomes, one-time settlement, actual
level-specific XP, coin totals, win/play counters and local persistence.
A unit regression covers a simultaneous terminal state between summon phases
and confirms unchanged non-solo settlement. This is automated regression
coverage, not a human playtest or a statistical balance study. Physical device
performance and larger player-driven matchup sampling remain necessary.
No production deployment, main merge, or production database access.

## Balance Engine 11 — controlled solo balance

The next isolated branch adds a match-local experimental profile, measured by a
reproducible baseline/candidate/holdout tournament. The profile adjusts 22 card
stats and three guardian passives, improves real Normal/Veteran AI skill use
and Veteran tactics, and prevents returned/revived cards from duplicating into
the graveyard. Base card definitions, collection, tutorial, tower, ranked,
online, XP and payouts are preserved. The in-duel UI uses the effective numbers.
See [BALANCE_11.md](BALANCE_11.md) for the detailed methodology, measured guardian
and AI rates, card-level signals, and reproduction commands. The benchmark omits
presentation and animation, so its engine timings are not a physical-device FPS
claim. Main and production services remain untouched.
