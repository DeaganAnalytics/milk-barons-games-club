import test from 'node:test';
import assert from 'node:assert/strict';
import {setTimeout as delay} from 'node:timers/promises';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {loadMediaTrack,createMediaVoice} from '../src/audio/media-track.mjs';
import {soundtrack} from '../src/audio/manifest.mjs';
class Media extends EventTarget {
 constructor(){super();this.paused=true;this.readyState=0;this.currentTime=0;this.playbackRate=1;}
 load(){if(this.src)queueMicrotask(()=>{this.readyState=3;this.dispatchEvent(new Event('canplay'));});}
 play(){this.paused=false;this.onplaying?.();return Promise.resolve();}
 pause(){this.paused=true;}
 removeAttribute(name){delete this[name];}
}
test('media readiness, cancellation, timeout, failure and unknown IDs are handled without decoding',async()=>{
 let media;const loaded=await loadMediaTrack(soundtrack[0].id,{audioFactory:()=>media=new Media()});assert.match(loaded.url,/assets\/music\/milk_baron_waltz_16bit.mp3$/);assert.equal(loaded.media,media);assert.equal(media.loop,true);loaded.release();assert.equal(media.src,undefined);
 const aborted=new AbortController();aborted.abort();await assert.rejects(loadMediaTrack(soundtrack[0].id,{signal:aborted.signal,audioFactory:()=>new Media()}),{name:'AbortError'});
 const failed=()=>{const m=new Media();m.load=()=>queueMicrotask(()=>m.dispatchEvent(new Event('error')));return m;};await assert.rejects(loadMediaTrack(soundtrack[0].id,{audioFactory:failed}),/could not load/);
 const stalled=()=>{const m=new Media();m.load=()=>{};return m;};await assert.rejects(loadMediaTrack(soundtrack[0].id,{audioFactory:stalled,timeout:1}),/could not load/);
 await assert.rejects(loadMediaTrack('missing'),/Unknown/);
});
test('media voices preserve native rate, pause in background, resume and release resources',async()=>{
 const media=new Media(),track={media,url:'sample.mp3'};let disconnected=false,ended=0;
 const context={currentTime:0,createMediaElementSource:m=>{assert.equal(m,media);return {connect(){},disconnect(){disconnected=true;}};}};
 const source=createMediaVoice(context,track);source.onended=()=>ended++;source.connect({});source.start(0,7);await delay(5);assert.equal(media.currentTime,7);assert.equal(media.paused,false);assert.equal(media.playbackRate,1);assert.equal(track.media,null);
 source.setHidden(true);assert.equal(media.paused,true);source.setHidden(false);assert.equal(media.paused,false);source.stop();source.disconnect();assert.equal(ended,1);assert.equal(disconnected,true);assert.equal(media.src,undefined);source.stop();assert.equal(ended,1);
});
test('all sixteen production MP3s retain approved metadata and verified file checksums',()=>{
 const manifest=JSON.parse(readFileSync(new URL('../assets/music/manifest.json',import.meta.url)));
 assert.deepEqual(manifest.tracks.map(t=>t.id),soundtrack.map(t=>t.id));
 for(const track of manifest.tracks){assert.equal(track.kbps,64);assert.equal(track.channels,track.id==='milk_baron_waltz_16bit'||soundtrack.find(t=>t.id===track.id).source.endsWith('.html')||soundtrack.find(t=>t.id===track.id).source.endsWith('.js')?1:2);const bytes=readFileSync(new URL('../assets/music/'+track.file,import.meta.url));assert.equal(bytes.length,track.bytes);assert.equal(createHash('sha256').update(bytes).digest('hex'),track.sha256);assert.ok(Math.abs(track.loop_seconds-soundtrack.find(t=>t.id===track.id).loop_seconds)<1/track.sample_rate);}
});

test('cancelled starts and blocked playback release the element without duplicate callbacks',async()=>{
 const context={currentTime:0,createMediaElementSource:()=>({connect(){},disconnect(){}})};
 const cancelled=new Media();let plays=0;cancelled.play=()=>{plays++;return Promise.resolve();};
 const first=createMediaVoice(context,{media:cancelled,url:'unused'});first.start(.02,0);first.stop();await delay(30);assert.equal(plays,0);assert.equal(cancelled.src,undefined);
 const blocked=new Media();blocked.play=()=>Promise.reject(Error('autoplay blocked'));let errors=0,ended=0;
 const second=createMediaVoice(context,{media:blocked,url:'unused'},()=>errors++);second.onended=()=>ended++;second.start(0,0);await delay(5);assert.equal(errors,1);assert.equal(ended,1);assert.equal(blocked.src,undefined);
});

test('consumed media descriptors reload before reuse, and cache eviction releases unused elements',async()=>{
 const {GameAudio}=await import('../src/audio/engine.mjs');let loads=0,releases=0;
 const audio=new GameAudio({renderer:async id=>{loads++;return {url:id,media:{},release(){releases++;this.media=null;}};}});
 const first=await audio.prepare('a');await audio.prepare('a');assert.equal(loads,1);
 first.media=null;await audio.prepare('a');assert.equal(loads,2,'used elements must not be connected twice');
 await audio.prepare('b');await audio.prepare('c');assert.equal(releases,1);await audio.dispose();assert.equal(releases,3);
});

test('late media playing events cannot revive an interrupted outgoing fade',async()=>{
 const {NativeMusicPlayer}=await import('../src/audio/native-player.mjs');
 const context={state:'running',currentTime:0,createMediaElementSource:()=>({connect(){},disconnect(){}}),createGain:()=>({connect(){},disconnect(){},gain:{setValueAtTime(){},linearRampToValueAtTime(){},cancelScheduledValues(){}}})};
 const player=new NativeMusicPlayer(context,{}, {setTimer:()=>0,clearTimer:()=>{}}),firstMedia=new Media();firstMedia.play=()=>Promise.resolve();
 const meta=id=>({id,bars:16,beats_per_bar:4,bpm:120});
 player.change({url:'a',media:firstMedia,duration:32},meta('a'));context.currentTime=.03;player.flush();
 const outgoing=player.active;player.change({url:'b',media:new Media(),duration:32},meta('b'));
 firstMedia.onplaying();assert.equal(outgoing.fade.to,0,'late playback must retain the outgoing fade');assert.equal(outgoing.startedPlaying,undefined);player.dispose();
});
