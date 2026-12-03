import assert from 'node:assert/strict';
import {cpSync,mkdirSync,mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs';
import {join,basename} from 'node:path';
import {setTimeout as delay} from 'node:timers/promises';
import {stageSite} from '../scripts/stage-site.mjs';
import {connectChrome} from '../scripts/chrome-session.mjs';
const browser=await connectChrome(process.env.CHROME_DEBUG_URL),{send,evaluate}=browser;
const temp=mkdtempSync(join(process.env.BROWSER_TEST_ROOT,'cache-upgrade-'));
async function wait(expression){for(let i=0;i<150;i++){if(await evaluate(expression))return;await delay(50);}assert.fail('Cache upgrade failed: '+expression);}
function fixture(source,version){
 mkdirSync(join(source,'src'),{recursive:true});mkdirSync(join(source,'assets'),{recursive:true});
 writeFileSync(join(source,'style.css'),'');writeFileSync(join(source,'.nojekyll'),'');
 writeFileSync(join(source,'index.html'),`<h1>${version}</h1><button id="audio">Audio Settings</button><p id="status"></p><script type="module" src="./src/entry.mjs"></script>`);
 writeFileSync(join(source,'src/entry.mjs'),"import './settings.mjs'; import('./main.mjs');");
 writeFileSync(join(source,'src/engine.mjs'),`export const version=${JSON.stringify(version)};`);
 writeFileSync(join(source,'src/settings.mjs'),"import {version} from './engine.mjs';document.getElementById('audio').onclick=()=>document.getElementById('status').textContent=version;");
 writeFileSync(join(source,'src/main.mjs'),"const worker=new Worker(new URL('./worker.mjs',import.meta.url),{type:'module'});worker.onmessage=({data})=>{document.body.dataset.worker=data;worker.terminate();};");
 writeFileSync(join(source,'src/worker.mjs'),"import {version} from './engine.mjs';self.postMessage(version);");
}
try{
 await send('Page.enable');await send('Runtime.enable');await send('Network.enable');await send('Network.setCacheDisabled',{cacheDisabled:false});
 for(const path of ['site','site/dev']){
  const source=join(temp,'source'),destination=join(temp,path);fixture(source,'old');mkdirSync(destination,{recursive:true});
  // The old deployed page had no revision on its entry or any dependencies.
  cpSync(source,destination,{recursive:true});const url=new URL(`${basename(temp)}/${path}/`,process.env.GAME_URL);
  await send('Page.navigate',{url:url.href});await wait("document.body?.dataset.worker==='old'");
  await evaluate("document.getElementById('audio').click()");assert.equal(await evaluate("document.getElementById('status').textContent"),'old');
  fixture(source,'new');stageSite(source,destination,'development','abcdef123456');
  await send('Page.reload');await wait("document.body?.dataset.worker==='new'");
  await evaluate("document.getElementById('audio').click()");assert.equal(await evaluate("document.getElementById('status').textContent"),'new','Settings must execute the new engine with a warmed JS cache');
  assert.ok((await evaluate("(async()=>await (await fetch('./src/engine.mjs')).text())()")).includes('"old"'),'The stale unversioned engine must still be cached for this regression to be meaningful');
  assert.ok(readFileSync(join(destination,'src/engine.mjs'),'utf8').includes('"new"'));
  console.log('Passed warm-cache upgrade for entry, settings, engine, dynamic imports and worker dependencies at '+url.pathname);
 }
}finally{browser.close();rmSync(temp,{recursive:true,force:true});}
