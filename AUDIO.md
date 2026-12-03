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
| Opening the talking pokie interaction through leaving its session | The House Always Wins | 148 |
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
- Gambling music begins when Pip opens the talking pokie interaction, before
  selecting a bet, and lasts until the session closes. Walking past the machine
  does not trigger it. Losing or failing a wager does not change that session cue.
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

## Native-tempo playback and transitions

Each arrangement plays at its approved original tempo through a native
`AudioBufferSourceNode` with the default playback rate of 1 and detune of 0.
`NativeMusicPlayer` uses per-source gain automation for transitions. It performs
no JavaScript sample processing, time stretching or pitch shifting. The previous
worklet, overlapping-grain mixer and variable-tempo transport have been removed.

The user-approved transition rules are:

1. Prepare the destination while the current music continues playing.
2. Fade the current source to silence over 2 seconds.
3. For club-to-club transitions, take the bar the outgoing source reaches at the
   end of that fade and enter the destination at the beginning of the **next**
   bar (wrapping bar 16 to bar 1). Both tracks have 16 bars of 4/4, but each retains its own original BPM.
4. Fade the destination in over 2 seconds. The two melodies do not overlap.
5. **Title to gameplay is the exception:** Elias's Outstanding Debts always starts
   from its beginning, regardless of the title waltz's current position. The 24-bar
   3/4 title composition never supplies a club bar position.

This deliberately preserves approximate musical section, rather than forcing
beat synchronization across different tempi. The outgoing position is calculated
at handoff after synthesis and fade-out, not when the initial request was made.
Repeated requests for the currently playing track never restart it. A newer
request cancels an obsolete destination before it becomes audible and can restore
the current source smoothly without replacing it. Source and gain nodes are
released when their playback ends.

`musicTiming.fadeOut` and `fadeIn` default to 2 seconds each. Environmental zone
and balance confirmation remains 1 second; the minimum environmental duration
remains 5 seconds from actual activation, except for higher-priority events.
The priority mappings and gameplay triggers above are unchanged. Native looping
runs without a recurring sample scheduler. A single cancellable control timeout
finalizes each handoff; actual starts and fades are scheduled on the audio clock.

Game over fades to silence over **three bars of the currently audible track at
its original tempo**. Restart and Return to Menu retain their existing reload
behaviour and persistent preferences.

The inspected rendered loop endpoints had no large discontinuities: fifteen were
zero and the remaining difference was about 0.000165 of full scale. Automated
checks now guard all sixteen arrangements' loop boundaries. No approved waveform,
reference recording or synthesis recipe was rewritten for this change. Starting
at a bar within a waveform uses zero initial gain; interrupted fades begin from
the current envelope value to avoid sudden volume jumps. Native cancel-and-hold
is used where available; the compatibility path reconstructs the interrupted
linear ramp up to its held value instead of deleting that endpoint.

## Lifecycle, performance and settings

Music is entirely browser-native JavaScript/Web Audio. The approved synthesis
still runs in PCM workers or OfflineAudioContext; production does not stream the
reference MP3s. Cold generation can take roughly .6–2.7 seconds on the tested Cloud
desktop and may take longer on phones. Synthesis runs through a single queue: foreground theme requests precede queued
idle prewarming, and cancelled jobs never start a second renderer concurrently.
The current track continues until the next
one is ready. Only two completed buffers are cached, plus the active/fading native
sources. Removing per-sample JavaScript playback also removes its worklet buffer
copies and avoids grain alignment on the realtime audio thread.

Audio Settings are available **only on the main menu**. Master mute and master,
music, ambience and effects levels persist in guarded localStorage access. There
is no in-game Audio Settings button. The music, ambience, gameplay effects and
interface effects channels remain independent; the existing camera buzz uses the
effects channel. No new ambience or effects were added.

The context requests `latencyHint: 'playback'` so browsers can choose a larger
audio buffer than their low-latency interactive default. The hint may be ignored
by a browser/device. Already-running contexts are not resumed again on each input.
Contexts start after a permitted user gesture. Starting New Game does not wait
for music synthesis. Unavailable audio or failed synthesis leaves the game
playable; settings remain usable. A later gesture can resume a previously blocked
context. Hidden tabs suspend the same context and its native source clock; a
handoff timeout is paused while hidden. A closed context can be recreated using
the next club bar. Disposal cancels pending synthesis and releases nodes.
Native playback no longer depends on AudioWorklet support.

## Cache-safe deployment

The previous packaging versioned only CSS, leaving browsers able to combine new
HTML with cached old JavaScript. This could leave Audio Settings without a working
handler or keep the obsolete audio engine running after an update. Pages staging
now versions the entry module and all relative module/worker dependencies with
the deployed Git revision. An import map keeps dynamically constructed imports
on the same singleton instances. Workers are rewritten independently because they
do not inherit the document's import map. Asset paths and authored source files
are unchanged by staging. Root and `/dev/` use their own revision and relative paths.

## Verification

`npm run test:all` runs Node, packaged browser, complete legacy browser and the
16-arrangement audition browser checks. Packaged checks verify real native music
output, original playback rate, sequential fades, title-to-Elias starting at zero,
menu-only settings, persistent mute/volume and final game-over silence at both
root and `/dev/` paths. The cache regression warms an old deployment under year-long
immutable JS caching, then verifies new settings, engine, dynamic modules and
worker dependencies execute while the stale unversioned module remains cached.

Node coverage includes every club-to-club bar conversion, title reset, interrupted
fades, native looping and cleanup, lifecycle, missing resources, closed contexts,
priority/dwell, all token thresholds, Lin's existing three stages and active wagers.
The obsolete time-stretch tests have been replaced with native playback assertions.
Approved reference/source checksum tests and the exact Python-port comparisons
remain intact. Physical Firefox Android listening/performance testing remains
outstanding; desktop Chromium and mobile viewport tests do not substitute for it.

Remaining physical-device crackle cannot be conclusively diagnosed by offline
rendering. These safeguards reduce render contention, device-buffer underrun risk
and abrupt gain changes without filtering or changing approved music.

Title entry attempts autoplay immediately and retries on any ordinary tap or keypress if browser policy blocks it. Music Settings is not required to start music. Ambience and sound-effect sliders are disabled placeholders for now; master and music controls remain active. The title and game heading show the PR version plus DEV for development builds; commit hashes remain in cache-busting URLs only.

Playback and prewarming share one pending generation per arrangement. Speculative prewarming is skipped while a native source is active or scheduled; demanded theme changes still generate while the current theme continues. This removes duplicate title rendering and title-time Elias prewarming without changing the waveform. Portrait decoding retains at most 32 entries / approximately 32 MiB (plus in-flight requests and the displayed asset); nearby preloads cover three expressions and their registered variants. Dynamic dialogue factories may declare `preloadPortraits` mood hints on the containing beat or response without being executed. The token-counter artwork is preloaded and decoded from the title screen.

New Game keeps the title visible with “Loading, please wait…” while opening Elias portraits and the token artwork decode. Where audio is running, the title fades to silence over 250 ms before Elias synthesis starts, avoiding synthesis over audible title playback. Blocked autoplay and failed audio/image loads do not prevent entry; the usual user-gesture retry remains available.
