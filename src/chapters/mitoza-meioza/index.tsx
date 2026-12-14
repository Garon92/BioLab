import { Callout, ChapterLink, ChapterShell, Prose, Section, SelfCheck, Term } from '@/components';
import { FACTS } from '@/content/facts';
import { formatInt } from '@/lib/format';
import { CHECK } from './check';
import { SideBySide } from './SideBySide';
import { Combinations } from './Combinations';
import s from './mitoza.module.css';

const NB = ' ';

const ROWS: readonly { label: string; mitosis: string; meiosis: string; mark?: 'co' }[] = [
  { label: 'Kde probíhá', mitosis: 'v dělících se buňkách celého těla (kůže, střevo, kostní dřeň…)', meiosis: 'jen ve varlatech a vaječnících' },
  { label: 'K čemu slouží', mitosis: 'růst, obnova a hojení těla', meiosis: 'vznik spermií a vajíček (gamet)' },
  { label: 'Počet dělení', mitosis: '1', meiosis: '2 – meióza I a meióza II' },
  { label: 'Buněk na konci', mitosis: '2', meiosis: 'u muže 4 spermie; u ženy 1 vajíčko a 2, někdy 3 pólová tělíska' },
  { label: 'Chromozomy', mitosis: `46 → 46 (2n${NB}→${NB}2n)`, meiosis: `46 → 23 (2n${NB}→${NB}n)` },
  { label: 'Genetická shoda', mitosis: 'nové buňky jsou stejné jako původní (až na vzácné chyby při kopírování)', meiosis: 'každá nová buňka je jiná' },
  { label: 'Párování homologů a crossing-over', mitosis: 'ne', meiosis: 'ano, v profázi I (na začátku prvního dělení)', mark: 'co' },
  {
    label: 'Kdy v životě',
    mitosis: 'od první buňky (zygoty) po celý život',
    meiosis: 'muži od puberty do stáří; ženy začínají už před narozením a dokončí ji až při oplození',
  },
];

export default function Chapter() {
  return (
    <ChapterShell id="mitoza-meioza">
      <Section
        title="Dvě dělení vedle sebe"
        kicker="Animace"
        intro="Stejná výchozí buňka, stejný první krok – a úplně jiný výsledek. Pusť obě dělení najednou a sleduj, kde se rozejdou."
      >
        <SideBySide />
        <Prose>
          <p>
            <Term id="mitoza">Mitóza</Term> dělá z jedné buňky dvě přesné kopie. Tak roste tělo a obnovují se tkáně: z jediné oplozené buňky
            vznikne {FACTS.cellsInBody.text} a ty, které mají jádro, nesou (až na drobné výjimky) stejnou sadu 46 chromozomů.
          </p>
          <p>
            <Term id="meioza">Meióza</Term> vyrábí spermie a vajíčka. Musí počet chromozomů snížit na polovinu, jinak by se při každém oplození
            zdvojnásobil. A přitom je pokaždé promíchá jinak.
          </p>
        </Prose>
        <Callout kind="pointa" title="DNA se zkopíruje jednou, buňka se rozdělí dvakrát">
          <p>
            Před mitózou i meiózou se DNA zdvojí právě jednou. Mitóza pak buňku rozdělí jednou, takže počet chromozomů zůstane stejný. Meióza ji
            rozdělí dvakrát po sobě – a proto mají spermie a vajíčka jen polovinu: 23 místo 46. První dělení meiózy rozdělí{' '}
            <Term id="homologni-chromozomy">homologní páry</Term>, druhé <Term id="chromatida">sesterské chromatidy</Term> (to druhé umí i mitóza).
          </p>
        </Callout>
      </Section>

      <Section title="Mitóza a meióza v kostce" kicker="Srovnání" intro="Obě dělení začínají stejně – zkopírováním DNA. Pak se ale liší skoro ve všem.">
        <div className="bl-table-wrap">
          <table className={`bl-table ${s.table}`} role="table">
            <thead role="rowgroup">
              <tr role="row">
                <th scope="col" role="columnheader" className={s.corner}>
                  <span className="visually-hidden">Vlastnost</span>
                </th>
                <th scope="col" role="columnheader">Mitóza</th>
                <th scope="col" role="columnheader">Meióza</th>
              </tr>
            </thead>
            <tbody role="rowgroup">
              {ROWS.map((r) => (
                <tr key={r.label} role="row">
                  <th scope="row" role="rowheader">
                    {r.label}
                  </th>
                  <td role="cell" data-label="Mitóza" className={r.mark === 'co' ? s.no : undefined}>
                    {r.mitosis}
                  </td>
                  <td role="cell" data-label="Meióza" className={r.mark === 'co' ? s.yes : undefined}>
                    {r.meiosis}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>

      <Section
        title="Kolik různých gamet může vzniknout"
        kicker="Kombinace"
        intro={
          <>
            V <Term id="faze-deleni">metafázi I</Term> – když se páry seřadí uprostřed buňky – se každý pár natočí náhodně a nezávisle na
            ostatních. Počet možností se s každým párem zdvojnásobí.
          </>
        }
      >
        <Prose>
          <p>
            Mitóza má jediný možný výsledek: dvě kopie. V meióze každý pár „hodí mincí“, jestli do gamety pošle chromozom od mámy, nebo od táty.
            Tomu se říká <Term id="nezavisla-segregace">nezávislá segregace</Term>. Posuň jezdec a sleduj, jak rychle kombinace přibývají.
          </p>
        </Prose>
        <Combinations />
        <Callout kind="zajimavost" title="A to ještě není všechno">
          <p>
            Ke 2²³ kombinacím celých chromozomů přidává <Term id="crossing-over">crossing-over</Term> další: každá spermie nese zhruba{' '}
            {FACTS.crossoversMale.value} míst výměny úseků, každé vajíčko asi {FACTS.crossoversFemale.value}. Vyzkoušej si to v kapitole{' '}
            <ChapterLink to="meioza" />.
          </p>
        </Callout>
      </Section>

      <Section kind="summary" title="Shrnutí" kicker="Co si odnést">
        <Prose>
          <ul className="bl-recap">
            <li>Mitóza: jedno dělení, dvě stejné buňky se 46 chromozomy. Tělo díky ní roste a obnovuje se.</li>
            <li>
              Meióza: jedna replikace a dvě dělení, buňky s 23 chromozomy – u muže čtyři spermie, u ženy jedno vajíčko a dvě, někdy tři{' '}
              <Term id="polove-telisko">pólová tělíska</Term>, která zaniknou.
            </li>
            <li>Meióza I rozděluje homologní páry, meióza II sesterské chromatidy.</li>
            <li>
              Náhodné natočení párů dává u člověka 2²³{NB}={NB}{formatInt(FACTS.assortmentCombinations.value)} kombinací, crossing-over přidává další.
            </li>
          </ul>
          <p className={s.links}>
            <span>Pokračuj:</span>
            <ChapterLink to="meioza" />
            <ChapterLink to="gamety" />
            <ChapterLink to="chromozomy" />
          </p>
        </Prose>
      </Section>
      <Section kind="quiz" title="Ověř si" kicker="Tři otázky na závěr">
        <SelfCheck questions={CHECK} />
      </Section>
    </ChapterShell>
  );
}
