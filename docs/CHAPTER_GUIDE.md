# BioLab – pravidla pro stavbu kapitol

BioLab je interaktivní webový průvodce dědičností DNA u lidí (React 18 + TypeScript + Vite 8,
animace framer-motion 11, 3D jen tam, kde opravdu pomůže, přes three 0.170). Tento dokument
platí pro každého, kdo píše kapitolu.

## Pro koho a proč

Čtenář je zvídavý dospělý Čech bez biologického vzdělání. Chce si **představit**, jak dědičnost
funguje: chromozomy a šroubovice, co jde do vajíčka a do spermie, jak se spojí, kde vznikají
mutace, co je dominance a recesivita – a všechno, co s tím souvisí. Statický text mu nestačí:
pointy se mají „rozsvítit“ díky animaci a vlastnímu zkoušení.

Každá kapitola se proto otevře jako **film** (viz níž). Za tlačítkem „Chci vědět víc“ je její text, který stojí na
**interaktivních panelech**: jdou ovládat (krokovat, přehrát, měnit parametry, klikat) a věty kolem jsou jen
krátký doprovod.

## Film kapitoly (`src/films/<id>.film.tsx`)

Film je první, co čtenář uvidí, a pro mnohé i jediné. Musí stačit sám: kdo ho dokouká, zná každý bod Shrnutí.

- **6 až 8 obrazů, u každého jedna věta** (nejvýš 14 slov a 72 znaků, končí tečkou nebo otazníkem). Věta je mluvená,
  bez odborných slov; odborný název dostane štítek z `terms: [[id ze slovníčku, text štítku]]`.
- `covers` říká, které body Shrnutí obraz ukazuje (od 1). Když bod přidáš nebo zrušíš, uprav i film.
- `see` je oddíl kapitoly s podrobnostmi: konec jeho id za `<id>--`. Po přejmenování oddílu ho změň taky.
- `act` je tlačítko, kterým jde s obrazem něco udělat („Další dítě“, „Změnit jídlo“). Aspoň jedno v každém filmu.
  Kolikrát ho čtenář stiskl, dostane jeviště v `taps[i]`. Náhodu ber z `createRng(seed + …)`, ne z `Math.random()`.
- Jeviště má `viewBox="0 0 400 300"`. Horních 34 jednotek nech volných pro štítky pojmů. Písmo popisků aspoň 13,
  popisky co nejkratší a jen tam, kde bez nich obraz nedává smysl.
- Kresli ze stavebnice `kit.tsx`: `A` (věc, která se mezi obrazy přesouvá), `S` (co patří jen do některých obrazů),
  `P` (co přijde s animací `f-pop`, `f-rise`, `f-draw`…), `Person`, `Cell`, `Rod`, `Xrod`, `Helix`, `Strand`, `Sperm`…
  Barvy jsou všude stejné: `MOM` růžová od mámy, `DAD` modrá od táty, `MGF` a `PGM` prarodiče.
- Pohyb má něco říkat (co odkud kam jde, co se změnilo). Bez animací (`prefers-reduced-motion`) musí být vidět výsledek.
- Obraz, věta i ovládání se vejdou na jednu obrazovku telefonu a mezi obrazy ani po klepnutí na pokus se nic neposune.

Hlídá to `src/films/films.test.ts` a `node scripts/films.mjs <id>`. Úvodní stránka uvádí celkovou délku filmů; když se
změní, test napíše, jaká má být.

## Vlastnictví souborů

- Píšeš **jen** do `src/chapters/<id>/` (libovolně souborů a podsložek).
- **Nesahej** do sdílených souborů: `src/components`, `src/lib`, `src/content`, `src/styles`,
  `src/App.tsx`, `src/main.tsx`, `index.html`, konfigurace, `package.json`. Když něco sdíleného
  potřebuješ upravit, udělej si lokální verzi ve své složce a v závěrečné zprávě to uveď.
- Žádné nové npm balíčky, žádné externí zdroje (obrázky, fonty, API) – všechno kreslí kód.
  Výjimky už jsou ve sdíleném základu: obálky kapitol (`src/assets/chapters`, `src/content/covers.ts`,
  některé vykresluje `scripts/covers`),
  fotka postavy v Měřítku a písma z balíčků `@fontsource-variable/*` (bez Google Fonts). Další obrázky
  a balíčky jen po dohodě.
