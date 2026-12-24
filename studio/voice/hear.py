"""Kontrola srozumitelnosti: přepíše zvuk na text (Whisper) a porovná s předlohou. Umí i časy slov."""
import re
import numpy as np, soundfile as sf
from faster_whisper import WhisperModel
from scipy.signal import resample_poly

_model = None
# Whisper píše čísla číslicemi a písmena jedním znakem, předloha tak, jak se to říká
SAME = {'iks': 'x', 'ix': 'x', 'ypsilon': 'y', 'á': 'a', 'bé': 'b', 'té': 't', 'gé': 'g', 'cé': 'c', 'er': 'r', 'há': 'h', 'mínus': 'minus', 'krispr': 'crispr', 'krisper': 'crispr',
        'nula': '0', 'jedna': '1', 'jedno': '1', 'jeden': '1', 'dva': '2', 'dvě': '2', 'tři': '3', 'třech': '3', 'čtyři': '4', 'pět': '5', 'šest': '6', 'sedm': '7', 'osm': '8', 'dvacet': '20', 'třicet': '30', 'třiceti': '30', 'čtyřicet': '40',
        'šedesát': '60', 'sedmdesát': '70', 'sto': '100', 'sta': '100', 'tisíc': '1000', 'tisíci': '1000', 'tisících': '1000', 'desetitisíckrát': '10000krát'}


def model():
    global _model
    _model = _model or WhisperModel('large-v3-turbo', device='cpu', compute_type='int8', cpu_threads=5)
    return _model


def load(path):
    a, r = sf.read(path, dtype='float32')
    a, g = a if a.ndim == 1 else a.mean(1), np.gcd(r, 16000)
    return resample_poly(a, 16000 // g, r // g).astype('float32')


def canon(text):
    """Slova na společný tvar: 46 = čtyřicet šest, AB+ = á bé plus, X = iks"""
    out = []
    for w in re.sub(r'(?<=\d)[ .](?=\d{3}\b)', '', text.lower().replace('+', ' plus ').replace('−', ' minus ')).split():
        w = re.sub(r'\W', '', w)
        if not w: continue
        if w in ('ab', 'rh'): out += list(w)
        elif re.fullmatch(r'[2-9][1-9]', w): out += [w[0] + '0', w[1]]
        else: out.append(SAME.get(w, w))
    return out


def align(a, b):
    """Nejlepší spárování dvou řad slov: seznam dvojic indexů (nebo None) a počet chyb"""
    D = [[i + j if not i or not j else 0 for j in range(len(b) + 1)] for i in range(len(a) + 1)]
    for i in range(1, len(a) + 1):
        for j in range(1, len(b) + 1): D[i][j] = min(D[i - 1][j] + 1, D[i][j - 1] + 1, D[i - 1][j - 1] + (a[i - 1] != b[j - 1]))
    i, j, pairs = len(a), len(b), []
    while i and j:
        if D[i][j] == D[i - 1][j - 1] + (a[i - 1] != b[j - 1]): i -= 1; j -= 1; pairs.append((i, j))
        elif D[i][j] == D[i - 1][j] + 1: i -= 1
        else: j -= 1
    return pairs[::-1], D[-1][-1]


def errors(want, got):
    """Podíl špatně slyšených slov"""
    a, b = canon(want), canon(got)
    return min(align(a, b)[1], align([''.join(a)], [''.join(b)])[1]) / len(a)


def check(path, text):
    s, _ = model().transcribe(load(path), language='cs', beam_size=3, condition_on_previous_text=False)
    heard = ' '.join(x.text for x in s).strip()
    return errors(text, heard), heard


def words(path):
    s, _ = model().transcribe(load(path), language='cs', beam_size=3, word_timestamps=True, condition_on_previous_text=False)
    return [(w.word.strip(), round(w.start, 2), round(w.end, 2)) for x in s for w in x.words]
