// Windowed overlap-add with waveform-similarity alignment. Grains play at their
// original sample rate (pitch); only their musical position/spacing changes.
// No oscillator replacement, playbackRate pitch-shift or unsynchronised melodies.
export class StretchVoice{
 constructor(buffer,outputRate,{window=2048,hop=512,search=96}={}){this.buffer=buffer;this.rate=outputRate;this.window=window;this.hop=hop;this.search=search;this.frame=0;this.grains=[];this.ratio=buffer.sampleRate/outputRate;this.output=new Float32Array(2);this.weights=Float32Array.from({length:window},(_,i)=>Math.sin(Math.PI*(i+.5)/window)**2);}
 read(channel,position){const data=this.buffer.channels[Math.min(channel,this.buffer.channels.length-1)],n=data.length;position=((position%n)+n)%n;const i=Math.floor(position),f=position-i;return data[i]*(1-f)+data[(i+1)%n]*f;}
 grain(seconds){let start=seconds*this.buffer.sampleRate;const previous=this.grains.at(-1);
  if(previous){const expected=previous.start+this.hop*this.ratio;
   // Exact-rate playback stays sample-continuous; at changing tempi, search a
   // bounded +/- 3 ms neighbourhood rather than sliding the composition freely.
   if(Math.abs(start-expected)<.05)start=expected;
   else{
    const correlation=o=>{let xy=0,xx=1e-12,yy=1e-12;for(let j=0;j<96;j+=4){const a=this.read(0,expected+j*this.ratio),b=this.read(0,start+o+j*this.ratio);xy+=a*b;xx+=a*a;yy+=b*b;}return xy/Math.sqrt(xx*yy);};
    let best=-Infinity,offset=0;
    for(let o=-this.search;o<=this.search;o+=12){const score=correlation(o);if(score>best){best=score;offset=o;}}
    const coarse=offset;
    for(let o=Math.max(-this.search,coarse-11);o<=Math.min(this.search,coarse+11);o++){const score=correlation(o);if(score>best){best=score;offset=o;}}
    // Sub-sample peak interpolation avoids phase jitter on sustained notes.
    const before=correlation(offset-1),after=correlation(offset+1),curve=before-2*best+after;
    if(curve<0)offset+=Math.max(-.5,Math.min(.5,.5*(before-after)/curve));
    start+=offset;
   }
  }
  this.grains.push({start,frame:this.frame});
 }
 sample(seconds){if(this.frame%this.hop===0)this.grain(seconds);let left=0,right=0,weight=0;
  for(const g of this.grains){const age=this.frame-g.frame;if(age>=this.window)continue;const w=this.weights[age],p=g.start+age*this.ratio;left+=w*this.read(0,p);right+=w*this.read(1,p);weight+=w;}
  this.frame++;if(this.grains[0]&&this.frame-this.grains[0].frame>=this.window)this.grains.shift();this.output[0]=left/weight;this.output[1]=right/weight;return this.output;
 }
}