- Vstupní bod: `src/chapters/<id>/index.tsx` s `export default function …()`, obsah zabalený
  do `<ChapterShell id="<id>">`. Nadpis a úvodní odstavec bere ChapterShell z registru
  `src/content/chapters.ts` – neopakuj je.

## Jazyk a tón

- Vše pro čtenáře česky, se správnou diakritikou a typografií: „české uvozovky“, desetinná čárka,
  mezera před `%` a jednotkami (`25 %`, `2 nm`), pomlčka `–` v rozsazích (`60–70`).
  Čísla formátuj přes `@/lib/format` (`formatInt`, `formatNumber`, `formatPercent`, `plural`,
  `countLabel`, `formatBp`, `formatMb`, `formatOneIn`).
- Pevné mezery doplňuje aplikace sama: `src/lib/typography.ts` (spouští ho `App.tsx`) projde
  veškerý text v `<main>`, i text, který se změní později, a použije na něj `nbsp()` z `@/lib/format`.
  Za jednopísmennou předložkou či spojkou, mezi číslem a slovem nebo jednotkou, uvnitř čísla
  („20 000“) a před pomlčkou uprostřed věty dá nezlomitelnou mezeru, rozsah „60–70“ se nerozdělí
  za pomlčkou. Vlastní `nb()` ani obalování do `white-space: nowrap` kvůli tomu nepiš. Text mimo
  `<main>` (bublina v portálu do `document.body`) proveď přes `nbsp()` ručně.
- Tykání, krátké konkrétní věty, aktivní slovesa: „Klikni na chromozom“, „Posuň jezdec“,
  „Všimni si, že…“. Žádné vatové fráze, žádné „pojďme se podívat“.
- Ovládací prvky říkají přesně, co udělají („Vytvoř vajíčko“, „Další krok“, „Zamíchat“).
- Odborné pojmy uváděj přes `<Term id="…">` (nápověda ze slovníčku). Platná id:
  `dna rna mrna trna nukleotid baze parovani-bazi par-bazi dvousroubovice protibeznost chromatin
  nukleozom genom chromozom homologni-chromozomy chromatida centromera telomera ramenka autozom
  pohlavni-chromozomy karyotyp gen alela lokus diploidni haploidni replikace helikaza polymeraza
  okazakiho-fragmenty transkripce translace ribozom kodon geneticky-kod aminokyselina bilkovina
  exon-intron mitoza meioza bivalent crossing-over chiasma rekombinace nezavisla-segregace gameta
  spermatogeneze oogeneze polove-telisko oplozeni zygota sry genotyp fenotyp homozygot heterozygot
  dominantni recesivni kodominance neuplna-dominance prenasec punnettuv-ctverec vazba-genu
  centimorgan x-vazana rodokmen polygenni mutace bodova-mutace inzerce-delece posun-ramce missense
  nonsense ticha-mutace somaticka-mutace zarodecna-mutace de-novo nondisjunkce aneuploidie trisomie
  mozaicismus mitochondrialni-dna x-inaktivace par imprinting epigenetika dvojcata sdilena-dna
  histon tkan jaderny-obal jaderko chromozomove-teritorium kondenzace bunecny-cyklus interfaze s-faze
  akrocentricky metacentricky g-pruhy kohezin kinetochor delici-vretenko faze-deleni purin-pyrimidin
  vodikovy-mustek cukr-fosfatova-kostra zlabky chargaffova-pravidla replikacni-vidlicka
  pocatek-replikace vedouci-vlakno primaza ligaza semikonzervativni-replikace kontrolni-cteni
  oprava-chybneho-parovani oprava-dna rna-polymeraza promotor antikodon cteci-ramec hemoglobin
  duplikace inverze translokace robertsonska-translokace srpkovita-anemie cpg deaminace thyminovy-dimer mutagen
  akrozom zona-pellucida corona-radiata oocyt spermatida vejcovod prvojadro korova-reakce centriola
  penetrance pribuzensky-snatek polorody-sourozenec haploskupina barrovo-telisko upd monosomie
  downuv-syndrom turneruv-syndrom klinefelteruv-syndrom delece spojovaci-dna kondenzin spermatogonie
  kapacitace regulace-genu exprese-genu transkripcni-faktor zesilovac laktaza heritabilita fenylketonurie
  novorozenecky-screening screening dna-cip sekvenovani exom referencni-genom nipt polygenni-skore methylace-dna
  snp pokryti fetalni-frakce prediktivni-hodnota amniocenteza biopsie-klku geneticke-poradenstvi
  alelova-frekvence geneticky-drift prirozeny-vyber hardy-weinberg heterozygotni-vyhoda rakovina onkogen nadorovy-supresor
  dvouzasahova-hypoteza brca crispr vodici-rna pam nhej-hdr zarodecna-uprava krevni-skupina rh-faktor
  hemolyticka-nemoc`.
  Chybějící pojem napiš obyčejným textem a nahlas ho v závěrečné zprávě.

