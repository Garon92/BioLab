import { motion } from 'framer-motion';
import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { BarChart, Button, Figure, GenotypeLabel, Pill, Segmented, Select, type BarDatum } from '@/components';
import { useElementSize, useReducedMotionPref } from '@/lib/hooks';
import { formatPercent } from '@/lib/format';
import {
  cross,
  gametesOf,
  genotypeParts,
  possibleGenotypes,
  sortGenotype,
  type CrossCell,
  type Genotype,
  type Phenotype,
  type Sex,
  type TraitDef,
} from '@/lib/genetics/inheritance';
import { STATUS_COLOR, STATUS_SOFT, STATUS_TONE, pctText, TRAIT_ORDER, genoText, phenoShort, traitOf, type TraitId } from './logic';
import { AlleleChip, EggGlyph, SpermGlyph, alleleLabel } from './glyphs';
import s from './krizeni.module.css';

export interface CrossState {
  traitId: TraitId;
  mother: Genotype;
  father: Genotype;
}

export const TRAIT_LABEL: Readonly<Record<TraitId, string>> = {
  cf: 'Cystická fibróza',
  abo: 'Krevní skupina AB0',
  rh: 'Rh faktor',
  hd: 'Huntingtonova choroba',
  earwax: 'Typ ušního mazu',
  sickle: 'Srpkovitá anémie',
  colorblind: 'Barvoslepost (gen na X)',
  hemophilia: 'Hemofilie A (gen na X)',
};

const gKey = (trait: TraitDef, g: Genotype) => sortGenotype(trait, g).join('');

/**
 * Klíč k písmenům alel. Velké písmeno značí dominantní alelu – u Huntingtonovy choroby je to ta, která
 * nemoc způsobuje, u hemofilie naopak ta funkční. Proto klíč ukazujeme u každé vlastnosti.
 */
const ALLELE_KEY: Readonly<Record<TraitId, { alleles: Readonly<Record<string, string>>; note?: string }>> = {
  cf: { alleles: { N: 'funkční CFTR (dominantní)', c: 'mutovaný CFTR (recesivní)' } },
  abo: { alleles: { A: 'enzym A', B: 'enzym B', O: 'nefunkční enzym (recesivní)' }, note: 'A a B jsou kodominantní: AB má obě značky.' },
  rh: { alleles: { D: 'gen RHD je přítomen (dominantní)', d: 'gen RHD chybí (recesivní)' } },
  hd: {
    alleles: { H: 'prodloužený úsek CAG – nemoc (dominantní)', h: 'běžná délka úseku CAG (recesivní)' },
    note: 'Velké písmeno značí dominantní alelu. Tady je to ta, která nemoc způsobuje.',
  },
  earwax: { alleles: { W: 'vlhký maz (dominantní)', w: 'suchý maz (recesivní)' } },
  sickle: { alleles: { A: 'HbA – běžný hemoglobin', S: 'HbS – srpkovitý hemoglobin' }, note: 'Nemoc má jen ten, kdo má obě kopie S.' },
  colorblind: { alleles: { N: 'normální barvocit (dominantní)', d: 'porucha barvocitu (recesivní)' } },
  hemophilia: {
    alleles: { H: 'funkční faktor VIII (dominantní)', h: 'nefunkční faktor VIII – hemofilie (recesivní)' },
    note: 'Velké písmeno značí dominantní alelu. Tady je to ta zdravá – opačně než u Huntingtonovy choroby.',
  },
};

function AlleleKey({ trait, traitId }: { trait: TraitDef; traitId: TraitId }) {
  const key = ALLELE_KEY[traitId];
  return (
    <div className={s.alleleKey}>
      <ul aria-label="Co znamenají písmena alel">
        {trait.alleles.map((a) => {
          const l = alleleLabel(trait, a.id);
          return (
            <li key={a.id}>
              <span className={s.alleleSym}>
                {l.base}
                {l.sup && <sup>{l.sup}</sup>}
              </span>
              <span>{key.alleles[a.id] ?? a.nameCs}</span>
            </li>
          );
        })}
      </ul>
      {key.note && <p className={s.alleleNote}>{key.note}</p>}
    </div>
  );
}

/** Obvyklé pořadí fenotypů tam, kde pořadí genotypů nedává přirozený sled (krevní skupiny A, B, AB, 0). */
const PHENO_ORDER: Partial<Record<string, readonly string[]>> = { abo: ['A', 'B', 'AB', 'O'] };

