import {MusicalTransport} from './transport.mjs';
import {StretchVoice} from './stretch.mjs';
export class MusicMixer{
 constructor(rate){this.rate=rate;this.transport=new MusicalTransport();this.voices=[];this.pending=null;this.stopped=false;}
 queue(event){this.pending=event;if(event.events)this.transport.events=event.events;}
 cancel(time){this.pending=null;this.transport.cancelAfter(time);}
 gain(voice,time){const f=voice.fade;return f.duration?f.from+(f.to-f.from)*Math.min(1,Math.max(0,(time-f.time)/f.duration)):f.to;}
 activate(event){for(const v of this.voices)v.fade={time:event.when,from:this.gain(v,event.when),to:0,duration:event.fade};
  if(event.buffer){const existing=this.voices.find(v=>v.id===event.id);if(existing)existing.fade.to=1;
   else this.voices.push({id:event.id,kind:event.kind,start:event.when,bpm:event.bpm,stretch:new StretchVoice(event.buffer,this.rate),fade:{time:event.when,from:0,to:1,duration:event.fade}});
  }
 }
 process(left,right,time){for(let i=0;i<left.length;i++){
   const now=time+i/this.rate;if(this.pending&&now>=this.pending.when){this.activate(this.pending);this.pending=null;}
   let l=0,r=0;for(const v of this.voices){const g=this.gain(v,now);if(g<=0&&v.fade.to===0)continue;const seconds=v.stretch.frame%v.stretch.hop!==0?0:v.kind==='title'?Math.max(0,now-v.start):((this.transport.beatAt(now)%64)+64)%64*60/v.bpm;const x=v.stretch.sample(seconds);l+=x[0]*g;r+=x[1]*g;}
   left[i]=l;right[i]=r;
  }
  this.voices=this.voices.filter(v=>v.fade.to!==0||this.gain(v,time+left.length/this.rate)>0);
 }
}
