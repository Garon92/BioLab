"""
Složí namluvené věty do jedné stopy a zapíše, kdy zazní které slovo (podle toho se řídí obraz): python assemble.py <film> [další filmy]
Vstup: studio/out/<film>/vety/<id>-<n>.wav. Výstup: hlas.wav a casy.json ve složce filmu.
"""
import json, sys
from pathlib import Path
import numpy as np, soundfile as sf
from scipy.signal import butter, resample_poly, sosfiltfilt
sys.path.insert(0, str(Path(__file__).parent))
from hear import align, canon, listen

R, LEAD, BETWEEN, QUESTION = 44100, 1.0, .32, .42
root = Path(__file__).resolve().parent.parent
hp = butter(2, 75, 'high', fs=R, output='sos')

for film in sys.argv[1:]:
    takes = root / 'out' / film / 'vety'
    text = json.loads((root / 'films' / f'{film}.text.json').read_text())
    log = takes / 'vety.json'; said = json.loads(log.read_text()) if log.exists() else {}
    t, parts, scenes, rough = LEAD, [], [], 0
    for s in text:
        start, heard = t, []
        for j, line in enumerate(s['say']):
            f = takes / f"{s['id']}-{j}.wav"; take = said.get(f.stem, {})
            at = take['slova'] if take.get('text') == line and 'slova' in take else listen(f, line)[2]
            a, r = sf.read(f, dtype='float64'); g = np.gcd(r, R)
            a = resample_poly(a, R // g, r // g) if r != R else a
            a = sosfiltfilt(hp, a); a *= 10 ** ((-20 - 10 * np.log10(np.mean(a[np.abs(a) > .01] ** 2) + 1e-9)) / 20)  # stejně hlasité věty
            k = int(.012 * R); a[:k] *= np.linspace(0, 1, k); a[-k:] *= np.linspace(1, 0, k)
            L, w = len(a) / R, line.split()
            # časy slov z přepisu; slova, která přepis napsal jinak, dostanou místo mezi sousedy
            mine = [(i, c) for i, x in enumerate(w) for c in canon(x)]; theirs = [(c, g0, g1) for x, g0, g1 in at for c in canon(x)]
            c = np.cumsum([0] + [len(x) + 1.4 for x in w]); known = {0: .05, len(w): L - .05}; ends = {}
            for i, j in align([x[1] for x in mine], [x[0] for x in theirs])[0]:
                if mine[i][1] == theirs[j][0]: known[mine[i][0]] = min(known.get(mine[i][0], 99) if mine[i][0] else 99, theirs[j][1]); ends[mine[i][0]] = theirs[j][2]
            rough += len(w) - len(ends); k = sorted(known); begin = np.maximum.accumulate(np.interp(c, c[k], [known[i] for i in k]))
            heard += [[x, round(t + begin[i], 3), round(t + max(begin[i] + .05, min(ends.get(i, begin[i + 1]), L)), 3)] for i, x in enumerate(w)]
            parts.append((t, a)); t += L
            if j < len(s['say']) - 1: t += QUESTION if line.endswith('?') else BETWEEN
        scenes.append({'id': s['id'], 'start': round(start, 3), 'end': round(t, 3), 'words': heard}); t += s.get('after', .8)
    y = np.zeros(int(t * R))
    for at, a in parts: i = int(at * R); y[i:i + len(a)] += a[:len(y) - i]
    out = root / 'out' / film; out.mkdir(parents=True, exist_ok=True)
    sf.write(out / 'hlas.wav', y, R, subtype='PCM_16')
    (out / 'casy.json').write_text(json.dumps({'scenes': scenes, 'total': round(t, 3)}, ensure_ascii=False, indent=1))
    print(f'{film}: {t:.1f} s, {len(parts)} vět, odhadnuté časy u {rough} slov')
