# Adaptive soundtrack

The game uses the 16 approved procedural arrangements. No recording is streamed
for production music, and no Python, service, new package, vocal or new sound
effect is used by the running game. The original sources and immutable listening
references remain in `dev/soundtrack/recovery/`, excluded from Pages staging.
The Stage 1 audition tool remains at `dev/soundtrack/` when serving the repository.

## Actual gameplay mappings

| State | Arrangement | Native BPM |
| --- | --- | --- |
| Title screen, after a permitted audio gesture | Milk Baron's Waltz — 16-bit | 116 |
| Exploration, 50–175 tokens | The Dairy Aristocracy | 132 |
| Exploration, >=176 tokens | The Cream of Society V2 | 140 |
| Exploration, 25–49 tokens | Skimming the Bottom | 112 |
| Exploration, <25 tokens | Udder Desperation V2 | 104 |
| Inside the milk-pool neighbourhood | Skimmy Dipping | 132 |
| On the actual dance floor or scripted invitation dance | Pasteurised Disco | 140 |
| Elias dialogue, initial welcome, approach, departure, fees/tax/other interventions | Outstanding Debts | 100 |
| Baron dialogue and scripted karma audience | His Dairy Majesty | 120 |
| Successful wager through leaving the talking pokie session | The House Always Wins | 148 |
| Guard, lifeguard, practice guard, off-duty guard dialogue and guard interventions | The Dairy Guard — Baron's Authority | 120 |
| Ordinary waiter, waitress, Pipe, bartender, Skim and pillory-attendant dialogue | At Your Service — Retro V3 | 108 |
| Milk Mystic dialogue | The Divine Dairy — Unsettling | 116 |
| Selected Brie boyfriend, Genevieve single, Penelope seduction/networking branches | Dairy Attraction — Casanova V5 | 132 |
| Lin flirt branches with 0–2 previously completed flirt chats | A Little More Than Milk V2 | 108 |
| Lin flirt branches after >=3 completed flirt chats, and her final friendly greeting | More Than a Milkmaid | 108 |

Decisions where the original mapping did not name an exact branch:

- The existing three-completed-chat milestone determines advanced Lin music. It
  is already used by relationship-related dialogue. Merely meeting her, asking
  her name or completing Brie's referral does not advance that counter. Professional
  milk/service/name interactions keep the staff theme even late in her story.
- General romantic music begins on selecting the relevant question or seduction
  choice; it clears on returning to that character's ordinary menu. No text matching
  is used to detect romance in the soundtrack resolver.
- Active gambling begins after a successful `placeWager`, including a losing spin,
  and lasts until the session closes. Looking at or opening the machine alone is
  insufficient. A failed wager does not enter this state.
- The pool zone uses the same +/-305 x +/-165 neighbourhood already used by
  `visitedMilkPool`. The dance zone uses `onDanceFloor`; actual five-second
  invitation dances are scripted overrides so environmental dwell cannot suppress them.
- Professor, ordinary guests, swimmers, dancer conversations and DJ conversation
  have no additional character theme assigned; they retain the environmental or
  financial baseline unless a higher-priority event actually occurs. The off-duty
  guard is a guard; Skim is staff. Walking past NPCs/cabinets never starts their theme.
- The currently speaking visiting NPC can override the root conversation's actor
  (for example Elias appearing in another conversation). Pip's response does not
  switch music away from the visiting actor between that actor's lines.

Priority is centralized in `music-state.mjs`: non-gameplay state; scripted actor;
character-specific/romantic dialogue; active gambling; ordinary guard/staff
dialogue; environment; current authoritative coin balance. Closing an overlay
re-resolves present game state. It does not restore a remembered obsolete track.

## Timing and pitch

`MusicalTransport` integrates quarter-note beats analytically through linear tempo
ramps. All 15 club arrangements use this one continuous 64-beat musical position.
A transition starts the new arrangement at the corresponding point in its score.
The 72-beat, 3/4 title waltz has its own playback position and a conventional fade.
The opening game state is explicitly Elias, including the welcome dialogue.