/** Všechny fenotypy možné u daného pohlaví (pevné pořadí). */
export function phenotypeList(trait: TraitDef, sex: Sex): Phenotype[] {
  const seen = new Map<string, Phenotype>();
  for (const g of possibleGenotypes(trait, sex)) {
    const p = trait.phenotype(g, sex);
    if (!seen.has(p.id)) seen.set(p.id, p);
  }
  const list = [...seen.values()];
  const order = PHENO_ORDER[trait.id];
  return order ? list.sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id)) : list;
}

function ParentPicker({ trait, sex, value, onChange }: { trait: TraitDef; sex: Sex; value: Genotype; onChange: (g: Genotype) => void }) {
  const options = possibleGenotypes(trait, sex);
  const ph = trait.phenotype(value, sex);
  return (
    <div className={s.parent} data-who={sex === 'F' ? 'mom' : 'dad'}>
      <div className={s.parentHead}>
        <span className={s.parentIcon} aria-hidden="true">
          {sex === 'F' ? '♀' : '♂'}
        </span>
        <span className={s.parentTitle}>{sex === 'F' ? 'Matka' : 'Otec'}</span>
        <Pill tone={STATUS_TONE[ph.status]}>{ph.labelCs}</Pill>
      </div>
      <Segmented
        label={sex === 'F' ? 'Genotyp matky' : 'Genotyp otce'}
        hideLabel
        value={gKey(trait, value)}
        onChange={(k) => {
          const g = options.find((o) => gKey(trait, o) === k);
          if (g) onChange(g);
        }}
        options={options.map((g) => ({ value: gKey(trait, g), label: <GenotypeLabel parts={genotypeParts(trait, g, sex)} />, title: trait.phenotype(g, sex).labelCs }))}
      />
      <div className={s.gameteLine}>
        <span className={s.gameteLineLabel}>{sex === 'F' ? 'Do vajíček jde:' : 'Do spermií jde:'}</span>
        {gametesOf(trait, value, sex).map((gm) => {
          const l = alleleLabel(trait, gm.allele);
          return (
            <span key={gm.allele} className={s.gameteItem}>
              <span className={s.gameteDot} data-who={sex === 'F' ? 'mom' : 'dad'}>
                {/* jeden řádkový obsah: v mřížce by se horní index rozpadl do vlastního řádku a zmizel */}
                <span>
                  {l.base}
                  {l.sup && <sup>{l.sup}</sup>}
                </span>
              </span>
              {pctText(gm.p)}
            </span>
          );
        })}
      </div>
    </div>
  );
}

interface SquareProps {
  trait: TraitDef;
  traitId: TraitId;
  cells: CrossCell[][];
  eggs: string[];
  sperms: string[];
  width: number;
  play: number;
  reduced: boolean;
  sel: [number, number] | null;
  onSelect: (c: [number, number] | null) => void;
}