## Odborná správnost (nejvyšší priorita)

- Čísla ber z `@/content/facts` (`FACTS`, `DOWN_RISK_BY_MATERNAL_AGE`, `germlineDivisions`,
  `expectedDeNovo`) a z `@/lib/genetics/*` (chromozomy, geny, genetický kód), ať si kapitoly
  neodporují. Když potřebuješ číslo, které tam není, použij jen dobře ověřený údaj, uveď ho jako
  přibližný a nahlas ho v závěrečné zprávě i se zdrojem.
- Zjednodušení přiznej blokem `<Callout kind="zjednoduseni">` (např. „ukazujeme 3 páry
  chromozomů místo 23“). Zjednodušení nesmí být nepravdivé.
- Vyhni se mýtům: barva očí není jednoduchý dominantní/recesivní znak (je polygenní); stáčení
  jazyka není mendelovský znak; „dominantní“ neznamená častější ani lepší; pohlaví určuje spermie,
  ne matka; Downův syndrom většinou vzniká nově (nondisjunkce), nedědí se; mutace nejsou „cílené“
  a většina je neutrální; dítě nemá „přesně 25 % od každého prarodiče“ (jen v průměru).
- Crossing-over probíhá mezi **nesesterskými** chromatidami **homologních** chromozomů
  v profázi I. V anafázi I se rozcházejí homologní chromozomy (sesterské chromatidy zůstávají
  spolu), v anafázi II sesterské chromatidy.

## Vizuální systém

- Barvy jen přes tokeny ze `src/styles/tokens.css` – nikdy přímé hex hodnoty. V SVG piš barvy
  přes `style={{ fill: 'var(--…)' }}` / `style={{ stroke: 'var(--…)' }}`. Pro canvas/three.js,
  kde `var()` nefunguje, čti skutečné hodnoty přes `useCssVars(['--base-a', …])` z
  `@/lib/hooks` (přepočítá se při změně motivu).
- Význam barev je pevný v celé aplikaci:
  - **Původ DNA** (kdo úsek předal): `--origin-mom` od matky / babička z matčiny strany,
    `--origin-mgf` děda z matčiny strany, `--origin-pgm` babička z otcovy strany,
    `--origin-dad` od otce / děda z otcovy strany. V kódu klíče `mom`, `dad`, `mgm`, `mgf`,
    `pgm`, `pgf` (mapa `ORIGIN_COLOR`, popisky `ORIGIN_LABEL`).
  - **Báze**: `--base-a` (zelená), `--base-c` (modrá), `--base-g` (žlutá), `--base-t`/`--base-u`
    (růžovo-červená); text na výplni `--base-*-ink`; samotné písmeno báze jako barevný text na
    běžné ploše `--base-*-text` (žluté G a růžové T jsou jako text moc světlé). Funkce `baseColor`,
    `baseInk`, `baseText`.
  - **Aminokyseliny**: `--aa-nonpolar`, `--aa-polar`, `--aa-acidic`, `--aa-basic`, `--aa-stop`.
  - **Stav**: `--good` zdravý, `--warn` přenašeč, `--bad` projev nemoci (+ `-soft` pozadí) –
    vždy s textem nebo ikonou, nikdy jen barvou. Barevný **text** (štítek, popisek, ikona u textu)
    piš přes `--good-text`, `--warn-text`, `--bad-text` – výplně jsou pro text na `-soft` pozadí
    málo kontrastní. Totéž původ: text „od matky / od otce“ přes `--origin-mom-text`,
    `--origin-dad-text`. Malý text potřebuje kontrast aspoň 4,5 : 1 v obou motivech; písmena bází
    a alel na jejich barvě hlídá `src/styles/tokens.test.ts`.
  - **UI akcent**: `--accent` (tlačítka, výběr, stisknutý stav). Plochy `--bg`, `--surface`,
    `--surface-2`, `--surface-3`; linky `--line`, `--line-strong`; písmo `--ink`, `--ink-2`,
    `--ink-3`; zvýraznění `--highlight` (podklad pod text v `--highlight-ink`; tenká čárka nebo obrys
    z něj v tmavém motivu zmizí, tam dej `--ink`, `--warn` nebo obrys z `--highlight-ink`).
  - **Fokus z klávesnice**: `--focus-ring` (modrá / ve tmavém motivu azurová) – schválně jiný
    odstín než akcent, aby „vybrané“ (akcent) a „s fokusem“ (`--focus-ring`) nevypadaly stejně.
    HTML prvky ho dostanou samy (`:focus-visible`); u vlastních SVG prvků kresli fokus přes
    `.x:focus-visible .ring { stroke: var(--focus-ring) }` a výběr přes `--accent`, nikdy obráceně.
