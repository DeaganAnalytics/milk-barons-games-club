import {melody,chords} from "./score.mjs";
export const webAudioIds = ["dairy_aristocracy", "skimmy_dipping", "pasteurised_disco", "outstanding_debts", "his_dairy_majesty", "the_dairy_guard_baron_variant"];
// Keep percussion randomness independent of the game's NPC/dialogue RNG.
export function audioRandom(seed){
 if(seed===undefined){const entropy=new Uint32Array(1);if(globalThis.crypto?.getRandomValues)crypto.getRandomValues(entropy);else entropy[0]=(Date.now()^(performance.now()*1000))>>>0;seed=entropy[0];}
 let state=seed||0x9e3779b9;
 return ()=>{state^=state<<13;state^=state>>>17;state^=state<<5;return ((state>>>0)+.5)/4294967296;};
}
export async function renderOriginal(id, OfflineContext = globalThis.OfflineAudioContext, random = audioRandom()) {
 const mode=webAudioIds.indexOf(id); if(mode<0) throw new Error("Unknown Web Audio arrangement");
 const bpm=[132,132,140,100,120,120][mode],step=30/bpm;
 const ac=new OfflineContext(1,Math.ceil(128*step*32000),32000),master=ac.createGain();
 master.gain.value=.65;master.connect(ac.destination);
function tone(n,t,d,type,v,cut,attack=.009){if(!n)return;const o=ac.createOscillator(),a=ac.createGain(),f=ac.createBiquadFilter();o.type=type;o.frequency.value=440*2**((n-69)/12);f.type='lowpass';f.frequency.value=cut??(type==='square'?2100:1400);a.gain.setValueAtTime(0,t);a.gain.linearRampToValueAtTime(v,t+attack);a.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(f);f.connect(a);a.connect(master);o.start(t);o.stop(t+d+.02)}
function drum(t,low){const o=ac.createOscillator(),a=ac.createGain();o.frequency.setValueAtTime(low?130:900,t);o.frequency.exponentialRampToValueAtTime(low?43:160,t+.07);a.gain.setValueAtTime(low?.15:.045,t);a.gain.exponentialRampToValueAtTime(.001,t+.09);o.connect(a);a.connect(master);o.start(t);o.stop(t+.1)}
function noise(t,d,v,cut){const b=ac.createBuffer(1,Math.ceil(ac.sampleRate*d),ac.sampleRate),x=b.getChannelData(0);for(let i=0;i<x.length;i++)x[i]=(random()*2-1);const o=ac.createBufferSource(),f=ac.createBiquadFilter(),a=ac.createGain();o.buffer=b;f.type='highpass';f.frequency.value=cut;a.gain.setValueAtTime(v,t);a.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(f);f.connect(a);a.connect(master);o.start(t)}
function arrange(n,c,s,t){const root=c[0]-12,even=s%2===0; if(mode===0){tone(n,t,step*.87,'square',.095);if(n)tone(n-12,t,step*.65,'triangle',.04);if(even){tone(root+(s===4?7:0),t,step*1.5,'triangle',.23);drum(t,s%4===0)}else{tone(c[1],t,step*.65,'triangle',.09);tone(c[2],t,step*.65,'triangle',.07)}if(s===3||s===7)tone(c[2]+12,t,step*.65,'triangle',.045);}
else if(mode===1){tone(n,t,step*.72,'triangle',.15,3200);if(n){tone(n+12,t,step*.22,'sine',.065,5000);tone(n-12,t+step*.18,step*.4,'sine',.035)}if(even){tone(root+(s===4?7:0),t,step*1.4,'sine',.23);drum(t,s===0||s===4)}else{for(const m of c)tone(m+12,t,step*.38,'triangle',.045,2200);noise(t,.045,.035,3500)}if(s===3||s===7)tone(c[2]+24,t,step*.4,'sine',.05);}
else if(mode===2){tone(n,t,step*.86,'square',.09,3000);if(n)tone(n+12,t,step*.55,'triangle',.04,4000);tone(root+(even?0:12),t,step*.75,'sawtooth',.12,850);if(even){drum(t,true);if(s===2||s===6)noise(t,.12,.12,1000)}else{noise(t,.08,.07,5000);for(const m of c)tone(m+12,t,step*.6,'sawtooth',.035,2400)}}
else if(mode===3){if(n){tone(n-12,t,step*.98,'triangle',.13,1500,.025);tone(n,t,step*.9,'sine',.035,2000,.025)}if(s===0){tone(root-12,t,step*7.8,'sine',.19,700,.05);for(const m of c){tone(m,t,step*7.8,'triangle',.055,1400,.08);tone(m+12,t,step*7.8,'sine',.025,1600,.08)}}if(s===4)tone(root+7,t,step*3.7,'triangle',.07,800,.04);if(s===7)tone(c[2]+12,t,step*.85,'sine',.045);}
else{if(n){tone(n,t,step*.9,'sawtooth',.095,1900,.018);tone(n-12,t,step*.88,'square',.055,1200,.018)}if(even){tone(root+(s===4?7:0),t,step*1.65,'triangle',.23);tone(root+12,t,step*.9,'sawtooth',.065,900);drum(t,s%4===0)}else{for(const m of c)tone(m+12,t,step*.72,'sawtooth',.045,1600);if(s===3||s===7)noise(t,.08,.035,1800)}if(s===0||s===4)tone(c[2]+12,t,step*1.5,'triangle',.065,2500);}}
// Original guard variant, extracted from the prior Web Audio render.
// Uses tone, drum and noise from milk_baron_theme_studio.html.
function arrangeGuard(n,c,s,t){
 const root=c[0]-12;
 if(n){tone(n,t,step*.76,'sawtooth',.085,1700,.012);tone(n-12,t,step*.78,'square',.075,1300,.012)}
 if(s%2===0){tone(root+(s===4?7:0),t,step*1.55,'triangle',.23);tone(root+12,t,step*.75,'sawtooth',.06,900);drum(t,s%4===0)}
 else{for(const m of c)tone(m,t,step*.65,'sawtooth',.045,1400);if(s===3||s===7)noise(t,.07,.025,1800)}
}

 for(let j=0;j<128;j++){const b=Math.floor(j/8),s=j%8;(mode===5?arrangeGuard:arrange)(melody[b][s],chords[b],s,j*step);}
 return ac.startRendering();
}
