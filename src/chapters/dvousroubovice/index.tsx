import { Callout, ChapterLink, ChapterShell, Prose, Section, SelfCheck, Term } from '@/components';
import { CHECK } from './check';
import { HelixFigure } from './helix/HelixFigure';
import { NucleotideSteps } from './NucleotideSteps';
import { PairingTester } from './PairingTester';
import { StrandBuilder } from './StrandBuilder';
import { TwiceStored } from './TwiceStored';
import s from './dvousroubovice.module.css';

export default function Chapter() {
  return (
    <ChapterShell id="dvousroubovice">
      <Section title="Žebřík stočený do šroubovice" kicker="3D model">
        <HelixFigure />
        <Prose>
          <p>
            <Term id="dna">DNA</Term> tvoří dvě dlouhá vlákna. Každé má pevnou <Term id="cukr-fosfatova-kostra">kostru z cukru a fosfátu</Term> a z ní trčí{' '}
            <Term id="baze">báze</Term> – „písmena“ A, T, G a C. Báze obou vláken se uprostřed spojují do párů a tvoří příčky
            žebříku. Celý žebřík je stočený do pravotočivé <Term id="dvousroubovice">dvoušroubovice</Term>.
          </p>
          <p>
            Model ukazuje skutečný úsek lidské DNA: začátek kódující části genu pro β-globin, jednu ze dvou bílkovin, ze kterých se skládá hemoglobin – ten v červených krvinkách nese kyslík. Zkus posuvník <strong>Rozplést</strong> – vlákna se od sebe oddělí jako při kopírování a spárovaná část se
            přitom roztáčí.
          </p>
        </Prose>
        <div className={s.calloutPair}>
          <Callout kind="pointa" title="Tvar je všude stejný, liší se pořadí">
            <p>
              Šroubovice vypadá v hrubých rysech stejně v genu pro hemoglobin i v jakémkoli jiném. Informaci nese pořadí bází – tak jako
              text nese pořadí písmen, ne tvar papíru.
            </p>
          </Callout>
          <Callout kind="zjednoduseni">
            <p>
              Atomy nekreslíme: báze jsou destičky (puriny delší, pyrimidiny kratší), cukry pětiboké hranolky a fosfáty
              kuličky. Vlákna nestojí přesně naproti sobě, proto má šroubovice <Term id="zlabky">velký a malý žlábek</Term>. V buňce je DNA navíc
              namotaná na bílkoviny (<Term id="histon">histony</Term>). Rozpletená vlákna kreslíme jako rovné řady bází, ve skutečnosti jsou
              ohebná.
            </p>
          </Callout>
        </div>
      </Section>

      <Section title="Z čeho je vlákno" kicker="Nukleotidy">
        <Prose>
          <p>
            Vlákno DNA je řetízek z drobných kostek, <Term id="nukleotid">nukleotidů</Term>. Projdi si krok po kroku, jak se
            z nich postaví celá molekula.
          </p>
          <p>
            Hlídej si konce vláken, <strong>5′</strong> a <strong>3′</strong> (čti „pět čárka“ a „tři čárka“). Jmenují se
            podle uhlíků cukru a prozrazují, kterým směrem vlákno běží. Na směru záleží – enzymy, které DNA kopírují, umí
            pracovat jen jedním směrem.
          </p>
        </Prose>
        <NucleotideSteps />
      </Section>

      <Section title="Proč A jen s T a G jen s C" kicker="Párování bází">
        <Prose>
          <p>
            Uvnitř žebříku platí dvě pravidla. První je <strong>šířka</strong>: kostra drží obě vlákna ve stálé vzdálenosti,
            takže se mezi ně vejde vždy jeden větší <Term id="purin-pyrimidin">purin</Term> (A, G) a jeden menší pyrimidin (C, T).
          </p>
          <p>
            Druhé pravidlo jsou <strong><Term id="vodikovy-mustek">vodíkové můstky</Term></strong>. Báze si podávají vodík: kde jedna nabízí vodík (H), musí
            mít druhá atom, který ho přijme (O nebo N). Obě pravidla splní jen dvojice A–T a G–C. Vyzkoušej všech 16
            kombinací.
          </p>
        </Prose>
        <PairingTester />
        <Callout kind="pointa" title="Jedno vlákno určuje druhé">
          <p>
            Díky <Term id="parovani-bazi">párování bází</Term> stačí znát jedno vlákno. Když je nahoře ATG, dole musí být TAC –
            nic jiného se tam nevejde.
          </p>
        </Callout>
      </Section>

      <Section title="Postav druhé vlákno" kicker="Vyzkoušej si">
        <Prose>
          <p>
            Naklikej nebo napiš horní vlákno a sleduj, jak se k němu skládá partner. Druhé vlákno se pak zapisuje pozpátku:
            sekvence se vždy píšou od 5′ ke 3′ konci a vlákna jsou <Term id="protibeznost">protiběžná</Term>.
          </p>
          <p>
            Pod žebříkem se počítají báze. V jednom vlákně můžou být počty jakékoli, v obou dohromady je ale vždy stejně A jako
            T a stejně G jako C (<Term id="chargaffova-pravidla">Chargaffova pravidla</Term>). V kvízu si párování vyzkoušíš naostro.
          </p>
        </Prose>
        <StrandBuilder />
        <Callout kind="zajimavost" title="Jak se na to přišlo">
          <p>
            Kolem roku 1950 zjistil Erwin Chargaff, že v DNA je vždy zhruba stejně A jako T a stejně G jako C. V roce 1952
            pořídil Raymond Gosling v laboratoři Rosalind Franklinové rentgenový snímek „Photo 51“; jeho křížový vzor
            prozradil šroubovici. Z těchto a dalších dat sestavili James Watson a Francis Crick v roce 1953 model
            dvoušroubovice.
          </p>
          <p>
            Nobelovu cenu za něj dostali v roce 1962 spolu s Mauricem Wilkinsem. Rosalind Franklinová se jí nedožila –
            zemřela v roce 1958.
          </p>
        </Callout>
      </Section>

      <Section title="Informace uložená dvakrát" kicker="Oprava a kopírování">
        <Prose>
          <p>
            Každé vlákno nese celou informaci, druhé je jen jeho „negativ“. Poškozené vlákno se proto dá <Term id="oprava-dna">opravit</Term> podle
            neporušeného partnera a celá molekula zkopírovat: stačí vlákna oddělit a ke každému postavit nového partnera.
          </p>
          <p>
            Přesně takhle buňka kopíruje DNA před každým dělením a průběžně ji opravuje. Watsonovi a Crickovi to došlo
            hned – v článku z roku 1953 poznamenali, že párování bází „okamžitě naznačuje“, jak by se dědičná informace mohla
            kopírovat.
          </p>
        </Prose>
        <TwiceStored />
        <Callout kind="pointa" title="Dvě vlákna fungují jako záloha">
          <p>
            Párování A–T a G–C není jen stavební detail. Je to důvod, proč jde DNA věrně kopírovat a opravovat. Jak to
            enzymy dělají a kde se při tom občas spletou, uvidíš v kapitole <ChapterLink to="replikace" />.
          </p>
        </Callout>
      </Section>

      <Section kind="summary" title="Shrnutí" kicker="Co si odnést">
        <ul className="bl-recap">
          <li>
            DNA jsou dvě <strong>protiběžná vlákna</strong> stočená do pravotočivé šroubovice. Kostru tvoří cukr a fosfát,
            příčky páry bází.
          </li>
          <li>
            <strong>A se páruje s T</strong> (2 vodíkové můstky), <strong>G s C</strong> (3 můstky). Purin je vždy s pyrimidinem,
            proto má žebřík stálou šířku.
          </li>
          <li>
            Vlákna mají směr od <strong>5′ ke 3′</strong> konci a v tomto směru se sekvence i zapisují.
          </li>
          <li>
            Jedno vlákno určuje druhé – informace je uložená <strong>dvakrát</strong>, a proto ji jde kopírovat i opravovat.
          </li>
        </ul>
        <p className={s.nextLinks}>
          Pokračuj: <ChapterLink to="chromozomy" /> · <ChapterLink to="replikace" /> · <ChapterLink to="bilkoviny" />
        </p>
      </Section>
      <Section kind="quiz" title="Ověř si" kicker="Tři otázky na závěr">
        <SelfCheck questions={CHECK} />
      </Section>
    </ChapterShell>
  );
}
