"""
Smíchá hlas, tichou hudbu a zvuky do jedné stopy: python mix.py <film> [hlas.wav zvuk.wav]
Vstup: studio/out/<film>/hlas.wav (44,1 kHz mono), casy.json, zvuky.json. Výstup: studio/out/<film>/zvuk.wav.
Hudbu i zvuky počítá sám, takže na ně nikdo nemá autorská práva.
"""
import json, sys
from pathlib import Path
import numpy as np, soundfile as sf
from scipy.ndimage import maximum_filter1d, uniform_filter1d
from scipy.signal import butter, fftconvolve, lfilter, sosfilt, sosfiltfilt

R = 44100
film = sys.argv[1]
voice_file, out_file = sys.argv[2:4] if len(sys.argv) > 3 else ('hlas.wav', 'zvuk.wav')
D = Path(__file__).resolve().parent.parent / 'out' / film
info = json.loads((D / 'zvuky.json').read_text())
N = int(info['duration'] * R)
rand = np.random.default_rng(4)
hz = lambda n: 440 * 2 ** ((n - 69) / 12)


def tone(freq, length, partials, attack=0.004):
    t = np.arange(int(length * R)) / R
    y = sum(a * np.sin(2 * np.pi * freq * k * t + p) * np.exp(-t / d) for k, a, d, p in partials)
    return y * np.minimum(1, t / attack)


def kalimba(n, vel=1.0):
    return vel * tone(hz(n), 1.8, [(1, 1, .55, 0), (2.003, .22, .28, .4), (3.01, .08, .16, .9), (6.1, .05, .05, 0)])


def pad(notes, length):
    t = np.arange(int(length * R)) / R
    env = np.minimum(1, t / 1.1) * np.minimum(1, (length - t) / 1.3).clip(0)
    y = sum(np.sin(2 * np.pi * hz(n) * d * t + rand.random() * 6) / (k + 1) ** 1.6 for n in notes for d in (.9985, 1, 1.0017) for k in (0,)) + .25 * sum(np.sin(4 * np.pi * hz(n) * t + rand.random() * 6) for n in notes)
    return y * env * (1 + .12 * np.sin(2 * np.pi * .21 * t))


def sweep(f0, f1, length, decay):
    t = np.arange(int(length * R)) / R
    f = f0 * (f1 / f0) ** (t / length)
    return np.sin(2 * np.pi * np.cumsum(f) / R) * np.exp(-t / decay) * np.minimum(1, t / .004)


def whoosh(length=1.0):
    n = rand.standard_normal(int(length * R)); t = np.linspace(0, 1, len(n)); y = np.zeros(len(n))
    for lo, hi, c in ((250, 700, .3), (600, 1500, .5), (1300, 3200, .7)):
        y += sosfilt(butter(2, [lo, hi], 'band', fs=R, output='sos'), n) * np.exp(-((t - c) / .2) ** 2)
    return y * np.sin(np.pi * t) ** 1.4


def notes(seq, gap, vel=.6):
    y = np.zeros(int((len(seq) * gap + 1.9) * R))
    for i, n in enumerate(seq):
        k = kalimba(n, vel * (1 - .04 * i)); a = int(i * gap * R); y[a:a + len(k)] += k
    return y


def row(*parts):
    """Krátké zvuky za sebou: (kdy, zvuk)"""
    y = np.zeros(max(int(at * R) + len(p) for at, p in parts))
    for at, p in parts:
        a = int(at * R); y[a:a + len(p)] += p
    return y


def hiss(length, lo, hi):
    n = rand.standard_normal(int(length * R)); t = np.linspace(0, 1, len(n))
    return sosfilt(butter(2, [lo, hi], 'band', fs=R, output='sos'), n) * np.minimum(1, t / .08) * (1 - t) ** 2


def engine(length=1.1):
    t = np.arange(int(length * R)) / R; u = t / length
    return sum(np.sin(2 * np.pi * k * (92 * t + 26 * t ** 2)) / k ** 1.5 for k in (1, 2, 3, 4)) * (.6 + .4 * np.sin(2 * np.pi * 17 * t)) * np.sin(np.pi * u) ** 1.2


FX = {
    'cvak': lambda: row((0, .5 * sweep(1900, 1200, .035, .008)), (.012, .9 * sweep(520, 360, .1, .03))), 'auto': lambda: .16 * engine(), 'chyba': lambda: .7 * notes([67, 61], .17, .5),
    'mince': lambda: .22 * sweep(3150, 3140, .8, .2) + .12 * sweep(4720, 4710, .8, .13), 'kostka': lambda: row(*((at, g * sweep(900 + 260 * i, 520, .05, .012)) for i, (at, g) in enumerate(((0, .8), (.09, .6), (.19, .7), (.26, .4), (.31, .3))))),
    'strih': lambda: row((0, .5 * hiss(.09, 2200, 6800)), (.13, .7 * hiss(.07, 2600, 7600)), (.17, .4 * sweep(2600, 1900, .04, .01))), 'zip': lambda: row(*((i * .045, (.16 + .008 * i) * sweep(620 + 55 * i, 500 + 40 * i, .05, .014)) for i in range(18))),
    'tikot': lambda: row(*((i * .24, .3 * sweep((1500, 1150)[i % 2], (900, 760)[i % 2], .05, .012)) for i in range(5))), 'bublani': lambda: row(*((at, .4 * sweep(f, f * 2.1, .13, .045)) for at, f in ((0, 300), (.1, 410), (.21, 350), (.29, 520), (.41, 440)))),
    'jiskry': lambda: .5 * notes([84, 88, 91, 96, 100], .075, .45), 'lup': lambda: .55 * sweep(330, 760, .16, .05), 'svist': lambda: .5 * whoosh(1.1),
    'tik': lambda: .32 * sweep(1500, 900, .05, .012), 'cink': lambda: .8 * notes([79, 84, 88], .06, .7), 'zblunk': lambda: .8 * sweep(760, 170, .24, .09),
    'kousky': lambda: .5 * np.concatenate([sweep(420, 620, .07, .03), np.zeros(int(.05 * R)), sweep(620, 840, .09, .035)]), 'rozkvet': lambda: .7 * notes([72, 76, 79, 84, 88, 91], .11, .6),
}


