import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {soundtrack,renderTrack,AuditionPlayer} from '../src/audio/library.mjs';
import {renderPCM,round,sosFilter} from '../src/audio/pcm.mjs';
import {melody,chords} from '../src/audio/score.mjs';
import {webAudioIds} from '../src/audio/original-webaudio.mjs';

test('all 16 approved metadata and reference hashes remain intact',()=>{
 assert.deepEqual(soundtrack,JSON.parse(readFileSync(new URL('../dev/soundtrack/recovery/manifest.json',import.meta.url))));assert.equal(new Set(soundtrack.map(t=>t.id)).size,16);
 for(const t of soundtrack){assert.equal(createHash('sha256').update(readFileSync(new URL('../dev/soundtrack/recovery/'+t.approved,import.meta.url))).digest('hex'),t.approved_sha256);assert.equal(t.bars,t.beats_per_bar===3?24:16);assert.equal(t.loop_seconds,t.bars*t.beats_per_bar*60/t.bpm);}
 assert.equal(melody.length,16);assert.equal(chords.length,16);assert.equal(melody.flat().length,128);assert.equal(webAudioIds.length,6);
});
test('ten Python ports render finite non-silent loops at original sample and channel counts',()=>{
 for(const t of soundtrack.filter(t=>t.source.endsWith('.py'))){const r=renderPCM(t.id);assert.equal(r.sampleRate,44100);assert.equal(r.channels.length,t.beats_per_bar===3?1:2);assert.equal(r.channels[0].length,round(t.loop_seconds*44100));for(const ch of r.channels){let peak=0;for(const v of ch){assert.ok(Number.isFinite(v));peak=Math.max(peak,Math.abs(v));}assert.ok(peak>.1&&peak<=.881,t.id+' peak '+peak);assert.ok(Math.abs(ch.at(-1)-ch[0])<.002,t.id+' loop boundary discontinuity');}}
});
test('port primitives preserve ties-to-even rounding and SOS filter state',()=>{
 assert.deepEqual([.5,1.5,2.5,-.5].map(round),[0,2,2,0]);assert.deepEqual([...sosFilter([1,0,0,0],[[1,0,0,1,-.5,0]])],[1,.5,.25,.125]);assert.throws(()=>renderPCM('missing'));assert.throws(()=>renderPCM('dairy_aristocracy'));
});
test('synthesis errors terminate workers and unknown arrangements do not start them',async()=>{
 let stopped=0;const worker={postMessage(){this.onmessage({data:{error:'failed synthesis'}});},terminate(){stopped++;}};
 await assert.rejects(renderTrack('more_than_a_milkmaid',{workerFactory:()=>worker}),/failed synthesis/);assert.equal(stopped,1);await assert.rejects(renderTrack('missing',{workerFactory:()=>{assert.fail('must not start worker');}}),/Unknown/);
});
test('audition playback preserves paused position, loops, stops and cleans sources',async()=>{
 const sources=[],context={currentTime:0,destination:{},async resume(){},async close(){this.closed=true;},createGain(){return {connect(){},disconnect(){},gain:{value:0,setTargetAtTime(v){this.value=v;}}};},createBufferSource(){const s={connect(){},disconnect(){this.disconnected=true;},start(t,offset){this.offset=offset;},stop(){this.stopped=true;}};sources.push(s);return s;}};
 const p=new AuditionPlayer(context);await p.play({duration:32},30);context.currentTime=5;assert.equal(p.position,3);p.pause();assert.equal(p.position,3);assert.ok(sources[0].stopped);await p.play();assert.equal(sources[1].offset,3);context.currentTime=7;p.setLoop(false);p.setVolume(.2);assert.equal(p.gain.gain.value,.2);assert.throws(()=>p.setVolume(NaN));p.stop();assert.equal(p.position,0);await p.dispose();assert.ok(context.closed);
});
test('audition references stay out of shipped Pages bundle while the game imports optional audio',()=>{
 assert.ok(!readFileSync(new URL('../scripts/stage-site.mjs',import.meta.url),'utf8').includes("'dev'"));for(const path of ['../src/main.mjs','../src/title-menu.mjs'])assert.ok(readFileSync(new URL(path,import.meta.url),'utf8').includes('audio/game-audio'));assert.ok(!readFileSync(new URL('../index.html',import.meta.url),'utf8').includes('.mp3'));
});

test('manual audition switches preserve club composition fraction and reset waltz',async()=>{
 const {compositionOffset,musicalPosition}=await import('../src/audio/library.mjs');const a=soundtrack.find(t=>t.id==='dairy_aristocracy'),b=soundtrack.find(t=>t.id==='outstanding_debts');
 assert.equal(compositionOffset(a.loop_seconds*.5,a,b),b.loop_seconds*.5);assert.equal(compositionOffset(10,soundtrack[0],b),0);assert.deepEqual(musicalPosition(a.loop_seconds,a),{bar:1,beat:1});assert.deepEqual(musicalPosition(8*60/a.bpm,a),{bar:3,beat:1});
});

test('NumPy PCG64 and Ziggurat match recovered seed sequences',async()=>{
 const {numpyRandom}=await import('../src/audio/random.mjs');let r=numpyRandom(42);
 assert.deepEqual(Array.from({length:4},()=>r.raw().toString()),['14276969152011380360','8095878257575067585','15838336090824644132','12864169557245331597']);
 r=numpyRandom(12);assert.deepEqual(Array.from({length:10},()=>r.binary()),[1,-1,1,1,-1,-1,-1,-1,1,-1]);
 r=numpyRandom(42);assert.deepEqual(Array.from({length:6},()=>r.normal()),[.30471707975443135,-1.0399841062404955,.7504511958064572,.9405647163912139,-1.9510351886538364,-1.302179506862318]);
});
test('cancelling pending synthesis terminates its worker',async()=>{
 const controller=new AbortController();let terminated=false;const pending=renderTrack('more_than_a_milkmaid',{signal:controller.signal,workerFactory:()=>({postMessage(){},terminate(){terminated=true;}})});controller.abort();await assert.rejects(pending,{name:'AbortError'});assert.ok(terminated);await assert.rejects(renderTrack('more_than_a_milkmaid',{signal:controller.signal}),{name:'AbortError'});
});

test('all preserved recovery documentation and synthesis sources retain their checksums',()=>{
 const sums=JSON.parse(readFileSync(new URL('../dev/soundtrack/recovery-checksums.json',import.meta.url)));
 for(const [path,sha] of Object.entries(sums))assert.equal(createHash('sha256').update(readFileSync(new URL('../dev/soundtrack/recovery/'+path,import.meta.url))).digest('hex'),sha,path);
});
