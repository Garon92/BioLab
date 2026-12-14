import { Callout, ChapterLink, ChapterShell, Prose, Section, SelfCheck, Term } from '@/components';
import { CHECK } from './check';
import { Consanguinity } from './Consanguinity';
import { PatternGuide } from './PatternGuide';
import { InheritanceQuiz } from './Quiz';
import { PedigreeSimulator } from './Simulator';
import s from './rodokmen.module.css';

export default function Chapter() {
  return (
    <ChapterShell id="rodokmen">
      <Section
        title="Postav si rodinu přes čtyři generace"
        kicker="Simulátor"
        intro="Rodokmen je mapa rodiny, na které je vidět, kdo vlastnost má. Nech narodit děti, vnoučata a pravnoučata a sleduj, kudy alely putují."
      >
        <PedigreeSimulator />
        <Prose>
          <p>
            <Term id="rodokmen">Rodokmen</Term> se kreslí standardními značkami: čtverec je muž, kruh žena, vodorovná čára mezi nimi je pár a od
            ní vede svislá čára k jejich dětem. Plně vybarvený symbol znamená, že se vlastnost projevuje. Generace se číslují římsky shora (I, II,
            III…) a lidé v řádku zleva doprava – <span className="mono">II-3</span> je třetí člověk druhé generace.
          </p>
          <p>
            Vyber typ dědičnosti, nastav <Term id="genotyp">genotyp</Term> zakladatelů a mačkej „Další generace“. Každé dítě dostane od každého
            rodiče náhodně jednu ze dvou <Term id="alela">alel</Term> – přesně tak, jak se alely rozdělí do vajíček a spermií. Když na člověka
            najedeš myší nebo na něj klepneš, uvidíš, kterou alelu má od matky a kterou od otce.
          </p>
        </Prose>
        <Callout kind="pointa" title="Přenašeče v rodokmenu nevidíš">
          <p>
            Skutečný rodokmen ukazuje jen <Term id="fenotyp">fenotyp</Term> – kdo je nemocný. <Term id="prenasec">Přenašeči</Term> vypadají jako
            zdraví lidé. Vypni přepínač „Ukázat skryté přenašeče“ a uvidíš rodinu tak, jak ji vidí genetik. Recesivní alela se v ní dokáže
            schovávat celé generace.
          </p>
        </Callout>
        <Callout kind="zjednoduseni">
          <p>
            Simulace počítá s tím, že se nemoc projeví u každého s příslušným genotypem, že nevznikají nové mutace a že každý může mít děti.
            Ve skutečnosti se Huntingtonova choroba obvykle projeví až mezi 30. a 50. rokem a muži s cystickou fibrózou bývají bez lékařské pomoci
            neplodní. Partner zvenčí je u cystické fibrózy přenašečem s pravděpodobností 1&nbsp;z&nbsp;25, u ostatních nemocí je zdravý. Počet dětí
            v generaci je omezený, aby se rodokmen vešel na obrazovku.
          </p>
        </Callout>
      </Section>

      <Section
        title="Tři typické vzorce"
        kicker="Průvodce"
        intro="Každý typ dědičnosti zanechává v rodokmenu jiné stopy. Genetik je z nich čte jako detektiv."
      >
        <Prose>
          <p>
            Když se vlastnost dědí <Term id="recesivni">recesivně</Term> a gen leží na <Term id="autozom">autozomu</Term>, potřebuje dítě dvě
            kopie alely a nemoc se objevuje „z ničeho“ u dětí zdravých rodičů. U <Term id="dominantni">dominantní</Term> dědičnosti stačí jedna
            kopie, takže nemoc jde v řadě rodič → dítě. A gen na chromozomu X se chová jinak u synů a jinak u dcer, protože muži mají X jen
            jeden – to je <Term id="x-vazana">dědičnost vázaná na X</Term>.
          </p>
          <p>Vyber ukázkovou rodinu a klikni na vodítko: zvýrazní se lidé, na kterých je vzorec vidět, i cesty, kudy alela šla.</p>
        </Prose>
        <PatternGuide />
        <Callout kind="omyl" title="Dominantní neznamená častější">
          <p>
            Huntingtonova choroba je dominantní, a přesto vzácná. Dominance říká jen to, kolik kopií alely stačí k projevu – ne to, jak je alela
            v populaci častá nebo jestli je „silnější“.
          </p>
        </Callout>
        <Callout kind="pointa" title="Rychlý tahák">
          <ul>
            <li>Zdraví rodiče s nemocným dítětem → recesivní.</li>
            <li>Nemoc v každé generaci a klidně z otce na syna → autozomálně dominantní.</li>
            <li>Skoro jen muži, přes zdravé matky, nikdy z otce na syna → recesivní vázaná na X.</li>
          </ul>
        </Callout>
      </Section>

      <Section title="Urči typ dědičnosti" kicker="Kvíz" intro="Teď naostro: počítač vygeneruje rodinu a typ dědičnosti tají.">
        <Prose>
          <p>
            Přenašeči jsou skrytí, stejně jako ve skutečnosti. Hledej stopy z průvodce: zdraví rodiče s nemocným dítětem, přenos z otce na syna,
            převahu nemocných mužů. Po odpovědi se zvýrazní lidé, kteří řešení prozrazují, a objeví se i přenašeči.
          </p>
        </Prose>
        <InheritanceQuiz />
      </Section>

      <Section
        title="Příbuzenské sňatky"
        kicker="Dvě stejné alely"
        intro="Recesivní nemoc se projeví, až když se v dítěti potkají dvě stejné poškozené alely. U příbuzných rodičů se to stává častěji."
      >
        <Prose>
          <p>
            Dva nepříbuzní lidé nesou stejnou vzácnou alelu jen zřídka. Příbuzní ji ale mohou mít oba – zdědili ji po společném předkovi. Proto{' '}
            <Term id="pribuzensky-snatek">příbuzenský sňatek</Term> zvyšuje riziko recesivních nemocí. Bratranec a sestřenice mají společné
            prarodiče a jejich dítě má v každém místě genomu pravděpodobnost 1/16, že dostane dvě kopie téže alely po jednom z nich (je pak{' '}
            <Term id="homozygot">homozygot</Term>).
          </p>
          <p>
            Většina dětí příbuzných rodičů je zdravá. Odhaduje se, že u dětí bratrance a sestřenice je riziko vážné <Term id="vrozena-vada">vrozené vady</Term> nebo genetické
            nemoci asi o 1,7–2,8 procentního bodu vyšší než u dětí nepříbuzných rodičů. V některých částech světa jsou takové sňatky běžné a
            rodinám pomáhá genetické poradenství.
          </p>
        </Prose>
        <Consanguinity />
      </Section>

      <Section kind="summary" title="Shrnutí" kicker="Co si odnést">
        <ul className="bl-recap">
          <li>Čtverec je muž, kruh žena, plná výplň znamená, že se vlastnost projevuje. Přenašeče v rodokmenu obvykle nevidíš.</li>
          <li>Autozomálně recesivní: přeskakuje generace, nemocné dítě mívá zdravé rodiče-přenašeče, muži i ženy stejně často.</li>
          <li>Autozomálně dominantní: v každé generaci, každý nemocný má nemocného rodiče a každé jeho dítě nemoc zdědí s pravděpodobností ½.</li>
          <li>Recesivní vázaná na X: hlavně muži, přenáší se přes matky přenašečky, nikdy z otce na syna.</li>
          <li>Příbuzní partneři mívají častěji stejné vzácné alely, proto u jejich dětí roste riziko recesivních nemocí.</li>
        </ul>
        <div className={s.links}>
          <ChapterLink to="dominance" />
          <ChapterLink to="krizeni" />
          <ChapterLink to="chromozomy" />
          <ChapterLink to="zajimavosti" />
          <ChapterLink to="mutace" />
        </div>
      </Section>
      <Section kind="quiz" title="Ověř si" kicker="Tři otázky na závěr">
        <SelfCheck questions={CHECK} />
      </Section>
    </ChapterShell>
  );
}
