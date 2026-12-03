# Milk Baron's Games Club — recovered soundtrack source

All 16 approved arrangements are included. This package restores the actual previous synthesis logic, not a new interpretation of the music. The five original arrangements use the original Web Audio studio; the guard's original Web Audio variant is in `source/guard.js`. Ten other arrangements use the recovered Python synthesis recipes, including the original parameter changes for the final versions. Paths, shared constants and repeated branches were consolidated to make the scripts portable. No approved reference was changed.

## Verification

- **10/16 regenerated MP3s are byte-for-byte identical** to the approved recordings, verified by SHA-256. They are the ten Python-generated tracks.
- All six Web Audio tracks have the same recovered score, instrument settings, note timing and rendering recipe. Their regenerated files differ at the byte level. The original generator uses `Math.random()` for noise percussion, so the pool, disco, Baron and guard have fresh noise on each render. The main and Elias themes have no random noise and match the decoded waveform extremely closely (relative RMS error ~0.02%). Browser/encoder implementation differences can also change the bytes.
- For disco specifically, two independent fresh renders correlated 0.94407 with one another; the approved recording correlated 0.94402 and 0.94446 with those renders. The approved vs second render below 600 Hz correlated 0.99883. This is consistent with the recovered noise generator rather than a different arrangement. These are objective signal comparisons, not subjective listening tests.
- `manifest.json` records the checksums, comparison scores, BPM, meter, bar count and source mapping for every arrangement. The approved MP3s remain the authoritative listening references.

## Structure

- `approved/`: exact user-approved MP3s; never overwrite.
- `regenerated/`: fresh renders produced by the recovered source.
- `source/`: recovered synthesis recipes (Web Audio HTML/JS and Python).
- `comparison.html`: side-by-side reference and fresh render audition, with native audio controls. Open locally after extracting the ZIP.
- `verify.py`: checksum and decoded waveform verification.
- `SOL_HANDOFF.md`: instructions for integrating/porting the recovered code.

## Reproduce

Install Python dependencies (`python -m pip install -r requirements.txt`), FFmpeg, and Chromium (or `python -m playwright install chromium`). Optionally set `CHROMIUM_PATH` to a Chromium executable. Run `python source/render_all.py`, then `python verify.py`. Run from any directory; paths are relative to the package. The title source `milk_waltz.py` is the earlier score source, not the final renderer; use `waltzretro.py` for the approved version. `mystic.py` retains the original rejected guard's random-number consumption internally solely to reproduce the exact approved Mystic recording; it does not export the rejected track.

Verified environment: Python 3.13, NumPy 2.3.5, SciPy 1.17.0, FFmpeg 7.1.5, Chromium 144.0.7559.96, Playwright 1.57.0. Other versions may produce different encoded bytes. This is a source recovery package, not yet an integrated game audio engine.
