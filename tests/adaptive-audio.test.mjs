import test from 'node:test';
import assert from 'node:assert/strict';
import {MusicalTransport} from '../src/audio/transport.mjs';
import {resolveMusic,explorationTheme,MusicDirector,themes,characterTheme} from '../src/audio/music-state.mjs';
import {StretchVoice} from '../src/audio/stretch.mjs';
import {MusicMixer} from '../src/audio/mixer.mjs';
import {GameAudio,readAudioPreferences} from '../src/audio/engine.mjs';
const near=(a,b,epsilon=1e-6)=>assert.ok(Math.abs(a-b)<epsilon,`${a} != ${b}`);

test('financial thresholds use authoritative coins, and never override environmental or character music',()=>{
 for(const [coins,id] of [[24,themes.desperate],[25,themes.poor],[49,themes.poor],[50,themes.normal],[175,themes.normal],[176,themes.rich]]){
  assert.equal(explorationTheme(coins),id);assert.equal(resolveMusic({mode:'gameplay',coins}).id,id);
  assert.equal(resolveMusic({mode:'gameplay',coins,zone:'pool'}).id,themes.pool);
  assert.equal(resolveMusic({mode:'gameplay',coins,zone:'dance',dialogue:{character:'elias'}}).id,themes.elias);
 }
});
test('central priority resolves title, interventions, romantic and ordinary dialogue, gambling and environmental exit',()=>{
 const state={mode:'gameplay',coins:176,zone:'pool',gambling:true,dialogue:{character:'lin-waitress'}};
 assert.equal(resolveMusic(state).id,themes.gambling);assert.equal(resolveMusic({...state,gambling:false}).id,themes.staff);
 assert.equal(resolveMusic({...state,dialogue:{character:'lin-waitress',cue:'lin-initial'}}).id,themes.linInitial);
 assert.equal(resolveMusic({...state,dialogue:{character:'lin-waitress',cue:'lin-advanced'}}).id,themes.linAdvanced);
 assert.equal(resolveMusic({...state,dialogue:{character:'slot-executive',cue:'flirt'}}).id,themes.flirt);
 assert.equal(resolveMusic({...state,intervention:'baron'}).id,themes.baron);
 assert.equal(resolveMusic({...state,mode:'title',intervention:'elias'}).id,themes.title);
 assert.equal(resolveMusic({...state,mode:'gameover'}).id,null);
 assert.equal(resolveMusic({...state,dialogue:null,gambling:false}).id,themes.pool);
 assert.equal(resolveMusic({...state,dialogue:null,gambling:false,zone:null}).id,themes.rich);
 assert.equal(resolveMusic({...state,dialogue:{character:'elias',cue:'flirt'}}).id,themes.elias);
 for(const id of ['creamery-bartender','pipe','edmund-vale','male-waiter'])assert.equal(characterTheme(id),themes.staff);
 for(const id of ['guard','lifeguard','dancer-guard'])assert.equal(characterTheme(id),themes.guard);
 assert.equal(resolveMusic({mode:'gameplay',dialogue:{character:'professor'},coins:100}).id,themes.normal);
});
test('zone confirmation, minimum duration and rapid boundary or balance changes do not restart music',()=>{
 const d=new MusicDirector();const base={mode:'gameplay',coins:100};assert.equal(d.update(base,0).id,themes.normal);
 assert.equal(d.update({...base,zone:'pool'},.1),null);assert.equal(d.update(base,.5),null);
 assert.equal(d.update({...base,zone:'pool'},1),null);assert.equal(d.update({...base,zone:'pool'},4),null);assert.equal(d.update({...base,zone:'pool'},5).id,themes.pool);
 assert.equal(d.update({...base,dialogue:{character:'elias'}},5.1).id,themes.elias);
 assert.equal(d.update({...base,coins:24},5.2).id,themes.desperate,'re-evaluates current balance after intervention');
 assert.equal(d.update({...base,coins:25},5.3),null);assert.equal(d.update({...base,coins:24},6),null);
});
test('transport integrates tempo ramps, preserves position during interruptions and aligns beat/bar boundaries',()=>{
 const t=new MusicalTransport(120);near(t.beatAt(5),10);t.schedule(60,5,2);near(t.beatAt(6),11.75);near(t.tempoAt(6),90);const prior=t.beatAt(6);t.schedule(140,6,1);near(t.beatAt(6),prior);near(t.tempoAt(7),140);const boundary=t.boundary(7,4);near(t.beatAt(boundary)%4,0,1e-5);
 t.schedule(100,20,2);t.cancelAfter(10);assert.equal(t.events.some(e=>e.time===20),false);assert.throws(()=>t.schedule(0,1));assert.throws(()=>t.schedule(120,1,NaN));
});
function sine(rate=8000){return {sampleRate:rate,channels:[Float32Array.from({length:rate*2},(_,i)=>.2*Math.sin(2*Math.PI*440*i/rate))]};}
test('overlap-add is transparent at native tempo and preserves pitch while tempo changes',()=>{
 for(const speed of [1,.75,1.35]){const v=new StretchVoice(sine(),8000,{window:512,hop:128,search:48});let crossings=0,previous=0,error=0;
  for(let i=0;i<16000;i++){const x=v.sample(i/8000*speed)[0];assert.ok(Number.isFinite(x));if(i>1000&&x>=0&&previous<0)crossings++;previous=x;if(speed===1)error=Math.max(error,Math.abs(x-.2*Math.sin(2*Math.PI*440*i/8000)));}
  if(speed===1)assert.ok(error<1e-6);near(crossings/(14999/8000),440,1);
 }
});
test('mixer shares musical phase, handles interrupted fades, loops and removes obsolete voices',()=>{
 const m=new MusicMixer(8000),buffer=sine();m.queue({id:'a',kind:'club',bpm:120,when:0,fade:.1,buffer,events:new MusicalTransport(120).events});
 const l=new Float32Array(128),r=new Float32Array(128);for(let i=0;i<10;i++)m.process(l,r,i*128/8000);
 m.queue({id:'b',kind:'club',bpm:100,when:.16,fade:.2,buffer});m.process(l,r,.16);m.queue({id:'a',kind:'club',bpm:120,when:.176,fade:.1,buffer});
 for(let i=11;i<40;i++)m.process(l,r,i*128/8000);assert.deepEqual(m.voices.map(v=>v.id),['a']);
 m.queue({id:'never',when:5,fade:.1,buffer});m.cancel(1);assert.equal(m.pending,null);
 m.queue({id:null,when:.64,fade:.1});for(let i=40;i<60;i++)m.process(l,r,i*128/8000);assert.equal(m.voices.length,0);assert.ok(l.every(v=>v===0));
});
function fakeAudio(){const messages=[],nodes=[],context={state:'suspended',currentTime:0,destination:{},audioWorklet:{async addModule(){}},async resume(){this.state='running';},async suspend(){this.state='suspended';},async close(){this.state='closed';},createGain(){const n={gain:{value:0,setTargetAtTime(value){this.value=value;}},connect(){},disconnect(){this.disconnected=true;}};nodes.push(n);return n;}};return {context,messages,nodes,nodeFactory:()=>({connect(){},disconnect(){},port:{postMessage(m){messages.push(m);}}})};}
const buffer={sampleRate:8000,numberOfChannels:1,getChannelData:()=>sine().channels[0]};
test('audio starts once, keeps separate channels, persists preferences, suspends and fades game over over three bars',async()=>{
 const f=fakeAudio();let calls=0,saved;const storage={getItem(){return null;},setItem(k,v){saved=v;}};const a=new GameAudio({...f,contextFactory:()=>{calls++;return f.context;},renderer:async()=>buffer,storage});
 assert.equal(calls,0);a.update({mode:'gameplay',intervention:'elias'});await Promise.all([a.unlock(),a.unlock()]);assert.equal(calls,1);assert.equal(a.scheduled.id,themes.elias);assert.equal(f.nodes.length,5);
 a.setPreferences({music:.2,ambience:.4,effects:.3,muted:true});assert.equal(a.channels.master.gain.value,0);assert.equal(a.channels.ambience.gain.value,.4);assert.equal(a.channels.ui.gain.value,.3);assert.equal(JSON.parse(saved).music,.2);
 a.setPreferences({muted:false});await a.setHidden(true);assert.equal(f.context.state,'suspended');await a.setHidden(false);assert.equal(f.context.state,'running');
 f.context.currentTime=1;a.update({mode:'gameover'});const end=f.messages.at(-1);assert.equal(end.id,null);near(end.fade,3*4*60/100);await a.dispose();assert.equal(f.context.state,'closed');
});
test('disabled audio, unavailable context, missing resources and stale synthesis do not affect gameplay',async()=>{
 const a=new GameAudio({contextFactory:()=>{throw new Error('unavailable');}});assert.equal(await a.unlock(),false);a.update({mode:'gameplay',coins:24});assert.equal(a.wanted.id,themes.desperate);
 const muted=new GameAudio({storage:{getItem:()=>'{"muted":true}'},contextFactory:()=>assert.fail('muted must not open context')});assert.equal(await muted.unlock(),false);
 assert.deepEqual(readAudioPreferences({getItem:()=>{throw Error();}}),readAudioPreferences({getItem:()=>null}));
 const f=fakeAudio(),requests=[];const engine=new GameAudio({...f,contextFactory:()=>f.context,renderer:(id,{signal}={})=>new Promise((resolve,reject)=>{requests.push({id,resolve,reject,signal});signal?.addEventListener('abort',()=>reject(new DOMException('cancelled','AbortError')));})});await engine.unlock();engine.update({mode:'gameplay',intervention:'elias'});requests.at(-1).resolve(buffer);await new Promise(r=>setImmediate(r));assert.equal(engine.scheduled.id,themes.elias);assert.ok(!f.messages.some(m=>m.id===themes.title));await engine.dispose();
});

