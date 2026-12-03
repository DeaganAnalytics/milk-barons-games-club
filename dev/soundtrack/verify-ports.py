"""Execute immutable Python recipes with output capture; compare pre-encoder PCM.
Only for development. Does not run FFmpeg or overwrite approved recordings.
Run `node dev/soundtrack/render-ports.mjs` first.
"""
import json, pathlib, runpy, subprocess, sys
import numpy as np
import scipy.io.wavfile
root=pathlib.Path(__file__).resolve().parent
source=root/'recovery/source'
sys.path.insert(0,str(source))
raw=pathlib.Path(sys.argv[1] if len(sys.argv)>1 else '/tmp/milk-soundtrack-ports')
wavs={};results=[]
def write(path,sr,x):
    wavs[str(path)]=x.astype('float64')/32768

def capture(args,**kwargs):
    track=pathlib.Path(args[-1]).stem
    if 'input' in kwargs:
        oracle=np.frombuffer(kwargs['input'],dtype='<f4').astype('float64')
    else:
        oracle=wavs[args[args.index('-i')+1]].reshape(-1)
    actual=np.fromfile(raw/(track+'.f32'),dtype='<f4').astype('float64')
    assert len(actual)==len(oracle),(track,len(actual),len(oracle))
    error=float(np.sqrt(np.mean((actual-oracle)**2)/np.mean(oracle**2)))
    maximum=float(np.max(np.abs(actual-oracle)))
    result=dict(id=track,samples=len(actual),relative_rms_error=error,max_absolute_error=maximum,passed=error<1e-5)
    results.append(result)

original_write=scipy.io.wavfile.write;original_run=subprocess.run
try:
    scipy.io.wavfile.write=write;subprocess.run=capture
    # Temporary WAV deletion in the recovered scripts expects a file; intercept
    # unlink only for the known generated temporary files.
    original_unlink=pathlib.Path.unlink
    pathlib.Path.unlink=lambda self,*a,**kw: None if str(self) in wavs else original_unlink(self,*a,**kw)
    for script in ['waltzretro.py','gambling.py','staff.py','mystic.py','casanova.py','wealth.py']:
        runpy.run_path(str(source/script))
finally:
    scipy.io.wavfile.write=original_write;subprocess.run=original_run;pathlib.Path.unlink=original_unlink
print(json.dumps(results,indent=2))
if len(results)!=10 or not all(r['passed'] for r in results):sys.exit(1)
