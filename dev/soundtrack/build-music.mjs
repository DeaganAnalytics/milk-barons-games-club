// Offline development build only. Requires Node, FFmpeg and the test browser.
import {mkdirSync,readFileSync,writeFileSync,statSync,mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {renderPCM} from '../../src/audio/pcm.mjs';
import {soundtrack} from '../../src/audio/manifest.mjs';
const output=resolve('assets/music'),scratch=mkdtempSync(join(tmpdir(),'music-build-'));
mkdirSync(output,{recursive:true});
function run(command,args,env=process.env){const r=spawnSync(command,args,{env,encoding:'utf8',maxBuffer:16*1024*1024});if(r.status!==0)throw Error(r.stderr||r.stdout||String(r.error));return r.stdout;}
try {
 const formats=new Map();
 for(const track of soundtrack.filter(t=>t.source.endsWith('.py'))){
  const r=renderPCM(track.id),channels=r.channels.length,data=new Float32Array(r.channels[0].length*channels);
  for(let i=0;i<r.channels[0].length;i++)for(let ch=0;ch<channels;ch++)data[i*channels+ch]=r.channels[ch][i];
  writeFileSync(join(scratch,track.id+'.f32'),Buffer.from(data.buffer));formats.set(track.id,{sampleRate:r.sampleRate,channels,samples:r.channels[0].length});
 }
 process.stdout.write(run('bash',['scripts/browser-tests.sh'],{...process.env,BROWSER_TEST_FILE:'dev/soundtrack/render-release-browser.mjs',MUSIC_PCM_DIRECTORY:scratch}));
 for(const row of JSON.parse(readFileSync(join(scratch,'webaudio.json'))))formats.set(row.id,row);
 const tracks=[];
 for(const track of soundtrack){
  const f=formats.get(track.id),input=join(scratch,track.id+'.f32'),file=join(output,track.id+'.mp3'),decoded=join(scratch,'decoded.f32');
  run('ffmpeg',['-v','error','-y','-f','f32le','-ar',String(f.sampleRate),'-ac',String(f.channels),'-i',input,'-c:a','libmp3lame','-b:a','64k','-write_xing','1',file]);
  const probe=JSON.parse(run('ffprobe',['-v','error','-show_streams','-of','json',file])).streams[0];
  run('ffmpeg',['-v','error','-y','-i',file,'-f','f32le',decoded]);
  if(probe.codec_name!=='mp3'||probe.channels!==f.channels||+probe.bit_rate!==64000||statSync(decoded).size!==f.samples*f.channels*4)throw Error('Invalid encoding '+track.id);
  tracks.push({id:track.id,file:track.id+'.mp3',kbps:64,channels:f.channels,sample_rate:f.sampleRate,samples:f.samples,loop_seconds:f.samples/f.sampleRate,bytes:statSync(file).size,pcm_sha256:createHash('sha256').update(readFileSync(input)).digest('hex'),sha256:createHash('sha256').update(readFileSync(file)).digest('hex')});
 }
 writeFileSync(join(output,'manifest.json'),JSON.stringify({format:'MP3 CBR 64 kbps',web_audio_percussion_seed:42,encoder:run('ffmpeg',['-version']).split('\n')[0],tracks},null,2)+'\n');
 console.log('Built and decoded-verified all 16 tracks:',tracks.reduce((sum,t)=>sum+t.bytes,0),'bytes');
} finally {rmSync(scratch,{recursive:true,force:true});}
