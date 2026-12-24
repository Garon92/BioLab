"""Kontrola srozumitelnosti: přepíše zvuk na text (Whisper) a porovná s předlohou. Umí i časy slov."""
import re
import numpy as np, soundfile as sf
from faster_whisper import WhisperModel
from scipy.signal import resample_poly

_model = None


def model():
    global _model
    _model = _model or WhisperModel('large-v3-turbo', device='cpu', compute_type='int8', cpu_threads=6)
    return _model


def load(path):
    a, r = sf.read(path, dtype='float32')
    a, g = a if a.ndim == 1 else a.mean(1), np.gcd(r, 16000)
    return resample_poly(a, 16000 // g, r // g).astype('float32')


def errors(want, got):
    """Podíl špatně slyšených slov"""
    a, b = (re.sub(r'[^\w ]', ' ', s.lower()).split() for s in (want, got))
    d = list(range(len(b) + 1))
    for i, x in enumerate(a, 1):
        p, d[0] = d[0], i
        for j, z in enumerate(b, 1): p, d[j] = d[j], min(d[j] + 1, d[j - 1] + 1, p + (x != z))
    return d[-1] / len(a)


def check(path, text):
    s, _ = model().transcribe(load(path), language='cs', beam_size=3, condition_on_previous_text=False)
    heard = ' '.join(x.text for x in s).strip()
    return errors(text, heard), heard


def words(path):
    s, _ = model().transcribe(load(path), language='cs', beam_size=3, word_timestamps=True, condition_on_previous_text=False)
    return [(w.word.strip(), round(w.start, 2), round(w.end, 2)) for x in s for w in x.words]
