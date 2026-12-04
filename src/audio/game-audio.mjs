import {GameAudio} from './engine.mjs';
let storage;try{storage=globalThis.localStorage;}catch{/* Storage may be disabled. */}
let inherited;
try{if(globalThis.parent!==globalThis)inherited=globalThis.parent?.__milkBaronsAudio;}catch{/* Standalone or unrelated parent. */}
const hub=inherited??{owner:globalThis,listeners:new Set()};
if(!hub.audio)hub.audio=new GameAudio({storage,onStatus:status=>{for(const listener of hub.listeners)listener(status);}});
export const audio=hub.audio;
export const sharedAudio=hub.owner!==globalThis;
if(typeof window!=='undefined')window.__milkBaronsAudio=hub;
const update=status=>{
 if(typeof document==='undefined')return;
 const label=document.getElementById('audio-status');
 if(label)label.textContent=status.error??(status.context==='running'?'Audio enabled.':'Tap or press a key to enable audio.');
};
hub.listeners.add(update);
if(typeof window!=='undefined')window.addEventListener('pagehide',event=>{if(!event.persisted)hub.listeners.delete(update);});
