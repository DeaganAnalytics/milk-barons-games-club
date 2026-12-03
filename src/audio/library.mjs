import {soundtrack} from './manifest.mjs';
import {renderOriginal,webAudioIds} from './original-webaudio.mjs';
export {soundtrack};
export function musicalPosition(seconds,track){
 const beat=seconds*track.bpm/60;
 return {bar:Math.floor(beat/track.beats_per_bar)%track.bars+1,beat:Math.floor(beat%track.beats_per_bar)+1};
}
export function compositionOffset(seconds,from,to){
 if(from.beats_per_bar!==4||to.beats_per_bar!==4)return 0;
 return (seconds/from.loop_seconds%1)*to.loop_seconds;
}
export async function renderTrack(id,{signal,OfflineContext=globalThis.OfflineAudioContext,workerFactory=()=>new Worker(new URL('./pcm-worker.mjs',import.meta.url),{type:'module'})}={}){
 if(!soundtrack.some(t=>t.id===id))throw new Error('Unknown soundtrack arrangement: '+id);
 if(signal?.aborted)throw new DOMException('Synthesis cancelled','AbortError');
 if(webAudioIds.includes(id)){const buffer=await renderOriginal(id,OfflineContext);if(signal?.aborted)throw new DOMException('Synthesis cancelled','AbortError');return buffer;}
 // Heavy sample synthesis stays off the mobile UI thread. One worker per request,
 // terminated on success or error. No Python or recording fetch is used here.
 const worker=workerFactory();let abort;
 try{const result=await new Promise((resolve,reject)=>{abort=()=>reject(new DOMException('Synthesis cancelled','AbortError'));signal?.addEventListener('abort',abort,{once:true});worker.onmessage=({data})=>data.error?reject(new Error(data.error)):resolve(data);worker.onerror=()=>reject(new Error('Soundtrack synthesis worker failed'));worker.postMessage(id);});
  const context=new OfflineContext(result.channels.length,result.channels[0].length,result.sampleRate);
  const buffer=context.createBuffer(result.channels.length,result.channels[0].length,result.sampleRate);result.channels.forEach((c,i)=>buffer.copyToChannel(c,i));return buffer;
 }finally{signal?.removeEventListener('abort',abort);worker.terminate();}
}
// Stage 1 audition playback only. Adaptive transport and game integration are
// deliberately deferred until the converted arrangements receive listening approval.
export class AuditionPlayer{
 constructor(context){this.context=context;this.gain=context.createGain();this.gain.connect(context.destination);this.gain.gain.value=.5;this.source=null;this.buffer=null;this.offset=0;this.started=0;this.loop=true;this.serial=0;}
 get position(){if(!this.buffer)return 0;const p=this.offset+(this.source?Math.max(0,this.context.currentTime-this.started):0);return this.loop?p%this.buffer.duration:Math.min(p,this.buffer.duration);}
 setVolume(v){if(!Number.isFinite(v)||v<0||v>1)throw new RangeError('Volume must be between 0 and 1');this.gain.gain.setTargetAtTime(v,this.context.currentTime,.02);}
 async play(buffer=this.buffer,offset=this.offset){if(!buffer)return;this.pause();this.buffer=buffer;this.offset=offset%buffer.duration;const token=++this.serial;await this.context.resume();if(token!==this.serial)return;const source=this.context.createBufferSource();source.buffer=buffer;source.loop=this.loop;source.connect(this.gain);this.source=source;this.started=this.context.currentTime;source.onended=()=>{source.disconnect();if(this.source===source){this.source=null;this.offset=0;}};source.start(0,this.offset);}
 pause(){this.serial++;this.offset=this.position;if(this.source){const source=this.source;this.source=null;source.stop();source.disconnect();}}
 stop(){this.pause();this.offset=0;}
 setLoop(value){this.loop=Boolean(value);if(this.source)this.source.loop=this.loop;}
 async dispose(){this.stop();this.gain.disconnect();await this.context.close();}
}
