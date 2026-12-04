import test from 'node:test';
import assert from 'node:assert/strict';
import {NativeMusicPlayer,nextBarOffset} from '../src/audio/native-player.mjs';
import {resolveMusic,explorationTheme,MusicDirector,themes,characterTheme} from '../src/audio/music-state.mjs';
import {GameAudio,readAudioPreferences,createMusicContext} from '../src/audio/engine.mjs';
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
 assert.equal(characterTheme('lifeguard'),themes.pool);
 for(const id of ['guard','dancer-guard'])assert.equal(characterTheme(id),themes.guard);
 assert.equal(resolveMusic({mode:'gameplay',dialogue:{character:'professor'},coins:100}).id,themes.normal);
});
test('zone confirmation, minimum duration and rapid boundary or balance changes do not restart music',()=>{
 const d=new MusicDirector();const base={mode:'gameplay',coins:100};assert.equal(d.update(base,0).id,themes.normal);
 assert.equal(d.update({...base,zone:'pool'},.1),null);assert.equal(d.update(base,.5),null);
 assert.equal(d.update({...base,zone:'pool'},1),null);assert.equal(d.update({...base,zone:'pool'},4),null);assert.equal(d.update({...base,zone:'pool'},5).id,themes.pool);
 assert.equal(d.update({...base,dialogue:{character:'elias'}},5.1).id,themes.elias);
 assert.equal(d.update({...base,coins:24},5.2),null,'character theme holds after dialogue');
 assert.equal(d.update({...base,coins:25},5.3),null);
 assert.equal(d.update({...base,coins:24},10.01).id,themes.desperate,'re-evaluates current balance after two bars');
});
function fakeAudio() {
 const sources=[],nodes=[];
 const context={state:'suspended',currentTime:0,destination:{},
  async resume(){this.state='running';},async suspend(){this.state='suspended';},async close(){this.state='closed';},
  createGain(){const n={events:[],gain:{value:0,setTargetAtTime(value){this.value=value;},setValueAtTime(value,time){n.events.push(['set',value,time]);},linearRampToValueAtTime(value,time){n.events.push(['ramp',value,time]);},cancelScheduledValues(time){n.events.push(['cancel',time]);}},connect(){},disconnect(){this.disconnected=true;}};nodes.push(n);return n;},
  createBufferSource(){const source={playbackRate:{value:1},detune:{value:0},connect(){},disconnect(){this.disconnected=true;},start(time,offset){this.startTime=time;this.offset=offset;},stop(time){this.stopTime=time;}};sources.push(source);return source;},
  advance(time){this.currentTime=time;for(const source of sources)if(!source.ended&&source.stopTime<=time){source.ended=true;source.onended?.();}}
 };
 const playerFactory=(ctx,destination,options)=>new NativeMusicPlayer(ctx,destination,{...options,setTimer:()=>0,clearTimer:()=>{}});
 return {context,sources,nodes,playerFactory};
}
const meta=(id,bpm=120,meter=4,bars=16)=>({id,bpm,beats_per_bar:meter,bars});
const buffer={sampleRate:8000,numberOfChannels:1,duration:32};
function player(f){return f.playerFactory(f.context,{});}
function activate(p,f,id='a',bpm=120,meter=4,bars=16){const result=p.change(buffer,meta(id,bpm,meter,bars));f.context.advance(result.when);p.flush();return result;}

