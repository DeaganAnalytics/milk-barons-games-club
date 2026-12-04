import {execFileSync} from 'node:child_process';
import {pathToFileURL} from 'node:url';

// Releases before this commit retain the v2 baseline. The first subsequent
// develop-to-main merge introduces v2; subsequent releases are v2.1, v2.2, …
export const PRODUCTION_BASELINE = '3a1a23e828f1c059dc9f6cf46fcd09c9ec52fa03';

export function versionFromHistory(history) {
  const releases = history.split('\n').filter(line =>
    /Merge pull request #\d+ from [^/\s]+\/develop$/.test(line) ||
    /Merge branch ['"]develop['"](?: into main)?$/.test(line)).length;
  return releases <= 1 ? 'v2' : `v2.${releases - 1}`;
}

export function productionVersion(revision) {
  const git = args => execFileSync('git', args, {encoding: 'utf8'});
  // A fallback to an older published revision must not inherit a newer version.
  try { git(['merge-base', '--is-ancestor', PRODUCTION_BASELINE, revision]); }
  catch { return 'v2'; }
  return versionFromHistory(git(['log', '--first-parent', '--merges', '--format=%s', `${PRODUCTION_BASELINE}..${revision}`]));
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  console.log(productionVersion(process.argv[2]));
}
