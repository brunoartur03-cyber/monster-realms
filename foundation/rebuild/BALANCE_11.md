# Balance Engine 11 — baseline, candidate and holdout

## Method

This is a reproducible **free-solo** laboratory, not player telemetry. The script
`balance_sim.cjs` executes the actual generated game engine in an isolated Chromium
page with mocked/blocked external network access. The test route removes artificial
animation waits, suppresses rendering/audio and writes no account/profile data.
Neither this test route nor its switches are shipped to players.

Each battery uses 440 symmetric duels (all 55 pairs of 11 guardians, both seating
orders, four seeds, alternating coin-result starter; original 4/5 opening-card
counts are retained and balanced by swapping sides) and 330 live-AI duels
(110 per difficulty, five rival offsets per guardian, two seeds). The symmetric
duels use the same independently scripted legal policy and the original default
deck on both sides. The live-AI duels use that policy against the real game's
AI and its existing curated deck. Both use actual summon, cast, attack, guardian
ability, death cleanup, turn and settlement functions. The second battery uses
different seeds (offset 700000), not the tuning seeds.

The initial measurements below were obtained locally from the extracted real engine
rules in a Node VM with presentation/storage stubbed. The CI repeats the same
baseline and candidate on the complete generated HTML in Chromium, including a
separate holdout. The browser suite continues to exercise full UI and persistence
in Chromium and WebKit. No production backend or main branch is changed.

## Guardian win rates (80 matches per guardian per profile/battery)

| Guardian | Initial baseline | Initial candidate | Holdout baseline | Holdout candidate |
|---|---:|---:|---:|---:|
| Dorvan Pedravigia | 92.5% | 71.3% | 95.0% | 61.3% |
| Ryka Trovane | 76.3% | 66.3% | 76.3% | 72.5% |
| Yuno Maré | 66.3% | 65.0% | 61.3% | 65.0% |
| Kael Noxar | 58.8% | 58.8% | 56.3% | 53.8% |
| Pyrra Ashveil | 53.8% | 51.3% | 55.0% | 56.3% |
| Ignia Brasa | 47.5% | 43.8% | 48.8% | 47.5% |
| Lorin Casulo | 46.3% | 45.0% | 41.3% | 40.0% |
| Nyssa Vênia | 38.8% | 35.0% | 37.5% | 41.3% |
| Luminar | 37.5% | 38.8% | 48.8% | 53.8% |
| Morgus | 16.3% | 36.3% | 10.0% | 25.0% |
| Korin | 16.3% | 38.8% | 20.0% | 33.8% |

Win-rate spread between strongest and weakest narrowed from 76.2 to 36.3 percentage
points in the initial battery and from 85.0 to 47.5 points in the holdout. These
are controlled scenario results, not population estimates. Dorvan/Ryka remain
strong and Morgus/Korin remain weaker; the candidate is an improvement, not a
claim of perfect balance.

## Real AI wins against the same scripted challenger (110 per difficulty)

| Difficulty | Initial baseline | Initial candidate | Holdout baseline | Holdout candidate |
|---|---:|---:|---:|---:|
| Apprentice | 24.5% | 21.8% | 20.0% | 18.2% |
| Normal | 30.0% | 37.3% | 23.6% | 33.6% |
| Veteran | 31.8% | 41.8% | 29.1% | 45.5% |

Normal and Veteran now use the existing guardian active skill with the real
two-use cap. Veteran prioritizes effective monster stats, useful AoE attacks
and legal healing/defense targets, skipping redundant freeze/defense. Normal
and Veteran choose the maximum score in a single pass instead of allocating and
sorting the options. Apprentice retains its existing randomized choices.

## Card-level signals: baseline symmetric sample

A card's win rate when played is compared with the win rate of sides whose
starting deck included that card. This is an exploratory association, not a
causal card-strength estimate. Its availability, guardian and matchup are
confounded; a losing player may draw or play different cards.

| Card | Matches played | Win-rate association (pp) |
|---|---:|---:|
| Celestor, Fênix Dourada | 54 | +12.5 |
| Véu de Nulhem | 178 | +8.7 |
| Bênção da Aurora | 46 | +8.2 |
| Ignarax, Dragão Ancestral | 46 | +7.1 |
| Libélula Veloz | 49 | -23.8 |
| Formiga Soldado | 56 | -17.7 |
| Golfinho Ágil | 56 | -12.7 |
| Besouro Escudo | 59 | -12.4 |

These signals alone are insufficient to buff/nerf those cards. We retained
their statistics rather than treating correlation as causation. Celestor's
revival and other cards' return-to-hand effects did, however, expose a rule integrity issue:
the returned monster could also enter the graveyard. The free-solo correction
retains only one copy, honors the eight-card hand cap and still processes death
triggers. This has direct targeted unit regression coverage.

## Experimental free-solo changes

- The data-driven profile adjusts attack, guard or HP of 22 cards across the
  Rock, Lightning, Ice, Light and Poison families. Original definitions,
  collection/deck UI, other modes, costs, card ownership and reward percentages
  are unchanged. In-duel hand, summon picker and tooltip use effective stats.
- Dorvan's Carapaça triggers once per turn, targeting a living enemy (instead of
  every allied death).
- Morgus: +2 guard at turn start, +1 attack and guard on summon.
- Korin: freeze chooses the strongest not-yet-frozen enemy rather than wasting
  multiple freezes on the same target.
- The coin-toss screen and in-duel guardian tooltip explain these changes. No new saved fields.
- Both AI difficulty benchmarks and guardian spread are tested against the
  baseline; the 51 prior tests plus six focused unit regressions and two browser
  suites verify gameplay boundaries. The battery asserts legal cards, field/hand
  limits, real terminal outcome and single settlement with correct coins.

## Reproduce

From the repository root, with Playwright Chromium installed:

```sh
node foundation/rebuild/balance_sim.cjs
MR_BALANCE_SEED_OFFSET=700000 node foundation/rebuild/balance_sim.cjs
MR_BALANCE_OUT=/tmp/mr-balance.json node foundation/rebuild/balance_sim.cjs
```

Each command compares 770 baseline with 770 candidate duels (1,540 executions).
The regular and independent-seed commands yield 3,080 executions. The optional
JSON output contains the full rows, card samples and both summaries.

The timings in the JSON relate to the engine only, with visuals and animation
delays suppressed; they are **not FPS/device-performance data**. Human match
testing, physical-device frame profiling, custom decks, ranked/online balance
and more varied player strategies remain necessary before broader publication.