test('real Lin factory tags initial and advanced chats without changing professional menus or progression',async()=>{
 const {createWaiterConversation}=await import('../src/waiter-dialogue.mjs');const open=createWaiterConversation(()=>100);
 const next=reply=>typeof reply.next==='function'?reply.next():reply.next;
 function finish(node){for(let i=0;i<60;i++){if(node.musicCue===null)return node;assert.ok(node.replies?.length);node=next(node.replies[0]);}assert.fail('chat did not finish');}
 let menu=open(false,'lin-waitress');assert.equal(menu.musicCue,null);
 const name=menu.replies.find(r=>r.label.startsWith("Lin. That's"));assert.ok(name);finish(next(name));
 const questions=['So... is the milk fresh?',"Lovely weather we're having.","Excuse me, where's the milk fountain?","What's your favourite colour?"];
 for(let stage=0;stage<4;stage++){menu=open(false,'lin-waitress');assert.equal(menu.musicCue,null);const option=menu.replies.find(r=>r.label===questions[stage]);assert.equal(option?.musicCue,stage<3?'lin-initial':'lin-advanced');finish(next(option));assert.equal(open.completedLinChats(),stage+1);}
 assert.equal(open(true,'lin-waitress').musicCue,undefined,'busy service does not start romantic music');
});
test('gambling cue begins with a successful wager, never a machine greeting or failed wager',async()=>{
 const {createPokieConversation}=await import('../src/pokie-dialogue.mjs');const open=createPokieConversation(()=>({payout:0}),()=>0);const initial=open();assert.equal(initial.musicCue,undefined);assert.equal(initial.replies[0].next().musicCue,'gambling');const unavailable=createPokieConversation(()=>null);assert.equal(unavailable().replies[0].next().musicCue,undefined);
});

