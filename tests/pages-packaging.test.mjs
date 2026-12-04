import assert from 'node:assert/strict';
import {mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import test from 'node:test';

import {stageSite} from '../scripts/stage-site.mjs';

test('Pages packaging keeps production and /dev independent and excludes authoring and test files', t => {
  const dir = mkdtempSync(join(tmpdir(), 'milk-pages-'));
  t.after(() => rmSync(dir, {recursive: true, force: true}));
  const out = join(dir, 'site');
  const source = join(dir, 'source');
  for (const folder of ['src', 'assets', 'creative', 'tests']) mkdirSync(join(source, folder), {recursive: true});
  for (const file of ['style.css', '.nojekyll', 'AGENTS.md']) writeFileSync(join(source, file), '');
  const html = title => `<link rel="stylesheet" href="./style.css"><h1>${title} <span class="game-version">v127</span></h1><p class="title-version game-version">v127</p><script src="./src/main.mjs"></script>`;
  writeFileSync(join(source, 'index.html'), html('Production'));
  stageSite(source, out, 'production', '123456789abc');
  writeFileSync(join(source, 'index.html'), html('Development'));
  stageSite(source, join(out, 'dev'), 'development', 'abcdef123456');
  assert.deepEqual(readdirSync(out).sort(), ['.nojekyll', 'assets', 'dev', 'index.html', 'src', 'style.css']);
  const production = readFileSync(join(out, 'index.html'), 'utf8');
  const development = readFileSync(join(out, 'dev', 'index.html'), 'utf8');
  assert.match(production, /Production.*v127<\/span>/);
  assert.doesNotMatch(production, /BUILD|v127 DEV/);
  assert.doesNotMatch(development, /BUILD/);
  assert.equal((development.match(/v127 DEV/g) ?? []).length, 2);
  assert.match(production, /href="\.\/style\.css\?v=123456789abc"/);
  assert.match(development, /href="\.\/style\.css\?v=abcdef123456"/);
  assert.match(production, /src="\.\/src\/main\.mjs\?v=123456789abc"/);
  assert.match(development, /src="\.\/src\/main\.mjs\?v=abcdef123456"/);
});

test('deployments version static/dynamic modules and worker graphs without changing source or asset URLs', t => {
  const dir = mkdtempSync(join(tmpdir(), 'milk-module-cache-'));
  t.after(() => rmSync(dir, {recursive: true, force: true}));
  const source = join(dir, 'source'), out = join(dir, 'site');
  for (const folder of ['src/audio', 'assets']) mkdirSync(join(source, folder), {recursive: true});
  for (const name of ['style.css', '.nojekyll']) writeFileSync(join(source, name), '');
  writeFileSync(join(source, 'index.html'), '<h1>Club</h1><script type="module" src="./src/main.mjs"></script>');
  const code = `import './audio/engine.mjs'; const next=()=>import('./later.mjs');
    const worker=new Worker(new URL('./audio/worker.mjs',import.meta.url));
    const image=new URL('../assets/milk.webp',import.meta.url);`;
  writeFileSync(join(source, 'src/main.mjs'), code);
  writeFileSync(join(source, 'src/later.mjs'), 'export const later=true;');
  writeFileSync(join(source, 'src/audio/engine.mjs'), "export {later} from '../later.mjs';");
  writeFileSync(join(source, 'src/audio/worker.mjs'), "import '../later.mjs';");
  stageSite(source, out, 'development', 'abcdef123456');
  const built = readFileSync(join(out, 'src/main.mjs'), 'utf8');
  for (const path of ['./audio/engine.mjs', './later.mjs', './audio/worker.mjs']) assert.ok(built.includes(path + '?v=abcdef123456'));
  assert.ok(built.includes('../assets/milk.webp'));assert.equal(readFileSync(join(source, 'src/main.mjs'), 'utf8'), code);
  assert.match(readFileSync(join(out, 'src/audio/worker.mjs'), 'utf8'), /later\.mjs\?v=abcdef123456/);
  const html = readFileSync(join(out, 'index.html'), 'utf8');
  const map = JSON.parse(html.match(/<script type="importmap">(.*?)<\/script>/)[1]);
  assert.equal(map.imports['./src/audio/engine.mjs'], './src/audio/engine.mjs?v=abcdef123456');
  assert.ok(html.indexOf('type="importmap"') < html.indexOf('type="module"'));
});
