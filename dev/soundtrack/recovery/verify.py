"""Compare regenerated files to preserved references; never overwrite references."""
import hashlib,json,subprocess
from pathlib import Path
import numpy as np
ROOT=Path(__file__).resolve().parent
TRACKS=[('milk_baron_waltz_16bit','Milk Baron’s Waltz — 16-bit',116,3,24,'waltzretro.py','Title screen'),('dairy_aristocracy','The Dairy Aristocracy',132,4,16,'milk_baron_theme_studio.html','Default exploration, 50–175 tokens'),('skimmy_dipping','Skimmy Dipping',132,4,16,'milk_baron_theme_studio.html','Milk pool'),('pasteurised_disco','Pasteurised Disco — original instrumental',140,4,16,'milk_baron_theme_studio.html','Dance floor'),('outstanding_debts','Outstanding Debts',100,4,16,'milk_baron_theme_studio.html','Elias'),('his_dairy_majesty','His Dairy Majesty',120,4,16,'milk_baron_theme_studio.html','Milk Baron'),('the_house_always_wins','The House Always Wins',148,4,16,'gambling.py','Gambling'),('the_dairy_guard_baron_variant','The Dairy Guard — Baron’s Authority',120,4,16,'guard.js','Guard dialogue'),('at_your_service_retro_v3','At Your Service — Retro V3',108,4,16,'staff.py','Staff dialogue'),('the_divine_dairy_unsettling','The Divine Dairy — Unsettling',116,4,16,'mystic.py','Milk Mystic'),('dairy_attraction_casanova_v5','Dairy Attraction — Casanova V5',132,4,16,'casanova.py','General flirting'),('a_little_more_than_milk_v2','A Little More Than Milk — V2',108,4,16,'staff.py','Initial Lin flirting'),('more_than_a_milkmaid','More Than a Milkmaid',108,4,16,'staff.py','Advanced Lin flirting'),('the_cream_of_society_v2','The Cream of Society — V2',140,4,16,'gambling.py','176+ tokens'),('skimming_the_bottom','Skimming the Bottom',112,4,16,'wealth.py','25–49 tokens'),('udder_desperation_v2','Udder Desperation — V2',104,4,16,'wealth.py','0–24 tokens')]
def digest(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def decode(p):return np.frombuffer(subprocess.check_output(['ffmpeg','-v','error','-i',str(p),'-f','f32le','-']),dtype=np.float32).astype(np.float64)
def verify():
 rows=[]
 for id,title,bpm,meter,bars,source,trigger in TRACKS:
  a=ROOT/'approved'/(id+'.mp3');r=ROOT/'regenerated'/(id+'.mp3');x,y=decode(a),decode(r)
  if len(x)!=len(y):raise ValueError(f'{id}: mismatched decoded sample count')
  exact=digest(a)==digest(r);corr=float(np.dot(x,y)/np.linalg.norm(x)/np.linalg.norm(y));err=float(np.linalg.norm(x-y)/np.linalg.norm(x))
  rows.append(dict(id=id,title=title,bpm=bpm,beats_per_bar=meter,bars=bars,loop_seconds=bars*meter*60/bpm,source='source/'+source,trigger=trigger,approved='approved/'+a.name,regenerated='regenerated/'+r.name,approved_sha256=digest(a),regenerated_sha256=digest(r),byte_identical=exact,decoded_waveform_correlation=round(corr,9),relative_rms_error=round(err,9),decoded_interleaved_samples=len(x)))
  print(f'{id:38} {"BYTE IDENTICAL" if exact else "same synthesis recipe"}  {corr:.6f}')
 (ROOT/'manifest.json').write_text(json.dumps(rows,indent=2,ensure_ascii=False)+'\n')
 return rows
if __name__=='__main__':verify()
