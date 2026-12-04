import {soundtrack,renderTrack,AuditionPlayer,musicalPosition,compositionOffset} from '../../src/audio/library.mjs';
const $=id=>document.getElementById(id),cache=new Map();
let player,current=soundtrack[0],request=0,controller;
for(const t of soundtrack)for(const id of ['track','destination','state']){
 const o=document.createElement('option');o.value=t.id;
 o.textContent=id==='state'?`${t.trigger} — ${t.title}`:t.title;$(id).append(o);
}
function cancel(){request++;controller?.abort();controller=null;}
function metadata(){
 const t=soundtrack.find(t=>t.id===$('track').value);
 $('metadata').textContent=`${t.bpm} BPM · ${t.bars} bars · ${t.beats_per_bar}/4 · ${t.loop_seconds.toFixed(3)} seconds`;
 $('reference').src=`./recovery/${t.approved}`;
 $('checksum').textContent=`Approved SHA-256: ${t.approved_sha256}`;
}
async function buffer(id,signal){
 if(cache.has(id))return cache.get(id);
 const rendered=await renderTrack(id,{signal});
 // Keep at most two completed buffers (~25 MB worst case); pending workers are
 // cancelled when a new selection supersedes them.
 if(cache.size>=2)cache.delete(cache.keys().next().value);
 cache.set(id,rendered);return rendered;
}
async function play(id,preserve=false){
 cancel();const token=request;controller=new AbortController();const signal=controller.signal;
 try{
  if(!player){const Context=globalThis.AudioContext||globalThis.webkitAudioContext;if(!Context)throw new Error('Web Audio is unavailable in this browser');player=new AuditionPlayer(new Context());}
  await player.context.resume();if(token!==request)return;
  $('reference').pause();$('status').textContent='Synthesizing…';
  const rendered=await buffer(id,signal);if(token!==request)return;
  const next=soundtrack.find(t=>t.id===id),offset=preserve?compositionOffset(player.position,current,next):0;
  current=next;player.setVolume(+$('volume').value);player.setLoop($('loop').checked);
  await player.play(rendered,offset);if(token!==request)return;
  $('track').value=id;metadata();$('status').textContent=`Playing ${current.title}`;
 }catch(error){if(token===request)$('status').textContent=error.message;}
}
$('track').onchange=()=>{cancel();player?.stop();metadata();$('status').textContent='Ready. Select Play.';};
$('play').onclick=()=>{
 if(player?.buffer&&current.id===$('track').value){cancel();$('reference').pause();player.play().then(()=>$('status').textContent=`Playing ${current.title}`).catch(e=>$('status').textContent=e.message);}
 else play($('track').value);
};
$('pause').onclick=()=>{cancel();player?.pause();$('reference').pause();$('status').textContent='Paused';};
$('stop').onclick=()=>{cancel();player?.stop();$('reference').pause();$('reference').currentTime=0;$('status').textContent='Stopped';};
$('loop').onchange=()=>{player?.setLoop($('loop').checked);$('reference').loop=$('loop').checked;};
$('volume').oninput=()=>{player?.setVolume(+$('volume').value);$('reference').volume=+$('volume').value;};
$('reference').onplay=()=>{cancel();player?.pause();$('status').textContent='Playing approved reference';};
$('reference').onerror=()=>{$('status').textContent='Approved reference could not load. Check the local recovery/approved directory.';};
$('transition').onclick=()=>play($('destination').value,true);
$('simulate').onclick=()=>play($('state').value,true);
const display=setInterval(()=>{
 const {bar,beat}=musicalPosition(player?.position??0,current);
 $('position').textContent=`${current.bpm} BPM · Bar ${bar} · Beat ${beat}`;
},100);
document.addEventListener('visibilitychange',()=>{if(document.hidden){cancel();player?.pause();$('reference').pause();$('status').textContent='Paused while hidden; select Play to resume.';}});
window.addEventListener('pagehide',()=>{cancel();clearInterval(display);player?.dispose();});
metadata();$('reference').loop=true;$('reference').volume=.5;