- Písmo: `--font-display` (nadpisy, UI, popisky v SVG), `--font-body` (výklad),
  `--font-mono` (sekvence, čísla, genotypy).
- Vlastní styly piš jako CSS moduly ve své složce (`import s from './meioza.module.css'`).
  Rozestupy přes `gap`, tokeny `--sp-*`, zaoblení `--radius*`.
- Oba motivy (světlý i tmavý) musí vypadat dobře. Kontroluj screenshoty s `--dark`.
- Grafy: sdílené `BarChart` a `Histogram`. Při ≥ 2 sériích legenda; text vždy barvou písma,
  ne barvou série; žádné dvě osy y; barva sleduje entitu (původ, bázi), ne pořadí.

## Interakce a animace

- Každá kapitola má **aspoň dva opravdu interaktivní panely** (`<Figure>`): krokovaný proces
  (`useStepper` + `<StepPlayer>`), simulace s tlačítkem, posuvníky, klikání na prvky scény.
- Procesy (replikace, meióza, oplození…) krokuj: každý krok má název a 1–3 věty vyprávění;
  přechody mezi kroky animuj (framer-motion), ať je vidět, **co se kam pohnulo**.
- framer-motion v SVG: `<motion.g animate={{ x, y, rotate, opacity }} transition={…}>`.
  framer-motion 11 si střed otáčení u SVG počítá sám (z getBBox); `transformBox: 'fill-box'`
  přidávej jen, když víš proč – posune střed. Pro plynulé rozměry/cesty můžeš animovat i atributy
  (`animate={{ cx, cy, d }}`).
- **Pozor, častá chyba:** u SVG `motion.*` prvků se pozdější změna `style` (fill, stroke, opacity)
  nepromítne – framer-motion si pamatuje počáteční styl a barva „zamrzne“. Měnící se barvu dej
  na obyčejný nadřazený `<g>` (fill se dědí), nebo ji animuj přes `animate`. Kontrola:
  `grep -n "motion\.[a-z]*.*style={{[^}]*\(fill\|stroke\)" src/chapters/<id>/*.tsx`.
- `useReducedMotionPref()` → když true: žádné automatické smyčky, přechody okamžité
  (`duration: 0`) nebo jen krátké prolnutí.
- **Hotové v klidu**: první snímek kapitoly je úplný – žádné `opacity: 0` čekající na scroll,
  panely se otevřou v realistickém stavu (už spočítaná ukázka, vyplněné hodnoty), ne prázdné.
- Výkon: `useRafLoop` pro plynulé smyčky, výpočty memoizuj (`useMemo`), velké simulace rozděl
  do dávek (`setTimeout`), ať UI nezamrzá; uklízej efekty a časovače.
- Náhoda přes `createRng(seed)` z `@/lib/random` (opakovatelné ukázky; tlačítko „Zamíchat“ =
  nové semínko).

## Rozvržení a přístupnost

- Musí fungovat na šířce 390 px bez vodorovného posunu stránky – a nic nesmí vyčnívat ani při
  320 px (nejužší telefony, 400% lupa na počítači). SVG s `viewBox` a `width="100%"`; široké
  diagramy dej do `<Figure scroll>` nebo je na úzké obrazovce přeskládej (`useElementSize`);
  mřížky pevných políček (`repeat(10, 28px)`) na úzkém kontejneru zúž (`minmax(0, 28px)`).
