# Recovered newthemes.py. Retain the preceding rejected guard render internally,
# because its percussion consumes the random generator before the approved mystic.
import numpy as np, subprocess
from scipy.signal import butter,sosfilt
from common import M,C,R as sr,OUT
rng=np.random.default_rng(12)
for mode,bpm,name in [('guard',124,'the_dairy_guard_secret_service'),('mystic',116,'the_divine_dairy_unsettling')]:
 step=30/bpm; N=round(128*step*sr); out=np.zeros((N,2))
 def add(x,t,pan=0):
  i=(round(t*sr)+np.arange(len(x)))%N; out[i,0]+=x*np.sqrt((1-pan)/2);out[i,1]+=x*np.sqrt((1+pan)/2)
 def tone(n,t,d,v,typ='tri',cut=2000,pan=0,det=0):
  if not n:return
  z=np.arange(max(2,int(d*sr)))/sr; phase=z*440*2**((n-69+det)/12); x={'tri':lambda:2/np.pi*np.arcsin(np.sin(2*np.pi*phase)), 'square':lambda:np.sign(np.sin(2*np.pi*phase)), 'pulse':lambda:2*((phase%1)<.25)-1,'sine':lambda:np.sin(2*np.pi*phase)}[typ](); x=sosfilt(butter(2,cut,fs=sr,output='sos'),x); env=np.minimum(z/.008,1)*np.exp(-2.8*z/d)*np.minimum((d-z)/.012,1);add(x*env*v,t,pan)
 def drum(t,k):
  z=np.arange(int(.09*sr))/sr
  if k=='kick':x=np.sin(2*np.pi*(48*z+65*.025*(1-np.exp(-z/.025))))*.16
  else:x=sosfilt(butter(2,2500 if k=='hat' else 900,btype='highpass',fs=sr,output='sos'),rng.uniform(-1,1,len(z)))*(.045 if k=='hat' else .095)
  add(x*np.exp(-z/(.018 if k=='hat' else .035)),t)
 for b,(notes,c) in enumerate(zip(M,C)):
  for s,n in enumerate(notes):
   t=(b*8+s)*step; root=c[0]-12
   if mode=='guard':
    tone(n-12 if n else 0,t,step*.72,.15,'pulse',1800);tone(n,t,step*.42,.045,'tri',2500,.15)
    tone(root+[0,0,12,0,7,0,12,7][s],t,step*.64,.19,'tri',1000)
    if s in (1,3,5,7):
     for m in c[1:]:tone(m,t,step*.42,.055,'square',1200,-.25)
     drum(t,'hat')
    if s in (0,4):drum(t,'kick')
    if s in (2,6):drum(t,'snare')
   else:
    tone(n,t,step*.87,.14,'tri',2600);tone(n,t,step*.55,.045,'pulse',1800)
    if n:tone(n,t+step*1.5,step*.85,.024,'tri',1800,.5,.10)
    if s%2==0:tone(root+(7 if s==4 else 0),t,step*1.55,.18,'tri',1300);drum(t,'kick' if s in (0,4) else 'hat')
    else:
     for m in c[1:]:tone(m,t,step*.75,.065,'tri',1700,-.2)
    if b in (3,7,11,14) and s==6:tone(c[2]+13,t,step*1.6,.038,'sine',2200,.3)
 if mode=='mystic':
  out*=.88/max(np.max(np.abs(out)),.88);path=OUT/(name+'.mp3');subprocess.run(['ffmpeg','-y','-v','error','-f','f32le','-ar',str(sr),'-ac','2','-i','-','-b:a','160k',str(path)],input=out.astype('float32').tobytes(),check=True)
