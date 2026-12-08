import { Callout, ChapterShell, Prose, Section, Term } from '@/components';
import { FACTS } from '@/content/facts';
import { formatInt } from '@/lib/format';
import { handGlossaryQuery } from '@/lib/glossaryHandoff';
import { StartOrContinue, WelcomeBack } from './Continue';
import { CycleMap } from './CycleMap';
import { Ideas } from './Ideas';
import { KeyNumbers } from './KeyNumbers';
import { QuickPath, ReadingMap } from './ReadingMap';
import s from './sections.module.css';

/** ukázkové otázky – odkaz otevře slovníček s otázkou rovnou vyhledanou */
const ASK = ['proč mám modré oči', 'dědí se plešatost po dědovi', 'kolik chromozomů má pes'];

export default function Chapter() {
  return (
    <ChapterShell id="prehled">
      <WelcomeBack />
      <Section title="Koloběh dědičnosti" hideTitle>
        <CycleMap />

        <div className={s.heroNotes}>
          <Callout kind="pointa" title="Napůl a zase celé">
            <p>
              V každé generaci se počet chromozomů nejdřív rozpůlí: v&nbsp;meióze ze 46 zbude 23. Při oplození se spojí dvě
              poloviny od dvou lidí a je zase 46. Počet chromozomů tak zůstává stejný – a přitom je každé dítě nová
              kombinace.
            </p>
          </Callout>
          <Callout kind="zjednoduseni" title="Co mapa nekreslí">
            <p>
              Sledujeme jen jeden z&nbsp;23&nbsp;párů a chromozomy kreslíme jako tyčinky. Vynecháváme, že se před každým
              dělením nejdřív zkopírují na dvě <Term id="chromatida">sesterské chromatidy</Term>. Crossing-over kreslíme jako
              jednu výměnu; ve skutečnosti nese každá spermie kolem {formatInt(FACTS.crossoversMale.value)} takových výměn
              a každé vajíčko kolem {formatInt(FACTS.crossoversFemale.value)}. A meióza vajíčka se dokončí až při oplození.
            </p>
          </Callout>
        </div>
      </Section>

      <Section title="Čtyři hlavní myšlenky" kicker="Kdyby sis měl zapamatovat jen tohle">
        <Ideas />
      </Section>

      <Section title="Pár čísel na začátek" kicker="V číslech" intro="Klikni na číslo a otevře se kapitola, která ho vysvětluje.">
        <KeyNumbers />
      </Section>

      <Section title="Kudy dál" kicker="Mapa kapitol">
        <Prose>
          <p>
            Kapitoly na sebe navazují, takže se nejlíp čtou popořadě. Když chceš rychle k jádru věci, stačí těchhle šest –
            dohromady dávají celý příběh od DNA v buňce až po mutace:
          </p>
        </Prose>
        <QuickPath />
        <ReadingMap />
        <Prose>
          <p>
            Hledáš odpověď na konkrétní otázku? Zeptej se slovníčku celou větou, třeba{' '}
            {ASK.map((q, i) => (
              <span key={q}>
                {i > 0 && (i === ASK.length - 1 ? ' nebo ' : ', ')}
                <a href="#slovnicek" onClick={() => handGlossaryQuery(q)}>
                  „{q}“
                </a>
              </span>
            ))}
            .
          </p>
        </Prose>
        <StartOrContinue />
      </Section>
    </ChapterShell>
  );
}
