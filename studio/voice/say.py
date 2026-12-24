"""
Namluví filmy větu po větě: python say.py <film> [další filmy] [--pokusu 5] [--jen dna-2,par-0] [--jinak "dna-2=Aby se do buňky vešla…"]
Z několika pokusů vybere ten, který přepis řeči přečte bez chyby. Věty, jejichž text se nezměnil, nechá být.
Výstup: studio/out/<film>/vety/<id>-<n>.wav a vety.json. Přepínač --jinak změní zápis pro výslovnost, ne text filmu.
"""
import argparse, json, os, re, sys
from pathlib import Path
import numpy as np, soundfile as sf, torch
from pocket_tts import TTSModel
sys.path.insert(0, str(Path(__file__).parent))
from hear import listen

a = argparse.ArgumentParser(); a.add_argument('filmy', nargs='+'); a.add_argument('--pokusu', type=int, default=5); a.add_argument('--jen', default=''); a.add_argument('--jinak', action='append', default=[])
a = a.parse_args()
here, root = Path(__file__).parent, Path(__file__).resolve().parent.parent
only, other = set(filter(None, a.jen.split(','))), dict(x.split('=', 1) for x in a.jinak)
torch.set_num_threads(4)
m = TTSModel.load_model(config=os.environ.get('BIOLAB_TTS', 'hf://vvolhejn/pocket-tts-czech/czech.yaml@7c1fbd0acba765617749dd17f3dbddc2be791cc7'))
voice, R = m.get_state_for_audio_prompt(str(here / 'ref' / 'lili.wav')), m.sample_rate


def trim(y):
    loud = np.where(np.convolve(np.abs(y), np.ones(240) / 240, 'same') > .008)[0]; pad = int(.05 * R)
    return y[max(0, loud[0] - pad):loud[-1] + pad] if len(loud) else y


def lead_in(text):
    """První slabika bývá slabá. Hlas se proto rozjede na slově „Ano.“ a to se v pauze za ním odstřihne."""
    y = m.generate_audio(voice, f'Ano. {text}').numpy(); w = int(.02 * R)
    loud = [np.abs(y[i:i + w]).mean() > .006 for i in range(0, len(y) - w, w)]
    start = next((i for i, x in enumerate(loud) if x), 0); quiet = 0
    for i in range(start + 6, min(len(loud), start + 60)):
        if loud[i] and quiet >= 5: return y[(i - 2) * w:]
        quiet = 0 if loud[i] else quiet + 1
    return y


for film in a.filmy:
    D = root / 'out' / film / 'vety'; D.mkdir(parents=True, exist_ok=True)
    log = D / 'vety.json'; done = json.loads(log.read_text()) if log.exists() else {}
    todo = [(f"{s['id']}-{j}", t) for s in json.loads((root / 'films' / f'{film}.text.json').read_text()) for j, t in enumerate(s['say'])]
    todo = [(k, t) for k, t in todo if (k in only if only else done.get(k, {}).get('text') != t or not (D / f'{k}.wav').exists())]
    for key, text in todo:
        best = None
        for k in range(a.pokusu):
            torch.manual_seed(11 + k * 97)
            y = other.get(key, text); y = trim(lead_in(y) if k % 2 else m.generate_audio(voice, y).numpy()); tmp = D / f'_pokus-{os.getpid()}.wav'; sf.write(tmp, y, R)
            wrong, heard, at = listen(tmp, text); pace = len(re.sub(r'\W', '', text)) / (len(y) / R)
            score = wrong * 10 + max(0, pace - 16) * .3 + max(0, 9 - pace) * .3
            if best is None or score < best[0]: best = (score, y, wrong, heard, at)
            if score == 0: break
        _, y, wrong, heard, at = best; sf.write(D / f'{key}.wav', y, R); tmp.unlink()
        done = json.loads(log.read_text()) if log.exists() else {}  # mezitím mohl zapisovat i někdo jiný
        done[key] = {'text': text, 'chyb': round(wrong, 2), 'slyset': heard, 'delka': round(len(y) / R, 2), 'slova': at}; log.write_text(json.dumps(done, ensure_ascii=False, indent=1))
        print(f"{film} {key} · {len(y) / R:.1f} s · {'v pořádku' if not wrong else f'POZOR, slyšet je: {heard}'}", flush=True)
