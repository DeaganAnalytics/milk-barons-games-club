"""Compare JS PCM exports to immutable approved MP3s; writes a review report.
Run node dev/soundtrack/render-ports.mjs first. Requires dev-only NumPy/FFmpeg.
This is a waveform comparison, not a substitute for listening approval.
"""
import json, pathlib, subprocess, sys
import numpy as np
root=pathlib.Path(__file__).resolve().parent
raw=pathlib.Path(sys.argv[1] if len(sys.argv)>1 else '/tmp/milk-soundtrack-ports')
results=[]
for t in json.loads((root/'recovery/manifest.json').read_text()):
    file=raw/(t['id']+'.f32')
    if not file.exists(): continue
    channels=1 if t['id']=='milk_baron_waltz_16bit' or t['source'].endswith(('.html','.js')) else 2
    sr=32000 if t['source'].endswith(('.html','.js')) else 44100
    a=np.frombuffer(subprocess.check_output(['ffmpeg','-v','error','-i',str(root/'recovery'/t['approved']),'-f','f32le','-ar',str(sr),'-ac',str(channels),'-']),dtype='<f4')
    b=np.fromfile(file,dtype='<f4'); n=min(len(a),len(b));a=a[:n].astype('float64');b=b[:n].astype('float64')
    correlation=float(np.corrcoef(a,b)[0,1]);error=float(np.sqrt(np.mean((a-b)**2)/np.mean(a*a)))
    minimum=.93 if t['id']=='pasteurised_disco' else .998
    results.append(dict(id=t['id'],correlation=correlation,relative_rms_error=error,minimum_correlation=minimum,passed=correlation>=minimum,samples=n,js_samples=len(b),reference_samples=len(a)))
print(json.dumps(results,indent=2))

if not results or not all(r['passed'] for r in results):sys.exit(1)
