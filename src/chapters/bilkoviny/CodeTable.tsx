import { useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { ChapterLink, Figure, Legend, Segmented, Switch } from '@/components';
import { AA_KIND_LABEL, AMINO_ACIDS, GENETIC_CODE, START_CODON, baseColor, baseInk, baseText, codonToAa, codonsFor } from '@/lib/genetics/dna';
import { countLabel } from '@/lib/format';
import { AA_LEGEND_ITEMS, AaChip } from './aa';
import s from './bilkoviny.module.css';

const ORDER = ['U', 'C', 'A', 'G'] as const;
type Base = (typeof ORDER)[number];

/** políčka (1. × 2. báze), kde na třetí bázi nezáleží */
const FOURFOLD = new Set(
  ORDER.flatMap((a) => ORDER.map((b) => a + b)).filter((ab) => new Set(ORDER.map((c) => GENETIC_CODE[ab + c])).size === 1),
);

/** aminokyseliny seřazené podle počtu kodonů (žebříček nadbytečnosti) */
const LADDER = (() => {
  const counts = new Map<string, number>();
  for (const c of Object.keys(GENETIC_CODE)) counts.set(GENETIC_CODE[c], (counts.get(GENETIC_CODE[c]) ?? 0) + 1);
  const byCount = new Map<number, string[]>();
  for (const [aa, n] of counts) byCount.set(n, [...(byCount.get(n) ?? []), aa]);
  return [...byCount.entries()].sort((a, b) => b[0] - a[0]);
})();

/** Šipky v žebříčku: vlevo/vpravo po řadě, nahoru/dolů na stejné místo v sousedním řádku. */
function ladderTarget(code1: string, key: string): string | null {
  const r = LADDER.findIndex(([, list]) => list.includes(code1));
  if (r < 0) return null;
  const row = LADDER[r][1];
  const i = row.indexOf(code1);
  const flat = LADDER.flatMap(([, list]) => list);
  const f = flat.indexOf(code1);
  if (key === 'ArrowRight') return flat[Math.min(flat.length - 1, f + 1)];
  if (key === 'ArrowLeft') return flat[Math.max(0, f - 1)];
  if (key === 'Home') return flat[0];
  if (key === 'End') return flat[flat.length - 1];
  if (key === 'ArrowDown' || key === 'ArrowUp') {
    const nr = key === 'ArrowDown' ? r + 1 : r - 1;
    if (nr < 0 || nr >= LADDER.length) return null;
    const next = LADDER[nr][1];
    return next[Math.min(next.length - 1, i)];
  }
  return null;
}

function tint(color: string, pct: number): string {
  return `color-mix(in srgb, ${color} ${pct}%, var(--surface))`;
}

/**
 * Kodony tak, jak leží v tabulce: 16 řádků (1. báze × 3. báze) a 4 sloupce (2. báze).
 * Podle toho se po tabulce chodí šipkami.
 */
const GRID_ROWS = 16;
const codonAt = (row: number, col: number) => ORDER[Math.floor(row / 4)] + ORDER[col] + ORDER[row % 4];
function gridPos(codon: string): { row: number; col: number } {
  const [b1, b2, b3] = codon.split('') as Base[];
  return { row: ORDER.indexOf(b1) * 4 + ORDER.indexOf(b3), col: ORDER.indexOf(b2) };
}

/** popis kodonu v panelu vedle tabulky */
function describeCodon(codon: string): string {
  const aa = codonToAa(codon)!;
  if (codon === START_CODON)
    return 'Start kodon: tady ribozom začíná číst. Uprostřed genu znamená AUG prostě methionin – jiný kodon pro něj není.';
  if (aa.code1 === '*') return 'Stop kodon: žádná tRNA na něj nepasuje a překlad tady končí. Stop kodony jsou tři: UAA, UAG a UGA.';
  const name = `${aa.nameCs[0].toUpperCase()}${aa.nameCs.slice(1)}`;
  const inBlock = ORDER.filter((c) => GENETIC_CODE[codon.slice(0, 2) + c] === aa.code1).length;
  const elsewhere = codonsFor(aa.code1).length > inBlock ? ' Další kodony má v jiném políčku tabulky.' : '';
  if (inBlock === 4) return `Na třetí bázi tady nezáleží: všechny čtyři kodony v políčku znamenají ${aa.code3}. Každá záměna třetí báze je tichá mutace.${elsewhere}`;
  if (inBlock === 3) return 'Tři ze čtyř kodonů v políčku znamenají isoleucin, jen AUG je methionin.';
  if (inBlock === 2)
    return `${name} má v tomto políčku dva kodony, liší se jen třetí bází. Záměna mezi nimi je tichá, jiná změna třetí báze už aminokyselinu změní.${elsewhere}`;
  return `${name} má jediný kodon – záměna kterékoli jeho báze aminokyselinu změní.`;
}

/** obsah panelu pro jeden kodon (bez onChoose jen neviditelná kopie, která drží výšku) */
function CodonInfo({ codon, onChoose }: { codon: string; onChoose?: (c: string) => void }) {
  const aa = codonToAa(codon)!;
  const isStop = aa.code1 === '*';
  const synonyms = codonsFor(aa.code1);
  return (
    <>
      <strong className={s.codeName}>{isStop ? 'STOP – konec bílkoviny' : aa.nameCs}</strong>
      {!isStop && (
        <span className={s.codeMeta}>
          {aa.code3} · {aa.code1} · {AA_KIND_LABEL[aa.kind]}
          {codon === START_CODON && ' · START'}
        </span>
      )}
      {/* popisy všech kodonů téže aminokyseliny v jedné buňce: odkazy na ně leží hned pod popisem a nesmí uskočit */}
      <div className={s.codeDescStack}>
        {[...new Set(synonyms.map(describeCodon))].map((text) => (
          <p key={text} className={s.codeDesc} data-off={text !== describeCodon(codon) || undefined} aria-hidden={text !== describeCodon(codon) || undefined}>
            {text}
          </p>
        ))}
      </div>
      <div className={s.codeSyn}>
        <span className={s.codeSynLabel}>
          {isStop ? 'Stop kodony:' : `${aa.code3} kóduje ${countLabel(synonyms.length, 'kodon', 'kodony', 'kodonů')}:`}
        </span>
        {synonyms.map((c) => (
          <button key={c} type="button" className={s.synChip} data-on={c === codon || undefined} tabIndex={onChoose ? undefined : -1} onClick={onChoose && (() => onChoose(c))}>
            {c}
          </button>
        ))}
      </div>
    </>
  );
}

/** kodony s různým obsahem panelu – jejich neviditelné kopie drží výšku panelu, aby volby pod ním neuskakovaly */
const GHOST_CODONS = [...new Map(Object.keys(GENETIC_CODE).map((c) => [`${GENETIC_CODE[c]}|${describeCodon(c)}|${c === START_CODON}`, c])).values()];

export function CodeTable() {
  const [selected, setSelected] = useState('AUG');
  const [hover, setHover] = useState<string | null>(null);
  const [showFour, setShowFour] = useState(false);
  // klávesnice: celá tabulka je jedna zastávka Tabu (naposledy navštívený kodon, jinak vybraný),
  // mezi kodony se chodí šipkami – jinak by to bylo 64 zastávek
  const [rove, setRove] = useState<string | null>(null);
  const tabStop = rove ?? selected;
  const tableRef = useRef<HTMLDivElement>(null);
  const stickyRef = useRef<HTMLDivElement>(null);
  const shown = hover ?? selected;
  const aa = codonToAa(shown)!;
  const synonyms = useMemo(() => new Set(codonsFor(aa.code1)), [aa]);
  const isStop = aa.code1 === '*';
  const b1 = shown[0] as Base;
  const b2 = shown[1] as Base;
  const b3 = shown[2] as Base;

  /** nový výběr (i mimo tabulku): zastávka Tabu v tabulce se vrátí na vybraný kodon */
  const choose = (codon: string) => {
    setSelected(codon);
    setRove(null);
  };

  const pick = (pos: 0 | 1 | 2, b: Base) => {
    const next = selected.split('');
    next[pos] = b;
    choose(next.join(''));
    setHover(null);
  };

  const onCodonKey = (codon: string) => (e: KeyboardEvent<HTMLButtonElement>) => {
    const { row, col } = gridPos(codon);
    const target =
      e.key === 'ArrowDown'
        ? codonAt(Math.min(GRID_ROWS - 1, row + 1), col)
        : e.key === 'ArrowUp'
          ? codonAt(Math.max(0, row - 1), col)
          : e.key === 'ArrowRight'
            ? codonAt(row, Math.min(ORDER.length - 1, col + 1))
            : e.key === 'ArrowLeft'
              ? codonAt(row, Math.max(0, col - 1))
              : e.key === 'Home'
                ? codonAt(0, 0)
                : e.key === 'End'
                  ? codonAt(GRID_ROWS - 1, ORDER.length - 1)
                  : null;
    if (target === null) return;
    e.preventDefault();
    setRove(target);
    const el = tableRef.current?.querySelector<HTMLButtonElement>(`[data-codon="${target}"]`);
    if (!el) return;
    el.focus({ preventScroll: true });
    // posuň stránku jen o kousek, ať kodon nezajede pod lepivou lištu nad tabulkou (nebo horní lištu
    // aplikace) ani za spodní okraj okna
    const r = el.getBoundingClientRect();
    const bar = stickyRef.current?.getBoundingClientRect();
    const appBar = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--topbar-h')) || 0;
    const top = Math.max(appBar, bar && bar.height > 0 ? bar.bottom : 0) + 8;
    const bottom = window.innerHeight - 8;
    if (r.top < top) window.scrollBy({ top: r.top - top });
    else if (r.bottom > bottom) window.scrollBy({ top: r.bottom - bottom });
  };

  return (
    <Figure
      title="Genetický kód: 64 kodonů, 20 aminokyselin a STOP"
      actions={<Switch id="code-four" label="Kde nezáleží na 3. bázi" checked={showFour} onChange={setShowFour} />}
      legend={<Legend items={AA_LEGEND_ITEMS} label="Barva podle vlastnosti aminokyseliny" />}
      caption="Najeď nebo klepni na kodon, z klávesnice se po tabulce pohybuj šipkami. Tabulka platí pro mRNA (U místo T) a je skoro stejná u všech organismů na Zemi."
    >
      <div className={s.codeLayout}>
        <div className={s.codeTableWrap}>
          {/* na úzké obrazovce je popis nad tabulkou mimo dohled – zvolený kodon proto drží lišta nad tabulkou */}
          <div className={s.codeSticky} ref={stickyRef} aria-hidden="true">
            <span className={s.codeStickyBases}>
              {shown.split('').map((b, i) => (
                <span key={i} className={s.codeStickyBase} style={{ background: baseColor(b), color: baseInk(b) }}>
                  {b}
                </span>
              ))}
            </span>
            <span className={s.codeArrow}>→</span>
            <AaChip aa={aa} size="sm" />
            <span className={s.codeStickyName}>{isStop ? 'STOP' : aa.nameCs}</span>
          </div>
          <div
            ref={tableRef}
            className={s.codeTable}
            role="group"
            aria-label="Tabulka kodonů: šipkami přejdeš na sousední kodon, Enter ho vybere"
            onMouseLeave={() => setHover(null)}
          >
            <span className={s.codeAxis2} style={{ gridRow: 1, gridColumn: '3 / 7' }}>
              2. báze
            </span>
            <span className={s.codeAxis1} style={{ gridRow: '3 / 7', gridColumn: 1 }}>
              1. báze
            </span>
            {ORDER.map((b, c) => (
              <div key={b} className={s.codeColHead} data-hit={b === b2 || undefined} style={{ gridRow: 2, gridColumn: c + 3 }}>
                <span className={s.codeHeadLetter} style={{ color: baseText(b) }}>
                  {b}
                </span>
              </div>
            ))}
            {ORDER.map((first, r) => (
              <div key={first} className={s.codeRowGroup}>
                <div className={s.codeRowHead} data-hit={first === b1 || undefined} style={{ gridRow: r + 3, gridColumn: 2 }}>
                  <span className={s.codeHeadLetter} style={{ color: baseText(first) }}>
                    {first}
                  </span>
                </div>
                {ORDER.map((second, c) => {
                  const block = first + second;
                  return (
                    <div
                      key={second}
                      className={s.codeCell}
                      style={{ gridRow: r + 3, gridColumn: c + 3 }}
                      data-path={(first === b1 && second === b2) || undefined}
                      data-four={(showFour && FOURFOLD.has(block)) || undefined}
                    >
                      {ORDER.map((third) => {
                        const codon = block + third;
                        const a = codonToAa(codon)!;
                        const syn = synonyms.has(codon);
                        return (
                          <button
                            key={third}
                            type="button"
                            className={s.codon}
                            data-selected={codon === selected || undefined}
                            data-syn={syn || undefined}
                            data-start={codon === START_CODON || undefined}
                            aria-pressed={codon === selected}
                            aria-label={`Kodon ${codon}: ${a.code1 === '*' ? 'stop' : a.nameCs}`}
                            data-codon={codon}
                            tabIndex={codon === tabStop ? 0 : -1}
                            style={{ background: tint(a.color, syn ? 42 : 13) }}
                            onMouseEnter={() => setHover(codon)}
                            onFocus={() => {
                              setHover(codon);
                              setRove(codon);
                            }}
                            onBlur={() => setHover(null)}
                            onKeyDown={onCodonKey(codon)}
                            onClick={() => {
                              choose(codon);
                              setHover(null);
                            }}
                          >
                            <span className={s.codonLetters}>
                              {codon.split('').map((x, i) => (
                                <span key={i} style={{ color: i === 2 && showFour && FOURFOLD.has(block) ? 'var(--ink-3)' : undefined }}>
                                  {x}
                                </span>
                              ))}
                            </span>
                            <span className={s.codonAa} data-stop={a.code1 === '*' || undefined}>
                              {a.code1 === '*' ? 'STOP' : a.code3}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        </div>

        <div className={s.codeInfo}>
          <div className={s.codeInfoHead} aria-live="polite">
            <span className={s.codeBig}>
              {shown.split('').map((b, i) => (
                <span key={i} className={s.codeBigBase} style={{ background: baseColor(b), color: baseInk(b) }}>
                  {b}
                </span>
              ))}
            </span>
            <span className={s.codeArrow} aria-hidden="true">
              →
            </span>
            <AaChip aa={aa} size="lg" />
          </div>
          <div className={s.codeInfoBodyBox}>
            {GHOST_CODONS.map((c) => (
              <div key={c} className={s.codeInfoBody} data-ghost aria-hidden="true">
                <CodonInfo codon={c} />
              </div>
            ))}
            <div className={s.codeInfoBody}>
              <CodonInfo codon={shown} onChoose={choose} />
            </div>
          </div>

          <div className={s.codeFinder}>
            <span className={s.codeFinderTitle}>Najdi kodon podle bází</span>
            <div className={s.codeFinderRow}>
            {([0, 1, 2] as const).map((pos) => (
              <Segmented<Base>
                key={pos}
                label={`${pos + 1}. báze`}
                value={selected[pos] as Base}
                onChange={(b) => pick(pos, b)}
                options={ORDER.map((b) => ({ value: b, label: b }))}
              />
            ))}
            </div>
            <span className={s.codeFinderHint}>
              Řádek podle 1. báze ({b1}), sloupec podle 2. ({b2}), v políčku pak 3. báze ({b3}).
            </span>
          </div>
        </div>
      </div>

      <div className={s.ladder} role="group" aria-label="Kolik kodonů má která aminokyselina – mezi aminokyselinami se pohybuješ šipkami">
        <span className={s.ladderTitle} aria-hidden="true">Kolik kodonů má která aminokyselina</span>
        {LADDER.map(([n, list]) => (
          <div key={n} className={s.ladderRow}>
            <span className={s.ladderCount}>{n}×</span>
            <div className={s.ladderChips}>
              {list.map((code1) => {
                const a = AMINO_ACIDS[code1];
                return (
                  <button
                    key={code1}
                    type="button"
                    className={s.ladderBtn}
                    aria-pressed={a.code1 === aa.code1}
                    data-aa={code1}
                    tabIndex={a.code1 === aa.code1 ? 0 : -1}
                    onClick={() => choose(codonsFor(code1)[0])}
                    onKeyDown={(e) => {
                      const t = ladderTarget(code1, e.key);
                      if (!t) return;
                      e.preventDefault();
                      choose(codonsFor(t)[0]);
                      setHover(null);
                      e.currentTarget.closest('[role="group"]')?.querySelector<HTMLButtonElement>(`[data-aa="${CSS.escape(t)}"]`)?.focus();
                    }}
                    aria-label={`${a.code1 === '*' ? 'STOP' : a.nameCs}: ${countLabel(n, 'kodon', 'kodony', 'kodonů')}`}
                  >
                    <AaChip aa={a} size="sm" mark={a.code1 === aa.code1 ? 'focus' : undefined} />
                  </button>
                );
              })}
            </div>
          </div>
        ))}
        <p className={s.ladderNote}>
          64 kodonů a jen 20 aminokyselin plus STOP: většina aminokyselin má víc kodonů. Proto řada záměn bází bílkovinu vůbec nezmění – víc
          v kapitole <ChapterLink to="mutace">Typy mutací</ChapterLink>.
        </p>
      </div>
    </Figure>
  );
}
