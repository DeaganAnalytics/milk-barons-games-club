// Offline build helper; invoked through the existing headless browser runner.
import {writeFileSync} from 'node:fs';
import {connectChrome} from '../../scripts/chrome-session.mjs';
const browser=await connectChrome(process.env.CHROME_DEBUG_URL),{send,evaluate}=browser;
try {
 await send('Page.enable');await send('Page.navigate',{url:process.env.GAME_URL});
 const rows=await evaluate(`(async()=>{
  const {renderOriginal,webAudioIds,audioRandom}=await import('./src/audio/original-webaudio.mjs');
  const rows=[];
  for(const id of webAudioIds){
   const b=await renderOriginal(id,OfflineAudioContext,audioRandom(42));
   const interleaved=new Float32Array(b.length*b.numberOfChannels);
   for(let i=0;i<b.length;i++)for(let ch=0;ch<b.numberOfChannels;ch++)interleaved[i*b.numberOfChannels+ch]=b.getChannelData(ch)[i];
   const bytes=new Uint8Array(interleaved.buffer);let text='';for(let i=0;i<bytes.length;i+=16384)text+=String.fromCharCode(...bytes.subarray(i,i+16384));
   rows.push({id,sampleRate:b.sampleRate,channels:b.numberOfChannels,samples:b.length,data:btoa(text)});
  }return rows;
 })()`);
 for(const row of rows){writeFileSync(process.env.MUSIC_PCM_DIRECTORY+'/'+row.id+'.f32',Buffer.from(row.data,'base64'));delete row.data;}
 writeFileSync(process.env.MUSIC_PCM_DIRECTORY+'/webaudio.json',JSON.stringify(rows));
 console.log('Rendered six original Web Audio arrangements with fixed percussion seed 42.');
} finally {browser.close();}
