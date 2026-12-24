# Studio: mluvené 3D filmy

Filmy se kreslí v three.js snímek po snímku (každý je průměr desítek průchodů s posunutým objektivem, světlem a časem, proto měkké stíny a rozostření) a komentář čte syntetický hlas. Hotová MP4 jdou na web, studio samotné ne.

## Jak vznikne film

1. **Text** `films/<film>.text.json`: záběry a věty. Jedna položka `say` = jedna věta, jinak hlas po otazníku skončí. `after` je pauza za záběrem.
2. **Hlas** `python voice/say.py <film>` namluví věty a zkontroluje je přepisem. Pak `python voice/assemble.py <film>` je složí a zapíše, kdy zazní které slovo.
3. **Obraz** `films/<film>.js`: každý záběr dostane `cue('slovo')`, tedy čas, kdy slovo zazní. Pohyb se řídí hlasem, ne naopak. Náhled: `npm run dev` a `/studio/index.html?film=<film>&hlas=<film>`. Výslovnost jiná než pravopis („iks“) patří do textu, správný zápis do titulků přidá `films/titulky.json`.
4. **Kontrola:** `node strip.mjs <film> "*:3" 6 list.jpg 6 480x270 hlas=<film>` složí náhledy záběrů na jeden list.
5. **Natáčení:** `node bundle.mjs <film>` film zmrazí a `node render.mjs <film> --size 1920x1080 --samples 32` ho natočí po třívteřinových kouscích (hotové přeskočí). Na minutu filmu asi 15 minut. Víc filmů za sebou točí `./fronta.sh`: bere je z `out/_log/fronta.txt`.
6. **Zvuk a střih:** `./dokonci.sh` přidá natočeným filmům hudbu a zvuky (`sounds.mjs`, `voice/mix.py`), sestříhá je (`finish.mjs`), dá jim titulky (`titulky.mjs`) a zkontroluje, jestli obraz neskáče (`check-video.py`). Vteřinu, ze které je úvodní obrázek, určuje `films/plakaty.json`: má se podobat náhledovce kapitoly. Výsledek je v `out/_hotovo/`.
7. **Na web:** `node na-web.mjs` je dá do `public/filmy/` a zapíše `src/films/filmy.json`.
8. **Poslech:** `python voice/listen.py <film>` přepíše celý hotový film a vypíše slova, která slyšel jinak. Drobné přeslechy nevadí, hledej ztracené „ne“ a jiný smysl. Takovou větu přeformuluj, znovu namluv a vyměň.

Příkazy se pouští ze složky `studio/`. Když se po natočení změní jen jedna věta, `voice/swap.py` ji vymění ve stopě a obraz zůstane (musí se vejít na místo té staré).

`out/` není v gitu, všechno v něm jde vyrobit znovu.

## Co je potřeba

- Chrome a `npm run dev` na portu 5188.
- Python 3.12: `pip install pocket-tts faster-whisper soundfile scipy imageio-ffmpeg`. ffmpeg z posledního balíčku předej v proměnné `FFMPEG`.

## Hlas a licence

- Model: [vvolhejn/pocket-tts-czech](https://huggingface.co/vvolhejn/pocket-tts-czech), CC BY 4.0, učený na datech ÚFAL ParCzech4Speech (CC BY 4.0). Na webu musí být uvedený.
- Barva hlasu `voice/ref/lili.wav`: darovaná nahrávka z [OHF-Voice/voice-datasets](https://github.com/OHF-Voice/voice-datasets), CC0.
- Ukázkové hlasy přibalené k modelu patří skutečným politikům a hlasy z macOS se nesmí šířit. Ani jedny nepoužívat.
- Hudba a zvuky se počítají ve `voice/mix.py`, nikomu nepatří.