def add(track, y, at, gain=1.0, pan=0.0):
    a = max(0, int(at * R)); b = min(len(track), a + len(y))
    if b > a:
        track[a:b, 0] += y[:b - a] * gain * np.sqrt(.5 * (1 - pan)); track[a:b, 1] += y[:b - a] * gain * np.sqrt(.5 * (1 + pan))


music, fx = np.zeros((N, 2)), np.zeros((N, 2))
# C – Ami – F – G, na závěr klidné C
BAR, chords = 60 / 84 * 4, [[48, 60, 64, 67], [45, 60, 64, 69], [41, 57, 65, 69], [43, 59, 62, 67]]
bars = int(np.ceil(info['duration'] / BAR))
for b in range(bars):
    ch = chords[b % 4] if b < bars - 2 else chords[0]
    add(music, pad(ch, BAR + 1.4), b * BAR - .3, .05)
    scale = [n + 12 for n in ch[1:]] + [ch[1] + 24]
    for i, step in enumerate((0, 1.5, 2, 3.5) if b % 2 else (0, 1, 2.5, 3)):
        if b * BAR + step * BAR / 4 < info['duration'] - 2.2:
            add(music, kalimba(scale[(i * 2 + b) % 4], .5 + .2 * rand.random()), b * BAR + step * BAR / 4 + .008 * rand.standard_normal(), .2, .35 * np.sin(b * 1.7 + i))
for s in info['sounds']:
    add(fx, FX[s['kind']](), s['t'], s.get('gain', 1) * .3, s.get('pan', 0))
# společná měkká ozvěna
t = np.arange(int(1.9 * R)) / R
room = np.stack([rand.standard_normal(len(t)) * np.exp(-t / .42) * np.minimum(1, t / .01) for _ in (0, 1)], 1)
room = sosfilt(butter(1, 3200, fs=R, output='sos'), room, axis=0); room /= np.sqrt((room ** 2).sum(0))
wet = lambda x, k: x * (1 - k * .5) + k * np.stack([fftconvolve(x[:, i], room[:, i])[:len(x)] for i in (0, 1)], 1)
music, fx = wet(music, .55), wet(fx, .35)
low = butter(2, 70, 'high', fs=R, output='sos')  # bez dunění, malé reproduktory by ho stejně nepřehrály
music, fx = sosfiltfilt(low, music, axis=0), sosfiltfilt(low, fx, axis=0)

voice, r = sf.read(D / voice_file, dtype='float64')
assert r == R, r
v = np.zeros(N); v[:min(N, len(voice))] = voice[:N]
loud = lambda x: 10 * np.log10(np.mean(x[np.abs(x) > .01] ** 2) + 1e-12)
v *= 10 ** ((-20 - loud(v)) / 20)
# mírná komprese: tiché konce slov budou slyšet i z telefonu
level = 20 * np.log10(np.sqrt(uniform_filter1d(v ** 2, int(.02 * R)).clip(0)) + 1e-6)
v *= 10 ** (lfilter([.0012], [1, -.9988], -np.maximum(0, level + 24) * .45) / 20)
v *= 10 ** ((-16 - loud(v)) / 20)
# hudba ustoupí, když hlas mluví
env = uniform_filter1d(np.abs(v), int(.05 * R)) > .006
bell = np.hanning(int(.7 * R)); duck = 1 - .5 * fftconvolve(env.astype(float), bell / bell.sum(), 'same')
music *= 10 ** ((-31 - 10 * np.log10(np.mean(music ** 2))) / 20) * duck[:, None]
mixd = music + fx + v[:, None]
fade = np.ones(N); k = int(1.2 * R); fade[-k:] = np.linspace(1, 0, k) ** 1.5; mixd *= fade[:, None]
# omezovač špiček s krátkým výhledem dopředu
top = .84; need = np.minimum(1, top / (maximum_filter1d(np.abs(mixd).max(1), int(.008 * R)) + 1e-9))
mixd *= uniform_filter1d(need, int(.006 * R))[:, None]; mixd = np.clip(mixd, -top, top)
sf.write(D / out_file, mixd, R, subtype='PCM_16')
print(f"délka {N / R:.1f} s, hlas {loud(v):.1f} dB, hudba {10 * np.log10(np.mean(music ** 2)):.1f} dB, špička {20 * np.log10(np.abs(mixd).max()):.1f} dB")
