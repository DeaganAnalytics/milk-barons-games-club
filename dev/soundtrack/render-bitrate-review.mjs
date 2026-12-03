// Development-only: Node + FFmpeg. Production game playback is unchanged.
import {mkdirSync, writeFileSync, readFileSync, statSync, rmSync} from 'node:fs';
import {resolve, join} from 'node:path';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {soundtrack} from '../../src/audio/manifest.mjs';
import {renderPCM} from '../../src/audio/pcm.mjs';
const output=resolve(process.argv[2]??'dev/soundtrack/bitrate-review');
mkdirSync(output,{recursive:true});
function run(command,args){const r=spawnSync(command,args,{encoding:'utf8'});if(r.status!==0)throw Error(r.stderr||r.error||command+' failed');return r.stdout;}
const id=process.argv[3]??'milk_baron_waltz_16bit',track=soundtrack.find(track=>track.id===id);
if(!track)throw Error('Unknown track '+id);
const prefix=id==='milk_baron_waltz_16bit'?'title-waltz':id.replaceAll('_','-');
const pcm=renderPCM(id),raw=join(output,'master.f32'),channels=pcm.channels.length;
const interleaved=new Float32Array(pcm.channels[0].length*channels);
for(let i=0;i<pcm.channels[0].length;i++)for(let ch=0;ch<channels;ch++)interleaved[i*channels+ch]=pcm.channels[ch][i];
writeFileSync(raw,Buffer.from(interleaved.buffer));
const input=['-f','f32le','-ar',String(pcm.sampleRate),'-ac',String(channels),'-i',raw];
const master=join(output,prefix+'-master.wav');
run('ffmpeg',['-v','error','-y',...input,'-c:a','pcm_s16le',master]);
const sha=file=>createHash('sha256').update(readFileSync(file)).digest('hex');
const files=[];
for(const bitrate of [64,96,128]){
 const name=`${prefix}-${bitrate}kbps.mp3`,file=join(output,name);
 run('ffmpeg',['-v','error','-y',...input,'-c:a','libmp3lame','-b:a',bitrate+'k','-write_xing','1','-id3v2_version','3',file]);
 const info=JSON.parse(run('ffprobe',['-v','error','-show_streams','-show_format','-of','json',file]));
 const stream=info.streams[0];
 if(stream.codec_name!=='mp3'||stream.channels!==channels||+stream.sample_rate!==44100||+stream.bit_rate!==bitrate*1000)throw Error('Invalid encode '+name);
 // Decode to verify gapless length and non-silent, finite output, not only headers.
 const decoded=join(output,'decoded.f32');run('ffmpeg',['-v','error','-y','-i',file,'-f','f32le',decoded]);
 const bytes=readFileSync(decoded),samples=new Float32Array(bytes.buffer,bytes.byteOffset,bytes.byteLength/4);
 if(samples.length!==interleaved.length||!samples.every(Number.isFinite)||!samples.some(x=>Math.abs(x)>.01))throw Error('Invalid decoded PCM '+name);
 rmSync(decoded);
 files.push({file:name,kbps:bitrate,bytes:statSync(file).size,sha256:sha(file),decoded_samples:samples.length});
}
rmSync(raw);
const manifest={track:id,title:track.title,source:'src/audio/pcm.mjs',bpm:track.bpm,bars:track.bars,meter:track.beats_per_bar+'/4',sample_rate:44100,channels,seconds:pcm.duration,encoder:run('ffmpeg',['-version']).split('\n')[0],master:{file:prefix+'-master.wav',bytes:statSync(master).size,sha256:sha(master)},files};
writeFileSync(join(output,'manifest.json'),JSON.stringify(manifest,null,2)+'\n');
const audio=(file,mime)=>`data:${mime};base64,${readFileSync(join(output,file)).toString('base64')}`;
const cards=files.map(f=>`<section><h2>${f.kbps} kbps MP3</h2><p>${(f.bytes/1024).toFixed(1)} KiB · ${f.bytes.toLocaleString('en-US')} bytes</p><audio controls preload="none" src="${audio(f.file,'audio/mpeg')}"></audio><p><a download="${f.file}" href="${audio(f.file,'audio/mpeg')}">Download MP3</a></p></section>`).join('\n');
writeFileSync(join(output,'comparison.html'),`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${track.title} · bitrate comparison</title><style>body{margin:0;background:#14271e;color:#f4edd9;font:17px/1.5 system-ui}main{max-width:800px;padding:24px;margin:auto}h1{font: bold 32px Georgia;color:#e5c58b}section{border:1px solid #758b73;border-radius:12px;padding:16px;margin:16px 0;background:#243c2c}h2{margin:0}audio{width:100%;margin-top:8px}a{color:#efd19a}</style><main><h1>${track.title}</h1><p>${track.bpm} BPM · ${track.bars} bars · ${pcm.duration.toFixed(2)} seconds · original ${channels===1?'mono':'stereo'}</p><p>The same JavaScript-rendered master encoded at three constant MP3 bitrates. Identical arrangement and source level; no EQ, normalisation or musical edits. Only one player plays at a time. Compare on headphones at the same device volume.</p>${cards}<section><h2>Lossless reference</h2><p>${(statSync(master).size/1024).toFixed(1)} KiB · 16-bit PCM WAV</p><audio controls preload="none" src="${audio(prefix+'-master.wav','audio/wav')}"></audio></section><p>This standalone page works offline after download. These samples do not change the game. MP3 encoder padding is described in the file header; decoded duration was verified against the master. Browser gapless looping still needs device testing before migration.</p><p>${channels===1?'Mono is faithful to this track. Stereo arrangements need a separate bitrate judgement.':'Stereo is preserved at every bitrate. The bitrate is the total for both channels, not per channel.'}</p></main><script>for(const player of document.querySelectorAll('audio'))player.addEventListener('play',()=>{for(const other of document.querySelectorAll('audio'))if(other!==player)other.pause();});</script></html>`);
writeFileSync(join(output,'README.txt'),`${track.title} bitrate review\n\nOpen comparison.html in a browser. It is self-contained and works offline.\nAll three MP3s derive from the same JavaScript PCM render; no audio processing beyond MP3 encoding. The lossless WAV reference is included. Original ${channels===1?'mono':'stereo'}, 44100 Hz, ${pcm.duration} seconds.\n\nRebuild from repository root:\nnode dev/soundtrack/render-bitrate-review.mjs ${output} ${id}\n\nRequires Node and FFmpeg with libmp3lame for development only. No new game/runtime dependencies. Existing JavaScript compositions and immutable approved recordings are untouched.\n\nBefore migrating: compare stereo arrangements too, and test gapless loops, seeks and fades on Firefox Android. Adaptive selection and fades remain feasible using browser-native audio on GitHub Pages.\n`);
console.log(JSON.stringify(manifest,null,2));