function Square({ trait, traitId, cells, eggs, sperms, width, play, reduced, sel, onSelect }: SquareProps) {
  const LM = 20;
  const TM = 22;
  const HD = 58;
  const C = Math.floor((width - LM - HD - 2) / 2);
  const ox = LM + HD;
  const oy = TM + HD;
  const H = oy + 2 * C + 2;
  const W = ox + 2 * C + 2;
  const eggPos = (i: number) => ({ x: LM + HD / 2, y: oy + C * i + C / 2 });
  const spermPos = (j: number) => ({ x: ox + C * j + C / 2 - 9, y: TM + HD / 2 });
  const chip = Math.min(30, Math.round(C * 0.22));
  const animate = play > 0 && !reduced;

  const describe = (c: CrossCell) => {
    const egg = alleleLabel(trait, c.egg);
    const sp = alleleLabel(trait, c.sperm);
    const t = (l: { base: string; sup?: string }) => (l.sup ? `${l.base}${l.sup}` : l.base);
    return `Vajíčko ${t(egg)} a spermie ${t(sp)}: dítě ${genoText(trait, c.child, c.sex)}, ${phenoShort(traitId, c.phenotype.id, c.sex)}${c.sex ? c.sex === 'M' ? ', syn' : ', dcera' : ''}. Šance 25 %.`;
  };

  return (
    <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} className={s.squareSvg} role="group" aria-label="Punnettův čtverec: vajíčka matky v řádcích, spermie otce ve sloupcích">
      <text x={ox + C} y={13} fontSize={11.5} textAnchor="middle" style={{ fill: 'var(--ink-2)', fontWeight: 650 }}>
        spermie otce
      </text>
      <text x={11} y={oy + C} fontSize={11.5} textAnchor="middle" transform={`rotate(-90 11 ${oy + C})`} style={{ fill: 'var(--ink-2)', fontWeight: 650 }}>
        vajíčka matky
      </text>
      {/* záhlaví: gamety */}
      {sperms.map((sp, j) => (
        <motion.g key={`s${play}-${j}`} initial={animate ? { opacity: 0, x: 20 } : false} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.35, delay: 0.05 + j * 0.1 }}>
          <SpermGlyph x={spermPos(j).x} y={spermPos(j).y} label={alleleLabel(trait, sp)} active={sel?.[1] === j} />
        </motion.g>
      ))}
      {eggs.map((eg, i) => (
        <motion.g key={`e${play}-${i}`} initial={animate ? { opacity: 0, y: 20 } : false} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, delay: 0.05 + i * 0.1 }}>
          <EggGlyph x={eggPos(i).x} y={eggPos(i).y} label={alleleLabel(trait, eg)} active={sel?.[0] === i} />
        </motion.g>
      ))}
      {/* políčka */}
      {cells.map((row, i) =>
        row.map((c, j) => {
          const x = ox + C * j;
          const y = oy + C * i;
          const cx = x + C / 2;
          const cy = y + C / 2;
          const k = i * 2 + j;
          const base = 0.35 + k * 0.32;
          const selected = sel?.[0] === i && sel?.[1] === j;
          const mPos = { x: cx - chip * 0.62, y: cy - C * 0.17 };
          const dPos = { x: cx + chip * 0.62, y: cy - C * 0.17 };
          const e = eggPos(i);
          const sp = spermPos(j);
          const onKey = (ev: KeyboardEvent<SVGGElement>) => {
            if (ev.key === 'Enter' || ev.key === ' ') {
              ev.preventDefault();
              onSelect(selected ? null : [i, j]);
            }
          };
          return (
            <g
              key={`c${i}${j}`}
              role="button"
              tabIndex={0}
              aria-pressed={selected}
              aria-label={describe(c)}
              onClick={() => onSelect(selected ? null : [i, j])}
              onKeyDown={onKey}
              className={s.cell}
            >
              {/* obrys (klid, najetí myší, výběr, fokus) řídí CSS podle aria-pressed – inline styl by ho přebil
                  a u motion prvku by navíc „zamrzl“ */}
              <motion.rect
                key={`bg${play}`}
                className={s.cellBg}
                x={x + 3}
                y={y + 3}
                width={C - 6}
                height={C - 6}
                rx={10}
                initial={animate ? { opacity: 0.25 } : false}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.3, delay: base + 0.4 }}
                style={{ fill: STATUS_SOFT[c.phenotype.status] }}
              />
              {/* fokus z klávesnice: přerušovaný rámeček uvnitř políčka – výběr má naopak plný silný obrys
                  a značku vlevo dole, takže se dají rozlišit i na jednom políčku */}
              <rect className={s.cellFocus} x={x + 8} y={y + 8} width={C - 16} height={C - 16} rx={7} />
              {selected && (
                <g aria-hidden="true">
                  <circle cx={x + 23} cy={y + C - 23} r={7.5} style={{ fill: 'var(--accent)' }} />
                  <path
                    d={`M ${x + 19.6} ${y + C - 22.8} l 2.3 2.3 l 4.5 -4.8`}
                    fill="none"
                    strokeWidth={1.8}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    style={{ stroke: 'var(--accent-ink)' }}
                  />
                </g>
              )}
              <motion.g key={`m${play}`} initial={animate ? { x: e.x - mPos.x, y: e.y - mPos.y, opacity: 0 } : false} animate={{ x: 0, y: 0, opacity: 1 }} transition={{ duration: 0.5, delay: base, ease: [0.2, 0.7, 0.2, 1] }}>
                <AlleleChip x={mPos.x} y={mPos.y} who="mom" label={alleleLabel(trait, c.egg)} size={chip} />
              </motion.g>
              <motion.g key={`d${play}`} initial={animate ? { x: sp.x - dPos.x, y: sp.y - dPos.y, opacity: 0 } : false} animate={{ x: 0, y: 0, opacity: 1 }} transition={{ duration: 0.5, delay: base + 0.08, ease: [0.2, 0.7, 0.2, 1] }}>
                <AlleleChip x={dPos.x} y={dPos.y} who="dad" label={alleleLabel(trait, c.sperm)} size={chip} />
              </motion.g>
              <motion.g key={`t${play}`} initial={animate ? { opacity: 0 } : false} animate={{ opacity: 1 }} transition={{ duration: 0.3, delay: base + 0.45 }}>
                <text x={cx} y={cy + C * 0.16} fontSize={C < 120 ? 11.5 : 12.5} textAnchor="middle" style={{ fill: 'var(--ink)', fontWeight: 650 }}>
                  {phenoShort(traitId, c.phenotype.id, c.sex)}
                </text>
                {c.sex && (
                  <text x={cx} y={cy + C * 0.31} fontSize={10.5} textAnchor="middle" style={{ fill: 'var(--ink-2)' }}>
                    {c.sex === 'M' ? 'syn' : 'dcera'}
                  </text>
                )}
                <text x={x + C - 13} y={y + C - 12} fontSize={10} textAnchor="end" style={{ fill: 'var(--ink-3)' }} className="tabular">
                  25 %
                </text>
              </motion.g>
            </g>
          );
        }),
      )}
    </svg>
  );
}

