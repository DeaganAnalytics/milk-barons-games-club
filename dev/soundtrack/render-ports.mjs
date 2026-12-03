// Development-only PCM export for objective comparison. No production dependency.
import {mkdirSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {renderPCM} from '../../src/audio/pcm.mjs';
import {soundtrack} from '../../src/audio/manifest.mjs';
const destination=process.argv[2]??'/tmp/milk-soundtrack-ports';mkdirSync(destination,{recursive:true});
for(const track of soundtrack.filter(t=>t.source.endsWith('.py'))){const start=performance.now(),r=renderPCM(track.id),data=new Float32Array(r.channels[0].length*r.channels.length);for(let i=0;i<r.channels[0].length;i++)r.channels.forEach((c,ch)=>data[i*r.channels.length+ch]=c[i]);writeFileSync(join(destination,track.id+'.f32'),Buffer.from(data.buffer));console.log(track.id,Math.round(performance.now()-start)+'ms');}
