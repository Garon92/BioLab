# BioLab – jak se dědí DNA

Interaktivní průvodce dědičností DNA u lidí. Od zoomu z celého těla až k bázím, přes
dvoušroubovici, chromozomy, kopírování DNA a překlad genů na bílkoviny, až k meióze
s crossing-overem, spermiím a vajíčkům, oplození, dominanci a recesivitě, Punnettovu čtverci,
rodokmenům, mutacím a rakovině – a nakonec k tomu, jak se geny zapínají, co s nimi dělá prostředí, co přečte
test DNA, jak se alely šíří celou populací, jak fungují genové nůžky CRISPR a proč nejde dát krev komukoli. Každá kapitola stojí na animacích a věcech, které si můžeš sám vyzkoušet.

Aplikace běží na **https://garon.cz/biolab/**. Garon.cz ji bere z GitHub Pages (https://garon92.github.io/BioLab/),
nová verze je tam hned po nasazení.

Každá kapitola se otevře jako krátký 3D film, který všechno řekne nahlas, takže není potřeba nic číst. Všech 22 filmů
má dohromady 15 minut a na [úvodní stránce](https://garon.cz/biolab/) jdou pustit za sebou. Celý koloběh od
rodičů k dítěti ukáže [film o koloběhu dědičnosti](https://garon.cz/biolab/prehled/) za minutu. Kdo nemůže
poslouchat, zapne si titulky.

Podrobnosti, ukázky k ovládání, shrnutí a kvíz jsou za tlačítkem **Chci vědět víc**. Otevře kapitolu
u oddílu, který patří k právě ukázanému obrazu, a tlačítko **Film** vrátí zpátky. **Zkus si to** pustí rovnou ukázku,
ve které si vysvětlenou věc vyzkoušíš.

Záložka na kartě nebo u nadpisu přidá kapitolu mezi
[uložené](https://garon.cz/biolab/ulozene/). Záložky, postup a vzhled si pamatuje tento prohlížeč.
Klávesami **Ctrl+K** nebo **⌘K** prohledáš kapitoly i slovníček.

Text kapitoly se otevírá po částech. V **Obsahu** si vybereš oddíl, shrnutí nebo kvíz.
Přes **Ukázky** skočíš přímo k vybranému modelu. Na telefonu obě nabídky otevřeš
tlačítkem **Obsah kapitoly**. Pokud chceš číst souvisle, zapni **Celá kapitola**.
Prohlížeč si volbu zapamatuje.

## Spuštění

Potřebuješ Node.js 22.12 nebo novější.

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
| `npm run build` | kontrola typů a produkční build do `dist/`: stránka pro každou kapitolu s vlastním náhledem odkazu a `sw.js`, díky kterému aplikace funguje i bez internetu |
| `npm run build:single` | celá aplikace v jednom HTML souboru (`dist-single/BioLab.html`), který jde otevřít i bez serveru |
| `npm test` | testy genetického jádra (meióza, crossing-over, genetický kód, Punnettův čtverec) a výpočtů v kapitolách |
| `npm run typecheck` | jen kontrola typů |
| `npm run check` | všechny kontroly v prohlížeči najednou nad složkou `dist/` (nejdřív `npm run build`); `-- --browser webkit` je pustí v jádru Safari, `-- poskakovani` jen jednu |
| `npm run test:nav` | hledání, záložky, pokrok a mobilní nabídka |
| `npm run test:lessons` | přepínání oddílů, ukázky, návrat na místo, kvíz a slovníček |
| `npm run films` | projde všechny filmy na telefonu (i malém a naležato) a na počítači: jestli se video stáhne, titulky sedí, obrazy jdou přeskakovat, film se s ovládáním vejde na obrazovku a odkazy vedou na správné místo |
| `npm run sweep` | projde všechny kapitoly na počítači, tabletu, mobilu a v tmavém režimu a nahlásí chyby v konzoli a přetečení |
| `npm run jumps` | klepne na každé tlačítko a změří, jestli zůstalo pod prstem; `-- --zoom` totéž ve zvětšeném okně |
| `npm run fuzz` | v každé kapitole proklikne tlačítka a posuvníky a hlídá chyby (`-- --mobile` pro telefon) |

Posledních šest příkazů potřebuje běžící `npm run dev`, nebo adresu v `BIOLAB_URL`. V jádru Safari je pustí
proměnná `BIOLAB_BROWSER=webkit` (jednou předtím `npx playwright-core install webkit`).

## Nasazení

Každý push do větve `main` spustí GitHub Actions (`.github/workflows/deploy.yml`): testy, build
a kontroly v prohlížeči v Chromu i v jádru Safari. Teprve když všechno projde, nasadí se složka `dist/`
na GitHub Pages. Když něco neprojde, na webu zůstane předchozí verze.

Každá kapitola má vlastní adresu (třeba [/biolab/crispr/](https://garon.cz/biolab/crispr/)) s vlastním titulkem
a náhledem odkazu. Starší odkazy ve tvaru `#crispr` fungují dál. Cesty k souborům jsou relativní, takže aplikace
běží i v jiné podsložce; veřejná adresa pro náhledy a mapu webu je v `src/content/pages.ts`.

## Struktura

```
src/
  App.tsx              rozvržení, pokrok ve čtení, přepínání motivu
  lib/route.ts         adresy kapitol (/biolab/crispr/, v jednosouborové verzi #crispr) a přechody mezi nimi
  films/               filmy kapitol: filmy.json (co a kdy se v nich říká, vyrábí ho studio) a scenes.ts (kam se z nich jde dál)
  chapters/<id>/       texty kapitol s ukázkami (každá ve vlastní složce)
  components/          sdílené prvky: Figure, StepPlayer, ChromosomeGlyph, BarChart, Term…
  lib/genetics/        model DNA, genetického kódu, chromozomů, meiózy a dědičnosti (+ testy)
  content/             registr kapitol, slovníček pojmů, ověřená čísla se zdroji
  lib/typography.ts    česká typografie (pevné mezery za předložkami, u čísel a jednotek) pro celý text
  styles/              designové tokeny (světlý a tmavý motiv) a základní styly
public/filmy/          hotové filmy: video, titulky a úvodní obrázek
studio/                kde filmy vznikají: 3D modely, záběry, hlas a zvuky (návod je ve studio/README.md)
docs/CHAPTER_GUIDE.md  pravidla pro psaní kapitol
scripts/build/         dokončení buildu: stránka pro každou kapitolu, mapa webu a offline kopie aplikace (service worker)
scripts/og/            obrázky pro náhled odkazu (render.mjs) a ikony na plochu (icons.mjs)
scripts/check.mjs      kontroly v prohlížeči (navigace, lekce, filmy, čtení bez internetu, průchod kapitol, poskakování ovládání)
scripts/shot.mjs       snímky obrazovky přes headless Chrome (pro kontrolu vzhledu)
scripts/covers/        scény, ze kterých se vykreslují obrázky některých kapitol
```

Simulace (crossing-over, gamety, děti, rodokmeny) běží nad skutečnými údaji: délky lidských
chromozomů a polohy centromer podle referenčního genomu GRCh38, přibližné délky genetické mapy
(~42 crossing-overů na autozomech vajíčka, ~26 spermie), skutečná kódující sekvence genu HBB
(β-globin) se skutečnými mutacemi (srpkovitá anémie, β-talasémie). Čísla, která používá víc
kapitol, jsou na jednom místě v `src/content/facts.ts` i se zdroji.
