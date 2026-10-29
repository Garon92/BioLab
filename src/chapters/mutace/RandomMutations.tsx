import { useMemo, useState } from 'react';
import { Button, Figure, Legend, Stat } from '@/components';
import { FACTS } from '@/content/facts';
import { analyzeMutation, substitute, type DnaBase, type MutationKind } from '@/lib/genetics/dna';
import { HBB_CDS } from '@/lib/genetics/genes';
import { createRng, randomSeed } from '@/lib/random';
import { formatInt, formatPercent } from '@/lib/format';
import s from './mutace.module.css';

const COLS = 40;
const ROWS = 25;
const CELLS = COLS * ROWS;
const CODING_CELLS = Math.round(CELLS * FACTS.codingFraction.value); // 1,5 % → 15 políček
const MAX_DOTS = 2500;

type Cls = 'outside' | 'silent' | 'missense' | 'nonsense' | 'other';

const CLS_INFO: Record<Exclude<Cls, 'outside'>, { label: string; color: string }> = {
  silent: { label: 'tichá', color: 'var(--good)' },
  missense: { label: 'záměnová', color: 'var(--warn)' },
  nonsense: { label: 'nesmyslná (STOP)', color: 'var(--bad)' },
  other: { label: 'ztráta startu nebo stopu', color: 'var(--ink)' },
};

/** Všechny možné záměny jedné báze v kódující sekvenci HBB → podíl typů mutací. */
function hbbSpectrum(): Record<Exclude<Cls, 'outside'>, number> {
  const counts: Record<MutationKind, number> = { none: 0, silent: 0, missense: 0, nonsense: 0, frameshift: 0, 'inframe-indel': 0, 'start-loss': 0, 'stop-loss': 0 };
  let total = 0;
  for (let i = 0; i < HBB_CDS.length; i++) {
    for (const b of ['A', 'C', 'G', 'T'] as DnaBase[]) {
      if (b === HBB_CDS[i]) continue;
      counts[analyzeMutation(HBB_CDS, substitute(HBB_CDS, i, b)).kind]++;
      total++;
    }
  }
  return {
    silent: counts.silent / total,
    missense: counts.missense / total,
    nonsense: counts.nonsense / total,
    other: (counts['start-loss'] + counts['stop-loss']) / total,
  };
}

interface Dot {
  /** pořadí hodu – kvůli animaci nově přidaných teček */
  gen: number;
  cell: number;
  jx: number;
  jy: number;
  cls: Cls;
}

function throwMutations(gen: number, n: number, seed: number, coding: ReadonlySet<number>, codingList: readonly number[], spec: Record<Exclude<Cls, 'outside'>, number>): Dot[] {
  const rng = createRng(seed);
  const keys = ['silent', 'missense', 'nonsense', 'other'] as const;
  const weights = keys.map((k) => spec[k]);
  const out: Dot[] = [];
  for (let k = 0; k < n; k++) {
    // místo v genomu: s pravděpodobností 1,5 % v kódující DNA
    const inCoding = rng.chance(FACTS.codingFraction.value);
    let cell = rng.int(0, CELLS - 1);
    if (inCoding) cell = rng.pick(codingList);
    else while (coding.has(cell)) cell = rng.int(0, CELLS - 1);
    const jx = rng.next() * 0.6 - 0.3;
    const jy = rng.next() * 0.6 - 0.3;
    // zásah do kódující DNA kreslíme přesně doprostřed políčka, ať je jasné, kam padl
    out.push({ gen, cell, jx: inCoding ? 0 : jx, jy: inCoding ? 0 : jy, cls: inCoding ? keys[rng.weighted(weights)] : 'outside' });
  }
  return out;
}

