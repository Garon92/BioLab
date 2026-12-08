import { useMemo, useState } from 'react';
import { Figure, Legend, Segmented, Slider, Switch, Term } from '@/components';
import { FACTS } from '@/content/facts';
import { formatInt, formatNumber, formatPercent, plural } from '@/lib/format';
import { CHROMOSOMES, chromosome } from '@/lib/genetics/chromosomes';
import { useElementSize } from '@/lib/hooks';
import { keepNum, printGenome } from './scale';
import s from './library.module.css';

// ───────────────────────── typy buněk a jejich „otevřené recepty“ ─────────────────────────

interface OpenGene {
  symbol: string;
  chr: string;
  what: string;
}

interface CellType {
  id: 'kuze' | 'sval' | 'nerv' | 'slinivka' | 'krvinka';
  label: string;
  genes: readonly OpenGene[];
}

const CELL_TYPES: readonly CellType[] = [
  {
    id: 'kuze',
    label: 'Kůže',
    genes: [
      { symbol: 'KRT5', chr: '12', what: 'keratin 5 – pevná vlákna, která drží kůži pohromadě' },
      { symbol: 'KRT14', chr: '17', what: 'keratin 14 – druhá půlka keratinového vlákna' },
    ],
  },
  {
    id: 'sval',
    label: 'Sval',
    genes: [
      { symbol: 'ACTA1', chr: '1', what: 'aktin – tenká vlákna, za která při stahu táhne myozin' },
      { symbol: 'MYH7', chr: '14', what: 'myozin – molekulární motor, který táhne za aktin' },
      { symbol: 'DMD', chr: 'X', what: 'dystrofin – kotví vnitřní kostru svalového vlákna k jeho obalu' },
    ],
  },
  {
    id: 'nerv',
    label: 'Nervová buňka',
    genes: [
      { symbol: 'SNAP25', chr: '20', what: 'pomáhá vypouštět signální látky na synapsi' },
      { symbol: 'MAPT', chr: '17', what: 'tau – zpevňuje vnitřní kostru dlouhých výběžků' },
    ],
  },
  {
    id: 'slinivka',
    label: 'β-buňka slinivky',
    genes: [{ symbol: 'INS', chr: '11', what: 'inzulin – hormon, který snižuje hladinu cukru v krvi' }],
  },
  { id: 'krvinka', label: 'Červená krvinka', genes: [] },
];

interface Volume {
  id: string;
  lengthMb: number;
  origin: 'mom' | 'dad';
  /** umlčené X (inaktivace X u ženy) */
  silent?: boolean;
}

/**
 * U ženy je v každé buňce jedno X umlčené – které, rozhodla náhoda v raném embryu a všechny buňky z té buňky
 * to zdědí. Ukazujeme buňku, ve které je umlčené X od táty.
 */
const SILENT_X: 'mom' | 'dad' = 'dad';

function withoutX(m: ReadonlyMap<string, string[]>): Map<string, string[]> {
  const out = new Map(m);
  out.delete('X');
  return out;
}

function shelf(origin: 'mom' | 'dad', male: boolean): Volume[] {
  const ids = [...CHROMOSOMES.filter((c) => c.kind === 'autozom').map((c) => c.id), origin === 'dad' && male ? 'Y' : 'X'];
  return ids.map((id) => ({ id, lengthMb: chromosome(id).lengthMb, origin, silent: !male && id === 'X' && origin === SILENT_X }));
}

/** rozdělí svazky do řad o kapacitě `cap` Mb (hladově, v pořadí) */
function rows(vols: readonly Volume[], cap: number): Volume[][] {
  const out: Volume[][] = [[]];
  let used = 0;
  for (const v of vols) {
    if (used + v.lengthMb > cap && out[out.length - 1].length > 0) {
      out.push([]);
      used = 0;
    }
    out[out.length - 1].push(v);
    used += v.lengthMb;
  }
  return out;
}

