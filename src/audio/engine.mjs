import {renderTrack,soundtrack} from './library.mjs';
import {MusicalTransport} from './transport.mjs';
import {MusicDirector,themes,musicTiming} from './music-state.mjs';
export const defaultAudioPreferences={muted:false,master:.8,music:.5,ambience:.6,effects:.6};
const preferenceKey='milk-barons-audio-v1';
export function readAudioPreferences(storage){try{const saved=JSON.parse(storage?.getItem(preferenceKey)??'null');return cleanPreferences(saved??{});}catch{return {...defaultAudioPreferences};}}
export function cleanPreferences(values){const result={...defaultAudioPreferences};for(const key of ['master','music','ambience','effects'])if(Number.isFinite(values[key]))result[key]=Math.max(0,Math.min(1,values[key]));if(typeof values.muted==='boolean')result.muted=values.muted;return result;}
export class GameAudio{
 constructor({contextFactory=()=>new (globalThis.AudioContext||globalThis.webkitAudioContext)(),nodeFactory=(ctx)=>new AudioWorkletNode(ctx,'club-music',{numberOfInputs:0,numberOfOutputs:1,outputChannelCount:[2]}),renderer=renderTrack,storage,timing={},clock=()=>performance.now()/1000,onStatus=()=>{}}={}){
  this.contextFactory=contextFactory;this.nodeFactory=nodeFactory;this.renderer=renderer;this.storage=storage;this.clock=clock;this.onStatus=onStatus;this.preferences=readAudioPreferences(storage);this.state={mode:'title',coins:100};this.timing={...musicTiming,...timing};this.director=new MusicDirector(this.timing);this.cache=new Map();this.preloads=new Map();this.transport=new MusicalTransport();this.revision=0;this.pending=null;this.audible=null;this.disposed=false;this.update({});
 }
 get status(){return {available:!this.error,context:this.context?.state??'locked',desired:this.wanted?.id??null,audible:this.audible,scheduled:this.scheduled?.id??null,beat:this.context?this.transport.beatAt(this.context.currentTime):0,bpm:this.context?this.transport.tempoAt(this.context.currentTime):132,preferences:{...this.preferences},error:this.error??null};}
 notify(){this.onStatus(this.status);}
 update(patch){if(this.disposed)return;this.state={...this.state,...patch};const next=this.director.update(this.state,this.clock());if(next){this.wanted=next;if(this.node)this.transition(next);}return this.wanted;}
 async preload(id){
  if(this.preferences.muted||this.disposed||this.cache.has(id))return;
  if(this.preloads.has(id))return this.preloads.get(id).task;
  const controller=new AbortController();
  const task=this.renderer(id,{signal:controller.signal}).then(buffer=>{if(!this.disposed)this.remember(id,buffer);return buffer;}).catch(()=>undefined).finally(()=>this.preloads.delete(id));
  this.preloads.set(id,{task,controller});return task;
 }
 remember(id,buffer){if(this.cache.has(id))this.cache.delete(id);while(this.cache.size>=2)this.cache.delete(this.cache.keys().next().value);this.cache.set(id,buffer);}
 async unlock(){if(this.disposed||this.preferences.muted||this.processingFailed)return false;
  if(this.context?.state==='closed'){const old=this.context;this.transport=new MusicalTransport(this.transport.tempoAt(old.currentTime),0,this.transport.beatAt(old.currentTime));this.node?.disconnect();for(const channel of Object.values(this.channels??{}))channel.disconnect();this.context=null;this.node=null;this.channels=null;this.scheduled=null;}
  if(!this.initializing&&!this.context){this.initializing=this.initialize().finally(()=>{this.initializing=null;});}
  // Retry resume inside *this* gesture even if a previous autoplay-blocked
  // initialization is still awaiting its first resume promise (e.g. Restart).
  try{const resume=this.context?.resume();resume?.catch(()=>{});
   await this.initializing;if(!this.context||!this.node)return false;await resume;this.error=null;if(!this.pending&&this.scheduled?.id!==this.wanted?.id)this.transition(this.wanted);this.notify();return this.context.state==='running';}
  catch(error){this.error='Audio could not start. Tap a control to retry.';this.notify();return false;}
 }
 async initialize(){let context;try{context=this.contextFactory();this.context=context;
   const master=context.createGain(),music=context.createGain(),ambience=context.createGain(),gameplay=context.createGain(),ui=context.createGain();
   this.channels={master,music,ambience,gameplay,ui};master.connect(context.destination);for(const channel of [music,ambience,gameplay,ui])channel.connect(master);this.applyPreferences();
   // resume() is invoked within the initiating user gesture, before loading code.
   const resume=context.resume();resume.catch(()=>{});await context.audioWorklet.addModule(new URL('./music-worklet.mjs',import.meta.url));await resume;
   if(this.disposed){await context.close();return;}this.node=this.nodeFactory(context);this.node.connect(music);this.node.onprocessorerror=()=>{this.processingFailed=true;this.error='Music processing stopped. The game remains playable.';this.notify();};
   this.node.port.onmessage=({data})=>{if(data.type==='active'){this.audible=data.id;if(data.id===this.wanted?.id&&this.wanted.priority>=5)this.director.since=this.clock();this.notify();}};
   context.onstatechange=()=>this.notify();this.transition(this.wanted);
  }catch(error){this.node?.disconnect();for(const channel of Object.values(this.channels??{}))channel.disconnect();await context?.close().catch(()=>{});this.context=null;this.node=null;this.channels=null;this.error='Audio is unavailable. The game remains playable.';this.notify();throw error;}
 }
 async transition(cue){if(!cue||!this.node||this.disposed||this.processingFailed||this.context?.state==='closed')return;const revision=++this.revision;this.pending?.abort();this.pending=null;const context=this.context,now=context.currentTime;this.transport.cancelAfter(now);this.node.port.postMessage({type:'cancel',time:now});
  if(!cue.id){const title=this.scheduled?.id===themes.title,seconds=title?this.timing.gameOverBars*3*60/116:this.transport.timeForBeat(this.transport.beatAt(now)+this.timing.gameOverBars*4,now)-now;this.scheduled={id:null,when:now,fade:seconds};this.node.port.postMessage({when:now,fade:seconds,id:null});return;}
  const controller=new AbortController();this.pending=controller;
  try{let buffer=this.cache.get(cue.id);if(!buffer){buffer=this.preloads.has(cue.id)?await this.preloads.get(cue.id).task:await this.renderer(cue.id,{signal:controller.signal});if(!buffer)throw new Error("Missing soundtrack arrangement");if(revision!==this.revision||this.disposed)return;this.remember(cue.id,buffer);}
   if(revision!==this.revision||this.disposed)return;const meta=soundtrack.find(t=>t.id===cue.id),title=meta.beats_per_bar===3,previousTitle=!this.clubStarted;
   let when=context.currentTime+.04;
   if(!title&&this.clubStarted)when=this.transport.boundary(context.currentTime,cue.priority===1?.25:cue.align==='bar'?4:1,.04);
   if(!title){if(previousTitle){this.transport=new MusicalTransport(meta.bpm,when,0);this.clubStarted=true;}else this.transport.schedule(meta.bpm,when,cue.fade);this.transport.prune(context.currentTime);}
   const channels=Array.from({length:buffer.numberOfChannels},(_,i)=>buffer.getChannelData(i).slice());
   const event={when,fade:title||previousTitle?this.timing.title:cue.fade,id:cue.id,kind:title?'title':'club',bpm:meta.bpm,buffer:{sampleRate:buffer.sampleRate,channels},events:this.transport.events};
   this.scheduled={id:cue.id,when};this.node.port.postMessage(event,channels.map(c=>c.buffer));this.error=null;this.notify();
  }catch(error){if(error.name!=='AbortError'&&revision===this.revision){this.error='Music could not load. The game remains playable.';this.notify();}}
  finally{if(this.pending===controller)this.pending=null;}
 }
 applyPreferences(){if(!this.channels||!this.context)return;const p=this.preferences,t=this.context.currentTime;for(const [name,value] of Object.entries({master:p.muted?0:p.master,music:p.music,ambience:p.ambience,gameplay:p.effects,ui:p.effects}))this.channels[name].gain.setTargetAtTime(value,t,.025);}
 setPreferences(patch){this.preferences=cleanPreferences({...this.preferences,...patch});try{this.storage?.setItem(preferenceKey,JSON.stringify(this.preferences));}catch{/* Private or full storage must not prevent play. */}this.applyPreferences();this.notify();return this.preferences;}
 async setHidden(hidden){if(!this.context)return;try{if(hidden)await this.context.suspend();else if(!this.preferences.muted)await this.unlock();}catch{this.error='Tap a control to resume audio.';this.notify();}}
 // Extension point: ambience and interface effects have separate gain channels.
 // Only the pre-existing camera buzz uses this API; no new effects are introduced.
 async playEffect(url,channel='gameplay'){if(!this.context||this.preferences.muted||!this.channels[channel])return;try{const response=await fetch(url);if(!response.ok)return;const buffer=await this.context.decodeAudioData(await response.arrayBuffer());if(this.disposed)return;const source=this.context.createBufferSource();source.buffer=buffer;source.connect(this.channels[channel]);source.onended=()=>source.disconnect();source.start();}catch{/* Missing SFX must never affect dialogue. */}}
 async dispose(){this.disposed=true;this.revision++;this.pending?.abort();this.pending=null;for(const p of this.preloads.values())p.controller.abort();this.preloads.clear();this.cache.clear();this.node?.port.postMessage({type:'clear'});this.node?.disconnect();for(const channel of Object.values(this.channels??{}))channel.disconnect();await this.context?.close().catch(()=>{});}
}
