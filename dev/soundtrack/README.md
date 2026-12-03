# Stage 1 soundtrack listening review

This separate audition interface preserves the Stage 1 listening-review workflow.
Production now plays 64 kbps MP3s rendered offline from these compositions; see
[adaptive audio documentation](../../AUDIO.md). No dialogue wording, artwork,
relationship rules or fees were changed for the integration.

## Audition

From the repository root, run `python3 -m http.server 3000` and visit
`http://localhost:3000/dev/soundtrack/` on that computer. Node or any static HTTP
server also works. Do not open index.html as a file: module workers require HTTP.
No Python is used by the browser. Production Pages staging excludes `dev/`, so
approved MP3s and development tools do not enter the published game bundle.

Select any of the 16 arrangements, then Play. Pause retains position; Stop resets
it. Loop and volume apply to synthesis and the reference player. The display shows
tempo, bar and beat. Play the approved reference to compare; it pauses synthesis.
Manual switching preserves fractional club composition position after rendering
its destination; waltz switches restart. This is an audition aid, **not** the
game native-tempo fade engine. State simulation selects the
approved mapping; it does not yet resolve gameplay priorities or inspect flags.

The browser starts audio only following a user action. Hidden tabs pause; select
Play after returning. Worker failures, missing recordings and unavailable audio
show a status message. Selection changes cancel obsolete PCM workers; request
serials prevent outdated renders from starting playback. Web Audio offline
renders cannot be cancelled by the platform; abandoned results are discarded.
Only two completed buffers are cached. No repeating audio scheduling timer is used.

## Source and fidelity

- `recovery/approved/`: the 16 immutable supplied MP3s, verified by Node SHA-256 tests.
- `recovery/source/`: all original Python and Web Audio recipes, unmodified.
- `recovery/manifest.json`: original metadata/checksums and recovery comparisons.
- `src/audio/manifest.mjs`: the same metadata, directly usable by JavaScript.
- `src/audio/original-webaudio.mjs`: six original Web Audio arrangements extracted
  without changing tone, drum, noise, gain, filter or arrangement recipes. The
  original reference rendering context (mono, 32000 Hz, master .65) is preserved.
- `src/audio/pcm.mjs`: ten direct ports at 44100 Hz. Retains Float64 accumulation,
  ties-to-even rounding, circular mixing, panning, envelopes, exact harmonic
  series, Butterworth second-order sections, echo, normalization and quantisation.
- `src/audio/random.mjs`, `ziggurat.mjs`: PCG64 and Ziggurat normal generation
  compatible with NumPy 2.3.5. Includes seed 12/42 states and Mystic's state after
  the preceding rejected guard's random consumption. NumPy BSD license included.
- `src/audio/pcm-worker.mjs`: synthesis off the browser UI thread.
- `src/audio/library.mjs`: common rendering API and audition playback lifecycle.

**All ten ports match their recovered Python renderer's pre-encoder PCM sample
for sample in the verified environment**, including random percussion. See
`port-verification-results.json`. This does not imply byte-identical MP3 encoding
or listening approval. Cross-platform libm differences may affect last bits.

`comparison-results.json` compares synthesized PCM against decoded approved MP3s.
It deliberately includes encoding effects (gain, quantisation, lossy compression),
so its RMS errors are not a measure of arrangement changes. Correlations exceed
0.9995 for all ten Python ports. The six original Web Audio tracks remain subject
to browser differences and their original `Math.random()` noise: in this run
Disco correlation is approximately 0.944, comparable to the supplied recovery
report. No replacement music, generic instrument substitution or recorded-audio
fallback is used. The user approved proceeding with gameplay integration; no subjective listening
verification or physical Firefox Android testing is claimed.

## Verification commands

```
npm test
CHROMIUM_NO_SANDBOX=1 npm run test:pages
CHROMIUM_NO_SANDBOX=1 npm run test:browser
CHROMIUM_NO_SANDBOX=1 npm run test:soundtrack
node dev/soundtrack/render-ports.mjs
python3 dev/soundtrack/verify-ports.py
python3 dev/soundtrack/compare.py
```

The oracle comparison needs development-only NumPy/SciPy and executes the original
Python recipes with captured PCM output instead of FFmpeg. It never rewrites
approved recordings. MP3 comparisons additionally require FFmpeg. To export the
six Web Audio renders too, set `SOUNDTRACK_PCM_OUTPUT=/tmp/milk-soundtrack-ports`
when running the soundtrack browser script, then run compare.py.

`generate-support.py` reproduces the score and SciPy coefficients. Its optional
argument is NumPy v2.3.5's `numpy/random/src/distributions/ziggurat_constants.h`;
this regenerates the checked-in JS tables. No network is used at runtime.

Browser tests render all 16 tracks, check finite/non-silent output and loop lengths,
and exercise playback, pause, stop, manual switching, missing audio support, mobile
layout and reference URLs under root and `/dev/` hosting. Node tests cover checksums,
metadata, PCM output, rounding, filter state, random sequences, cancellation,
worker errors, playback lifecycle and composition-position conversion.

## Performance and next-stage decisions

On this Cloud desktop: Node ports render in roughly 0.6–2.5 seconds per full loop;
Chromium original recipes render in roughly 1–2 seconds. Mobile hardware may be
slower. A stereo 44100 Hz loop needs about 9–13 MB of decoded PCM; Float64 synthesis
and temporary instrument buffers add transient memory. Two decoded loops are
cached; all sixteen are never retained by the audition UI. Production scheduling, prewarming, transitions and memory strategy are documented in AUDIO.md. Simply changing
AudioBuffer playbackRate would change pitch and is **not** an acceptable tempo engine.

Approved BPMs, meters, bar counts and triggers agree with the supplied manifest.
The future financial thresholds are <25, 25–49, 50–175, and >=176; they affect
exploration only. All fifteen club arrangements share 16 bars of 4/4; title music
uses a separate 24-bar 3/4 composition. Exact Lin branch boundaries, gambling-active definitions and scripted-event
priority mappings used by the game are documented in AUDIO.md.
Game over is approved to fade to silence over a configurable few musical bars.

## Production MP3 build

Run `CHROMIUM_NO_SANDBOX=1 node dev/soundtrack/build-music.mjs` from the repository root. Requires the existing Node/browser development tools and FFmpeg with libmp3lame. This renders all 16 JavaScript compositions, verifies MP3 channels/bitrate/decoded length, and writes `assets/music/` with checksums. The six Web Audio tracks use fixed random percussion seed 42. Retain and edit the JavaScript sources, then regenerate assets; the game never synthesizes these tracks on the player’s device.