- Tisk (Ctrl+P) řeší `base.css` (`@media print`): bez lišty a panelu, vždy světlé barvy, kostra
  stránky jako obyčejný tok, barvy se tisknou i bez „grafiky na pozadí“. Tisková podoba
  sdílených prvků (rámeček obrázku, skrytá tlačítka a přehrávač kroků) je v `components.css` –
  načítá se po `base.css`, takže pravidla pro třídy komponent v `base.css` by přebil. Vlastní
  blok, který se nemá přelomit mezi stránky (heslo, karta, nadpis s grafem), dostane v modulu
  `@media print { … break-inside: avoid; }` – celému obrázku ho nedávej, bývá vyšší než stránka.
  Tisk nepřepočítá rozměry spočítané v JS pro šířku obrazovky: SVG s `width={W}` proto v tisku
  potřebuje `max-width: 100%; height: auto`, jinak se na užším papíře ořízne (viz rodokmen `.scroller`).
- Do `<ChapterShell>` vlož oddíly `<Section>` s krátkým výkladem a ukázkami.
  V prvním oddílu předej úvodní ukázku přes `feature={<MojeUkazka />}`. Její `<Figure>`
  pak zobrazí společný nadpis. Vlastní `title` panelu se používá v seznamu ukázek a při zvětšení.
  Klíčové myšlenky patří do `<Callout kind="pointa">`. Několik poznámek seskup do
  `<div className="bl-notes">`. V závěru použij `<Section kind="summary" title="Shrnutí">`
  se seznamem `bl-recap` a odkazy `<RelatedChapters chapters={…} />`. Poslední oddíl je kvíz.
- Tlačítka mají text nebo `aria-label`; SVG scény `role="img"` + `aria-label`; ovládání jde
  klávesnicí; měnící se vyprávění má `aria-live` (StepPlayer ho má).
- Mřížka nebo řada mnoha stejných tlačítek (tabulka, matice, proužek bází) je **jedna zastávka
  Tabu**: `tabIndex={vybrané ? 0 : -1}` a mezi políčky šipky (Home/End na kraj) – vzor
  `DonorMatrix`, `PairStrip`, `CodeTable`. Vybraný stav kresli kroužkem uvnitř (`box-shadow`),
  ne `outline`, jinak přebije obrys fokusu.
- Vysoký kontrast ve Windows (`@media (forced-colors: active)`) zahodí pozadí a stíny. Vybraný stav
  tlačítek s `aria-pressed="true"` nebo `aria-current="step"` za tebe řeší pravidlo v
  `components.css` (barva Highlight) – vybraný stav proto vždy označ těmito atributy. Fokus
  kreslený jen stínem (`outline: none` + `box-shadow`) musí v tomhle režimu dostat obrys.
- Odkazy jen na kapitoly: `<ChapterLink to="meioza">`, nebo `href={chapterHref('meioza')}` z `@/lib/route`. Adresu
  nepiš ručně, na webu je to `/BioLab/meioza/`, v jednosouborové verzi `#meioza`. Kotvy uvnitř stránky nepoužívej.
- Nová nebo přejmenovaná kapitola potřebuje obrázek pro náhled odkazu: `node scripts/og/render.mjs <id>`. Bez něj build
  skončí chybou.
- `Reader` sestaví obsah z oddílů a seznam ukázek z panelů `Figure`. Dlouhý název oddílu zkrať
  pro navigaci přes `navTitle`. Výchozí režim ukazuje jeden oddíl, přepínač **Celá kapitola**
  odhalí všechny. Pro přesun z kódu použij `sections.jumpTo` ze `ShellContext`, aby se cílový
  oddíl také zobrazil. Adresa zůstává u kapitoly.
- Velikost cílů pro prst: tlačítka a přepínače aspoň ~40 px na výšku, nebo aspoň neviditelně
  zvětšená plocha pro klepnutí (jako tečky kroků v StepPlayeru). Sdílené `Button` a `Segmented`
  ji na dotykových displejích mají samy (`@media (pointer: coarse)`, vzhled se nemění); vlastní
  klikací prvky ve scéně (SVG) řeš větším průhledným „hit“ tvarem.
- Zvýraznění při najetí myší (`:hover`), které vypadá jako výběr nebo zvedne prvek, obal do
  `@media (hover: hover)`. Na dotykovém displeji `:hover` po klepnutí ulpí, dokud uživatel neklepne
  jinam: písmeno ve slovníčku pak svítilo vedle aktuálního. Odezvu na klepnutí dává `:active`
  a vlastní vybraný stav. Šedé zvýraznění řádku při čtení tabulky obalovat nemusíš.
