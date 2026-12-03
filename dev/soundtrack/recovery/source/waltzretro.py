# Recovered final 16-bit title waltz render.
import numpy as np, subprocess
from scipy.signal import butter,sosfilt
from scipy.io.wavfile import write
from common import ROOT,OUT
src=(ROOT/'source'/'milk_waltz.py').read_text(); exec(src[src.index('chords='):src.index('for i,j')]); sr=44100; beat=60/116; N=round(72*beat*sr); mix=np.zeros(N)
def tone(m,b,d,v,kind,cut):
 t=np.arange(round(d*beat*sr))/sr; f=440*2**((m-69)/12); p=2*np.pi*f*t
 if kind=='square': y=sum(np.sin(k*p)/k for k in range(1,min(25,int(sr/2/f)),2))*4/np.pi
 elif kind=='triangle': y=sum((-1)**((k-1)//2)*np.sin(k*p)/k**2 for k in range(1,min(25,int(sr/2/f)),2))*8/np.pi**2
 else: y=np.sin(p)
 y=sosfilt(butter(2,cut,fs=sr,output='sos'),y); env=np.minimum(t/.009,1)*np.exp(-2.7*t/max(t[-1],.01))*np.minimum(1,(t[-1]-t)/.018);np.add.at(mix,(round(b*beat*sr)+np.arange(len(t)))%N,y*env*v)
def drum(b,low):
 t=np.arange(int(.09*sr))/sr; f0,f1=(130,43) if low else (900,160); k=np.log(f1/f0)/.07; y=np.sin(2*np.pi*f0*np.expm1(k*t)/k)*np.exp(-t*65)*(.11 if low else .025); np.add.at(mix,(round(b*beat*sr)+np.arange(len(t)))%N,y)
for i,j in enumerate(order):
 b=i*3; root,*ch=chords[j]; tone(root,b,.85,.25,'triangle',1400);tone(root+12,b,.6,.045,'triangle',1400);drum(b,True)
 for k in [1,2]:
  for m in ch:tone(m,b+k,.72,.065,'triangle',1800)
  drum(b+k,False)
 ns=mel[j];ds=[.75]*4 if len(ns)==4 else [1]*3;pos=b
 for m,d in zip(ns,ds):
  if m is not None:
   tone(m,pos,d*.92,.12,'square',2100);tone(m-12,pos,d*.75,.045,'triangle',1400)
  pos+=d
out=mix+.045*np.roll(mix,int(.12*sr));out=.85*out/max(abs(out));wav=OUT/'waltz.tmp.wav';write(wav,sr,(out*32767).astype(np.int16));subprocess.run(['ffmpeg','-y','-loglevel','error','-i',str(wav),'-b:a','192k',str(OUT/'milk_baron_waltz_16bit.mp3')],check=True);wav.unlink()
