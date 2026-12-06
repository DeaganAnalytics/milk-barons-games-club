# Development Guide

Consult the relevant sections when implementation guidance is needed. Follow existing patterns and the development and testing requirements in `AGENTS.md`.

## Find the code

| Task | Start here |
| --- | --- |
| Game wiring and effects | `src/main.mjs` creates playthrough state, routes dialogue actions, updates NPCs and renders each frame. |
| Conversation controls | `src/dialogue.mjs` opens dialogues, filters available replies, resolves portraits and restores the game UI. |
| Movement and interactions | `src/input.mjs` normalises keyboard and touch input. `src/player.mjs` moves Pip. `src/room.mjs` defines candidate interactions, paths and collision rules. |
| NPC behaviour | `src/staff.mjs`, `src/milk-service.mjs`, `src/guards.mjs`, `src/baron.mjs` and `src/milo.mjs` manage state and movement. Drawing belongs in `src/render.mjs` and dedicated sprite modules. |
| Player state | `src/coins.mjs`, `src/health.mjs`, `src/karma.mjs` and `src/tally.mjs` implement accounting and caps. Restart reloads the page. There is currently no save or service-worker implementation. |
| Longer dialogue and scoring | `src/professor-interview.mjs` builds the interview. `src/curdist-assessment.mjs` tracks its independent narrative scores. |

## Dialogue

Consult `creative/DIALOGUE_GUIDE.md` and `creative/LANGUAGE_CONVENTIONS.md` for creative and presentation requirements.

Locate the character's dialogue module and matching entry point in `createDialogue`.

A dialogue node can have `text`, `mood`, `replies`, `speaker` and `character`. A reply has a `label` and a `next` node, callback or `null` to close.

Keep playthrough progress within the existing conversation factory or game state. Use unique once keys where the central reply filter is used. Consider whether a choice is consumed on selection or completion. See `src/lifeguard-dialogue.mjs` and `src/dj-dialogue.mjs` for examples.

Use existing action and state APIs for rewards and effects. `enterAction` runs when a node is shown. Closing can dispatch a node action or explicit `exitAction`. Verify payment timing and replay prevention. Never duplicate a reward across callbacks.

For visiting NPCs, set `character` to the portrait registry ID and `mood` to the expression. Set `speaker` when a particular caption is required.

Use `direction` or `speaker: 'Narrator'` for narration. Keep speaker prefixes out of `text`.

Author new Pip dialogue as response choices rather than `speaker: 'Pip'` beats.

Browser-test affected conversations when changing dialogue controls, attribution or scripted effects.

Pip recognises guards as cows only at Avg or High Keen Senses. Gate new cow-recognition questions, challenges and follow-ups accordingly, preserving any existing discovery and conversation conditions. At Low Keen Senses, Pip may notice something unusual but cannot identify the guards as cows. Other characters' bovine jokes, mooing and accidental admissions remain available. Low Keen Senses observations must not increment cow-questioning counters or associated fines. Check complete branches, including scripted events and contextual follow-ups, rather than only menu labels.

## Portraits

Find registered character and mood identifiers in `src/dialogue.mjs` and the relevant dialogue module.

The first configured mood is the default. Unsupported moods can fall back, and repeated expressions can rotate. State such as trays, injuries or lipstick can select alternative artwork.

Distinguish the requested mood from the rendered asset. Follow existing asset conventions and maintain creative annotations where relevant.

Validate affected identifiers and rendering. Test representative state and screen-size variants when changing portrait resolution or presentation behaviour.

Creative exports are generated only on request.

## NPCs, movement and gameplay

Reuse existing NPC state and update loops. Keep ambient speech separate from portrait dialogue.

Where affected, check spawn spacing, collisions, pathing, dialogue pause/resume and transitions back to normal duties.

Prefer deterministic tests using supplied random inputs and simulated time.

For money, karma and health changes, verify boundaries and one-time rewards through normal entry points.

## Testing reference

Use checks relevant to the change:

| Command | Purpose |
| --- | --- |
| `npm test` | Complete Node test suite |
| `node --test --test-isolation=none --test-name-pattern='lifeguard\|Mystic' tests/game.test.mjs` | Example focused gameplay tests |
| `node --test --test-isolation=none tests/curdist-interview.test.mjs` | Professor interview tests |
| `npm run test:pages` | Packaged startup and input |
| `npm run test:browser` | Broader browser and gameplay validation |
| `npm run test:soundtrack` | Soundtrack browser tests |

Use browser tests and manual route checks when changes warrant them, particularly for movement, scene timing, map geometry and input behaviour.

Investigate unexplained test failures. Record the failing command and expected behaviour before proposing changes to assertions.

## Browser infrastructure

The GitHub Actions browser and creative export jobs use the same pinned Chrome for Testing headless shell on Ubuntu 24.04.

When changing Chromium versions, update the shared setup step in `.github/workflows/tests.yml` and verify both jobs on the PR.

For a local browser override, set `CHROMIUM` to the executable path.

For startup failures, check the reported executable, debugger endpoint and browser logs before investigating gameplay assertions.

All future explicit tipping actions must set the per-playthrough `hasTippedAnyone` flag to true upon successful payment, using `payExplicitTip`. Do not alter existing tipping counters. Compensation, gifts, bribes, fees and ordinary purchases do not count.
