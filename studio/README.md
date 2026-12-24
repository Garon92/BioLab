# Studio: mluvené 3D filmy

Filmy se kreslí v three.js snímek po snímku (každý je průměr desítek průchodů s posunutým objektivem, světlem a časem, proto měkké stíny a rozostření) a komentář čte syntetický hlas. Hotová MP4 jdou na web, studio samotné ne.

## Jak vznikne film

1. **Text** `films/<film>.text.json`: záběry a věty. Jedna položka `say` = jedna věta, jinak hlas po otazníku skončí. `after` je pauza za záběrem.
2. **Hlas** `python voice/say.py <film>` namluví věty a zkontroluje je přepisem. Pak `python voice/assemble.py <film>` je složí a zapíše, kdy zazní které slovo.
3. **Obraz** `films/<film>.js`: každý záběr dostane `cue('slovo')`, tedy čas, kdy slovo zazní. Pohyb se řídí hlasem, ne naopak. Náhled: `npm run dev` a `/studio/index.html?film=<film>&hlas=<film>`.
4. **Zvuk** `node studio/sounds.mjs <film>` a `python voice/mix.py <film>` přidají tichou hudbu a zvuky.
5. **Natáčení** `node studio/render.mjs <film> --size 1920x1080 --samples 32`, asi 17 minut na minutu filmu. Během natáčení neměň soubory, které stránka načítá: Vite by ji obnovil.
6. **Střih** `node studio/finish.mjs <film> --size 1920x1080 --kam cesta.mp4`.

`out/` není v gitu, všechno v něm jde vyrobit znovu.

## Co je potřeba

- Chrome a `npm run dev` na portu 5188.
- Python 3.12: `pip install pocket-tts faster-whisper soundfile scipy imageio-ffmpeg`. ffmpeg z posledního balíčku předej v proměnné `FFMPEG`.

## Hlas a licence

- Model: [vvolhejn/pocket-tts-czech](https://huggingface.co/vvolhejn/pocket-tts-czech), CC BY 4.0, učený na datech ÚFAL ParCzech4Speech (CC BY 4.0). Na webu musí být uvedený.
- Barva hlasu `voice/ref/lili.wav`: darovaná nahrávka z [OHF-Voice/voice-datasets](https://github.com/OHF-Voice/voice-datasets), CC0.
- Ukázkové hlasy přibalené k modelu patří skutečným politikům a hlasy z macOS se nesmí šířit. Ani jedny nepoužívat.
- Hudba a zvuky se počítají ve `voice/mix.py`, nikomu nepatří.