- Pole pro psaní a výběr (`input`, `select`) mají na dotykových displejích (`@media (pointer: coarse)`)
  písmo aspoň 16 px. S menším iPhone při klepnutí do pole přiblíží celou stránku.
- Tlačítka kroků nesmí mezi kroky poskočit, jinak další klepnutí mine. StepPlayer drží místo pro
  vyprávění na výšku nejdelšího kroku. Scéna nad ním má mít stejnou výšku ve všech krocích
  (rezervuj místo pro to, co přibude později). Ovládání, které se objeví až v jednom kroku, patří
  pod přehrávač (Figure `controls` dole), ne nad scénu.
- Totéž platí pro přepínače, volby a posuvníky: nad nimi se po klepnutí nesmí měnit výška textu ani
  panelu. Text, který se mění podle volby (verdikt, popis, popisek obrázku), vykresli ve všech
  variantách do jedné buňky mřížky (`grid-area: 1 / 1`): neaktivní mají `visibility: hidden` a
  `aria-hidden`, rámeček má výšku nejdelší varianty. Volba, na které závisí ostatní ovládání (typ
  dědičnosti), patří nad ně. Vedlejší panel vedle scény zarovnej nahoru, ne na střed.
  Tlačítko, které přepíná popisek (Přehrát / Pauza), dostane `reserve={[…všechny popisky]}` – drží
  šířku nejdelšího. Když se po klepnutí nutně mění obsah nad tlačítkem (akordeon, sdílený stav s
  obrázkem výš), zavolej před změnou stavu `keep(e.currentTarget)` z `useKeepInPlace()` – stránka se
  dorovná a prvek zůstane pod prstem (StepPlayer to dělá sám).
  Ukázka jde zvětšit do okna (`.bl-viewer`): okno drží horní okraj, na telefonu zabírá celou obrazovku –
  ovládání tam musí stát stejně pevně jako na stránce. U horního okraje okna ale není kam posouvat,
  takže `keep` sbalení obsahu nad prstem nevyrovná: akordeon ať otevírá popis jen pod klepnutým řádkem
  a ostatní nezavírá, a co přibude až po klepnutí (značka ✓/✗ u volby, odznak u řádku), má místo
  vyhrazené předem (prázdné nebo neviditelné).
  Lepivý prvek kapitoly (lišta nad tabulkou, scéna nad kartami) má `top: var(--sticky-top)`: v čtečce
  na úzkém displeji je pod hlavičkou ještě lepivá lišta „Obsah kapitoly“ a `--sticky-top` s ní počítá.
  Ve zvětšeném okně nastaví `--sticky-top` sama ukázka podle výšky lišty okna.
  Kontrola: `node scripts/jumps.mjs <id>` a `node scripts/jumps.mjs <id> --zoom` klepnou na každý prvek
  na šířce 390 px a vypíšou, co se pohnulo. Totéž běží na GitHubu před každým nasazením.
- Nepoužívej `alert/confirm/prompt`, `window.open`; localStorage jen přes `readStorage` /
  `writeStorage` / `usePersistentState`.

## Sdílené stavební prvky (`@/components`)

Ukázky použití všech komponent jsou v `src/dev/Showcase.tsx` (stránka `#komponenty`).

- `ChapterShell({ id })`, `Section({ title, kicker?, intro?, id?, navTitle?, feature?, kind? })`, `Prose`, `Split({ variant: 'default'|'even'|'reverse' })`
  – `Section` dostane id sám z názvu (`meioza--meioticka-laborator`, stabilní a jedinečné) a vedou na něj
  i filmy (`see`); vlastní `id` proto nezadávej. `navTitle` = kratší název do obsahu.
- `Figure({ title, actions?, controls?, controlsPosition?: 'top'|'bottom', legend?, caption?, flush?, scroll? })` – rámeček panelu;
  `controlsPosition="top"` dá ovládání hned pod hlavičku nad scénu (když nastavení určuje, co scéna ukáže)
- `Callout({ kind: 'pointa'|'omyl'|'zajimavost'|'zjednoduseni'|'priklad', title?, collapsible? })`
  – zajímavosti a zjednodušení s názvem se dají rozbalit. V názvu vystihni obsah poznámky.
