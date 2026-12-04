# Original browser render recipe for the original five and the approved guard.
from playwright.sync_api import sync_playwright
from pathlib import Path
import base64, subprocess, shutil, os
from common import ROOT,OUT
names=['dairy_aristocracy','skimmy_dipping','pasteurised_disco','outstanding_debts','his_dairy_majesty','the_dairy_guard_baron_variant']
with sync_playwright() as p:
 executable=os.environ.get('CHROMIUM_PATH') or shutil.which('chromium') or shutil.which('chromium-browser')
 opts={'args':['--no-sandbox']} if executable else {}
 if executable:opts['executable_path']=executable
 b=p.chromium.launch(**opts);page=b.new_page();page.set_content((ROOT/'source'/'milk_baron_theme_studio.html').read_text());page.add_script_tag(content=(ROOT/'source'/'guard.js').read_text())
 for i,name in enumerate(names):
  data=page.evaluate('''async i=>{mode=i;step=60/(i===5?120:tracks[i][1])/2;const sr=32000,N=Math.ceil(128*step*sr);ac=new OfflineAudioContext(1,N,sr);master=ac.createGain();master.gain.value=.65;master.connect(ac.destination);for(let j=0;j<128;j++){let bar=Math.floor(j/8),s=j%8;const fn=i===5?arrangeGuard:arrange;fn(melody[bar][s],chords[bar],s,j*step)}const out=await ac.startRendering();const x=out.getChannelData(0),bytes=new Uint8Array(x.length*2),dv=new DataView(bytes.buffer);for(let j=0;j<x.length;j++)dv.setInt16(j*2,Math.max(-32767,Math.min(32767,x[j]*32767)),true);let str='';for(let j=0;j<bytes.length;j+=16384)str+=String.fromCharCode(...bytes.subarray(j,j+16384));return btoa(str)}''',i)
  raw=base64.b64decode(data);dest=OUT/(name+'.mp3');subprocess.run(['ffmpeg','-y','-loglevel','error','-f','s16le','-ar','32000','-ac','1','-i','pipe:0','-b:a','128k',str(dest)],input=raw,check=True);print(dest.name,flush=True)
 b.close()
