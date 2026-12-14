# BioLab – jak se dědí DNA

Interaktivní průvodce dědičností DNA u lidí. Od zoomu z celého těla až k bázím, přes
dvoušroubovici, chromozomy, kopírování DNA a překlad genů na bílkoviny, až k meióze
s crossing-overem, spermiím a vajíčkům, oplození, dominanci a recesivitě, Punnettovu čtverci,
rodokmenům, mutacím a rakovině – a nakonec k tomu, jak se geny zapínají, co s nimi dělá prostředí, co přečte
test DNA, jak se alely šíří celou populací, jak fungují genové nůžky CRISPR a proč nejde dát krev komukoli. Každá kapitola stojí na animacích a věcech, které si můžeš sám vyzkoušet.

Aplikace běží na **https://garon92.github.io/BioLab/**.

V [přehledu](https://garon92.github.io/BioLab/#uvod) si můžeš vybrat téma nebo pokračovat první
nedočtenou kapitolou. Záložka na kartě nebo u nadpisu přidá kapitolu mezi
[uložené](https://garon92.github.io/BioLab/#ulozene). Záložky, postup a vzhled si pamatuje tento prohlížeč.
Klávesami **Ctrl+K** nebo **⌘K** prohledáš kapitoly i slovníček.
Na [mapě dědičnosti](https://garon92.github.io/BioLab/#prehled) projdeš celý koloběh od rodičů k dítěti.

Kapitoly se otevírají po částech. V **Obsahu** si vybereš oddíl, shrnutí nebo kvíz.
Přes **Ukázky** skočíš přímo k vybranému modelu. Na telefonu obě nabídky otevřeš
tlačítkem **Obsah kapitoly**. Pokud chceš číst souvisle, zapni **Celá kapitola**.
Prohlížeč si volbu zapamatuje.

## Spuštění

Potřebuješ Node.js 18 nebo novější.

```bash
npm install
```

```bash
npm run dev
```

Aplikace poběží na http://localhost:5188.

Další příkazy:

| Příkaz | Co dělá |
| --- | --- |
| `npm run build` | kontrola typů a produkční build do `dist/` |
| `npm run build:single` | celá aplikace v jednom HTML souboru (`dist-single/BioLab.html`), který jde otevřít i bez serveru |
| `npm test` | testy genetického jádra (meióza, crossing-over, genetický kód, Punnettův čtverec) a výpočtů v kapitolách |
| `npm run typecheck` | jen kontrola typů |
| `npm run test:nav` | kontrola hledání, záložek, pokroku a mobilní nabídky v Chromu (vyžaduje běžící `npm run dev`) |
| `npm run test:lessons` | kontrola přepínání oddílů, ukázek, návratu na místo, kvízu a slovníčku v Chromu (běžící `npm run dev`) |
| `npm run sweep` | projde všechny kapitoly na počítači, tabletu, mobilu a v tmavém režimu a nahlásí chyby v konzoli a přetečení (běžící `npm run dev`) |
| `npm run fuzz` | v každé kapitole proklikne tlačítka a posuvníky a hlídá chyby (běžící `npm run dev`; `-- --mobile` pro telefon) |

## Nasazení

Každý push do větve `main` spustí GitHub Actions (`.github/workflows/deploy.yml`): testy, build
a nasazení složky `dist/` na GitHub Pages. Aplikace používá relativní cesty a směrování přes `#kapitola`,
takže funguje i v podsložce `/BioLab/`.

## Struktura

```
src/
  App.tsx              rozvržení, pokrok ve čtení, přepínání motivu, routing přes #kapitola
  chapters/<id>/       jednotlivé kapitoly (každá ve vlastní složce)
  components/          sdílené prvky: Figure, StepPlayer, ChromosomeGlyph, BarChart, Term…
  lib/genetics/        model DNA, genetického kódu, chromozomů, meiózy a dědičnosti (+ testy)
  content/             registr kapitol, slovníček pojmů, ověřená čísla se zdroji
  lib/typography.ts    česká typografie (pevné mezery za předložkami, u čísel a jednotek) pro celý text
  styles/              designové tokeny (světlý a tmavý motiv) a základní styly
docs/CHAPTER_GUIDE.md  pravidla pro psaní kapitol
scripts/shot.mjs       snímky obrazovky přes headless Chrome (pro kontrolu vzhledu)
```

Simulace (crossing-over, gamety, děti, rodokmeny) běží nad skutečnými údaji: délky lidských
chromozomů a polohy centromer podle referenčního genomu GRCh38, přibližné délky genetické mapy
(~42 crossing-overů na autozomech vajíčka, ~26 spermie), skutečná kódující sekvence genu HBB
(β-globin) se skutečnými mutacemi (srpkovitá anémie, β-talasémie). Čísla, která používá víc
kapitol, jsou na jednom místě v `src/content/facts.ts` i se zdroji.
