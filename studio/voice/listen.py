"""
Poslechne si celé hotové filmy z public/filmy/ (hlas i s hudbou) a vypíše slova, která přepis slyšel jinak:
  FFMPEG=… python voice/listen.py <film> [další filmy]
Jednotlivé věty kontroluje už say.py. V souvislosti se ale ukáže i to, co samo zní dobře a mění smysl
(„ne kolik procent“ jako „několik procent“, „od genu“ jako „od ženu“).
"""
import json, os, subprocess, sys
from pathlib import Path
import numpy as np
sys.path.insert(0, str(Path(__file__).resolve().parent))
import hear

root = Path(__file__).resolve().parents[2]
films = json.loads((root / 'src/films/filmy.json').read_text())
for film in sys.argv[1:]:
    raw = subprocess.run([os.environ['FFMPEG'], '-loglevel', 'error', '-i', root / f'public/filmy/{film}.mp4', '-vn', '-ac', '1', '-ar', '16000', '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    got = ' '.join(s.text.strip() for s in hear.model().transcribe(np.frombuffer(raw, np.float32), language='cs', beam_size=5)[0])
    a, b = hear.canon(' '.join(x for s in films[film]['scenes'] for x in s['say'])), hear.canon(got)
    pairs = dict(hear.align(a, b)[0])
    odd = [f"{w} → {b[pairs[i]] if i in pairs else '–'}" for i, w in enumerate(a) if i not in pairs or w != b[pairs[i]]]
    print(f'{film}: {len(odd)} z {len(a)} slov jinak' + (': ' + ', '.join(odd) if odd else ''), flush=True)
