"""
Složí namluvené věty do jedné stopy a zapíše, kdy zazní které slovo (podle toho se řídí obraz): python assemble.py <film>
Vstup: studio/out/<film>/vety/<id>-<n>.wav. Výstup: hlas.wav a casy.json ve složce filmu.
"""
import json, re, sys
from pathlib import Path
import numpy as np, soundfile as sf
from scipy.signal import butter, resample_poly, sosfiltfilt
sys.path.insert(0, str(Path(__file__).parent))
from hear import words

film = sys.argv[1]
R, LEAD, BETWEEN, QUESTION = 44100, 1.0, .32, .42
root = Path(__file__).resolve().parent.parent
takes = root / 'out' / film / 'vety'
text = json.loads((root / 'films' / f'{film}.text.json').read_text())
plain = lambda w: re.sub(r'\W', '', w.lower())
hp = butter(2, 75, 'high', fs=R, output='sos')

t, parts, scenes, rough = LEAD, [], [], 0
for s in text:
    start, heard = t, []
    for j, line in enumerate(s['say']):
        f = takes / f"{s['id']}-{j}.wav"
        a, r = sf.read(f, dtype='float64'); g = np.gcd(r, R)
        a = resample_poly(a, R // g, r // g) if r != R else a
        a = sosfiltfilt(hp, a); a *= 10 ** ((-20 - 10 * np.log10(np.mean(a[np.abs(a) > .01] ** 2) + 1e-9)) / 20)  # stejně hlasité věty
        k = int(.012 * R); a[:k] *= np.linspace(0, 1, k); a[-k:] *= np.linspace(1, 0, k)
        L, w = len(a) / R, line.split()
        got = words(f)
        if [plain(x[0]) for x in got] == [plain(x) for x in w]:
            heard += [[x, round(t + g0, 3), round(t + g1, 3)] for x, (_, g0, g1) in zip(w, got)]
        else:
            rough += 1; c = np.cumsum([0] + [len(x) + 1.4 for x in w]); c = c / c[-1] * (L - .1) + .05
            heard += [[x, round(t + c[i], 3), round(t + c[i + 1], 3)] for i, x in enumerate(w)]
        parts.append((t, a)); t += L
        if j < len(s['say']) - 1: t += QUESTION if line.endswith('?') else BETWEEN
    scenes.append({'id': s['id'], 'start': round(start, 3), 'end': round(t, 3), 'words': heard}); t += s.get('after', .8)
y = np.zeros(int(t * R))
for at, a in parts: i = int(at * R); y[i:i + len(a)] += a[:len(y) - i]
out = root / 'out' / film; out.mkdir(parents=True, exist_ok=True)
sf.write(out / 'hlas.wav', y, R, subtype='PCM_16')
(out / 'casy.json').write_text(json.dumps({'scenes': scenes, 'total': round(t, 3)}, ensure_ascii=False, indent=1))
print(f'{film}: {t:.1f} s, {len(parts)} vět, přibližné časy slov u {rough}')
