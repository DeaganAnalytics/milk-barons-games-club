from pathlib import Path
import re,json
ROOT=Path(__file__).resolve().parent.parent
OUT=ROOT/'regenerated'
OUT.mkdir(exist_ok=True)
src=(ROOT/'source'/'milk_baron_theme_studio.html').read_text()
M,C=[json.loads(re.search(r'const '+k+r'=(\[.*?\]);',src).group(1)) for k in ['melody','chords']]
R=44100
