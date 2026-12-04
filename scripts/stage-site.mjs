import {cpSync, mkdirSync, readFileSync, readdirSync, writeFileSync} from 'node:fs';
import {join, relative} from 'node:path';
import {pathToFileURL} from 'node:url';

function moduleFiles(directory) {
  return readdirSync(directory, {withFileTypes: true}).flatMap(entry => {
    const path = join(directory, entry.name);
    return entry.isDirectory() ? moduleFiles(path) : /\.(mjs|js)$/.test(entry.name) ? [path] : [];
  });
}

export function stageSite(source, destination, environment, revision, productionVersion) {
  if (!['production', 'development'].includes(environment) || !/^[a-f0-9]{7,40}$/.test(revision ?? '')) {
    throw new Error('Expected a production or development environment and a Git commit identifier');
  }
  mkdirSync(destination, {recursive: true});
  for (const file of ['index.html', 'style.css', 'src', 'assets', '.nojekyll']) {
    cpSync(join(source, file), join(destination, file), {recursive: true});
  }
  // Version the whole module graph, including worker entry URLs and their imports.
  // Changing only the HTML's entry script leaves its cached dependencies stale.
  const imports = {};
  for (const module of moduleFiles(join(source, 'src'))) {
    const name = relative(source, module).split('\\').join('/');
    imports['./' + name] = './' + name + '?v=' + revision;
    const code = readFileSync(module, 'utf8').replace(
      /(["'])(\.{1,2}\/[^"'\s?#]+\.(?:mjs|js))(?:\?[^"'#]*)?(#[^"']*)?\1/g,
      (_, quote, path, fragment = '') => `${quote}${path}?v=${revision}${fragment}${quote}`);
    writeFileSync(join(destination, name), code);
  }
  const file = join(destination, 'index.html');
  let html = readFileSync(file, 'utf8');
  if (environment === 'production' && productionVersion) {
    if (!/^v2(?:\.\d+)?$/.test(productionVersion)) throw new Error('Invalid production version');
    html = html.replace(/(<title>[^<]*?— )v\d+(?:\.\d+)?/, '$1' + productionVersion)
      .replace(/(class="[^"]*\bgame-version\b[^"]*">)v\d+(?:\.\d+)?/g, '$1' + productionVersion);
  }
  if (!html.includes('</h1>')) throw new Error('Cannot find the game title');
  // Aliases keep dynamically constructed imports and diagnostic imports on the
  // same singleton modules as the versioned entry graph. Worker imports above
  // are rewritten separately because import maps do not apply inside workers.
  const map = `<script type="importmap">${JSON.stringify({imports})}</script>\n`;
  writeFileSync(file, html
    .replace(/(class="[^"]*\bgame-version\b[^"]*">)(v\d+)/g, (_, prefix, version) => prefix + version + (environment === 'development' ? ' DEV' : ''))
    .replace(/href=(["'])\.\/style\.css(?:\?[^"']*)?\1/, `href="./style.css?v=${revision}"`)
    .replace(/src=(["'])(\.\/src\/[^"'?]+\.(?:mjs|js))(?:\?[^"']*)?\1/g, (_, quote, path) => `src=${quote}${path}?v=${revision}${quote}`)
    .replace(/<script\b/, map + '<script'));
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  stageSite(...process.argv.slice(2));
}
