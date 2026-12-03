import {renderPCM} from './pcm.mjs';
self.onmessage=({data:id})=>{try{const result=renderPCM(id);self.postMessage(result,result.channels.map(c=>c.buffer));}catch(error){self.postMessage({error:error.message});}};
