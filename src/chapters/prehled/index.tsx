import { Callout, ChapterLink, ChapterShell, Prose, Section, Term } from '@/components';
import { Icon } from '@/components/Icon';
import { FACTS } from '@/content/facts';
import { formatInt } from '@/lib/format';
import { handGlossaryQuery } from '@/lib/glossaryHandoff';
import { chapterHref } from '@/lib/route';
import { AlleleTrip } from './AlleleTrip';
import { WelcomeBack } from './Continue';
import { CycleMap } from './CycleMap';
import { Ideas } from './Ideas';
import { KeyNumbers } from './KeyNumbers';
import { ReadingMap } from './ReadingMap';
import s from './sections.module.css';

/** ukázkové otázky – odkaz otevře slovníček s otázkou rovnou vyhledanou */
const ASK = ['proč mám modré oči', 'dědí se plešatost po dědovi', 'kolik chromozomů má pes'];

export default function Chapter() {
  return (
    <ChapterShell id="prehled">
      <WelcomeBack />
      <Section title="Od rodičů k dítěti" hideTitle>
        <CycleMap />

        <div className="bl-notes">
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

      <Section
        title="Sleduj jednu alelu"
        intro="Mapa ukazuje celý koloběh. Tady v něm sleduješ jedinou alelu: kudy projde, kde ji může zastavit náhoda a jestli se na vnoučeti projeví."
      >
        <AlleleTrip />
        <Prose>
          <p>
            Výměnu konců a rozdělení chromozomů krok za krokem ukazuje kapitola <ChapterLink to="meioza" />. Proč se některá alela schová
            a projeví se až o generaci později, vysvětluje <ChapterLink to="dominance" />.
          </p>
        </Prose>
      </Section>

      <Section title="Čtyři hlavní myšlenky">
        <Ideas />
      </Section>

      <Section title="Pár čísel na začátek">
        <KeyNumbers />
      </Section>

      <Section title="Kudy dál">
        <ReadingMap />
        <aside className={s.glossary}>
          <h3><Icon name="book" size={20} /> <a href={chapterHref('slovnicek')}>Zeptej se slovníčku</a></h3>
          <div>
            {ASK.map((q) => (
              <a key={q} href={chapterHref('slovnicek')} onClick={() => handGlossaryQuery(q)}>
                {q[0].toUpperCase()}{q.slice(1)}? <Icon name="arrowRight" size={15} />
              </a>
            ))}
          </div>
        </aside>
        <p className={s.author}>
          Od stejného autora: <a href="https://garon.cz/">další weby, hry a&nbsp;atlasy na garon.cz</a>
        </p>
      </Section>
    </ChapterShell>
  );
}
