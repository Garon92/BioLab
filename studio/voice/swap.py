"""
Vymění v hotové stopě jednu větu za nově namluvenou a časy nechá být, takže se obraz nemusí točit znovu:
  python swap.py <film> <id>-<n> [další věty]      nová věta smí být nejvýš o pauzu delší než stará
"""
import json, sys
from pathlib import Path
import numpy as np, soundfile as sf
from scipy.signal import butter, resample_poly, sosfiltfilt

film, keys = sys.argv[1], sys.argv[2:]
root = Path(__file__).resolve().parent.parent
text = {s['id']: s['say'] for s in json.loads((root / 'films' / f'{film}.text.json').read_text())}
times = {s['id']: s for s in json.loads((root / 'out' / film / 'casy.json').read_text())['scenes']}
y, R = sf.read(root / 'out' / film / 'hlas.wav', dtype='float64')
for key in keys:
    scene, n = key.rsplit('-', 1); n = int(n); words = times[scene]['words']
    first = [sum(len(x.split()) for x in text[scene][:k]) for k in range(len(text[scene]) + 1)]
    # věta začíná 0,05 s před prvním slovem; ticho za ní končí tam, kde začne další (nebo konec záběru)
    start = words[first[n]][1] - .05 if n else times[scene]['start']
    stop = words[first[n + 1]][1] - .05 if n + 1 < len(text[scene]) else times[scene]['end'] + .7
    a, r = sf.read(root / 'out' / film / 'vety' / f'{key}.wav', dtype='float64'); g = np.gcd(r, R); a = resample_poly(a, R // g, r // g)
    a = sosfiltfilt(butter(2, 75, 'high', fs=R, output='sos'), a); a *= 10 ** ((-20 - 10 * np.log10(np.mean(a[np.abs(a) > .01] ** 2) + 1e-9)) / 20)
    k = int(.012 * R); a[:k] *= np.linspace(0, 1, k); a[-k:] *= np.linspace(1, 0, k)
    if not n:  # první věta záběru smí začít o chlup dřív, ještě do střihu; na začátku filmu je víc ticha
        start -= min(.5 if scene == next(iter(text)) else .2, max(0, len(a) / R - (stop - start)))
    i, j = int(start * R), int(stop * R)
    if len(a) > j - i: sys.exit(f'{key}: nová věta je o {(len(a) - j + i) / R:.2f} s delší, než kolik má místa')
    y[i:j] = 0; y[i:i + len(a)] = a
    print(f'{film} {key}: {start:.2f} s, věta {len(a) / R:.2f} s, místo {stop - start:.2f} s')
sf.write(root / 'out' / film / 'hlas.wav', y, R, subtype='PCM_16')