- `Term({ id })` – řádkový `<span role="button">`, zalamuje se jako běžný text; `ChapterLink({ to })`
- `Button({ variant: 'primary'|'secondary'|'ghost', size: 'sm'|'md', icon?, iconOnly?, pressed? })`,
  `Segmented({ label, options, value, onChange, hideLabel? })`, `Slider({ id, label, min, max, step, value, onChange, format?, hint? })`,
  `Switch({ id, label, checked, onChange })`, `Select({ id, label, options, value, onChange })`
- `StepPlayer({ stepper, steps: { title, text }[], label?, showSpeed?, showNarration?, between?, narrationPosition?: 'top'|'bottom' })`
  + `useStepper({ count, intervalMs, loop? })`. `between` = tvé ovládání mezi vyprávěním a řadou
  tlačítek (volby, které patří k aktuálnímu kroku); `narrationPosition="bottom"` dá tlačítka nahoru
  (těsně pod scénu) a vyprávění pod ně – hodí se na úzkém displeji, kde je text dlouhý. Tečky kroků
  jsou jedna zastávka klávesy Tab, krok mění šipky vlevo/vpravo, Home a End.
- `Legend({ items: { label, color, shape?, outline? }[] })` – `outline` = barva obrysu vzorku
  (např. `var(--line-strong)`), aby světlá výplň nezmizela v tmavém motivu; `Stat({ value, label, hint? })`, `Pill({ tone })`,
  `GenotypeLabel({ parts })` (+ `genotypeParts(trait, genotype, sex)`)
- `SequenceView({ seq, variant: 'chips'|'text', group?, marks?, onBaseClick?, startLabel?, endLabel? })`
- `BarChart({ data: { key, label, value, color?, expected?, note? }[], ariaLabel, format?, max?, height? })` –
  popisky osy x zalomí do dvou řádků, když se nevejdou; číslo nad sloupcem uhne nad značku `expected`,
  `Histogram({ values, domain, bins, formatBin, ariaLabel, markers?, color? })`
- `ChromosomeGlyph({ chromatids, centromere, length, width?, x, y, anchor?, orientation?, splay?, loci?, bands?, label?, highlight?, dimmed?, onClick?, title? })`
  – kreslí `<g>` do tvého `<svg>`; `chromatids` = 1 nebo 2 chromatidy (pole úseků s původem);
  `loci` = `{ pos, alleles: [alela na chromatidě 1, alela na chromatidě 2] }`.
- `CellShape({ cx, cy, rx, ry, nucleus?, spindle?: 'vertical'|'horizontal', label?, dashed? })`
- `SelfCheck({ questions: { q, options, correct, explain }[] })` – „Ověř si“ na konci kapitoly: tři až čtyři otázky
  v `src/chapters/<id>/check.ts`, v oddílu `<Section kind="quiz" title="Ověř si">` za Shrnutím.
  Možnosti se na obrazovce stále stejně zamíchají (`checkOrder.ts`), takže je piš v libovolném pořadí;
  `correct` je index v zápisu. Pořadí plyne z textu otázky; test hlídá, aby správná odpověď nestála
  nápadně často na jednom místě (když po nové otázce neprojde, vyber v `checkOrder.ts` jinou sůl).
  Špatné možnosti mají být běžné omyly, stejně konkrétní a podobně dlouhé jako správná odpověď –
  jinak se dá trefit „nejdelší, nejpodrobnější možnost“ (i to hlídá test). Vysvětlení platí pro
  správnou i špatnou odpověď.
  Odpovědi se ukládají v prohlížeči čtenáře (`lib/quizMemory.ts`) a úvodní stránka nabídne ty špatné
  k zopakování. Otázka se pozná podle svého textu a možností: přepsaná se bere jako nová, bez odpovědi.
- `Sources({ children })` – rozbalovací „Zdroje a čísla v modelu“ do popisku panelu (`caption`).
- `Icon({ name })` – play, pause, next, prev, restart, shuffle, dice, plus, minus, check, close,
  menu, info, warning, bulb, spark, approx, flask, sun, moon, monitor, eye, eyeOff, search,
  arrowRight, arrowLeft, arrowUp, arrowDown, chevronRight, chevronDown

## Sdílené knihovny

- `@/lib/genetics/dna` – `BASES`, `complement`, `reverseComplement`, `dnaToRna`, `translate`,
  `GENETIC_CODE`, `AMINO_ACIDS`, `codonToAa`, `codonsFor`, `analyzeMutation`, `MUTATION_INFO`,
  `substitute`, `insertAt`, `deleteRange`, `substitutionType`.