test('club transitions enter the next bar at the new native tempo; title always restarts the score',()=>{
 const a=meta('a',100),b=meta('b',148),title=meta('title',116,3,24);
 near(nextBarOffset(13.7,a,b),6*4*60/148);
 near(nextBarOffset(13.7+38.4,a,b),6*4*60/148);
 assert.equal(nextBarOffset(21,title,a),0);
 assert.equal(nextBarOffset(21,a,title),0);
 const f=fakeAudio(),p=player(f);activate(p,f,'a',100);f.context.advance(11.02);
 const plan=p.change(buffer,b,{fadeOut:2,fadeIn:2});near(plan.when,13.02);near(plan.offset,6*4*60/148);
 assert.equal(f.sources[1].startTime,plan.when);assert.equal(f.sources[1].playbackRate.value,1);assert.equal(f.sources[1].detune.value,0);
 near(p.level(p.active,plan.when),0);near(p.level(p.pending.voice,plan.when),0);
 assert.equal(p.active.id,'a');f.context.advance(plan.when);p.flush();assert.equal(p.active.id,'b');assert.equal(f.sources[0].stopTime,plan.when);
 near(p.position(),plan.offset);f.context.advance(plan.when+1);near(p.position(),plan.offset+1);
 p.dispose();
});
test('title to Elias starts from the beginning even late in the waltz',()=>{
 const f=fakeAudio(),p=player(f);activate(p,f,'title',116,3,24);f.context.advance(25);
 const result=p.change(buffer,meta('elias',100));assert.equal(result.offset,0);assert.equal(result.when,27);p.dispose();
});
test('interrupted fades discard obsolete destinations and preserve continuous active playback',()=>{
 const f=fakeAudio(),p=player(f);activate(p,f);f.context.advance(5);
 p.change(buffer,meta('b',100));const b=f.sources[1];f.context.advance(6);const level=p.level(p.active,6);
 p.cancelTransition();assert.equal(b.stopTime,6);assert.equal(p.voices.size,1);assert.ok(b.disconnected);near(p.level(p.active,6),level);f.context.advance(6.2);near(p.level(p.active,6.2),1);
 const position=p.position();const same=p.change(buffer,meta('a'));assert.equal(same.restarted,false);near(p.position(),position);assert.equal(f.sources.length,2);
 const last=p.change(buffer,meta('c',132));f.context.advance(last.when);p.flush();assert.equal(p.active.id,'c');assert.ok(![...p.voices].some(v=>v.id==='b'));
 p.dispose();
});
test('native loops retain playback rate and dispose gain/source nodes without a worklet',()=>{
 const f=fakeAudio(),p=player(f);activate(p,f);f.context.advance(65.02);near(p.position(),1);assert.equal(f.sources[0].loop,true);assert.equal(f.sources[0].playbackRate.value,1);assert.equal('audioWorklet' in f.context,false);p.dispose();assert.ok(f.sources[0].disconnected);assert.ok(f.nodes.at(-1).disconnected);
});
test('audio starts once, keeps separate channels, persists preferences, suspends and fades game over over three native bars',async()=>{
 const f=fakeAudio();let calls=0,saved;const storage={getItem(){return null;},setItem(k,v){saved=v;}};const a=new GameAudio({...f,contextFactory:()=>{calls++;return f.context;},renderer:async()=>buffer,storage});
 assert.equal(calls,0);a.update({mode:'gameplay',intervention:'elias'});await Promise.all([a.unlock(),a.unlock()]);assert.equal(calls,1);assert.equal(a.scheduled.id,themes.elias);assert.equal(Object.keys(a.channels).length,5);
 a.setPreferences({music:.2,ambience:.4,effects:.3,muted:true});assert.equal(a.channels.master.gain.value,0);assert.equal(a.channels.ambience.gain.value,.4);assert.equal(a.channels.ui.gain.value,.3);assert.equal(JSON.parse(saved).music,.2);
 a.setPreferences({muted:false});await a.setHidden(true);assert.equal(f.context.state,'suspended');await a.setHidden(false);assert.equal(f.context.state,'running');
 f.context.advance(1);a.update({mode:'gameover'});assert.equal(a.scheduled.id,null);near(a.scheduled.fade,3*4*60/100);near(f.sources[0].stopTime,1+7.2);f.context.advance(9);assert.equal(a.status.audible,null);await a.dispose();assert.equal(f.context.state,'closed');
});
test('disabled audio, unavailable context, missing resources and stale synthesis do not affect gameplay',async()=>{
 const a=new GameAudio({contextFactory:()=>{throw new Error('unavailable');}});assert.equal(await a.unlock(),false);a.update({mode:'gameplay',coins:24});assert.equal(a.wanted.id,themes.desperate);
 const muted=new GameAudio({storage:{getItem:()=>'{"muted":true}'},contextFactory:()=>assert.fail('muted must not open context')});assert.equal(await muted.unlock(),false);
 assert.deepEqual(readAudioPreferences({getItem:()=>{throw Error();}}),readAudioPreferences({getItem:()=>null}));
 const f=fakeAudio(),requests=[];const engine=new GameAudio({...f,contextFactory:()=>f.context,renderer:(id,{signal}={})=>new Promise((resolve,reject)=>{requests.push({id,resolve,reject,signal});signal?.addEventListener('abort',()=>reject(new DOMException('cancelled','AbortError')));})});await engine.unlock();engine.update({mode:'gameplay',intervention:'elias'});await new Promise(r=>setImmediate(r));requests.at(-1).resolve(buffer);await new Promise(r=>setImmediate(r));assert.equal(engine.scheduled.id,themes.elias);assert.equal(engine.player.pending.voice.id,themes.elias);assert.equal(f.sources.length,1);await engine.dispose();
 const missing=fakeAudio(),broken=new GameAudio({...missing,contextFactory:()=>missing.context,renderer:async()=>{throw Error('missing');}});await broken.unlock();await new Promise(r=>setImmediate(r));assert.ok(broken.status.error);assert.equal(missing.sources.length,0);await broken.dispose();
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
test('gambling cue starts with interaction, before the first wager',async()=>{
 const {createPokieConversation}=await import('../src/pokie-dialogue.mjs');const open=createPokieConversation(()=>({payout:0}),()=>0);const initial=open();assert.equal(initial.musicCue,'gambling');assert.equal(initial.replies[0].next().musicCue,'gambling');const unavailable=createPokieConversation(()=>null);assert.equal(unavailable().replies[0].next().musicCue,undefined);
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

test('unavailable audio leaves settings usable; closed contexts recover at the next bar',async()=>{
 const f=fakeAudio();f.context.createGain=()=>{throw Error('unavailable audio');};const broken=new GameAudio({...f,contextFactory:()=>f.context,renderer:async()=>buffer});assert.equal(await broken.unlock(),false);assert.doesNotThrow(()=>broken.setPreferences({music:.2}));assert.equal(broken.preferences.music,.2);
 const first=fakeAudio(),second=fakeAudio();let calls=0;const a=new GameAudio({contextFactory:()=>++calls===1?first.context:second.context,playerFactory:first.playerFactory,renderer:async()=>buffer});a.update({mode:'gameplay',intervention:'elias'});await a.unlock();first.context.advance(13);const before=a.player.snapshot();await first.context.close();await a.unlock();assert.equal(calls,2);near(a.scheduled.offset,nextBarOffset(before.position,before.meta,before.meta));await a.dispose();
 assert.equal(resolveMusic({mode:'gameplay',intervention:'dance',dialogue:{character:'elias'}}).id,themes.dance);
});

test('failed native source startup keeps the existing music playing and releases failed nodes',()=>{
 const f=fakeAudio(),p=player(f);activate(p,f);f.context.advance(5);
 const create=f.context.createBufferSource.bind(f.context);f.context.createBufferSource=()=>{const source=create();source.start=()=>{throw Error('unavailable buffer');};return source;};
 assert.throws(()=>p.change(buffer,meta('b')),/unavailable buffer/);assert.equal(p.active.id,'a');assert.equal(p.pending,null);assert.equal(p.voices.size,1);assert.ok(f.sources[1].disconnected);near(p.level(p.active,5.2),1);p.dispose();
});

test('next-bar handoffs wrap correctly between all fifteen club arrangements',async()=>{
 const {soundtrack}=await import('../src/audio/manifest.mjs');const club=soundtrack.filter(t=>t.beats_per_bar===4);
 for(const from of club)for(const to of club)for(let bar=0;bar<16;bar++)near(nextBarOffset(bar*4*60/from.bpm,from,to),((bar+1)%16)*4*60/to.bpm);
});

test('music requests playback buffering and repeated input does not resume a running device',async()=>{
 let options;class Context{constructor(value){options=value;}}createMusicContext(Context);assert.equal(options.latencyHint,'playback');
 const f=fakeAudio();let resumes=0;const resume=f.context.resume.bind(f.context);f.context.resume=()=>{resumes++;return resume();};
 const a=new GameAudio({...f,contextFactory:()=>f.context,renderer:async()=>buffer});await a.unlock();const before=resumes;for(let i=0;i<20;i++)await a.unlock();assert.equal(resumes,before);await a.dispose();
});
test('interrupted gain ramps hold the audio value, including the compatibility fallback',()=>{
 const f=fakeAudio(),p=player(f);activate(p,f);f.context.advance(5);p.change(buffer,meta('b'));f.context.advance(6);p.cancelTransition();
 const events=p.active.gain.events;assert.ok(events.some(e=>e[0]==='ramp'&&e[1]===.5&&e[2]===6),'Fallback must preserve the preceding ramp endpoint');
 p.change(buffer,meta('c'));f.context.advance(7);let held;
 p.active.gain.gain.cancelAndHoldAtTime=time=>{held=time;};p.cancelTransition();assert.equal(held,7);p.dispose();
});
test('gambling music is selected on the greeting before a bet is placed',async()=>{
 const {createPokieConversation}=await import('../src/pokie-dialogue.mjs');let wagers=0;const opening=createPokieConversation(()=>{wagers++;return null;})();
 assert.equal(wagers,0);assert.equal(resolveMusic({mode:'gameplay',zone:'pool',dialogue:{character:'talking-pokie',cue:opening.musicCue},gambling:opening.musicCue==='gambling'}).id,themes.gambling);
});

test('foreground and speculative music preparation share one render and failures can retry',async()=>{
 const f=fakeAudio();let renders=0,finish;
 const a=new GameAudio({...f,contextFactory:()=>f.context,renderer:()=>{renders++;return new Promise(resolve=>{finish=resolve;});}});
 const first=a.prepare(themes.title),second=a.preload(themes.title);
 assert.equal(renders,1);finish(buffer);await Promise.all([first,second]);assert.equal(renders,1);
 await a.unlock();f.context.advance(1);a.player.flush();
 await a.preload(themes.elias);assert.equal(renders,1,'audible playback must not launch speculative synthesis');
 await a.dispose();
 let attempts=0;const retry=new GameAudio({renderer:async()=>{if(++attempts===1)throw Error('failed');return buffer;}});
 await retry.preload(themes.title);await retry.preload(themes.title);assert.equal(attempts,2);await retry.dispose();
});

test('opening preparation waits for title silence and never waits on blocked autoplay',async()=>{
 const f=fakeAudio(),renders=[];const a=new GameAudio({...f,contextFactory:()=>f.context,renderer:async id=>{renders.push(id);return buffer;}});
 await a.unlock();await new Promise(resolve=>setImmediate(resolve));
 let silence; a.player.silenceForLoading=()=>new Promise(resolve=>{silence=resolve;});
 const preparing=a.prepareOpening();await new Promise(resolve=>setImmediate(resolve));assert.ok(!renders.includes(themes.elias));
 silence();await preparing;assert.ok(renders.includes(themes.elias));await a.dispose();
 const blocked=new GameAudio();blocked.context={state:'suspended'};blocked.initializing=new Promise(()=>{});
 await blocked.prepareOpening();blocked.context=null;await blocked.dispose();
});

test('loading silence fades and releases the title source before resolving',async()=>{
 const f=fakeAudio(),p=player(f);await f.context.resume();activate(p,f);f.context.advance(4);
 const voice=p.active;let done=false;const silence=p.silenceForLoading().then(()=>{done=true;});
 assert.equal(done,false);near(voice.fade.to,0);near(voice.fade.end,4.25);
 voice.source.onended();await silence;assert.equal(p.active,null);assert.equal(p.voices.size,0);assert.equal(done,true);p.dispose();
});

test('visible pool and dance areas require more than three continuous seconds, independently of player position',()=>{
 for(const zone of ['pool','dance']){
  const d=new MusicDirector(),base={mode:'gameplay',coins:100,visibleZones:{}};
  assert.equal(d.update(base,0).id,themes.normal);
  assert.equal(d.update({...base,visibleZones:{[zone]:true}},.1),null);
  assert.equal(d.update({...base,visibleZones:{[zone]:true}},3.1),null);
  assert.equal(d.update({...base,visibleZones:{[zone]:true}},3.101).id,themes[zone],'three-second eligibility must not wait for the old five-second exploration minimum');
 }
 const d=new MusicDirector(),base={mode:'gameplay',coins:100};d.update({...base,visibleZones:{pool:true}},0);
 d.update({...base,visibleZones:{}},2.9);d.update({...base,visibleZones:{pool:true}},3);
 assert.equal(d.update({...base,visibleZones:{pool:true}},6),null,'leaving the screen resets the continuous dwell');
 assert.equal(d.update({...base,visibleZones:{pool:true}},6.01).id,themes.pool);
});

test('character dialogue holds its theme for two bars at that track tempo, then resolves current state',()=>{
 const choices=[['elias',themes.elias,100],['baron',themes.baron,120],['lin-waitress',themes.staff,108],['lifeguard',themes.pool,132],['milk-mystic',themes.mystic,116]];
 for(const [character,id,bpm] of choices){
  const d=new MusicDirector(),base={mode:'gameplay',coins:100};d.update({...base,dialogue:{character}},0);
  assert.equal(d.update({...base,coins:24,dialogue:null},1),null);
  const until=1+8*60/bpm;
  assert.equal(d.update({...base,coins:176},until-.001),null,id);
  assert.equal(d.update({...base,coins:176},until).id,themes.rich,'use present balance, not the old baseline');
 }
});

test('new encounters and game over override tails; reopening dialogue restarts the two-bar hold',()=>{
 const d=new MusicDirector(),base={mode:'gameplay',coins:100};
 d.update({...base,dialogue:{character:'elias'}},0);d.update(base,1);
 assert.equal(d.update({...base,dialogue:{character:'baron'}},2).id,themes.baron);
 d.update(base,3);assert.equal(d.update({...base,mode:'gameover'},4).id,null);
 const repeat=new MusicDirector();repeat.update({...base,dialogue:{character:'elias'}},0);repeat.update(base,1);
 repeat.update({...base,dialogue:{character:'elias'}},5);repeat.update(base,6);
 assert.equal(repeat.update(base,10.79),null);assert.equal(repeat.update(base,10.8).id,themes.normal);
 const same=new MusicDirector();same.update({...base,dialogue:{character:'elias'}},0);same.update({...base,intervention:'elias'},1);
 same.update({...base,intervention:'elias'},3);assert.equal(same.update(base,4),null,'same-character departure must preserve the original hold');
 assert.equal(same.update(base,5.8).id,themes.normal);
});

test('tail and visibility dwell use suspended musical time instead of background wall time',()=>{
 const d=new MusicDirector(),base={mode:'gameplay',coins:100};d.update({...base,dialogue:{character:'elias'}},0,0);d.update(base,1,1);
 assert.equal(d.update({...base,visibleZones:{pool:true}},100,1),null);
 assert.equal(d.update({...base,visibleZones:{pool:true}},200,1),null);
 assert.equal(d.update({...base,visibleZones:{pool:true}},209,5.79),null);
 assert.equal(d.update({...base,visibleZones:{pool:true}},210,5.8).id,themes.pool);
});

test('opening welcome clears its hold immediately while later Elias conversations retain two bars',async()=>{
 const f=fakeAudio();let now=0;
 const audio=new GameAudio({...f,clock:()=>now,contextFactory:()=>f.context,renderer:async()=>buffer});
 audio.update({mode:'gameplay',dialogue:{character:'elias'},intervention:'elias'});await audio.unlock();
 f.context.advance(2);audio.update({dialogue:null});assert.ok(audio.director.tail);
 audio.endOpeningDialogue();assert.equal(audio.wanted.id,themes.normal);assert.equal(audio.director.tail,null);
 await new Promise(resolve=>setImmediate(resolve));assert.equal(audio.scheduled.id,themes.normal);
 audio.update({dialogue:{character:'elias'}});audio.update({dialogue:null});assert.ok(audio.director.tail);assert.equal(audio.wanted.id,themes.elias);
 f.context.advance(6.79);audio.update({});assert.equal(audio.wanted.id,themes.elias);
 f.context.advance(6.8);audio.update({});assert.equal(audio.wanted.id,themes.normal);await audio.dispose();
});

test('lifeguard uses the pool arrangement while other guards retain their guard theme',()=>{
 const base={mode:'gameplay',coins:100};
 assert.equal(resolveMusic({...base,dialogue:{character:'lifeguard'}}).id,themes.pool);
 assert.equal(resolveMusic({...base,intervention:'lifeguard'}).id,themes.pool);
 for(const character of ['guard','dancer-guard','practice-guard-1'])assert.equal(resolveMusic({...base,dialogue:{character}}).id,themes.guard);
});

test('pool and dance context survives dialogue and resumes after the character tail without general music',()=>{
 for(const zone of ['pool','dance']){
  const d=new MusicDirector(),base={mode:'gameplay',coins:176,visibleZones:{[zone]:true}};
  d.update(base,0);assert.equal(d.update(base,3.01).id,themes[zone]);
  assert.equal(d.update({...base,worldObscured:true,dialogue:{character:'professor'}},4),null,'unthemed dialogue retains the area theme');
  assert.equal(d.update({...base,worldObscured:true,dialogue:{character:'elias'}},5).id,themes.elias);
  assert.equal(d.update({...base,worldObscured:true,dialogue:null},6),null);
  assert.equal(d.update(base,10.79),null);
  assert.equal(d.update(base,10.8).id,themes[zone],'tail must return to the area rather than wealth-dependent exploration');
 }
});

test('conversation exit restores a visible area immediately even if entry dwell was interrupted',()=>{
 for(const zone of ['pool','dance']){
  const d=new MusicDirector(),base={mode:'gameplay',coins:100,visibleZones:{[zone]:true}};
  d.update(base,0);d.update({...base,worldObscured:true,dialogue:{character:'professor'}},.1);
  assert.equal(d.update({...base,worldObscured:true,dialogue:{character:'professor'}},10),null,'hidden world must not qualify by elapsed conversation time');
  assert.equal(d.update({...base,worldObscured:true,dialogue:null},11).id,themes[zone]);
  d.update({...base,visibleZones:{}},12);assert.equal(d.confirmedZone,null,'leaving the area must discard its context');
 }
});

test('new game resets director, area, balance and stale audio requests without replacing its context',async()=>{
 const f=fakeAudio(),audio=new GameAudio({...f,contextFactory:()=>f.context,renderer:async()=>buffer});
 await audio.unlock();audio.update({mode:'gameplay',coins:10,dialogue:{character:'lifeguard'},visibleZones:{pool:true}});
 audio.update({mode:'gameover'});const context=audio.context;audio.recovery={position:10};audio.beginNewGame();assert.equal(audio.recovery,null);
 assert.equal(audio.context,context);assert.equal(audio.wanted.id,themes.elias);assert.equal(audio.state.coins,100);assert.equal(audio.state.dialogue,null);assert.deepEqual(audio.state.visibleZones,{});assert.equal(audio.director.tail,null);assert.equal(audio.loadingOpening,true);await audio.dispose();
});

test('opening Elias handoff starts the main theme at zero, then later dialogue exits retain next-bar switching',async()=>{
 const f=fakeAudio(),a=new GameAudio({...f,contextFactory:()=>f.context,renderer:async()=>buffer});
 const settle=()=>new Promise(resolve=>setImmediate(resolve));
 a.beginNewGame();await a.unlock();await settle();
 a.update({mode:'gameplay',dialogue:{character:'elias'},intervention:'elias'});await settle();
 f.context.advance(13);a.player.flush();
 a.endOpeningDialogue();await settle();
 assert.equal(a.scheduled.id,themes.normal);assert.equal(a.scheduled.offset,0);
 assert.equal(a.wanted.startFromBeginning,undefined);
 f.context.advance(a.scheduled.when+.1);a.player.flush();
 a.update({dialogue:{character:'elias'}});await settle();
 f.context.advance(a.scheduled.when+8);a.player.flush();
 a.update({dialogue:null});
 f.context.advance(f.context.currentTime+4.8);a.update({});await settle();
 assert.equal(a.scheduled.id,themes.normal);
 assert.ok(a.scheduled.offset>0,'later returns must not restart the main theme');
 near(a.scheduled.offset,nextBarOffset(a.player.position(a.player.active,a.scheduled.when),a.player.active.meta,a.player.pending.voice.meta));
 await a.dispose();
});

test('opening start instruction survives disabled audio and does not leak into an interrupted later cue',async()=>{
 const f=fakeAudio(),a=new GameAudio({...f,contextFactory:()=>f.context,renderer:async()=>buffer});
 a.beginNewGame();a.update({mode:'gameplay',dialogue:{character:'elias'}});a.endOpeningDialogue();
 assert.equal(a.wanted.startFromBeginning,true);
 await a.unlock();await new Promise(resolve=>setImmediate(resolve));
 assert.equal(a.scheduled.offset,0);assert.equal(a.wanted.startFromBeginning,undefined);
 a.update({dialogue:{character:'baron'}});await new Promise(resolve=>setImmediate(resolve));
 assert.equal(a.wanted.startFromBeginning,undefined);
 await a.dispose();
 const g=fakeAudio(),b=new GameAudio({...g,contextFactory:()=>g.context,renderer:async()=>buffer});
 b.beginNewGame();b.update({mode:'gameplay',dialogue:{character:'elias'}});b.endOpeningDialogue();
 b.update({dialogue:{character:'baron'}});
 assert.equal(b.wanted.id,themes.baron);assert.equal(b.wanted.startFromBeginning,undefined);
 await b.dispose();
});