The originals render at their approved native tempi without changing their
synthesis recipes. The six Web Audio recipes use an isolated uniform noise
generator, so percussion never consumes the gameplay random stream; their
per-render noise variation remains as documented in the recovery package. An AudioWorklet mixes the resulting loops with windowed
overlap-add and waveform-similarity alignment. Grains retain their original sample
rate/pitch while their positions follow the shared transport. This avoids using
`playbackRate` to change tempo, and avoids crossfading unsynchronized melodies at
different native BPMs. Both voices follow the same tempo ramp during a transition.
Crossfading arrangements gradually changes their instrumentation. Pitch testing
checks a 440 Hz sustained tone at 0.75x, 1x and 1.35x musical speed; native-speed
playback is sample-continuous. Time stretching can impart slight transient texture
during tempo changes; it does not replace instruments or alter the approved score.

`musicTiming` is configurable: environmental fades 2 s; ordinary dialogue .7 s;
dramatic interventions .3 s; title fade 1 s; zone/balance confirmation 1 s; minimum
environmental duration 5 s, measured from actual audible activation. Normal
transitions align to a beat, environmental transitions to a bar, and dramatic
interventions to the next quarter-beat for responsiveness. A higher-priority
state bypasses environmental dwell. Pending transitions are cancelled on newer
requests; ongoing fades change direction from their current levels.

Game over (including victory) fades to silence over **three musical bars** using
integrated musical time, including any tempo ramp already in progress. The title
waltz uses three bars of 3/4. Restart and Return to Menu retain their existing reload
behaviour and persistent preferences.

## Lifecycle, performance and settings

The audio engine is optional. AudioWorklet needs a secure context: HTTPS on
GitHub Pages, or localhost during development. Plain HTTP over a LAN may leave
audio unavailable while the game remains playable. Contexts are created only on a user gesture; title
music cannot bypass browser autoplay policy. New Game works without waiting for
synthesis or audio initialization. Unsupported audio or failed modules/resources
show a message in Audio Settings and leave the game playable. Tap a control to retry
initialization after an interruption. Visibility changes suspend and resume the
same AudioContext: its musical clock does not run ahead while suspended.

Audio Settings are available on the title and in the game. Master mute and master,
music, ambience and effects levels persist in guarded localStorage access. The
settings modal pauses game movement/updates while open and preserves the current
conversation. Music continues for auditioning levels. Channels are separate gain
nodes for master, music, ambience, gameplay effects and interface effects. The
existing security-camera buzz now uses the effects channel. The last three are
extension points; no new ambience or effects were added.

There is one AudioContext and one worklet mixer per page. No per-song JS scheduler
interval or growing oscillator graph is used. Cancelled workers terminate and
obsolete voices are removed after their fade. Only two completed native buffers
are cached, in addition to the active/fading worklet copies. Idle prewarming covers
title/Elias and the default exploration arrangement; all 16 are not rendered at
startup. A stereo loop consumes roughly 9–13 MB of Float32 PCM; synthesis temporarily
uses additional Float64 mixing buffers. Render latency is roughly .6–2.7 s on the
verified Cloud desktop and may be longer on phones. During a cold transition the
current track continues until its replacement is ready and aligned. Waveform-similarity
search is bounded; native-rate grains avoid unnecessary alignment work. No physical
Firefox Android listening/performance claim is made; the implementation uses native
module workers, AudioWorklet and Web Audio supported by modern Firefox Android.

## Verification

`npm run test:all` runs Node, packaged browser, complete legacy browser and the
16-arrangement audition browser checks. The packaged suite now also verifies real
non-silent worklet output, the title-to-Elias switch, mobile settings, persistent
preferences, master mute and the final game-over silence at both root and `/dev/`
Pages paths. Unit tests cover all thresholds, priority/dwell, transport integration,
looping, pitch, interrupted fades, node cleanup, lifecycle, disabled/missing audio,
real Lin progression metadata and active wagering. Source/MP3 checksum tests and
the ten exact Python-to-JavaScript PCM comparisons from Stage 1 are preserved.
