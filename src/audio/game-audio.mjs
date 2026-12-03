import {GameAudio} from './engine.mjs';
let storage;try{storage=globalThis.localStorage;}catch{/* Storage may be disabled. */}
export const audio=new GameAudio({storage,onStatus:status=>{
 if(typeof document==='undefined')return;const label=document.getElementById('audio-status');if(label)label.textContent=status.error??(status.context==='running'?'Audio enabled.':'Tap or press a key to enable audio.');
}});