test('percussion entropy does not consume gameplay Math.random',async()=>{
 const {audioRandom}=await import('../src/audio/original-webaudio.mjs');const original=Math.random;Math.random=()=>assert.fail('music consumed gameplay randomness');
 try{const a=audioRandom(42),b=audioRandom(42);for(let i=0;i<1000;i++){const v=a();assert.equal(v,b());assert.ok(v>0&&v<1);}audioRandom()();}finally{Math.random=original;}
});

test('a new user gesture resumes an initialization previously blocked by autoplay',async()=>{
 const f=fakeAudio();let permitted=false;const waiting=[];f.context.resume=function(){if(permitted){this.state='running';for(const resolve of waiting.splice(0))resolve();return Promise.resolve();}return new Promise(resolve=>waiting.push(resolve));};
 const a=new GameAudio({...f,contextFactory:()=>f.context,renderer:async()=>buffer});const blocked=a.unlock();assert.equal(f.context.state,'suspended');permitted=true;assert.equal(await a.unlock(),true);assert.equal(await blocked,true);await a.dispose();
});

test('all sixteen approved tracks have exactly one soundtrack mapping',async()=>{
 const {soundtrack}=await import('../src/audio/manifest.mjs');assert.deepEqual([...new Set(Object.values(themes))].sort(),soundtrack.map(t=>t.id).sort());
});

test('unavailable worklet leaves volume settings usable and a closed context can be recreated',async()=>{
 const f=fakeAudio();f.context.audioWorklet.addModule=async()=>{throw Error('missing module');};const broken=new GameAudio({...f,contextFactory:()=>f.context,renderer:async()=>buffer});assert.equal(await broken.unlock(),false);assert.doesNotThrow(()=>broken.setPreferences({music:.2}));assert.equal(broken.preferences.music,.2);
 const first=fakeAudio(),second=fakeAudio();let calls=0;const a=new GameAudio({contextFactory:()=>++calls===1?first.context:second.context,nodeFactory:first.nodeFactory,renderer:async()=>buffer});a.update({mode:'gameplay',intervention:'elias'});await a.unlock();first.context.currentTime=3;const beat=a.status.beat;await first.context.close();await a.unlock();assert.equal(calls,2);near(a.status.beat,beat);await a.dispose();
 assert.equal(resolveMusic({mode:'gameplay',intervention:'dance',dialogue:{character:'elias'}}).id,themes.dance);
});
