# Adaptive soundtrack

Production plays 16 pre-rendered **64 kbps CBR MP3** arrangements through native
HTMLAudioElements routed into the existing Web Audio gain channels. The user
approved this after mono and stereo bitrate comparisons. Browser-managed buffering
replaces on-device music synthesis and whole-track JavaScript AudioBuffers.
The compositions, sources, approved references and offline audition tools remain
available for programmatic musical changes. No external service or production
runtime dependency is required; root and `/dev/` work on static GitHub Pages.

## Actual gameplay mappings

| State | Arrangement | Native BPM |
| --- | --- | --- |
| Title screen, after a permitted audio gesture | Milk Baron's Waltz — 16-bit | 116 |
| Exploration, 50–175 tokens | The Dairy Aristocracy | 132 |
| Exploration, >=176 tokens | The Cream of Society V2 | 140 |
| Exploration, 25–49 tokens | Skimming the Bottom | 112 |
| Exploration, <25 tokens | Udder Desperation V2 | 104 |
| Milk pool artwork on screen continuously for more than 3 seconds, or lifeguard dialogue | Skimmy Dipping | 132 |
| Dance-floor artwork on screen continuously for more than 3 seconds, or scripted invitation dance | Pasteurised Disco | 140 |
| Elias dialogue, initial welcome, approach, departure, fees/tax/other interventions | Outstanding Debts | 100 |
| Baron dialogue and scripted karma audience | His Dairy Majesty | 120 |
| Opening the talking pokie interaction through leaving its session | The House Always Wins | 148 |
| Guard, practice guard, off-duty guard dialogue and guard interventions | The Dairy Guard — Baron's Authority | 120 |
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
- Pool and dance zones use actual rendered artwork visibility, including partial
  visibility, after more than three continuous seconds. Leaving the screen resets
  dwell; dialogue portraits do not accrue new area-entry time. Existing area
  context is retained behind dialogue, and closing a conversation restores the
  currently visible pool/dance theme without a general-exploration detour. Actual
  invitation dances remain immediate scripted overrides.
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

## Playback and transitions

The existing MusicDirector resolves priorities, zones, relationship stages and
financial thresholds. Walking past an NPC or machine does not trigger its music.
Tracks retain native tempos. Prepare the destination before fading the current
track out over two seconds, enter the next composition bar (wrapping 16 to 1),
then fade in over two seconds. Title-to-gameplay starts Elias at zero. Melodies do
not overlap. Gain ramps remain on the audio clock; media playback starts at zero
gain and fades only after its `playing` event, avoiding a volume step after a stall.
After a character conversation closes, its theme remains for two bars at that
arrangement’s native BPM before an ordinary exploration/environment fade can
begin. Current state is re-evaluated at expiry; new character encounters, active
gambling, scripted interventions with another theme, title and game over override
the hold immediately. Reopening dialogue restarts the hold on its next close.
AudioContext time keeps holds and visibility dwell frozen while backgrounded.
Interrupted transitions discard obsolete sources. Game over fades to silence over
three bars. Native MP3 looping and gapless metadata are used, rather than JS loop
restarts; precise decoder behaviour still requires physical Firefox Android listening.

The opening welcome begins immediately with Elias beside Pip; his approach run is skipped.
When this opening dialogue closes, its theme changes immediately without a tail;
his existing departure run does not extend the opening music. The exploration
MP3 is prepared during the welcome so that transition can begin promptly. Other Elias
conversations retain the normal two-bar tail.

New Game keeps the title visible with “Loading, please wait…” while opening
portraits, token artwork and Elias music prepare. Title music fades to silence
before opening preparation. Blocked autoplay never holds startup. Audio is optional.

## Files and offline builds

`assets/music/manifest.json` records channel counts, exact source sample counts,
PCM/file SHA-256 hashes, sizes and encoder version. All 16 files total about 4 MB.
Mono remains mono; stereo remains stereo. They are newly encoded from the retained
JavaScript compositions, not transcoded from lossy approved recordings.

Run from repository root with Node, FFmpeg/libmp3lame and the existing test browser:

```
CHROMIUM_NO_SANDBOX=1 node dev/soundtrack/build-music.mjs
```

The ten PCM compositions render in Node. The six original Web Audio compositions
render in headless OfflineAudioContext using `render-release-browser.mjs` and fixed
percussion seed 42. This fixes one realization of the existing random percussion;
notes, arrangements, synthesis and levels are unchanged. No reference recordings
are overwritten. The build verifies bitrate, channels and exact decoded sample
counts, then writes production assets and checksums. Re-render and commit these
files whenever a composition changes; FFmpeg/browser versions can affect bytes.
The development tools and original reference recordings are excluded from Pages.

## Loading, lifecycle and settings

Only the active/fading media voices and two prepared descriptors are retained.
Consumed descriptors reload from the browser cache before a later transition,
so readiness is checked before fading the old music. No production graph imports
PCM workers, synthesis recipes or the audition library. Media loads share pending
requests; cancelled/failed requests release their elements. Loading times out after
10 seconds and remains retryable. These are compressed downloads, not decoded
whole-track buffers held by the application. Browsers still manage decoder memory.

Master/music/ambience/effects channels and persistent settings are unchanged.
Audio Settings remains on the main menu; ambience/effects sliders remain disabled
placeholders. Autoplay is attempted and retried on user gestures. Hidden tabs pause
both media elements and AudioContext; returning resumes the same positions. Closed
contexts recreate voices. Media playback failures report a retry status without
blocking gameplay. Obsolete nodes, element sources and timers are released.

Versioned script/style URLs and the import map remain cache-safe. Production music
URLs are tied to the staged module revision to avoid stale music after later edits.

## Restart and audio ownership

Restart no longer relies on a session-storage flag or reloads the audio-owning
page. It opens a fresh same-origin game document with a restart URL marker in one
full-viewport frame, sharing the original page’s already-unlocked GameAudio.
This preserves the Restart gesture’s autoplay permission and resumes Elias’s theme
without another settings tap. Subsequent restarts navigate that same game frame;
there is no growing frame stack. All gameplay modules and one-time flags are fresh.
The previous game releases its composed hall/canvas, sprite sources and decoded
portrait cache before replacement, rather than keeping two rendered scenes alive.

A loading message hides the frame until the Elias welcome is ready. Focus is
restored to the dialogue container. Ready/loading messages are restricted to the
expected same-origin frame. Child unloads detach status listeners but do not close
the owner’s audio context. Returning to Menu navigates the owner to a fresh title
page; leaving the owner disposes audio normally. Audio preferences persist as before.

## Verification

`npm run test:all` runs Node, packaged root/dev, warm-cache, legacy browser and
original synthesis/audition checks. Tests cover all 16 production file checksums,
media load errors/cancellation/timeouts, native rate, pause/resume, looping, gain
continuity, cue priorities, thresholds, entry/exit and missing/disabled audio.
Packaged checks verify actual non-silent output and that production does not load
synthesis modules or whole-track music AudioBuffers. Physical-device CPU/memory
measurement and listening remain separate from headless browser checks.
