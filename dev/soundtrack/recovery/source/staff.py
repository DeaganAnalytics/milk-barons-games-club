# Recovered Retro V3, Lin V2 and advanced Lin patch.
import numpy as np, subprocess
from scipy.signal import butter,sosfilt
from common import M,C,R as sr,OUT
for stage,name in [(0,'at_your_service_retro_v3'),(1,'a_little_more_than_milk_v2'),(2,'more_than_a_milkmaid')]:
 step=30/108; N=round(128*step*sr); out=np.zeros((N,2)); rng=np.random.default_rng(12)
 def add(y,t,pan=0):
  i=(round(t*sr)+np.arange(len(y)))%N;out[i,0]+=y*np.sqrt((1-pan)/2);out[i,1]+=y*np.sqrt((1+pan)/2)
 def tone(n,t,d,v,w='triangle',cut=2200,pan=0):
  if not n:return
  x=np.arange(round(d*sr))/sr; q=2*np.pi*440*2**((n-69)/12)*x
  if w=='square': y=np.sign(np.sin(q))
  elif w=='pulse':y=(np.mod(q,2*np.pi)<2*np.pi*.25)*2.-1; y-=y.mean()
  elif w=='triangle':y=2/np.pi*np.arcsin(np.sin(q))
  else:y=np.sin(q)
  y=sosfilt(butter(2,cut,fs=sr,output='sos'),y); env=np.minimum(1,x/.007)*np.exp(-2.4*x/d)*np.minimum(1,(d-x)/.018);add(y*env*v,t,pan)
 def drum(t,v,snare=False,d=.09):
  x=np.arange(round(d*sr))/sr
  if snare:y=sosfilt(butter(2,[1100,6500],fs=sr,btype='bandpass',output='sos'),rng.choice([-1.,1.],len(x)))+.25*np.sin(2*np.pi*180*x)
  else:y=np.sin(2*np.pi*(45*x+85*.023*(1-np.exp(-x/.023))))
  add(y*np.exp(-5*x/d)*v,t)
 for b,(notes,c) in enumerate(zip(M,C)):
  root=c[0]-12
  for s,n in enumerate(notes):
   t=(b*8+s)*step
   if stage==0:
    tone(n,t,step*.85,.13,'square',1250,.1);tone(n,t,step*.65,.055,'triangle',2400,.1)
   elif stage==1:
    tone(n,t,step*.96,.115,'square',1050,.1);tone(n,t,step*.88,.065,'triangle',2200,.1)
   else:
    tone(n,t,step*.98,.12,'square',1250,.1);tone(n,t,step*.96,.075,'triangle',2200,.1)
    if n and s%2==0:
     h=min([m+12*k for m in c for k in (0,1,2,3) if 3<=n-(m+12*k)<=9] or [n-12],key=lambda m:abs(n-m-4));tone(h,t,step*1.85,.065,'triangle',2000,-.22)
    if n and s in (3,7):tone(n+12,t+step*.5,step*.42,.023,'triangle',3000,.38)
   if s%2==0:tone([root,c[1]-12,c[2]-12,c[1]-12][s//2],t,step*[1.8,1.95,1.95][stage],[.24,.21,.23][stage],'triangle',1300,-.1)
   if s in (1,5):
    for m in c+[c[0]+14]:tone(m+12 if m<60 else m,t,step*[1.4,1.65,1.85][stage],[.035,.035,.049][stage],'triangle',1800,-.35)
   if s in (3,7):
    if stage==1:tone(c[2]+12,t,step*1.3,.032,'triangle',2400,.35)
    if stage==2:
     tone(c[2]+12,t,step*.48,.05,'triangle',2400,.35);tone(c[1]+12,t+step*.5,step*.48,.037,'triangle',2400,.28)
   if s in (2,6):drum(t,[.055,.028,.039][stage],True,.12)
   if s%2:drum(t,[.025,.012,.012][stage],True,.045)
 out*=.78/max(.78,np.max(np.abs(out)));dest=OUT/(name+'.mp3');subprocess.run(['ffmpeg','-y','-v','error','-f','f32le','-ar',str(sr),'-ac','2','-i','-','-b:a','160k',str(dest)],input=out.astype('float32').tobytes(),check=True)
