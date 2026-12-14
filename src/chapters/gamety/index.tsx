import { Callout, ChapterLink, ChapterShell, Prose, Section, SelfCheck, Term } from '@/components';
import { FACTS, germlineDivisions } from '@/content/facts';
import { AUTOSOME_SET_MB, chromosome } from '@/lib/genetics/chromosomes';
import { formatInt, formatPercent } from '@/lib/format';
import { CHECK } from './check';
import { ChromosomeSort } from './ChromosomeSort';
import { GenesisCompare } from './GenesisCompare';
import { LifeTimeline } from './LifeTimeline';
import { ScaleCompare } from './ScaleCompare';
import { ZygoteLedger } from './ZygoteLedger';
import { nb } from './model';
import s from './gamety.module.css';

/** procenta s nezlomitelnou mezerou před % */
const pct = (x: number) => formatPercent(x).replace(' ', '\u00a0');

/** O kolik méně DNA nese spermie s Y než spermie s X (Y je mnohem menší než X). */
const Y_SPERM_LESS = (chromosome('X').lengthMb - chromosome('Y').lengthMb) / (AUTOSOME_SET_MB + chromosome('X').lengthMb);

export default function Chapter() {
  return (
    <ChapterShell id="gamety">
      <Section
        title="Obr a trpaslík"
        kicker="Ve stejném měřítku"
        intro="Vajíčko patří k největším buňkám lidského těla, spermie k nejmenším. Ve stejném měřítku vedle sebe vypadají takhle."
      >
        <ScaleCompare />
        <Prose>
          <p>
            Spermie i vajíčko jsou <Term id="gameta">gamety</Term>: nesou jen jednu sadu chromozomů, 23 místo 46. Každá ale má jiný úkol.
            Spermie musí svou DNA dopravit k vajíčku. Vajíčko ji přijme – a pak musí nového člověka první dny živit a řídit.
          </p>
          <p>
            Spermie je proto lehká a rychlá: skoro nic než jádro, motor a bičík. Vajíčko je nehybný obr. Měří asi 0,1&nbsp;mm, zhruba jako
            tloušťka listu papíru, takže je na hranici toho, co člověk uvidí pouhým okem. Objemem je desítky tisíckrát větší než celá spermie.
          </p>
          <p>
            Klikni na část buňky nebo na tlačítko s jejím názvem a scéna se k ní přiblíží. Posuvníkem můžeš přibližovat i sám – všechno zůstává
            ve stejném měřítku.
          </p>
        </Prose>
        <div className={s.calloutRow}>
          <Callout kind="pointa" title="Stejná zpráva, úplně jiné balení">
            <p>
              Obě buňky nesou stejně velkou porci jaderné DNA – jednu sadu chromozomů (spermie s chromozomem Y asi o&nbsp;
              {pct(Y_SPERM_LESS)} méně, protože Y je mnohem menší než X). Obrovský rozdíl ve velikosti dělá všechno ostatní: vajíčko
              si nese cytoplazmu plnou zásob, spermie se zbavila skoro všeho, co by ji zpomalovalo.
            </p>
          </Callout>
          <Callout kind="zajimavost" title="Jediná buňka s bičíkem">
            <p>
              Spermie je jediná buňka lidského těla s bičíkem. Uvnitř má stejnou kostru z mikrotubulů jako řasinky, které v průduškách posunují
              hlen a ve vejcovodu pomáhají posouvat vajíčko – jen je mnohem delší.
            </p>
          </Callout>
        </div>
      </Section>

      <Section
        title="Co si každá buňka nese"
        kicker="Obsah zavazadel"
        intro="Do spermie i do vajíčka se vejde přesně jedna sada chromozomů. Všechno ostatní, co zárodek na začátku potřebuje, přinese skoro jen vajíčko."
      >
        <Prose>
          <p>
            Buňka, ze které spermie nebo vajíčko vzniká, má 46 chromozomů ve 23 párech: z každého páru jeden, který člověk zdědil od své mámy,
            a jeden od svého táty. <Term id="meioza">Meióza</Term> z každého páru pošle do gamety jen jeden. Vajíčko proto nese 22{' '}
            <Term id="autozom">autozomů</Term> a chromozom X, spermie 22 autozomů a buď X, nebo Y.
          </p>
          <p>
            Který chromozom z páru to bude, rozhoduje u každého páru náhoda. Vytvoř si několik gamet a sleduj, jak se barvy pokaždé promíchají
            jinak.
          </p>
        </Prose>
        <ChromosomeSort />
        <Callout kind="zjednoduseni" title="Celé chromozomy jen pro přehled">
          <p>
            Ve skutečnosti si spárované chromozomy během meiózy vymění kusy (<Term id="crossing-over">crossing-over</Term>). Skoro každý
            chromozom v gametě je proto složený z úseků od obou prarodičů a barvy by se v něm střídaly. Celé chromozomy kreslíme, aby bylo vidět
            hlavní pravidlo: z každého páru jde do gamety jeden.
          </p>
        </Callout>
        <Prose>
          <p>
            Kromě chromozomů dostane zárodek od každé gamety ještě něco dalšího. Tady je <Term id="zygota">zygota</Term> pár hodin po oplození.
            Klikni na řádek a v obrázku se zvýrazní, co v ní pochází od koho.
          </p>
        </Prose>
        <ZygoteLedger />
        <div className={s.calloutRow}>
          <Callout kind="pointa" title="Jaderná DNA napůl, skoro všechno ostatní od mámy">
            <p>
              Autozomy má dítě přesně napůl od mámy a od táty. Mitochondrie, zásoby i skoro celá cytoplazma první buňky jsou ale z vajíčka.
              Spermie přidá jádro s 23 chromozomy, <Term id="centriola">centriolu</Term> a signál, který vývoj odstartuje.
            </p>
          </Callout>
          <Callout kind="omyl" title="Pohlaví dítěte neurčuje vajíčko">
            <p>
              Vajíčko nese vždycky X. Jestli bude dítě XX, nebo XY, rozhodne spermie, která pronikne dovnitř – a která to bude, je náhoda. Víc
              v kapitole <ChapterLink to="oplozeni" />.
            </p>
          </Callout>
        </div>
      </Section>

      <Section
        title="Vajíčka od narození, spermie pořád nové"
        kicker="Celý život"
        intro="Žena se narodí se všemi oocyty, které kdy bude mít. Muž začne spermie tvořit až v pubertě – a pak je tvoří nepřetržitě do konce života."
      >
        <Prose>
          <p>
            Kolem 20.&nbsp;týdne těhotenství je ve vaječnících plodu {nb(FACTS.oocytesFetalPeak.text)} zárodečných buněk. Vstupují do meiózy, ale
            první dělení nedokončí: zastaví se v jeho první fázi, profázi&nbsp;I, a v ní čekají 12 až 50&nbsp;let. Většina z nich mezitím zanikne.
          </p>
          <p>
            Od puberty každý měsíc jeden z <Term id="oocyt">oocytů</Term> těsně před ovulací dokončí první dělení a odškrtí 1.&nbsp;
            <Term id="polove-telisko">pólové tělísko</Term>. Druhé dělení dokončí, jen když do něj pronikne spermie – teprve pak odejde
            2.&nbsp;pólové tělísko.
          </p>
          <p>
            Ve varlatech je to jinak. Kmenové buňky (<Term id="spermatogonie">spermatogonie</Term>) se od puberty dělí pořád dokola a jedno kolo{' '}
            <Term id="spermatogeneze">spermatogeneze</Term> trvá {nb(FACTS.spermatogenesisDays.text)}. Kola běží souběžně, takže spermie dozrávají
            nepřetržitě. Posuň jezdec věku, nebo pusť celý život.
          </p>
        </Prose>
        <LifeTimeline />
        <div className={s.calloutRow}>
          <Callout kind="pointa" title="Vajíčko je staré jako žena, spermie je čerstvá">
            <p>
              Oocyt, ze kterého vznikne vajíčko 35leté ženy, čekal v profázi&nbsp;I celých 35&nbsp;let. Spermie 35letého muže vznikla během posledních{' '}
              {nb(FACTS.spermatogenesisDays.text)} – jenže na konci buněčné linie, za kterou je už asi {formatInt(germlineDivisions('M', 35))} dělení.
            </p>
          </Callout>
          <Callout kind="zajimavost" title="Věk matky a věk otce působí jinak">
            <p>
              S věkem matky přibývá chyb v počtu chromozomů, třeba <Term id="trisomie">trisomie</Term> 21 – ta většinou vzniká nově, nedědí se.
              Jeden z hlavních důvodů: v oocytu, který čeká desítky let, slábnou bílkovinné kroužky <Term id="kohezin">kohezinu</Term>, které drží
              chromozomy pohromadě. U otce s věkem přibývá dělení buněk a s nimi i drobných mutací v DNA. Víc v kapitole{' '}
              <ChapterLink to="puvod-mutaci" />.
            </p>
          </Callout>
        </div>
      </Section>

      <Section
        title="Čtyři spermie, nebo jedno vajíčko"
        kicker="Spermatogeneze a oogeneze"
        intro="Stejná meióza, dva různé výsledky. Ve varleti z jedné buňky vzniknou čtyři spermie, z jednoho oocytu jediné vajíčko a dvě, někdy tři drobná pólová tělíska."
      >
        <Prose>
          <p>
            Obě dělení meiózy probíhají u muže i u ženy stejně: v prvním se rozejdou páry chromozomů, ve druhém sesterské chromatidy. Rozdíl je
            v tom, jak se dělí cytoplazma.
          </p>
          <p>
            Spermatocyt se pokaždé rozdělí napůl a ze čtyř stejných buněk se stanou čtyři spermie. Oocyt se při{' '}
            <Term id="oogeneze">oogenezi</Term> dělí nerovně: chromozomy rozdělí přesně, ale cytoplazmu si skoro celou nechá a přebytečné
            chromozomy odloží do <Term id="polove-telisko">pólových tělísek</Term>. Projdi oba procesy krok za krokem.
          </p>
        </Prose>
        <GenesisCompare />
        <div className={s.calloutRow}>
          <Callout kind="pointa" title="Nerovné dělení šetří zásoby">
            <p>
              Kdyby se oocyt dělil napůl jako spermatocyt, vznikla by čtyři malá vajíčka, každé se čtvrtinou zásob. Takhle dostane jediné vajíčko
              všechno a pólová tělíska jen přebytečné chromozomy.
            </p>
          </Callout>
          <Callout kind="zajimavost" title="Čerstvá spermie ještě neplave">
            <p>
              Spermie, která právě opustila varle, se pohybovat neumí. Pohyblivost získá až během cesty nadvarletem a schopnost oplodit až
              v pohlavních cestách ženy (tomu se říká <Term id="kapacitace">kapacitace</Term>).
            </p>
          </Callout>
        </div>
      </Section>

      <Section kind="summary" title="Shrnutí" kicker="Co si odnést">
        <ol className="bl-recap">
          <li>
            Spermie i vajíčko nesou jednu sadu 23 chromozomů: vajíčko 22&nbsp;+&nbsp;X, spermie 22&nbsp;+&nbsp;X, nebo 22&nbsp;+&nbsp;Y. Z každého
            páru jde do gamety jeden, náhodně.
          </li>
          <li>
            Vajíčko je velké asi 0,1&nbsp;mm a nese skoro všechno ostatní: mitochondrie ({FACTS.mtDnaCopiesEgg.text}), zásoby a vybavení na první
            dny. Spermie přinese jádro, centriolu a startovací signál.
          </li>
          <li>
            Oocyty vznikají jen před narozením a pak 12–{'\u2060'}50&nbsp;let čekají v profázi&nbsp;I. Meiózu&nbsp;I dokončí těsně před ovulací, meiózu&nbsp;II až po vniknutí
            spermie.
          </li>
          <li>
            Spermie vznikají od puberty nepřetržitě, jedno kolo trvá {nb(FACTS.spermatogenesisDays.text)}. Kmenové buňky se přitom pořád dělí,
            takže za spermií staršího muže je mnohem víc dělení buněk než za vajíčkem.
          </li>
          <li>Z jednoho spermatocytu vzniknou 4 spermie, z jednoho oocytu 1 vajíčko a 2, někdy 3 pólová tělíska.</li>
        </ol>
        <nav className={s.nextLinks} aria-label="Navazující kapitoly">
          <ChapterLink to="oplozeni">Oplození a nové dítě – jak se spermie a vajíčko spojí</ChapterLink>
          <ChapterLink to="puvod-mutaci">Kde a kdy mutace vznikají – proč záleží na věku rodičů</ChapterLink>
          <ChapterLink to="meioza">Meióza krok za krokem – jak se chromozomy promíchají</ChapterLink>
        </nav>
      </Section>
      <Section kind="quiz" title="Ověř si" kicker="Tři otázky na závěr">
        <SelfCheck questions={CHECK} />
      </Section>
    </ChapterShell>
  );
}
