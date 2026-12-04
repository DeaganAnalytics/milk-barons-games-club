// Ports of the recovered Python renderers. Float64 accumulation, circular mixing,
// original sample counts, SciPy SOS filtering and final quantisation are deliberate.
import {melody as M,chords as C,waltzChords,waltzMelody,waltzOrder} from './score.mjs';
import {filters} from './filters.mjs';
import {soundtrack} from './manifest.mjs';
import {numpyRandom} from './random.mjs';
export const R=44100;
const tau=2*Math.PI;
// Python round uses ties-to-even, unlike Math.round.
export function round(x){const n=Math.floor(x),r=x-n;return r===.5?n+Math.abs(n%2):Math.round(x);}
export function sosFilter(x, coefficients){
 const y=new Float64Array(x);
 for(const [b0,b1,b2,a0,a1,a2] of coefficients){let z1=0,z2=0;for(let i=0;i<y.length;i++){const v=y[i],o=(b0*v+z1)/a0;z1=b1*v-a1*o+z2;z2=b2*v-a2*o;y[i]=o;}}
 return y;
}
function filter(x,type,cut){const c=filters[type+':'+cut];if(!c)throw new Error('Missing filter '+type+':'+cut);return sosFilter(x,c);}
export function renderPCM(id){
 const meta=soundtrack.find(t=>t.id===id);if(!meta||meta.source.endsWith('.html')||meta.source.endsWith('.js'))throw new Error('Unknown PCM arrangement: '+id);
 const N=round(meta.loop_seconds*R),channels=id==='milk_baron_waltz_16bit'?1:2,out=Array.from({length:channels},()=>new Float64Array(N));
 const step=30/meta.bpm,rng=numpyRandom(id.includes('service')||id.includes('milkmaid')||id.includes('little_more')||id.includes('divine')?12:42,id.includes('divine')?128465605917055588629439743773232655321n:undefined);
 // Mystic starts after the rejected guard consumed 381024 uniform draws, as in recovery.
 function add(x,t,pan=0){const start=round(t*R),l=Math.sqrt((1-pan)/2),r=Math.sqrt((1+pan)/2);for(let i=0;i<x.length;i++){const j=(start+i)%N;if(channels===1)out[0][j]+=x[i];else{out[0][j]+=x[i]*l;out[1][j]+=x[i]*r;}}}
 function samples(d,floor=false){return new Float64Array(floor?Math.max(2,Math.floor(d*R)):round(d*R));}
 function noise(d,kind,lo,hi,floor=false){let x=samples(d,floor);for(let i=0;i<x.length;i++)x[i]=kind==='normal'?rng.normal():kind==='binary'?rng.binary():2*rng.uniform()-1;return filter(x,hi?'bandpass':'highpass',hi?[lo,hi]:lo);}
 function staffTone(n,t,d,v,w='triangle',cut=2200,pan=0){if(!n)return;let x=samples(d);let mean=0;for(let i=0;i<x.length;i++){const z=i/R,q=tau*440*2**((n-69)/12)*z;x[i]=w==='square'?Math.sign(Math.sin(q)):w==='pulse'?((q%tau)<tau*.25?1:-1):w==='triangle'?2/Math.PI*Math.asin(Math.sin(q)):Math.sin(q);mean+=x[i];}if(w==='pulse'){mean/=x.length;for(let i=0;i<x.length;i++)x[i]-=mean;}x=filter(x,'lowpass',cut);for(let i=0;i<x.length;i++){const z=i/R;x[i]*=v*Math.min(1,z/.007)*Math.exp(-2.4*z/d)*Math.min(1,(d-z)/.018);}add(x,t,pan);}
 function staffDrum(t,v,d){let x=noise(d,'binary',1100,6500);for(let i=0;i<x.length;i++){const z=i/R;x[i]=(x[i]+.25*Math.sin(tau*180*z))*Math.exp(-5*z/d)*v;}add(x,t);}
 function gambleTone(n,t,d,v,kind='piano',pan=0){if(!n)return;const x=samples(d),f=440*2**((n-69)/12);for(let i=0;i<x.length;i++){const z=i/R,q=tau*f*z;let y,a,e;if(kind==='piano'){y=Math.sin(q)+.4*Math.sin(2*q)+.17*Math.sin(3*q)+.08*Math.sin(5*q);a=.006;e=Math.exp(-3*z/d);}else if(kind==='brass'){y=0;for(let k=1;k<7;k++)if(f*k<4500)y+=Math.sin(q*k)/k;a=.025;e=Math.exp(-.8*z/d);}else{y=Math.sin(q)+.12*Math.sin(2*q);a=.009;e=Math.exp(-1.6*z/d);}x[i]=y*e*v*Math.min(1,z/a)*Math.min(1,(d-z)/Math.min(.10,d*.25));}add(x,t,pan);}
 function gambleNoise(t,d,v,lo,hi){const x=noise(d,'normal',lo,hi);for(let i=0;i<x.length;i++)x[i]*=Math.exp(-5*i/R/d)*v;add(x,t);}
 function gambleKick(t,v){const x=samples(.16);for(let i=0;i<x.length;i++){const z=i/R;x[i]=Math.sin(tau*(45*z+80*.025*(1-Math.exp(-z/.025))))*Math.exp(-z/.04)*v;}add(x,t);}
 const cas=id==='dairy_attraction_casanova_v5';
 function wealthNote(n,t,d,v,kind,pan=0){if(!n)return;const x=samples(d),f=440*2**((n-69)/12);for(let i=0;i<x.length;i++){const z=i/R,p=tau*f*z;let y,decay=3;if(kind==='lead'){y=0;for(const k of cas?[1,3,5]:[1,3,5,7])if(k*f<(cas?2600:3500))y+=Math.sin(k*p)/k;}else if(kind==='pluck'){y=cas?Math.sin(p)+.45*Math.sin(2*p)*Math.exp(-z*24)+.2*Math.sin(3*p)*Math.exp(-z*35):Math.sin(p)+.4*Math.sin(2*p)*Math.exp(-z*22);decay=cas?9:8;}else y=Math.sin(p)+(cas?.15:.2)*Math.sin(3*p);x[i]=v*y*Math.min(z/.006,1)*Math.min((d-z)/(cas?.025:.018),1)*Math.exp(-decay*z);}add(x,t,pan);}
 function wealthPerc(t,k){const d=cas?.095:.09;let x=k==='kick'?new Float64Array(Math.floor(d*R)):noise(d,'normal',cas?900:1000,6500,cas);for(let i=0;i<x.length;i++){const z=i/R;x[i]=k==='kick'?(cas?.13:.15)*Math.sin(tau*(45*z+(cas?70:80)*.025*(1-Math.exp(-z/.025))))*Math.exp(-z*43):x[i]*(cas?.035:.055)*Math.exp(-z*65);}add(x,t);}
 function mysticTone(n,t,d,v,typ='tri',cut=2000,pan=0,det=0){if(!n)return;let x=samples(d,true);for(let i=0;i<x.length;i++){const phase=i/R*440*2**((n-69+det)/12);x[i]=typ==='tri'?2/Math.PI*Math.asin(Math.sin(tau*phase)):typ==='pulse'?(phase%1<.25?1:-1):Math.sin(tau*phase);}x=filter(x,'lowpass',cut);for(let i=0;i<x.length;i++){const z=i/R;x[i]*=v*Math.min(z/.008,1)*Math.exp(-2.8*z/d)*Math.min((d-z)/.012,1);}add(x,t,pan);}
 function mysticDrum(t,k){let x=k==='kick'?new Float64Array(Math.floor(.09*R)):noise(.09,'uniform',2500);for(let i=0;i<x.length;i++){const z=i/R;x[i]=(k==='kick'?Math.sin(tau*(48*z+65*.025*(1-Math.exp(-z/.025))))*.16:x[i]*.045)*Math.exp(-z/(k==='hat'?.018:.035));}add(x,t);}
 if(id==='milk_baron_waltz_16bit'){
  const beat=60/116;
  function tone(m,b,d,v,kind,cut){let x=samples(d*beat),f=440*2**((m-69)/12);for(let i=0;i<x.length;i++){const p=tau*f*i/R;let y=0;for(let k=1;k<Math.min(25,Math.floor(R/2/f));k+=2)y+=kind==='square'?Math.sin(k*p)/k*4/Math.PI:(-1)**((k-1)/2)*Math.sin(k*p)/k**2*8/Math.PI**2;x[i]=y;}x=filter(x,'lowpass',cut);const last=(x.length-1)/R;for(let i=0;i<x.length;i++){const z=i/R;x[i]*=v*Math.min(z/.009,1)*Math.exp(-2.7*z/Math.max(last,.01))*Math.min(1,(last-z)/.018);}add(x,b*beat);}
  function drum(b,low){const x=new Float64Array(Math.floor(.09*R)),f0=low?130:900,f1=low?43:160,k=Math.log(f1/f0)/.07;for(let i=0;i<x.length;i++){const z=i/R;x[i]=Math.sin(tau*f0*Math.expm1(k*z)/k)*Math.exp(-z*65)*(low?.11:.025);}add(x,b*beat);}
  for(let i=0;i<waltzOrder.length;i++){const j=waltzOrder[i],b=i*3,[root,...ch]=waltzChords[j];tone(root,b,.85,.25,'triangle',1400);tone(root+12,b,.6,.045,'triangle',1400);drum(b,true);for(const k of [1,2]){for(const m of ch)tone(m,b+k,.72,.065,'triangle',1800);drum(b+k,false);}const ns=waltzMelody[j],ds=ns.length===4?.75:1;let pos=b;for(const m of ns){if(m!==null){tone(m,pos,ds*.92,.12,'square',2100);tone(m-12,pos,ds*.75,.045,'triangle',1400);}pos+=ds;}}
  const dry=out[0].slice(),delay=Math.floor(.12*R);for(let i=0;i<N;i++)out[0][i]+=.045*dry[(i-delay+N)%N];
 }else for(let b=0;b<16;b++)for(let s=0;s<8;s++){
  const n=M[b][s],c=C[b],t=(b*8+s)*step,root=c[0]-12;
  if(['at_your_service_retro_v3','a_little_more_than_milk_v2','more_than_a_milkmaid'].includes(id)){
   const stage=id==='at_your_service_retro_v3'?0:id==='a_little_more_than_milk_v2'?1:2;
   staffTone(n,t,step*[.85,.96,.98][stage],[.13,.115,.12][stage],'square',[1250,1050,1250][stage],.1);staffTone(n,t,step*[.65,.88,.96][stage],[.055,.065,.075][stage],'triangle',stage===0?2400:2200,.1);
   if(stage===2&&n&&s%2===0){const hs=[];for(const m of c)for(const k of [0,1,2,3])if(n-(m+12*k)>=3&&n-(m+12*k)<=9)hs.push(m+12*k);const h=(hs.length?hs:[n-12]).reduce((a,v)=>Math.abs(n-v-4)<Math.abs(n-a-4)?v:a);staffTone(h,t,step*1.85,.065,'triangle',2000,-.22);}
   if(stage===2&&n&&[3,7].includes(s))staffTone(n+12,t+step*.5,step*.42,.023,'triangle',3000,.38);
   if(s%2===0)staffTone([root,c[1]-12,c[2]-12,c[1]-12][s/2],t,step*[1.8,1.95,1.95][stage],[.24,.21,.23][stage],'triangle',1300,-.1);
   if([1,5].includes(s))for(const m of [...c,c[0]+14])staffTone(m<60?m+12:m,t,step*[1.4,1.65,1.85][stage],[.035,.035,.049][stage],'triangle',1800,-.35);
   if([3,7].includes(s)){if(stage===1)staffTone(c[2]+12,t,step*1.3,.032,'triangle',2400,.35);if(stage===2){staffTone(c[2]+12,t,step*.48,.05,'triangle',2400,.35);staffTone(c[1]+12,t+step*.5,step*.48,.037,'triangle',2400,.28);}}
   if([2,6].includes(s))staffDrum(t,[.055,.028,.039][stage],.12);if(s%2)staffDrum(t,[.025,.012,.012][stage],.045);
  }else if(['the_house_always_wins','the_cream_of_society_v2'].includes(id)){
   const cream=id==='the_cream_of_society_v2';
   if(cream){gambleTone(n,t,step*.90,.14,'brass',.12);gambleTone(n?n-12:0,t,step*.88,.065,'brass');if([0,4].includes(s))gambleTone(c[2]+12,t,step*1.5,.055,'piano',.25);}else{gambleTone(n,t,step*.85,.17,'piano',.12);gambleTone(n?n-12:0,t,step*.55,.035,'piano');}
   if(s%2===0){gambleTone([root,c[1]-12,c[2]-12,c[1]-12][s/2],t,step*1.65,.22,'bass',-.12);gambleKick(t,cream?(s%4===0?.13:.065):(s%4===0?.10:.045));}else{for(const m of c)gambleTone(m+12,t,step*(cream?.72:.6),.045,cream?'brass':'piano',-.35);gambleNoise(t,.065,.09,4000,10000);}if([2,6].includes(s))gambleNoise(t,.13,.13,900,6500);if(s===7)gambleTone(c[2]+12,t,step*.4,.055,'brass',.35);
  }else if(id==='the_divine_dairy_unsettling'){
   mysticTone(n,t,step*.87,.14,'tri',2600);mysticTone(n,t,step*.55,.045,'pulse',1800);if(n)mysticTone(n,t+step*1.5,step*.85,.024,'tri',1800,.5,.10);
   if(s%2===0){mysticTone(root+(s===4?7:0),t,step*1.55,.18,'tri',1300);mysticDrum(t,[0,4].includes(s)?'kick':'hat');}else for(const m of c.slice(1))mysticTone(m,t,step*.75,.065,'tri',1700,-.2);if([3,7,11,14].includes(b)&&s===6)mysticTone(c[2]+13,t,step*1.6,.038,'sine',2200,.3);
  }else if(cas){
   wealthNote(n,t,step*.68,.19,'pluck',.15);wealthNote(n,t,step*.42,.055,'lead',.1);
   if([0,2,4,6].includes(s)){const pitch=root+([2,6].includes(s)?7:0);if([3,11].includes(b)&&[4,6].includes(s)){wealthNote(pitch,t,step*.82,.22,'bass');wealthNote(pitch,t+step,step*.82,.22,'bass');}else if(b>=8&&b<=10&&[2,6].includes(s)){wealthNote(pitch,t,step*.82,.22,'bass');wealthNote(pitch,t+step,step*.82,.19,'bass');}else wealthNote(pitch,t,step*1.3,.22,'bass');}
   if(s%2)for(const a of c.slice(1))wealthNote(a+12,t,step*.52,.075,'pluck',-.3);if(s===7&&!n)wealthNote(c[2]+12,t,step*.4,.07,'pluck',.3);if([0,4].includes(s))wealthPerc(t,'kick');if([2,6].includes(s))wealthPerc(t,'snap');
  }else if(id==='skimming_the_bottom'){
   wealthNote(n,t,step*.72,.13,'lead',.1);if(s%2===0){wealthNote(root+(s===4?7:0),t,step*.9,.19,'bass');wealthNote(root,t+step*.65,step*.3,.08,'bass');}if(s%2){wealthNote(c[1],t,step*.65,.065,'pluck',-.2);wealthNote(c[2],t,step*.65,.05,'pluck',.2);}if([3,7].includes(s))wealthNote(c[0]+12,t,step*.4,.035,'pluck');if([0,4].includes(s))wealthPerc(t,'kick');
  }else{
   wealthNote(n?n-12:0,t,step*.94,.15,'lead',.12);wealthNote(n,t,step*.85,.028,'pluck',-.15);if(s%2===0){const bass=[root,root-2,root-3,root-5][s/2];wealthNote(bass,t,step*1.55,.23,'bass');wealthNote(bass,t+step*1.6,step*.32,.07,'bass');}if([0,4].includes(s))for(const a of c.slice(1))wealthNote(a,t,step*3.7,.048,'bass',-.25);if([3,7].includes(s))wealthNote(c[1]+12,t,step*.85,.035,'pluck',.25);if([0,4].includes(s))wealthPerc(t,'kick');
  }
 }
 let peak=0;for(const c of out)for(const x of c)peak=Math.max(peak,Math.abs(x));
 const waltz=channels===1,limit=waltz?.85:['the_house_always_wins','the_cream_of_society_v2'].includes(id)?.75:['at_your_service_retro_v3','a_little_more_than_milk_v2','more_than_a_milkmaid'].includes(id)?.78:.88;
 const gain=waltz?limit/peak:limit/Math.max(limit,peak);
 const quantise=waltz||cas||id==='skimming_the_bottom'||id==='udder_desperation_v2';
 return {sampleRate:R,channels:out.map(c=>Float32Array.from(c,x=>quantise?Math.trunc(x*gain*32767)/32768:x*gain)),duration:N/R};
}
