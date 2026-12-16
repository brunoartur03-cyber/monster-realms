# Beta 13 — Battle Experience

Guest preview only; base `bd7b88c2175e3523a2d44b0d371615dd6d681fa4` (Performance Engine 12). `main`, original HTML, base card definitions, schemas and production database are not changed. Browser storage stays under `mr_guest_beta12:guest:` intentionally for existing progress. Online functions remain blocked by CSP and adapter; lobby labels communicate unavailability.

- Free solo battle: updated framing, visual badges and capped sparks using effective quality; tactical view uses the same battle actions and supports play without WebGL. One short, bounded impact sound path and reusable sweep noise buffer.
- Fair AI: public board, own cards and legal targets only. Normal explores near-equivalent choices, Veteran weighs pressure, low-cost early plays, room and lethal actions. Existing archetypes, rewards and card rules remain; no resource cheats. Guard against repeated freeze/shield, wasted draws and unbounded action loops.
- Deck editor: accent-insensitive name/ability search, type/cost/element/current-deck filters and four sort modes; summary with cost curve and contextual synergy suggestions. Existing legal card ownership and 3-copy/30-card limits kept. Incomplete drafts do not overwrite the previous valid saved deck.
- Regression: Node suite includes the existing build, battle, performance, guest and new experience tests. Cross-browser Playwright checks test desktop, tablet and mobile-sized viewports; metrics compare the same generated Beta 12/13 guest runtime (not physical device FPS). Never infer Safari/iOS validation from emulation alone.

Local test command: `node --test foundation/rebuild/test_build.cjs foundation/rebuild/test_battle.cjs foundation/rebuild/test_performance.cjs foundation/rebuild/test_guest_beta.cjs foundation/rebuild/test_experience.cjs`.
Browser command: `node foundation/rebuild/test_experience_browser.cjs chromium` (also `firefox`, `webkit`; requires Playwright + corresponding browser). No network calls allowed by the test's page routes or CSP.

Rollback: keep the previous Render deploy and previous git commit; release only a tested commit to the existing preview branch. No DB migration is required.
