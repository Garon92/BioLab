import { useState } from 'react';
import { Callout, ChapterLink, ChapterShell, Prose, Section, SelfCheck, Term } from '@/components';
import { FACTS } from '@/content/facts';
import { TRAITS } from '@/lib/genetics/inheritance';
import { CHECK } from './check';
import { PunnettBuilder, type CrossState } from './PunnettBuilder';
import { Births } from './Births';
import { Fallacy } from './Fallacy';
import { DihybridSquare, GameteLab, type LinkState } from './Linkage';
import s from './krizeni.module.css';

export default function Chapter() {
  const [crossState, setCrossState] = useState<CrossState>({ traitId: 'cf', mother: TRAITS.cf.defaultMother, father: TRAITS.cf.defaultFather });
  const [link, setLink] = useState<LinkState>({ mode: 'linked', cM: 10 });

  return (
    <ChapterShell id="krizeni">
      <Section title="Punnettův čtverec" kicker="Tabulka všech kombinací"
        intro="Vyber vlastnost a genotypy rodičů a sleduj, jak se alely sejdou."
      >
        <PunnettBuilder state={crossState} onChange={setCrossState} />
        <Prose>
          <p>
            Každý rodič má od genu dvě <Term id="alela">alely</Term>, ale do vajíčka nebo spermie dá jen jednu – náhodně jednu
            z nich. Proč, ukazuje kapitola <ChapterLink to="meioza" />. Dítě pak dostane jednu alelu od mámy a jednu od táty.
          </p>
          <p>
            <Term id="punnettuv-ctverec">Punnettův čtverec</Term> je tabulka všech možností: vajíčka matky v řádcích, spermie
            otce ve sloupcích a v políčkách děti.
          </p>
        </Prose>
        <Callout kind="pointa" title="Jedno políčko = 25 %">
          <p>
            Každá ze dvou alel matky se dostane do vajíčka s pravděpodobností 1/2 a stejně tak každá alela otce do spermie.
            Každá ze čtyř dvojic má proto šanci 1/2 × 1/2 = 1/4, tedy 25 %. Když stejný genotyp vyjde ve dvou políčkách, má 50 %.
          </p>
        </Callout>
        <Callout kind="priklad" title="Zkus barvoslepost">
          <p>
            U genů na chromozomu X je to jinak. Otec dává synovi vždy chromozom Y, takže syn dostane svůj jediný X od matky – a
            s ním i případnou vadnou alelu. Vyber „Barvoslepost“ a porovnej grafy synů a dcer.{' '}
            <Term id="x-vazana">Dědičnost vázaná na X</Term> se proto v rodinách chová jinak (viz <ChapterLink to="rodokmen" />).
          </p>
        </Callout>
      </Section>

      <Section title="Narodí se 100 dětí" kicker="Náhoda a velká čísla">
        <Prose>
          <p>
            Čtverec neříká, kolik dětí v rodině bude mít cystickou fibrózu. Říká, jakou šanci má každé dítě. Skutečná rodina je
            malý vzorek a náhoda v něm hraje velkou roli.
          </p>
          <p>
            Nech narodit stovku dětí a pak přepni na rodiny se čtyřmi dětmi. Uvidíš, že velký vzorek se poměru blíží, ale
            jednotlivé rodiny od něj klidně utečou.
          </p>
        </Prose>
        <Births state={crossState} onPreset={setCrossState} />
        <Callout kind="omyl" title="Čtvrté dítě „není na řadě“">
          <p>
            Když mají dva přenašeči tři zdravé děti, čtvrté nemá větší šanci na cystickou fibrózu. Vajíčka a spermie si nepamatují,
            co bylo předtím: každé dítě má zase 25 %. A tři nemocné děti zase neznamenají, že čtvrté bude určitě zdravé. Ověř si
            to na 20 000 simulovaných rodinách.
          </p>
        </Callout>
        <Fallacy />
      </Section>

      <Section title="Dva geny: nezávislost a vazba" kicker="Když geny sdílejí chromozom">
        <Prose>
          <p>
            Se dvěma geny záleží na tom, kde leží. Na různých chromozomech se rozcházejí nezávisle (
            <Term id="nezavisla-segregace">nezávislá segregace</Term>): gameta dostane A, nebo a, a k tomu nezávisle B, nebo b.
          </p>
          <p>
            Na stejném chromozomu drží alely pohromadě – to je <Term id="vazba-genu">genová vazba</Term>. Rozdělit je může jen{' '}
            <Term id="crossing-over">crossing-over</Term> mezi nimi a čím jsou geny dál od sebe, tím častěji k němu dojde.
            Vzdálenost se měří v <Term id="centimorgan">centimorganech</Term> (cM). Gamety s novou kombinací alel
            (Ab, aB) se nazývají <Term id="rekombinace">rekombinantní</Term>.
          </p>
        </Prose>
        <GameteLab st={link} onChange={setLink} />
        <DihybridSquare st={link} onChange={setLink} />
        <Callout kind="pointa" title="Crossing-over rozbíjí vazbu">
          <p>
            Geny daleko od sebe na jednom chromozomu se dědí skoro nezávisle, geny těsně vedle sebe skoro vždy spolu. Mendelův
            poměr 9 : 3 : 3 : 1 platí jen pro geny, které se rozcházejí nezávisle. V lidském genomu odpovídá 1 cM v průměru zhruba
            milionu párů bází.
          </p>
        </Callout>
        <Callout kind="zjednoduseni">
          <p>
            Počítáme se stejnou vzdáleností genů u matky i otce. Ve skutečnosti proběhne při vzniku vajíčka víc crossing-overů
            (asi {FACTS.crossoversFemale.value} na gametu) než při vzniku spermie (asi {FACTS.crossoversMale.value}). Animace
            kreslí mezi geny nanejvýš jeden crossing-over a jeho šanci volí tak, aby podíl rekombinantních gamet odpovídal
            vzdálenosti. Převod centimorganů na tento podíl používá Haldaneovu funkci, která nepočítá s tím, že se
            crossing-overy navzájem ovlivňují.
          </p>
        </Callout>
      </Section>

      <Section kind="summary" title="Shrnutí" kicker="Co si odnést">
        <ol className="bl-recap">
          <li>Každý rodič dá dítěti jednu ze svých dvou alel – náhodně, každou s pravděpodobností 50 %.</li>
          <li>Punnettův čtverec je tabulka všech dvojic vajíčko + spermie. U jednoho genu má každé políčko 25 %.</li>
          <li>Pravděpodobnost platí pro každé dítě zvlášť. Malé rodiny se od poměru běžně odchylují a předchozí děti ty další neovlivní.</li>
          <li>U genů na X se liší synové a dcery: syn dostává svůj jediný X od matky.</li>
          <li>Geny na stejném chromozomu se dědí spolu, dokud je nerozdělí crossing-over.</li>
        </ol>
        <div className={s.links}>
          <span className={s.linksLabel}>Navazuje:</span>
          <ChapterLink to="rodokmen" />
          <ChapterLink to="dominance" />
          <ChapterLink to="meioza" />
          <ChapterLink to="krevni-skupiny" />
        </div>
      </Section>
      <Section kind="quiz" title="Ověř si" kicker="Tři otázky na závěr">
        <SelfCheck questions={CHECK} />
      </Section>
    </ChapterShell>
  );
}
