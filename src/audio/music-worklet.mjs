import {MusicMixer} from './mixer.mjs';
class ClubMusicProcessor extends AudioWorkletProcessor{
 constructor(){super();this.mixer=new MusicMixer(sampleRate);const activate=this.mixer.activate.bind(this.mixer);this.mixer.activate=event=>{activate(event);this.port.postMessage({type:'active',id:event.id});};this.port.onmessage=({data})=>{if(data.type==='cancel')this.mixer.cancel(data.time);else if(data.type==='clear'){this.mixer.voices=[];this.mixer.pending=null;}else this.mixer.queue(data);};}
 process(inputs,outputs){const out=outputs[0];this.mixer.process(out[0],out[1]??out[0],currentTime);return true;}
}
registerProcessor('club-music',ClubMusicProcessor);
