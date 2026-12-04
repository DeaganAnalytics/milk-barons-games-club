import subprocess,sys
from pathlib import Path
for script in ['webaudio_render.py','waltzretro.py','gambling.py','staff.py','mystic.py','casanova.py','wealth.py']:
 print('Rendering',script,flush=True)
 subprocess.run([sys.executable,str(Path(__file__).with_name(script))],check=True)
