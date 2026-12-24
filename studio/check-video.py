"""
Zkontroluje hotové video: skoky na spojích kousků, zamrzlý obraz, černé a bílé snímky.
  .venv/bin/python -I check-video.py <ffmpeg> video.mp4 90      (90 = snímků na jeden kousek)
"""
import subprocess, sys
import numpy as np
ff, path, per = sys.argv[1], sys.argv[2], int(sys.argv[3])
W, H = 192, 108
raw = subprocess.run([ff, '-loglevel', 'error', '-i', path, '-vf', f'scale={W}:{H}', '-f', 'rawvideo', '-pix_fmt', 'gray', '-'], capture_output=True, check=True).stdout
f = np.frombuffer(raw, np.uint8).reshape(-1, H, W).astype(np.float32)
d = np.abs(np.diff(f, axis=0)).mean((1, 2))
print(f'{len(f)} snímků = {len(f)/30:.2f} s; rozdíl sousedů: medián {np.median(d):.2f}, 99 % {np.percentile(d,99):.2f}, max {d.max():.2f}')
print('jas: nejtmavší snímek %.0f, nejsvětlejší %.0f' % (f.mean((1, 2)).min(), f.mean((1, 2)).max()))
froz = np.where(d < 0.02)[0]
runs, start = [], None
for i in froz:
    if start is None: start = prev = i
    elif i == prev + 1: prev = i
    else: runs.append((start, prev)); start = prev = i
if start is not None: runs.append((start, prev))
print('stojící obraz (≥6 snímků):', [(round(a/30, 2), b - a + 1) for a, b in runs if b - a + 1 >= 6] or 'nikde')
# skok = rozdíl výrazně větší než okolí
bad = []
for i in range(3, len(d) - 3):
    around = np.median(np.r_[d[i-3:i], d[i+1:i+4]])
    if d[i] > 2.5 * around + 0.6: bad.append((round((i+1)/30, 2), round(float(d[i]), 2), round(float(around), 2), 'SPOJ' if (i+1) % per == 0 else ''))
print('náhlé skoky:', bad or 'žádné')
s = [d[i-1] / (np.median(np.r_[d[max(0,i-4):i-1], d[i:i+3]]) + 1e-6) for i in range(per, len(f), per)]
print('spoje kousků (rozdíl proti okolí, 1 = plynulé):', ' '.join(f'{x:.2f}' for x in s))
