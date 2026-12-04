"""Reproduce static score tables, Butterworth SOS coefficients and random tables.
Development only; never imported by the game. Run from repository root.
Ziggurat input is the NumPy 2.3.5 header (BSD-3-Clause). Pass its local path.
"""
import json,pathlib,re,sys
from scipy.signal import butter
root=pathlib.Path(__file__).resolve().parents[2];target=root/'src/audio'
source=pathlib.Path(__file__).resolve().parent/'recovery/source'
studio=(source/'milk_baron_theme_studio.html').read_text()
score={k:json.loads(re.search(r'const '+k+r'=(\[.*?\]);',studio)[1]) for k in ['melody','chords']}
w=(source/'milk_waltz.py').read_text();ns={};exec(w[w.index('chords='):w.index('for i,j')],ns)
score.update(waltzChords=ns['chords'],waltzMelody=ns['mel'],waltzOrder=ns['order'])
(target/'score.mjs').write_text('// Exact recovered scores.\n'+''.join('export const '+k+' = '+json.dumps(v)+';\n' for k,v in score.items()))
filters={}
for cut in [1050,1250,1300,1400,1700,1800,2000,2100,2200,2400,2600,3000]:filters['lowpass:'+str(cut)]=butter(2,cut,fs=44100,output='sos').tolist()
for lo,hi in [(900,6500),(4000,10000),(1100,6500),(1000,6500)]:filters[f'bandpass:{lo},{hi}']=butter(2,[lo,hi],btype='bandpass',fs=44100,output='sos').tolist()
filters['highpass:2500']=butter(2,2500,btype='highpass',fs=44100,output='sos').tolist()
(target/'filters.mjs').write_text('// SciPy Butterworth SOS coefficients at the original 44100 Hz.\nexport const filters = '+json.dumps(filters)+';\n')
if len(sys.argv)>1:
 s=pathlib.Path(sys.argv[1]).read_text();out='// NumPy 2.3.5 Ziggurat tables (BSD-3-Clause; see NUMPY-LICENSE.txt).\n'
 for name in ['ki_double','wi_double','fi_double']:out+='export const '+name+' = ['+re.search(name+r'\[\] = \{(.*?)\};',s,re.S)[1].replace('ULL','')+'];\n'
 for name in ['ziggurat_nor_r','ziggurat_nor_inv_r']:out+='export const '+name+' = '+re.search(name+r' =\s*([^;]+);',s)[1]+';\n'
 (target/'ziggurat.mjs').write_text(out)
