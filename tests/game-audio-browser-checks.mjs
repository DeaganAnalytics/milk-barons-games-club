import assert from 'node:assert/strict';
import {setTimeout as delay} from 'node:timers/promises';
export async function runGameAudioChecks({send,evaluate},entry){
 async function wait(expression,message){for(let i=0;i<600;i++){if(await evaluate(expression))return;await delay(50);}assert.fail(message+' '+JSON.stringify(await evaluate("globalThis.audioProbe?.status??null")));}
 async function click(id,inside=false){const p=await evaluate(`(()=>{const d=${inside?"document.getElementById('restart-game-frame').contentDocument":"document"};const b=d.getElementById(${JSON.stringify(id)});b.scrollIntoView({block:'center'});const r=b.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2};})()`);await send('Input.dispatchMouseEvent',{type:'mousePressed',button:'left',clickCount:1,...p});await send('Input.dispatchMouseEvent',{type:'mouseReleased',button:'left',clickCount:1,...p});}
 for(const path of ['./','./dev/']){
  await send('Page.navigate',{url:new URL(path,entry).href});await wait("!!document.getElementById('music-settings')",'title missing');
  await evaluate("localStorage.removeItem('milk-barons-audio-v1')");
  await evaluate("(async()=>{globalThis.audioProbe=(await import('./src/audio/game-audio.mjs')).audio;return true;})()");
  assert.equal(await evaluate("!!audioProbe.context"),true,'Title must attempt audio initialization before any interaction');
  assert.equal(await evaluate("performance.getEntriesByType('resource').some(entry=>entry.name.includes('/assets/hall/coin-counter.webp'))"),true,'Token artwork must be requested before gameplay reveals the HUD');
  // A gesture anywhere on the title must unlock music without opening settings.
  await send('Input.dispatchKeyEvent',{type:'keyDown',key:'a',code:'KeyA',windowsVirtualKeyCode:65});
  await send('Input.dispatchKeyEvent',{type:'keyUp',key:'a',code:'KeyA',windowsVirtualKeyCode:65});
  await wait("audioProbe.status.context==='running' && audioProbe.status.audible==='milk_baron_waltz_16bit'",'Title waltz must start without Music Settings');
  assert.equal(await evaluate("document.getElementById('audio-settings').open"),false);
  assert.equal(await evaluate("!!audioProbe.context"),true,'Title initializes audio before settings are opened');
  await click('music-settings');
  assert.equal(await evaluate("document.getElementById('audio-settings').open"),true);
  assert.equal(await evaluate("(()=>{const r=document.getElementById('audio-settings').getBoundingClientRect();return r.left>=0&&r.right<=innerWidth&&r.bottom<=innerHeight;})()"),true);
  await evaluate("(()=>{const a=audioProbe;globalThis.musicMeter=a.context.createAnalyser();a.channels.music.connect(musicMeter);return true;})()");
  await wait("(()=>{const x=new Float32Array(musicMeter.fftSize);musicMeter.getFloatTimeDomainData(x);return x.some(v=>Math.abs(v)>.001);})()",'Native playback must output real non-silent music');
  await evaluate("(()=>{const i=document.getElementById('audio-music');i.value='.23';i.dispatchEvent(new Event('input'));document.getElementById('audio-muted').click();return true;})()");
  assert.equal(await evaluate("audioProbe.preferences.muted && audioProbe.preferences.music===.23"),true);
  await wait("Math.abs(audioProbe.channels.master.gain.value)<.0001",'Mute must silence master channel');
  await evaluate("document.getElementById('audio-muted').click()");
  await evaluate("document.querySelector('#audio-settings button').click()");await evaluate('globalThis.oldMusicVoice=audioProbe.player.active;true');await click('new-game');await click('confirm-attributes');
  await wait("document.getElementById('conversation-title').textContent==='Elias' && !document.getElementById('conversation').hidden",'Elias opening missing');
  await wait("audioProbe.status.audible==='outstanding_debts'",'Opening dialogue must play Elias theme');
  assert.equal(await evaluate("audioProbe.status.desired"),'outstanding_debts');
  assert.equal(await evaluate('audioProbe.player.active.offset'),0,'Title to gameplay starts Elias from the beginning');
  assert.equal(await evaluate('audioProbe.player.active.source.playbackRate.value'),1,'Playback stays at original tempo');
  assert.equal(await evaluate("audioProbe.player.active.source.media instanceof HTMLAudioElement && !(audioProbe.player.active.buffer instanceof AudioBuffer)"),true,'Music uses browser-managed media rather than full decoded track buffers');
  assert.equal(await evaluate('oldMusicVoice.fade.end <= audioProbe.player.active.when'),true,'Old melody fades out before the new one begins');
  assert.equal(await evaluate("performance.getEntriesByType('resource').some(r=>/music-worklet|stretch\\.mjs|mixer\\.mjs|pcm-worker|original-webaudio|\\/pcm\\.mjs/.test(r.name))"),false,'No realtime stretching or synthesis modules are loaded');
  assert.equal(await evaluate("document.getElementById('game-music-settings')"),null,'Audio controls are only available in the main menu');
  await evaluate("audioProbe.setHidden(true)");
  assert.equal(await evaluate("audioProbe.player.active.source.media.paused && audioProbe.context.state==='suspended'"),true,'Backgrounding pauses the media element and audio clock');
  await evaluate("audioProbe.setHidden(false)");
  await wait("!audioProbe.player.active.source.media.paused && audioProbe.context.state==='running'",'Media did not resume after backgrounding');
  await evaluate("(()=>{const m=audioProbe.player.active.source.media;m.currentTime=m.duration-.12;return true;})()");
  await wait("audioProbe.player.active.source.media.currentTime<1 && !audioProbe.player.active.source.media.paused",'Native MP3 loop did not wrap');
  // Finish the real welcome after advancing Elias beyond bar one. Only this
  // handoff must start exploration at zero rather than mapping to the next bar.
  assert.equal(await evaluate(`(()=>{
    audioProbe.player.active.source.media.currentTime=12;
    const click=label=>{const b=[...document.querySelectorAll('#conversation-replies button')].find(b=>b.textContent===label);if(!b)throw Error('Missing welcome choice: '+label);b.click();};
    const advance=()=>{for(let i=0;i<4&&document.querySelector('#conversation-advance button');i++)document.querySelector('#conversation-advance button').click();};
    for(const label of ['Where am I?','Someone has to stand up for the working class!','A HUNDRED MILK TOKENS?!','What sort of game?',"Wait. You're giving me money because I owe you money?","THAT'S SLAVERY!"]){advance();click(label);}
    advance();click('I have no more questions.');document.getElementById('conversation-close').click();
    return document.getElementById('conversation').hidden;
  })()`),true,'Opening conversation must close normally');
  await wait("audioProbe.status.audible==='dairy_aristocracy'",'Main theme did not follow the opening dialogue');
  assert.equal(await evaluate('audioProbe.player.active.offset'),0,'Opening Elias to exploration must start the main theme from the beginning');
  await evaluate("(async()=>{const {coinBalance}=await import('./src/main.mjs');coinBalance.change(-100);return true;})()");
  await wait("!document.getElementById('game-over').hidden && audioProbe.scheduled?.id===null",'Game over must fade music to silence');
  const seconds=await evaluate('audioProbe.scheduled.fade');assert.ok(seconds>5&&seconds<10,'Fade must last a few bars');
  await wait("audioProbe.context.currentTime>=audioProbe.scheduled.when+audioProbe.scheduled.fade+.1",'Fade did not complete');
  await wait("(()=>{const x=new Float32Array(musicMeter.fftSize);musicMeter.getFloatTimeDomainData(x);return x.every(v=>Math.abs(v)<.00001);})()",'Game over must end in silence');
  await evaluate("globalThis.beforeRestartContext=audioProbe.context;true");
  await click('restart-game');
  await wait("document.getElementById('restart-game-frame')?.style.visibility==='visible' && document.getElementById('restart-game-frame').contentDocument.getElementById('conversation-title')?.textContent==='Elias'",'Restart did not show Elias directly');
  await wait("audioProbe.status.audible==='outstanding_debts'",'Restart did not resume Elias music without another tap');
  assert.equal(await evaluate("audioProbe.context===beforeRestartContext && document.getElementById('restart-game-frame').contentWindow.__milkBaronsAudio.audio===audioProbe"),true,'Restart must preserve the unlocked audio owner');
  assert.equal(await evaluate('audioProbe.player.active.offset'),0,'Restart starts Elias from the beginning');
  await wait("(()=>{const x=new Float32Array(musicMeter.fftSize);musicMeter.getFloatTimeDomainData(x);return x.some(v=>Math.abs(v)>.001);})()",'Restart music must produce audible output');
  await evaluate("(async()=>{const {health}=await document.getElementById('restart-game-frame').contentWindow.eval(\"import('./src/main.mjs')\");health.change(-100);return true;})()");
  await click('restart-game',true);
  await wait("document.getElementById('restart-game-frame')?.style.visibility==='visible' && document.getElementById('restart-game-frame').contentDocument?.getElementById('game-over')?.hidden===true && document.getElementById('restart-game-frame').contentDocument?.getElementById('conversation-title')?.textContent==='Elias'",'Second restart did not reset the game');
  await wait("audioProbe.status.audible==='outstanding_debts' && audioProbe.context===beforeRestartContext",'Second restart lost music');
  assert.equal(await evaluate("document.querySelectorAll('#restart-game-frame').length===1 && !document.getElementById('restart-game-frame').contentDocument.getElementById('restart-game-frame')"),true,'Repeated restarts must reuse one game frame');
  await send('Page.reload');await wait("!!document.getElementById('music-settings')",'reload failed');
  assert.equal(await evaluate("(async()=>{const {audio}=await import('./src/audio/game-audio.mjs');return audio.preferences.music===.23;})()"),true,'Audio preferences persist');
  console.log('Passed native-tempo audio, title/Elias themes, mobile settings, output, persistence and game-over fade at '+new URL(path,entry));
 }
 const ramps=await evaluate(`(async()=>{
  const {NativeMusicPlayer}=await import('./src/audio/native-player.mjs');const results=[];
  for(const fallback of [false,true]){
   const context=new OfflineAudioContext(1,44100*2,44100),buffer=context.createBuffer(1,44100*4,44100);buffer.getChannelData(0).fill(.5);
   const player=new NativeMusicPlayer(context,context.destination,{setTimer:()=>0,clearTimer:()=>{}});
   const meta=id=>({id,bpm:120,beats_per_bar:4,bars:16});player.change(buffer,meta('a'),{fadeIn:.1});
   const first=context.suspend(.5).then(async()=>{player.flush();player.change(buffer,meta('b'),{fadeOut:1,fadeIn:.1});await context.resume();});
   const second=context.suspend(.8).then(async()=>{if(fallback)Object.defineProperty(player.active.gain.gain,'cancelAndHoldAtTime',{value:undefined});player.cancelTransition();await context.resume();});
   const rendered=await context.startRendering();await Promise.all([first,second]);const x=rendered.getChannelData(0);let jump=0;for(let i=1;i<x.length;i++)jump=Math.max(jump,Math.abs(x[i]-x[i-1]));results.push({fallback,jump});player.dispose();
  }return results;
 })()`);
 for(const result of ramps)assert.ok(result.jump<.005,'Interrupted native gain ramp must remain smooth: '+JSON.stringify(result));
 assert.equal(await evaluate(`(async()=>{
  const {createDialogue}=await import('./src/dialogue.mjs'),{openSlot}=await import('./src/slot-machines.mjs');let wagers=0;
  const dialogue=createDialogue(undefined,{placePokieWager:()=>{wagers++;return null;}});dialogue.open(openSlot);const selected=dialogue.musicState()?.cue==='gambling'&&wagers===0;dialogue.dismiss();return selected;
 })()`),true,'Opening gambling must select its music before any response is chosen');
 console.log('Passed rendered gain continuity and gambling-entry music checks');
 const mediaChecks=await evaluate(`(async()=>{
  const {loadMediaTrack,releaseMedia}=await import('./src/audio/media-track.mjs');
  const {soundtrack}=await import('./src/audio/manifest.mjs');const rows=[];
  for(const track of soundtrack){
   const loaded=await loadMediaTrack(track.id);const media=loaded.media;
   rows.push({id:track.id,ready:media.readyState>=3,duration:media.duration,rate:media.playbackRate});loaded.release();
  }return rows;
 })()`);
 assert.equal(mediaChecks.length,16);for(const row of mediaChecks){assert.ok(row.ready,row.id);assert.ok(row.duration>25&&row.duration<39,row.id);assert.equal(row.rate,1);}
 console.log('Passed all 16 pre-rendered media loads and cleanup');

}
