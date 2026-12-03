# Recovered Casanova V5 render, path changes only and unused variants removed.
import numpy as np, subprocess
from scipy.io.wavfile import write
from scipy.signal import butter,sosfilt
from common import M,C,R,OUT
bpm=132
step=30/bpm; N=round(128*step*R); y=np.zeros((N,2)); rng=np.random.default_rng(42)
def add(t,x,pan=0):
 ix=(round(t*R)+np.arange(len(x)))%N; y[ix,0]+=x*np.sqrt((1-pan)/2); y[ix,1]+=x*np.sqrt((1+pan)/2)
def note(n,t,d,v,kind,pan=0):
 if not n:return
 z=np.arange(round(d*R))/R; f=440*2**((n-69)/12); p=2*np.pi*f*z
 if kind=='lead': x=sum(np.sin(k*p)/k for k in [1,3,5] if k*f<2600); decay=3
 elif kind=='pluck': x=np.sin(p)+.45*np.sin(2*p)*np.exp(-z*24)+.2*np.sin(3*p)*np.exp(-z*35); decay=9
 elif kind=='organ': x=np.sin(p)+.38*np.sin(2*p)+.24*np.sin(3*p); decay=2
 else: x=np.sin(p)+.15*np.sin(3*p); decay=3
 env=np.minimum(z/.006,1)*np.minimum((d-z)/.025,1)*np.exp(-decay*z); add(t,v*x*env,pan)
def perc(t,k):
 z=np.arange(int(.095*R))/R
 if k=='kick': x=.13*np.sin(2*np.pi*(45*z+70*.025*(1-np.exp(-z/.025))))*np.exp(-z*43)
 else: x=.035*sosfilt(butter(2,[900,6500],fs=R,btype='bandpass',output='sos'),rng.normal(size=len(z)))*np.exp(-z*65)
 add(t,x)
for b,(mel,c) in enumerate(zip(M,C)):
 for s,n in enumerate(mel):
  t=(b*8+s)*step
  note(n,t,step*.68,.19,'pluck',.15); note(n,t,step*.42,.055,'lead',.1)
  if s in [0,2,4,6]:
   pitch=c[0]-12+(7 if s in [2,6] else 0)
   if b in [3,11] and s in [4,6]:
    note(pitch,t,step*.82,.22,'bass');note(pitch,t+step,step*.82,.22,'bass')
   elif 8 <= b <= 10 and s in [2,6]:
    note(pitch,t,step*.82,.22,'bass');note(pitch,t+step,step*.82,.19,'bass')
   else:note(pitch,t,step*1.3,.22,'bass')
  if s in [1,3,5,7]:
   for a in c[1:]:note(a+12,t,step*.52,.075,'pluck',-.3)
  if s==7 and n==0:note(c[2]+12,t,step*.4,.07,'pluck',.3)
  if s in [0,4]:perc(t,'kick')
  if s in [2,6]:perc(t,'snap')
y*=.88/max(np.max(np.abs(y)),.88); wav=OUT/'casanova.tmp.wav'; write(wav,R,(y*32767).astype(np.int16)); subprocess.run(['ffmpeg','-loglevel','error','-y','-i',str(wav),'-b:a','192k',str(OUT/'dairy_attraction_casanova_v5.mp3')],check=True); wav.unlink()
