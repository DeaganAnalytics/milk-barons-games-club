# Recovered wealth.py and final Udder Desperation V2 revision.
import numpy as np, subprocess
from scipy.io.wavfile import write
from scipy.signal import butter,sosfilt
from common import M,C,R,OUT
for mode,bpm in [('skimming_the_bottom',112),('udder_desperation_v2',104)]:
 step=30/bpm; N=round(128*step*R); y=np.zeros((N,2)); rng=np.random.default_rng(42)
 def add(t,x,pan=0):
  ix=(round(t*R)+np.arange(len(x)))%N; y[ix,0]+=x*np.sqrt((1-pan)/2); y[ix,1]+=x*np.sqrt((1+pan)/2)
 def note(n,t,d,v,kind,pan=0):
  if not n:return
  z=np.arange(round(d*R))/R; f=440*2**((n-69)/12); p=2*np.pi*f*z
  if kind=='lead': x=sum(np.sin(k*p)/k for k in [1,3,5,7] if k*f<3500); decay=3
  elif kind=='brass': x=np.sin(p)+.48*np.sin(2*p)+.25*np.sin(3*p); decay=3
  elif kind=='pluck': x=np.sin(p)+.4*np.sin(2*p)*np.exp(-z*22); decay=8
  else: x=np.sin(p)+.2*np.sin(3*p); decay=3
  env=np.minimum(z/.006,1)*np.minimum((d-z)/.018,1)*np.exp(-decay*z); add(t,v*x*env,pan)
 def perc(t,k):
  z=np.arange(int(.09*R))/R
  if k=='kick': x=.15*np.sin(2*np.pi*(45*z+80*.025*(1-np.exp(-z/.025))))*np.exp(-z*43)
  else: x=.055*sosfilt(butter(2,[1000,6500],fs=R,btype='bandpass',output='sos'),rng.normal(size=len(z)))*np.exp(-z*65)
  add(t,x)
 for b,(mel,c) in enumerate(zip(M,C)):
  for s,n in enumerate(mel):
   t=(b*8+s)*step; root=c[0]-12
   if mode=='skimming_the_bottom':
    note(n,t,step*.72,.13,'lead',.1)
    if s%2==0:note(root+(7 if s==4 else 0),t,step*.9,.19,'bass');note(root,t+step*.65,step*.3,.08,'bass')
    if s%2:note(c[1],t,step*.65,.065,'pluck',-.2);note(c[2],t,step*.65,.05,'pluck',.2)
    if s in [3,7]:note(c[0]+12,t,step*.4,.035,'pluck')
    if s in [0,4]:perc(t,'kick')
   else:
    note(n-12 if n else 0,t,step*.94,.15,'lead',.12)
    note(n if n else 0,t,step*.85,.028,'pluck',-.15)
    if s%2==0:
     bass=[root,root-2,root-3,root-5][s//2]
     note(bass,t,step*1.55,.23,'bass')
     note(bass,t+step*1.6,step*.32,.07,'bass')
    if s in [0,4]:
     for a in c[1:]:note(a,t,step*3.7,.048,'bass',-.25)
    if s in [3,7]:note(c[1]+12,t,step*.85,.035,'pluck',.25)
    if s in [0,4]:perc(t,'kick')
 y*=.88/max(np.max(np.abs(y)),.88); wav=OUT/'wealth.tmp.wav';write(wav,R,(y*32767).astype(np.int16));subprocess.run(['ffmpeg','-loglevel','error','-y','-i',str(wav),'-b:a','192k',str(OUT/(mode+'.mp3'))],check=True);wav.unlink()
