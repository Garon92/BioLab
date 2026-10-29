import { useMemo, useState } from 'react';
import { Button, Figure, Pill, Segmented, Stat, Switch } from '@/components';
import { useReducedMotionPref } from '@/lib/hooks';
import { createRng, randomSeed } from '@/lib/random';
import { formatInt } from '@/lib/format';
import s from './dominance.module.css';

const N = 2500;
const COLS = 50;

type PopMode = 'o' | 'rh' | 'hd' | 'cf';

interface Group {
  key: string;
  count: number;
  color: string;
  label: string;
}

interface ModeDef {
  tab: string;
  pattern: 'recesivní' | 'dominantní';
  groups: Group[];
  stat: string;
  statLabel: string;
  text: string;
}

const MODES: Record<PopMode, ModeDef> = {
  o: {
    tab: 'Skupina 0',
    pattern: 'recesivní',
    groups: [{ key: 'o', count: 800, color: 'var(--accent)', label: 'krevní skupina 0' }],
    stat: '≈ 800',
    statLabel: 'lidí z 2 500 má skupinu 0',
    text: 'Skupina 0 je recesivní: projeví se jen u člověka se dvěma alelami 0. Přesto ji má v Česku zhruba každý třetí – alela 0 je prostě velmi běžná.',
  },
  rh: {
    tab: 'Rh negativní',
    pattern: 'recesivní',
    groups: [{ key: 'rh', count: 375, color: 'var(--accent)', label: 'Rh negativní' }],
    stat: '≈ 375',
    statLabel: 'lidí z 2 500 je Rh negativních',
    text: 'Rh negativní krev je recesivní znak (gen RHD chybí na obou chromozomech). V Evropě ho má asi 15 % lidí.',
  },
  hd: {
    tab: 'Huntingtonova choroba',
    pattern: 'dominantní',
    groups: [],
    stat: '0',
    statLabel: 'nemocných z 2 500 (čekali bychom asi 0,1⁠–⁠0,25)',
    text: 'Huntingtonova choroba je dominantní – stačí jedna kopie. A přece je vzácná: jeden nemocný připadá zhruba na 10 000⁠–⁠20 000 lidí evropského původu. Mezi 2 500 lidmi tu tedy nejspíš nenajdeš nikoho.',
  },
  cf: {
    tab: 'Cystická fibróza',
    pattern: 'recesivní',
    groups: [
      { key: 'cf', count: 1, color: 'var(--bad)', label: 'cystická fibróza (cc)' },
      { key: 'carrier', count: 100, color: 'var(--warn)', label: 'zdravý přenašeč (Nc)' },
    ],
    stat: '1 : 100',
    statLabel: 'nemocný : přenašeči',
    text: 'Na jednoho nemocného připadá zhruba sto zdravých přenašečů. Asi 98 % alel cystické fibrózy tak nosí lidé, kteří o nich nevědí – recesivní alela nemizí, jen se schovává.',
  },
};

export function Population() {
  const reduced = useReducedMotionPref();
  const [mode, setMode] = useState<PopMode>('o');
  const [showCarriers, setShowCarriers] = useState(false);
  const [seed, setSeed] = useState(97);
  const order = useMemo(() => createRng(seed).shuffle(Array.from({ length: N }, (_, i) => i)), [seed]);
  const def = MODES[mode];

  // pro každého člověka: barva a pořadí (pro postupné rozsvícení)
  const state = useMemo(() => {
    const color = new Array<string | null>(N).fill(null);
    const rank = new Array<number>(N).fill(0);
    let k = 0;
    for (const g of def.groups) {
      if (g.key === 'carrier' && !showCarriers) {
        k += g.count;
        continue;
      }
      for (let i = 0; i < g.count; i++) {
        const person = order[k + i];
        color[person] = g.color;
        rank[person] = i / Math.max(1, g.count);
      }
      k += g.count;
    }
    return { color, rank };
  }, [def, order, showCarriers]);

  const visibleGroups = def.groups.filter((g) => g.key !== 'carrier' || showCarriers);

  return (
    <Figure
      title="2 500 lidí: jak častá je která vlastnost"
      actions={
        <Button size="sm" variant="ghost" icon="shuffle" onClick={() => setSeed(randomSeed())}>
          Zamíchat
        </Button>
      }
      caption="Každá tečka je jeden člověk. Počty jsou přibližné – pro Česko a další populace evropského původu."
    >
      <div className={s.pop}>
        <Segmented label="Vlastnost" value={mode} onChange={setMode} options={(Object.keys(MODES) as PopMode[]).map((m) => ({ value: m, label: MODES[m].tab }))} />
        <div className={s.popGrid}>
          <svg viewBox="0 0 500 500" className={s.popSvg} role="img" aria-label={`${def.tab}: ${def.stat} ${def.statLabel}`}>
            {Array.from({ length: N }, (_, i) => {
              const c = state.color[i];
              return (
                <circle
                  key={i}
                  cx={5 + (i % COLS) * 10}
                  cy={5 + Math.floor(i / COLS) * 10}
                  r={c ? 4.1 : 3.4}
                  className={s.popDot}
                  style={{
                    fill: c ?? 'var(--surface-3)',
                    transitionDelay: reduced ? '0ms' : `${Math.round(state.rank[i] * 700)}ms`,
                  }}
                />
              );
            })}
            {/* vzácní jedinci by v mřížce zanikli – zvýrazníme je kroužkem */}
            {def.groups
              .filter((g) => g.count > 0 && g.count <= 3)
              .flatMap((g) => {
                let k = 0;
                for (const x of def.groups) {
                  if (x === g) break;
                  k += x.count;
                }
                return Array.from({ length: g.count }, (_, i) => order[k + i]);
              })
              .map((person) => (
                <g key={`ring${person}`} aria-hidden="true">
                  <circle cx={5 + (person % COLS) * 10} cy={5 + Math.floor(person / COLS) * 10} r={11} fill="none" strokeWidth={2} style={{ stroke: 'var(--ink)' }} />
                </g>
              ))}
            {mode === 'hd' && (
              <g aria-hidden="true">
                <rect x={50} y={200} width={400} height={100} rx={14} style={{ fill: 'var(--surface)', stroke: 'var(--line-strong)' }} />
                <text x={250} y={242} fontSize={24} textAnchor="middle" fontWeight={700} style={{ fill: 'var(--ink)' }}>
                  ani jeden nemocný
                </text>
                <text x={250} y={276} fontSize={18} textAnchor="middle" style={{ fill: 'var(--ink-2)' }}>
                  jeden nemocný na 10 000–20 000 lidí
                </text>
              </g>
            )}
          </svg>
          <div className={s.popSide}>
            <Pill tone="accent">{def.pattern} znak</Pill>
            <Stat value={def.stat} label={def.statLabel} />
            <p className={s.popText}>{def.text}</p>
            {mode === 'cf' && <Switch id="pop-carriers" label="Ukaž i zdravé přenašeče" checked={showCarriers} onChange={setShowCarriers} />}
            {visibleGroups.length > 0 && (
              <ul className={s.sceneLegend} aria-label="Legenda">
                {visibleGroups.map((g) => (
                  <li key={g.key}>
                    <span className={s.legendDot} style={{ background: g.color, borderRadius: '50%' }} />
                    {g.label} ({formatInt(g.count)})
                  </li>
                ))}
                <li>
                  <span className={s.legendDot} style={{ background: 'var(--surface-3)', borderRadius: '50%' }} />
                  ostatní
                </li>
              </ul>
            )}
          </div>
        </div>
      </div>
    </Figure>
  );
}
