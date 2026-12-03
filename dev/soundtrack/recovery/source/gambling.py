# Recovered newtracks.py gambling branch and the Cream of Society V2 patch.
import numpy as np, subprocess
from scipy.signal import butter,sosfilt
from common import M,C,R as sr,OUT
for cream,bpm,name in [(False,148,'the_house_always_wins'),(True,140,'the_cream_of_society_v2')]:
 rng=np.random.default_rng(42)
 step=30/bpm; N=round(128*step*sr); out=np.zeros((N,2))
 def add(x,t,pan=0):
  i=(round(t*sr)+np.arange(len(x)))%N; out[i,0]+=x*np.sqrt((1-pan)/2);out[i,1]+=x*np.sqrt((1+pan)/2)
 def tone(n,t,d,v,kind='piano',pan=0):
  if not n:return
  x=np.arange(round(d*sr))/sr; f=440*2**((n-69)/12); q=2*np.pi*f*x
  if kind=='piano': y=np.sin(q)+.4*np.sin(2*q)+.17*np.sin(3*q)+.08*np.sin(5*q); a=.006; env=np.exp(-3*x/d)
  elif kind=='brass': y=sum(np.sin(q*k)/k for k in range(1,7) if f*k<4500); a=.025; env=np.exp(-.8*x/d)
  elif kind=='bell': y=np.sin(q)+.28*np.sin(q*2.01)*np.exp(-5*x/d)+.12*np.sin(q*3.01)*np.exp(-8*x/d); a=.008; env=np.exp(-3*x/d)
  elif kind=='pad': y=np.sin(q)+.25*np.sin(q*2)+.15*np.sin(q*1.003); a=.22; env=np.ones_like(x)
  else: y=np.sin(q)+.12*np.sin(2*q);a=.009;env=np.exp(-1.6*x/d)
  env*=np.minimum(1,x/a)*np.minimum(1,(d-x)/min(.10,d*.25)); add(y*env*v,t,pan)
 def noise(t,d,v,lo,hi):
  x=np.arange(round(d*sr))/sr; y=sosfilt(butter(2,[lo,hi],fs=sr,btype='bandpass',output='sos'),rng.normal(size=len(x)));add(y*np.exp(-5*x/d)*v,t)
 def kick(t,v):
  x=np.arange(round(.16*sr))/sr;add(np.sin(2*np.pi*(45*x+80*.025*(1-np.exp(-x/.025))))*np.exp(-x/.04)*v,t)
 for b,(notes,c) in enumerate(zip(M,C)):
  root=c[0]-12
  for s,n in enumerate(notes):
   t=(b*8+s)*step
   if cream:
    tone(n,t,step*.90,.14,'brass',.12); tone(n-12 if n else 0,t,step*.88,.065,'brass')
    if s in (0,4):tone(c[2]+12,t,step*1.5,.055,'piano',.25)
   else:
    tone(n,t,step*.85,.17,'piano',.12); tone(n-12 if n else 0,t,step*.55,.035,'piano')
   if s%2==0:
    tone([root,c[1]-12,c[2]-12,c[1]-12][s//2],t,step*1.65,.22,'bass',-.12)
    kick(t,(.13 if s%4==0 else .065) if cream else (.10 if s%4==0 else .045))
   else:
    for m in c:tone(m+12,t,step*(.72 if cream else .6),.045,'brass' if cream else 'piano',-.35)
    noise(t,.065,.09,4000,10000)
   if s in (2,6):noise(t,.13,.13,900,6500)
   if s==7:tone(c[2]+12,t,step*.4,.055,'brass',.35)
 out*=.75/max(.75,np.max(np.abs(out))); dest=OUT/(name+'.mp3');subprocess.run(['ffmpeg','-y','-v','error','-f','f32le','-ar',str(sr),'-ac','2','-i','-','-b:a','160k',str(dest)],input=out.astype('float32').tobytes(),check=True)