- `@/lib/genetics/genes` – `NOTABLE_GENES` (skutečné geny s polohami), `HBB_CDS` (kódující
  sekvence β-globinu, 444 bází), `HBB_EXONS`, `HBB_INTRON_LENGTHS`, `HBB_PRESETS` (srpkovitá
  anémie, HbC, β-talasémie…), `INHERITANCE_LABEL`.
- `@/lib/genetics/chromosomes` – `CHROMOSOMES` (délky, centromery, počty genů, cM),
  `AUTOSOMES`, `chromosome(id)`, `expectedCrossovers(id, sex)`, `MITOCHONDRIAL_DNA`.
- `@/lib/genetics/meiosis` – chromatidy jako úseky s původem (`solid`, `slice`, `originAt`,
  `originFractions`, `breakpoints`, `sameOriginFraction`), bivalent a chiasmata (`makeBivalent`,
  `withChiasmata`, `randomChiasmata`, `randomBivalent`), průběh meiózy (`simulateMeiosis`,
  `traceMeiosis` → 4 gamety), celý genom (`founderGenome`, `makeGamete`, `fertilize`,
  `originShares`, `siblingSharedFraction`, `countCrossovers`). Otestováno (`genetics.test.ts`).
- `@/lib/genetics/inheritance` – `TRAITS` (abo, rh, cf, hd, earwax, sickle, colorblind,
  hemophilia), `cross` (Punnettův čtverec), `randomChild`, `gametesOf`, `possibleGenotypes`,
  `genotypeParts`, `genotypeText`, `haplotypeGametes` (vazba genů), `cmToRecombination`.
- `@/lib/hooks` – `useStepper`, `useElementSize`, `useInterval`, `useRafLoop`, `useTheme`,
  `useCssVars`, `useReducedMotionPref`, `useMediaQuery(query)` (např. `'(max-width: 600px)'`,
  překreslí se při změně), `usePersistentState`.
- `@/lib/random` – `createRng(seed)` (`next`, `int`, `chance`, `pick`, `shuffle`, `poisson`,
  `normal`, `weighted`), `randomSeed()`.

## Ověření před odevzdáním (povinné)

1. Typy: `npx tsc --noEmit -p . 2>&1 | grep "src/chapters/<id>/"` – žádná chyba v tvých
   souborech (chyby v cizích kapitolách ignoruj, jiní na nich právě pracují).
2. Vývojový server už běží na `http://localhost:5188` – nespouštěj další, nezastavuj ho
   a nespouštěj `npm run build`.
3. Screenshoty (headless Chrome): ukládej do `.shots/<id>/` v projektu.
   ```
   node scripts/shot.mjs --hash <id> --text --out .shots/<id>/desktop.png --full
   node scripts/shot.mjs --hash <id> --text --out .shots/<id>/mobile.png --mobile --full
   node scripts/shot.mjs --hash <id> --text --out .shots/<id>/dark.png --dark --full
   node scripts/shot.mjs --hash <id> --text --out .shots/<id>/krok3.png --click "Další krok" --click "Další krok" --selector "figure >> nth=0"
   node scripts/shot.mjs --hash <id> --text --out .shots/<id>/f2.png --within "figure >> nth=1" --nth 1 --click "Zamíchat" --fill "Věk otce=45" --selector "figure >> nth=1"
   ```
   Bez `--text` vyfotí film kapitoly. Další volby: `--reduced` (omezené animace), `--hover`, `--press`, `--eval "<js>"`,
   `--within page` (zpět na celou stránku), `--dpr 2` (ostřejší detail), `--no-webgl` (záložní
   2D místo 3D). Při `--selector` se na mobilu skryje lepivá horní lišta. Popis je v hlavičce
   `scripts/shot.mjs`.
   Pomocné skripty si ukládej do `.shots/<id>/`, ne do sdílených složek (jiní agenti by je přepsali).
   Obrázky si prohlédni (nástroj Read umí PNG) a oprav překryvy, ořezaný text, přetékání,
   nečitelné barvy. JSON výstup vypíše chyby z konzole a vodorovné přetečení – z tvé kapitoly
   nesmí být žádné (ani React varování o klíčích).
4. Čistou logiku (výpočty, simulace) můžeš otestovat vitestem ve své složce
   (`src/chapters/<id>/*.test.ts`, spuštění `npx vitest run src/chapters/<id>`).
