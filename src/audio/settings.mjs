import {audio,sharedAudio} from './game-audio.mjs';
const panel=document.getElementById('audio-settings');
document.getElementById('music-settings').addEventListener('click',()=>{panel.showModal();document.dispatchEvent(new Event('audio-settings-open'));audio.unlock();});
for(const name of ['master','music','ambience','effects']){const input=document.getElementById('audio-'+name);input.value=audio.preferences[name];input.addEventListener('input',()=>audio.setPreferences({[name]:+input.value}));}
const mute=document.getElementById('audio-muted');mute.checked=audio.preferences.muted;mute.addEventListener('change',()=>{audio.setPreferences({muted:mute.checked});if(!mute.checked)audio.unlock();});
panel.addEventListener('keydown',event=>event.stopPropagation());
document.addEventListener('pointerdown',()=>audio.unlock(),{passive:true});
document.addEventListener('keydown',event=>{if(!event.ctrlKey&&!event.metaKey&&!event.altKey)audio.unlock();},{passive:true});
document.addEventListener('visibilitychange',()=>audio.setHidden(document.hidden));
window.addEventListener('pageshow',()=>{if(!document.hidden&&audio.context)audio.unlock();});
window.addEventListener('pagehide',event=>{if(event.persisted)audio.setHidden(true);else if(!sharedAudio)audio.dispose();});
// Idle prewarming does not open an audible AudioContext or bypass autoplay.
const prewarm=async()=>{if(audio.state.mode==='title'&&!document.getElementById('title-menu').hasAttribute('aria-busy'))await audio.preload('milk_baron_waltz_16bit');};
if(globalThis.requestIdleCallback)requestIdleCallback(prewarm,{timeout:3000});else setTimeout(prewarm,500);
