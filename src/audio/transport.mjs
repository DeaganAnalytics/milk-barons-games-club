// Musical time is measured in quarter-note beats. AudioContext time freezes on
// suspension, so background interruptions do not advance the composition.
export class MusicalTransport {
 constructor(bpm=132,time=0,beat=0){this.events=[{time,beat,from:bpm,to:bpm,duration:0}];}
 segment(time){return this.events.findLast(e=>e.time<=time)??this.events[0];}
 tempoAt(time){const e=this.segment(time),x=Math.max(0,time-e.time);return e.from+(e.to-e.from)*Math.min(1,e.duration?x/e.duration:1);}
 beatAt(time){const e=this.segment(time),x=Math.max(0,time-e.time),r=Math.min(x,e.duration);return e.beat+(e.duration?(e.from*r+(e.to-e.from)*r*r/(2*e.duration)+e.to*Math.max(0,x-e.duration)):e.to*x)/60;}
 schedule(bpm,time,duration=0){if(!(bpm>0)||!Number.isFinite(bpm)||!Number.isFinite(time)||!Number.isFinite(duration)||duration<0)throw new RangeError('Invalid musical tempo');const beat=this.beatAt(time),from=this.tempoAt(time);this.events=this.events.filter(e=>e.time<time);this.events.push({time,beat,from,to:bpm,duration});}
 cancelAfter(time){this.events=this.events.filter((e,i)=>i===0||e.time<=time);}
 timeForBeat(target,start){let low=start,high=start+Math.max(1,target-this.beatAt(start))*60/40+5;for(let i=0;i<45;i++){const mid=(low+high)/2;if(this.beatAt(mid)<target)low=mid;else high=mid;}return high;}
 boundary(time,quantum=1,lead=.06){const start=time+lead,target=Math.ceil((this.beatAt(start)-1e-9)/quantum)*quantum;return this.timeForBeat(target,start);}
 prune(time){const active=this.events.indexOf(this.segment(time));if(active>0)this.events.splice(0,active);}
}