export function RandomMutations() {
  const spec = useMemo(() => hbbSpectrum(), []);
  const { coding, codingList } = useMemo(() => {
    const rng = createRng(7);
    const set = new Set<number>();
    while (set.size < CODING_CELLS) set.add(rng.int(0, CELLS - 1));
    return { coding: set, codingList: [...set] };
  }, []);
  const perChild = FACTS.deNovoPerChild.value;
  const [dots, setDots] = useState<Dot[]>(() => throwMutations(0, perChild, 5, coding, codingList, spec));
  const [batch, setBatch] = useState(perChild);
  const [gen, setGen] = useState(0);

  const tally = useMemo(() => {
    const t: Record<Cls, number> = { outside: 0, silent: 0, missense: 0, nonsense: 0, other: 0 };
    for (const d of dots) t[d.cls]++;
    return t;
  }, [dots]);
  const inCoding = dots.length - tally.outside;

  const child = () => {
    const g = gen + 1;
    setGen(g);
    setDots(throwMutations(g, perChild, randomSeed(), coding, codingList, spec));
    setBatch(perChild);
  };
  const thousand = () => {
    const g = gen + 1;
    setGen(g);
    setDots((d) => [...d, ...throwMutations(g, 1000, randomSeed(), coding, codingList, spec)].slice(-MAX_DOTS));
    setBatch(1000);
  };

  const cw = 600 / COLS;
  const ch = 375 / ROWS;

  return (
    <Figure
      title="Kam padnou náhodné mutace"
      actions={
        <>
          <Button size="sm" variant="primary" icon="dice" onClick={child}>
            Mutace jednoho dítěte (~{perChild})
          </Button>
          <Button size="sm" icon="plus" onClick={thousand}>
            Přidej 1 000 mutací
          </Button>
        </>
      }
      legend={
        <Legend
          items={[
            { label: 'kódující DNA (1,5 % genomu)', color: 'var(--accent)' },
            { label: 'mutace mimo kódující DNA', color: 'var(--ink-3)', shape: 'circle' },
            ...(['silent', 'missense', 'nonsense', 'other'] as const).map((k) => ({ label: `v kódující DNA: ${CLS_INFO[k].label}`, color: CLS_INFO[k].color, shape: 'circle' as const })),
          ]}
        />
      }
      caption={`Genom jako mřížka ${formatInt(CELLS)} políček: každé odpovídá zhruba ${formatInt(FACTS.genomeHaploidBp.value / CELLS / 1e6)} milionům párů bází. Kódující DNA je ve skutečnosti rozptýlená v asi 180 000 drobných exonech po celém genomu. Podíl typů mutací v kódující DNA jsme odhadli ze všech ${formatInt(HBB_CDS.length * 3)} možných záměn jedné báze v genu HBB.`}
    >
      <div className={s.randomLayout}>
        <svg viewBox="0 0 600 375" width="100%" className={s.waffle} role="img" aria-label={`Genom jako mřížka ${CELLS} políček, z toho ${CODING_CELLS} kódujících. Mutací: ${dots.length}, v kódující DNA ${inCoding}.`}>
          {Array.from({ length: CELLS }, (_, i) => (
            <rect key={i} x={(i % COLS) * cw + 0.6} y={Math.floor(i / COLS) * ch + 0.6} width={cw - 1.2} height={ch - 1.2} rx={2} className={coding.has(i) ? s.cellCoding : s.cellNon} />
          ))}
          {dots.map((d, k) => {
            const x = ((d.cell % COLS) + 0.5 + d.jx) * cw;
            const y = (Math.floor(d.cell / COLS) + 0.5 + d.jy) * ch;
            const big = d.cls !== 'outside';
            return (
              <circle
                key={`${d.gen}-${k}`}
                cx={x}
                cy={y}
                r={big ? 6 : 2.6}
                className={big ? s.dotCoding : s.dotNon}
                style={{ fill: big ? CLS_INFO[d.cls as Exclude<Cls, 'outside'>].color : undefined, animationDelay: `${Math.min(1.2, (k % batch) * (1.2 / Math.max(1, batch)))}s` }}
              />
            );
          })}
        </svg>
        <div className={s.tally} aria-live="polite">
          <Stat value={formatInt(dots.length)} label="mutací celkem" />
          <Stat
            value={formatPercent(dots.length ? tally.outside / dots.length : 0, 1)}
            label="padlo mimo kódující DNA"
            hint={`${formatInt(tally.outside)} mutací – většinou bez následků`}
          />
          <div className={s.tallyCoding}>
            <span className={s.tallyTitle}>
              V kódující DNA: <strong className="tabular">{formatInt(inCoding)}</strong>
            </span>
            {(['silent', 'missense', 'nonsense', 'other'] as const).map((k) => (
              <div key={k} className={s.tallyRow}>
                <span className={s.tallyDot} style={{ background: CLS_INFO[k].color }} />
                <span>{CLS_INFO[k].label}</span>
                <strong className="tabular">{formatInt(tally[k])}</strong>
                <span className={s.muted}>({formatPercent(spec[k], 0)} všech záměn v HBB)</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </Figure>
  );
}