function Shelf({ title, vols, cap, width, open }: { title: string; vols: readonly Volume[]; cap: number; width: number; open: ReadonlyMap<string, string[]> }) {
  return (
    <div className={s.shelf}>
      <span className={s.shelfTitle}>{title}</span>
      {rows(vols, cap).map((row, ri) => (
        <div key={ri} className={s.row}>
          {row.map((v) => {
            const genes = open.get(v.id) ?? [];
            return (
              <div
                key={v.id}
                className={s.book}
                data-origin={v.origin}
                data-open={genes.length > 0}
                data-silent={v.silent ? true : undefined}
                // úzký svazek (21, 22, Y na telefonu): číslo se píše svisle, jinak by se do hřbetu nevešlo
                data-narrow={(v.lengthMb / cap) * width - 2 < 17 ? true : undefined}
                style={{ width: `calc(${((v.lengthMb / cap) * 100).toFixed(3)}% - 2px)` }}
                title={`Chromozom ${v.id} (${formatInt(v.lengthMb)} milionů párů bází)${
                  v.silent ? ' – v této buňce umlčený (inaktivace X)' : genes.length ? ` – otevřeno: ${genes.join(', ')}` : ''
                }`}
              >
                {genes.length > 0 && (
                  <>
                    <span className={s.mark} />
                    <span className={s.markLabel}>{genes.join(' · ')}</span>
                  </>
                )}
                {v.silent && <span className={s.silentLabel}>umlčené</span>}
                <span className={s.bookNum}>{v.id}</span>
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
}

export function GenomeLibrary() {
  const [cell, setCell] = useState<CellType['id']>('sval');
  const [male, setMale] = useState(false);
  const [ref, size] = useElementSize<HTMLDivElement>();
  const ct = CELL_TYPES.find((c) => c.id === cell)!;
  const noNucleus = cell === 'krvinka';

  // kapacita řady: aby i nejmenší svazek (chromozom 21) byl aspoň ~11 px široký
  const width = size.width || 900;
  const totalMb = shelf('mom', false).reduce((a, v) => a + v.lengthMb, 0);
  const cap = Math.max(totalMb / 3, Math.min(totalMb * 1.001, width * 4.2));

  const open = useMemo(() => {
    const m = new Map<string, string[]>();
    for (const g of ct.genes) m.set(g.chr, [...(m.get(g.chr) ?? []), g.symbol]);
    return m;
  }, [ct]);

  const momVols = useMemo(() => shelf('mom', male), [male]);
  const dadVols = useMemo(() => shelf('dad', male), [male]);
  // geny na X se čtou jen z jednoho X: u muže z X od mámy (od táty má Y), u ženy z toho, které není umlčené
  const momOpen = useMemo(() => (!male && SILENT_X === 'mom' ? withoutX(open) : open), [open, male]);
  const dadOpen = useMemo(() => (male || SILENT_X === 'dad' ? withoutX(open) : open), [open, male]);
  const activeXFrom = male || SILENT_X === 'dad' ? 'mámy' : 'táty';

  return (
    <Figure
      title="Stejná knihovna, jiné otevřené knihy"
      actions={<Switch id="meritko-male" label="muž (XY)" checked={male} onChange={setMale} />}
      legend={
        <Legend
          items={[
            { label: '23 svazků od mámy', color: 'var(--origin-mom)' },
            { label: '23 svazků od táty', color: 'var(--origin-dad)' },
            { label: 'otevřený recept (gen, který buňka právě čte)', color: 'var(--highlight)' },
            ...(male
              ? []
              : [{ label: 'umlčené X', color: 'repeating-linear-gradient(135deg, var(--origin-dad) 0 2px, transparent 2px 4px)' }]),
          ]}
        />
      }
      caption={
        <>
          Šířka svazku odpovídá délce chromozomu. Ukazujeme jen pár typických genů každé buňky; ve skutečnosti jich každá
          čte tisíce, včetně mnoha společných pro všechny buňky.{' '}
          {male ? (
            <>Muž má jediné X, od mámy, a geny na něm čte vždycky.</>
          ) : (
            <>
              U ženy je v každé buňce jedno X skoro celé umlčené – tomu se říká{' '}
              <Term id="x-inaktivace">inaktivace X</Term>. Které to je, rozhodla náhoda v raném embryu; tady je to X od táty.
            </>
          )}
        </>
      }
    >
      <div className={s.cellPicker}>
        <Segmented label="Vyber typ buňky" value={cell} onChange={setCell} options={CELL_TYPES.map((c) => ({ value: c.id, label: c.label }))} />
      </div>
      <div ref={ref} className={s.library} data-empty={noNucleus}>
        <div className={s.shelves} aria-hidden={noNucleus}>
          <Shelf title="od mámy" vols={momVols} cap={cap} width={width} open={momOpen} />
          <Shelf title="od táty" vols={dadVols} cap={cap} width={width} open={dadOpen} />
        </div>
        {noNucleus && (
          <div className={s.empty} role="status">
            <strong>Zralá červená krvinka nemá jádro – a tedy ani knihovnu.</strong>
            <span>
              Když dozrává, jádro vyloučí – zbude tak víc místa pro hemoglobin. Do té doby čte hlavně geny pro hemoglobin: HBB
              (chromozom 11) a HBA (chromozom 16). Červených krvinek je přitom ze všech buněk těla nejvíc: asi{' '}
              {formatPercent(FACTS.redBloodCellShare.value)}.
            </span>
          </div>
        )}
      </div>
      {!noNucleus && (
        <ul className={s.recipes} key={cell} aria-live="polite">
          {ct.genes.map((g) => (
            <li key={g.symbol}>
              <span className={s.recipeGene}>{g.symbol}</span>
              <span className={s.recipeChr}>
                chromozom {g.chr}
                {g.chr !== 'X' ? ' (obě kopie)' : male ? ' (jen od mámy)' : ` (jen aktivní, od ${activeXFrom})`}
              </span>
              <span className={s.recipeWhat}>{g.what}</span>
            </li>
          ))}
        </ul>
      )}
    </Figure>
  );
}

// ───────────────────────── kdybys knihovnu vytiskl ─────────────────────────

const LETTERS_SET = FACTS.genomeHaploidBp.value;
const PAGE_MM = 0.06; // kniha o 500 stranách ≈ 3 cm i s deskami
const round3 = (v: number) => Number(v.toPrecision(3));

export function PrintedGenome() {
  const [chars, setChars] = useState(1800);
  const [pages, setPages] = useState(500);
  const one = printGenome(LETTERS_SET, chars, pages);
  const both = printGenome(2 * LETTERS_SET, chars, pages);
  const chr1 = printGenome(chromosome('1').lengthMb * 1e6, chars, pages);
  const coding = both.books * FACTS.codingFraction.value;
  const shelfM = (both.pages * PAGE_MM) / 1000;
  const years = LETTERS_SET / (365.25 * 24 * 3600);
  const icons = Math.max(1, Math.round(one.books / 100));
  const codingIcons = icons * FACTS.codingFraction.value;
  const booksWord = (n: number) => plural(Math.round(n), 'kniha', 'knihy', 'knih');

  return (
    <Figure
      title="Kdybys knihovnu vytiskl"
      // posuvníky nahoře: počet ikon knih pod nimi se mění a ovládání dole by při tažení ujíždělo
      controlsPosition="top"
      controls={
        <>
          <Slider
            id="meritko-chars"
            label="Znaků na stránku"
            min={1000}
            max={4000}
            step={100}
            value={chars}
            onChange={setChars}
            format={(v) => formatInt(v)}
            hint={chars === 1800 ? 'normostrana: 1 800 znaků' : 'normostrana má 1 800 znaků'}
          />
          <Slider id="meritko-pages" label="Stran v knize" min={200} max={1000} step={50} value={pages} onChange={setPages} format={(v) => formatInt(v)} hint="běžný román má 300–500 stran" />
        </>
      }
      caption={`Předpoklady: jedno písmeno = jeden pár bází, jedna sada má ${keepNum(FACTS.genomeHaploidBp.text)}. Tloušťku knihy počítáme ${formatNumber(PAGE_MM, 2)}\u00a0mm na stranu (kniha o 500 stranách ≈ 3\u00a0cm).`}
    >
      <div className={s.print}>
        <dl className={s.printStats}>
          <div>
            <dt>Jedna sada (od mámy nebo od táty)</dt>
            <dd>
              {formatInt(round3(one.pages))} stran = <strong>{formatInt(round3(one.books))}</strong> {booksWord(one.books)}
            </dd>
          </div>
          <div>
            <dt>Obě sady v jedné buňce</dt>
            <dd>
              <strong>{formatInt(round3(both.books))}</strong> {booksWord(both.books)} – na polici asi {formatInt(round3(shelfM))} m
            </dd>
          </div>
          <div>
            <dt>Jen chromozom 1</dt>
            <dd>
              {formatInt(Math.round(chr1.books))} {booksWord(chr1.books)}: „svazek“ je vlastně celá skříň
            </dd>
          </div>
          <div>
            <dt>Recepty na bílkoviny v obou sadách (asi {formatNumber(FACTS.codingFraction.value * 100, 1)} %)</dt>
            <dd>
              asi <strong>{formatInt(round3(coding))}</strong> {booksWord(coding)}
            </dd>
          </div>
          <div>
            <dt>Číst jedno písmeno za sekundu, bez spánku</dt>
            <dd>
              jedna sada za <strong>{formatInt(years)}</strong> let
            </dd>
          </div>
        </dl>
        <div className={s.bookGrid} aria-label={`Jedna ikona = 100 knih; jedna sada ≈ ${icons} ikon`}>
          <p className={s.bookGridLabel}>1 ikona = 100 knih</p>
          {(['mom', 'dad'] as const).map((o) => (
            <div key={o} className={s.bookSet}>
              <span className={s.bookSetTitle}>{o === 'mom' ? 'od mámy' : 'od táty'}</span>
              <div className={s.bookIcons}>
                {Array.from({ length: icons }, (_, i) => (
                  <span
                    key={i}
                    className={s.bookIcon}
                    data-origin={o}
                    style={{ ['--coding' as string]: `${(Math.max(0, Math.min(1, codingIcons - i)) * 100).toFixed(0)}%` }}
                  />
                ))}
              </div>
            </div>
          ))}
          <p className={s.bookGridNote}>
            <span className={s.codingSwatch} aria-hidden="true" /> fialová část = recepty na bílkoviny (asi {formatNumber(FACTS.codingFraction.value * 100, 1)} %)
          </p>
        </div>
      </div>
    </Figure>
  );
}
