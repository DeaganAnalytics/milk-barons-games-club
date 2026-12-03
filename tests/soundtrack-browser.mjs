import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
import {setTimeout as delay} from 'node:timers/promises';
import {connectChrome} from '../scripts/chrome-session.mjs';
const browser=await connectChrome(process.env.CHROME_DEBUG_URL),{send,evaluate}=browser;
async function wait(expression){for(let i=0;i<600;i++){if(await evaluate(expression))return;await delay(50);}throw new Error('Timed out: '+expression);}
try{
 await send('Page.enable');await send('Runtime.enable');
 for(const base of ['dev/soundtrack/','dev/dev/soundtrack/']){
  await send('Page.navigate',{url:new URL(base,process.env.GAME_URL).href});await wait("document.querySelector('#track')?.options.length===16");
  await send('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});
  assert.equal(await evaluate('innerWidth'),390,'mobile viewport must not zoom out to hide overflow: '+JSON.stringify(await evaluate("[...document.querySelectorAll('body *')].filter(e=>e.getBoundingClientRect().right>390).map(e=>({tag:e.tagName,id:e.id,width:e.getBoundingClientRect().width}))")));assert.equal(await evaluate('document.documentElement.scrollWidth<=innerWidth'),true,'mobile overflow');
  const results=await evaluate(`(async()=>{const {soundtrack,renderTrack}=await import('../../src/audio/library.mjs');const results=[];for(const t of soundtrack){const start=performance.now(),b=await renderTrack(t.id);let peak=0;for(let c=0;c<b.numberOfChannels;c++){const ch=b.getChannelData(c);if(Math.abs(ch.at(-1)-ch[0])>=.002)throw new Error('Loop boundary '+t.id);}for(let c=0;c<b.numberOfChannels;c++)for(const x of b.getChannelData(c)){if(!Number.isFinite(x))throw new Error('Nonfinite '+t.id);peak=Math.max(peak,Math.abs(x));}results.push({id:t.id,seconds:b.duration,channels:b.numberOfChannels,peak,ms:performance.now()-start});}return results;})()`);
  assert.equal(results.length,16);for(const r of results){assert.ok(r.peak>.02&&r.peak<=1,r.id+' peak '+r.peak);assert.ok(r.seconds>25&&r.seconds<39);}
  console.log(base,JSON.stringify(results));
  if(base==='dev/soundtrack/'&&process.env.SOUNDTRACK_PCM_OUTPUT){mkdirSync(process.env.SOUNDTRACK_PCM_OUTPUT,{recursive:true});const data=await evaluate(`(async()=>{const {webAudioIds,renderOriginal}=await import('../../src/audio/original-webaudio.mjs');const result=[];for(const id of webAudioIds){const b=await renderOriginal(id),x=b.getChannelData(0);let text='';const bytes=new Uint8Array(x.buffer);for(let i=0;i<bytes.length;i+=16384)text+=String.fromCharCode(...bytes.subarray(i,i+16384));result.push({id,data:btoa(text)});}return result;})()`);for(const r of data)writeFileSync(process.env.SOUNDTRACK_PCM_OUTPUT+'/'+r.id+'.f32',Buffer.from(r.data,'base64'));}
  await evaluate("document.getElementById('track').value='dairy_aristocracy';document.getElementById('track').dispatchEvent(new Event('change'))");
  const pos=await evaluate("(()=>{const r=document.getElementById('play').getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}})()");
  await send('Input.dispatchMouseEvent',{type:'mousePressed',button:'left',clickCount:1,...pos});await send('Input.dispatchMouseEvent',{type:'mouseReleased',button:'left',clickCount:1,...pos});await wait("document.getElementById('status').textContent.startsWith('Playing The Dairy Aristocracy')");
  await evaluate("document.getElementById('pause').click()");assert.equal(await evaluate("document.getElementById('status').textContent"),'Paused');
  await evaluate("document.getElementById('destination').value='outstanding_debts';document.getElementById('transition').click()");await wait("document.getElementById('status').textContent==='Playing Outstanding Debts'");
  await evaluate("document.getElementById('stop').click()");assert.equal(await evaluate("document.getElementById('status').textContent"),'Stopped');
  assert.equal(await evaluate("(async()=>{const r=await fetch(document.getElementById('reference').src);return r.ok&&r.headers.get('content-type').includes('audio');})()"),true);
 }
 await send('Page.navigate',{url:new URL('dev/soundtrack/',process.env.GAME_URL).href});await wait("document.querySelector('#track')?.options.length===16");
 await evaluate("Object.defineProperty(window,'AudioContext',{value:undefined,configurable:true});Object.defineProperty(window,'webkitAudioContext',{value:undefined,configurable:true});document.getElementById('play').click()");
 await wait("document.getElementById('status').textContent==='Web Audio is unavailable in this browser'");
 console.log('Soundtrack browser checks passed');
}finally{browser.close();}