export function PunnettBuilder({ state, onChange }: { state: CrossState; onChange: (s: CrossState) => void }) {
  const reduced = useReducedMotionPref();
  const trait = traitOf(state.traitId);
  const res = useMemo(() => cross(trait, state.mother, state.father), [trait, state.mother, state.father]);
  const [sel, setSel] = useState<[number, number] | null>([0, 1]);
  const [play, setPlay] = useState(0);
  const [ref, size] = useElementSize<HTMLDivElement>();
  const width = Math.min(460, Math.max(290, Math.floor(size.width || 420)));
  const sig = `${state.traitId}|${state.mother.join('')}|${state.father.join('')}`;
  const firstSig = useRef(sig);
  useEffect(() => {
    if (sig === firstSig.current) return;
    firstSig.current = sig;
    setPlay((p) => p + 1);
    setSel(null);
  }, [sig]);

  const xl = trait.mode === 'x-linked';
  const order = possibleGenotypes(trait, 'F').map((g) => gKey(trait, g));
  const genoData: BarDatum[] = [...res.genotypes]
    .sort((a, b) => {
      if (a.sex !== b.sex) return a.sex === 'F' ? -1 : 1;
      return order.indexOf(gKey(trait, a.genotype)) - order.indexOf(gKey(trait, b.genotype));
    })
    .map((g) => ({ key: g.key, label: genoText(trait, g.genotype, g.sex), value: g.p, color: STATUS_COLOR[g.phenotype.status], note: phenoShort(state.traitId, g.phenotype.id, g.sex) }));

  const phenoData = (sex: Sex | null): BarDatum[] =>
    phenotypeList(trait, sex ?? 'F').map((p) => {
      const out = res.phenotypes.find((x) => x.phenotype.id === p.id);
      const v = sex && out?.bySex ? out.bySex[sex] : (out?.p ?? 0);
      return { key: p.id, label: phenoShort(state.traitId, p.id, sex), value: v, color: STATUS_COLOR[p.status] };
    });

  const sentence = (sex: Sex | null) =>
    phenoData(sex)
      .filter((d) => d.value > 0)
      .map((d) => `${pctText(d.value)} ${d.label}`)
      .join(', ');

  const selCell = sel ? res.grid.cells[sel[0]][sel[1]] : null;
  const pct = (v: number) => formatPercent(v);

  return (
    <Figure
      title="Sestav si křížení"
      actions={
        <Button size="sm" variant="ghost" icon="restart" onClick={() => setPlay((p) => p + 1)}>
          Přehrát znovu
        </Button>
      }
    >
      <div className={s.builder}>
        <div className={s.builderTop}>
          <Select
            id="kr-trait"
            label="Vlastnost"
            value={state.traitId}
            onChange={(id) => {
              const t = traitOf(id);
              onChange({ traitId: id, mother: t.defaultMother, father: t.defaultFather });
            }}
            options={TRAIT_ORDER.map((id) => ({ value: id, label: TRAIT_LABEL[id] }))}
          />
          <p className={s.traitInfo}>
            <Pill tone="accent">{trait.patternCs}</Pill> <span>gen {trait.gene} · chromozom {trait.chromosome}</span>
          </p>
        </div>
        <AlleleKey trait={trait} traitId={state.traitId} />
        <div className={s.parents}>
          <ParentPicker trait={trait} sex="F" value={state.mother} onChange={(g) => onChange({ ...state, mother: g })} />
          <ParentPicker trait={trait} sex="M" value={state.father} onChange={(g) => onChange({ ...state, father: g })} />
        </div>
        <div className={s.builderGrid}>
          <div className={s.squareCol}>
            <div ref={ref} className={s.squareWrap}>
              <Square
                trait={trait}
                traitId={state.traitId}
                cells={res.grid.cells}
                eggs={res.grid.eggs}
                sperms={res.grid.sperms}
                width={width}
                play={play}
                reduced={reduced}
                sel={sel}
                onSelect={setSel}
              />
            </div>
            <div className={s.cellExplain} aria-live="polite">
              {selCell ? (
                <>
                  <strong>Jedno políčko = jedna dvojice vajíčko + spermie.</strong> Vajíčko nese alelu{' '}
                  <span className={s.momText}>{alleleText(trait, selCell.egg)}</span> od matky, spermie{' '}
                  {selCell.sperm === 'Y' ? (
                    <>
                      nese chromozom <span className={s.dadText}>Y</span>
                    </>
                  ) : (
                    <>
                      alelu <span className={s.dadText}>{alleleText(trait, selCell.sperm)}</span> od otce
                    </>
                  )}
                  . Dítě: <GenotypeLabel parts={genotypeParts(trait, selCell.child, selCell.sex ?? 'F')} /> –{' '}
                  {phenoShort(state.traitId, selCell.phenotype.id, selCell.sex)}
                  {selCell.sex ? (selCell.sex === 'M' ? ' (syn)' : ' (dcera)') : ''}. Všechny čtyři dvojice jsou stejně pravděpodobné,
                  proto má každé políčko šanci 1 ze 4 = 25 %.
                </>
              ) : (
                <>Klikni na libovolné políčko a uvidíš, co znamená.</>
              )}
            </div>
          </div>
          <div className={s.results}>
            <div className={s.chartBlock}>
              <span className={s.chartTitle}>Genotypy dětí</span>
              <BarChart data={genoData} ariaLabel="Pravděpodobnost genotypů dětí" max={1} height={180} format={pct} axisFormat={pct} />
            </div>
            {xl ? (
              <div className={s.sexCharts}>
                <div className={s.chartBlock}>
                  <span className={s.chartTitle}>Dcery</span>
                  <BarChart data={phenoData('F')} ariaLabel="Fenotypy dcer" max={1} height={150} format={pct} axisFormat={pct} />
                </div>
                <div className={s.chartBlock}>
                  <span className={s.chartTitle}>Synové</span>
                  <BarChart data={phenoData('M')} ariaLabel="Fenotypy synů" max={1} height={150} format={pct} axisFormat={pct} />
                </div>
              </div>
            ) : (
              <div className={s.chartBlock}>
                <span className={s.chartTitle}>Fenotypy dětí</span>
                <BarChart data={phenoData(null)} ariaLabel="Pravděpodobnost fenotypů dětí" max={1} height={180} format={pct} axisFormat={pct} />
              </div>
            )}
            <p className={s.resultSentence}>
              {xl ? (
                <>
                  <strong>Každý syn:</strong> {sentence('M')}. <strong>Každá dcera:</strong> {sentence('F')}.
                </>
              ) : (
                <>
                  <strong>Každé dítě:</strong> {sentence(null)}.
                </>
              )}
            </p>
          </div>
        </div>
      </div>
    </Figure>
  );
}

function alleleText(trait: TraitDef, allele: string): string {
  const l = alleleLabel(trait, allele);
  return l.sup ? `${l.base}${{ N: 'ᴺ', d: 'ᵈ', H: 'ᴴ', h: 'ʰ' }[l.sup] ?? l.sup}` : l.base;
}
