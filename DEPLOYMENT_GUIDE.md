# Deployment Guide

Production is served at https://deagananalytics.github.io/milk-barons-games-club/ from `main`. Development is served at `/dev/` from `develop`. Promote tested changes through a `develop` to `main` PR with explicit owner approval.

Publishing is implemented in `.github/workflows/pages.yml`, `scripts/pages-revisions.sh` and `scripts/stage-site.mjs`. The workflow runs on pushes to either branch or a manual dispatch on those branches when `PAGES_RELEASES_ENABLED` is `true`.

The Pages workflow runs the complete Node suite for each candidate independently, stages the game using a runtime-file allowlist, and publishes one artifact. A failed candidate keeps that environment’s last published revision. The other can still advance. The workflow checks both branch heads every run and uses one deployment concurrency group. The packaged HTML displays the game version, with DEV only in development. The game has no saved playthrough progress or service worker; audio preferences persist in the browser. Any future persistence must namespace development keys and continue reading existing production keys.

### Cutover

1. In [Settings → Pages](https://github.com/DeaganAnalytics/milk-barons-games-club/settings/pages), record the current source and last successful production commit. Keep the release variable disabled until the setup is ready.
2. In **Settings → Environments → github-pages**, allow the `main` and `develop` branches. If deployment reviewers are required, approve the Pages deployment when prompted. Confirm Actions can write the two deployment tag refs.
3. Set the Pages source to **GitHub Actions**. In **Settings → Secrets and variables → Actions → Variables**, set `PAGES_RELEASES_ENABLED` to `true`. From **Actions → Publish game to Pages**, run the workflow on `main`.
4. Check that Actions completed the deploy and pin steps. Open both URLs and confirm the game starts. Confirm the production and development version labels match their selected revisions and only development shows DEV. From a machine that can reach Pages, run `GAME_URL=https://deagananalytics.github.io/milk-barons-games-club/ npm run test:pages` to repeat the browser smoke checks against the public site.
5. After the next approved change to `develop`, verify that its published commit advances and the production commit remains the same. Compare both served headings and the deployment pins.

### Rollback and recovery

For a gameplay release rollback, open a revert PR against `main` and have the owner approve the merge. The next successful Pages run restores production from the revert and preserves the selected development revision. Verify both URLs and the new pins.

For an infrastructure rollback, first disable `PAGES_RELEASES_ENABLED` and let any in-progress deploy finish. Restore the previously recorded Pages source in **Settings → Pages**. If that source is **Deploy from a branch**, select its recorded branch and directory. Verify production at the root URL. Branch-based publishing can remove the separate `/dev/` site until the Actions workflow is re-enabled.

The two Git tags point to the most recently successful Pages deployment and are updated together after deploy succeeds. Git keeps these source snapshots independently of artifact retention. If a pin is lost or a Pages deploy succeeds but tag writing fails, recover the exact successful revisions from the workflow log or the deployed page titles, then restore the affected refs before running again. For initial cutover, test both heads first. If no pin exists and that environment fails testing, deployment stops to preserve any existing site. Once both pins exist, either environment can independently fall back. Workflow checkout should remain full-depth so the pinned commits can be archived.

## Version numbering

Development retains the PR version authored in `index.html`. Production packaging overrides all three version labels with v2 for the first release after the v135 baseline, then v2.1, v2.2 and so on. `scripts/production-version.mjs` counts develop-to-main merge commits on the selected production revision's first-parent history. Rebuilding or publishing develop does not increment it; a fallback uses the selected older revision's version.

Release PRs must use a standard merge commit with the default GitHub title naming the `develop` branch (or `Merge branch 'develop' into main`). Squash or rebase merges and renamed release merge titles are not counted. The baseline and numbering remain fixed until the owner requests a change.
