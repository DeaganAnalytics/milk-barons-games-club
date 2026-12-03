import numpy as np
from scipy.io.wavfile import write
from pathlib import Path
sr=32000; beat=60/116; bars=24; N=round(bars*3*beat*sr); mix=np.zeros(N)
def note(m,b,d,v,kind):
 t=np.arange(round(d*beat*sr))/sr; f=440*2**((m-69)/12); p=2*np.pi*f*t
 if kind=='lead': y=(np.sin(p)+.28*np.sin(2*p)+.15*np.sin(3*p)+.07*np.sin(5*p))*np.exp(-1.4*t)
 elif kind=='bass': y=(np.sin(p)+.32*np.sin(2*p))*np.exp(-5*t)
 else: y=(np.sin(p)+.4*np.sin(2*p)+.18*np.sin(4*p))*np.exp(-7*t)
 env=np.minimum(1,t/.012)*np.minimum(1,(len(t)/sr-t)/.045); y*=env*v
 ix=(round(b*beat*sr)+np.arange(len(t)))%N; np.add.at(mix,ix,y)
chords=[(48,60,64,67),(43,59,62,67),(45,60,64,69),(40,59,64,68),(41,60,65,69),(48,60,64,67),(43,59,62,65),(48,60,64,67), (45,60,64,69),(40,59,64,68),(41,60,65,69),(43,59,62,67),(48,60,64,67),(45,60,64,69),(43,59,62,65),(48,60,64,67)]
mel=[[76,79,84,83],[79,74,71],[72,76,81,79],[76,71,68],[69,72,77,76],[72,67,64],[65,69,71,74],[72,None,67],[81,84,88,86],[83,80,76],[77,81,84,81],[79,74,71],[76,79,84,79],[81,76,72],[74,71,67,71],[72,None,67]]
order=list(range(8))+list(range(8,16))+list(range(8))
for i,j in enumerate(order):
 b=i*3; root,*ch=chords[j]; note(root,b,.85,.25,'bass'); note(root+12,b,.6,.065,'bass')
 for k in [1,2]:
  for m in ch: note(m,b+k,.72,.075,'chord')
 ns=mel[j]; ds=[.75,.75,.75,.75] if len(ns)==4 else [1,1,1]; pos=b
 for m,d in zip(ns,ds):
  if m is not None: note(m,pos,d*.92,.18,'lead')
  pos+=d
# circular echoes for seamless loop
out=mix+.12*np.roll(mix,int(.12*sr))+.06*np.roll(mix,int(.24*sr)); out=.87*out/max(abs(out)); write(Path(__file__).with_name('milk_baron_waltz.wav'),sr,(out*32767).astype(np.int16))
