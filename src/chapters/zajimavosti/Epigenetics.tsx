import { useState } from 'react';
import { motion } from 'framer-motion';
import { Figure, Segmented, SequenceView } from '@/components';
import { HBB_CDS } from '@/lib/genetics/genes';
import { useReducedMotionPref } from '@/lib/hooks';
import s from './zajimavosti.module.css';

type CellType = 'liver' | 'neuron' | 'skin';

const GENES: { id: string; role: string; on: CellType[] }[] = [
  { id: 'ACTB', role: 'aktin – kostra každé buňky', on: ['liver', 'neuron', 'skin'] },
  { id: 'ALB', role: 'albumin – bílkovina krevní plazmy', on: ['liver'] },
  { id: 'SYP', role: 'synaptofyzin – přenos signálu mezi neurony', on: ['neuron'] },
  { id: 'KRT14', role: 'keratin – pevnost kůže', on: ['skin'] },
  { id: 'HBB', role: 'β‑globin – jen v předchůdcích červených krvinek', on: [] },
  { id: 'INS', role: 'inzulin – jen v β‑buňkách slinivky', on: [] },
];

const CELL_TEXT: Record<CellType, string> = {
  liver: 'Jaterní buňka vyrábí hlavně albumin a enzymy pro látkovou výměnu.',
  neuron: 'Nervová buňka zapíná geny pro přenos signálů.',
  skin: 'Kožní buňka zapíná geny pro keratin, který kůži zpevňuje.',
};

/** Schematický tvar buňky (jen pro orientaci, ne v měřítku). */
function CellIcon({ cell }: { cell: CellType }) {
  const body =
    cell === 'neuron' ? (
      <>
        <path
          d="M 40 30 L 22 14 M 40 30 L 16 34 M 40 30 L 26 50 M 40 30 L 52 10 M 40 30 L 78 34 L 92 30 M 86 34 L 94 42"
          fill="none"
          strokeWidth={3}
          strokeLinecap="round"
          style={{ stroke: 'var(--line-strong)' }}
        />
        <circle cx={40} cy={30} r={13} style={{ fill: 'var(--surface-3)', stroke: 'var(--ink-3)' }} strokeWidth={1.5} />
        <circle cx={40} cy={30} r={5} style={{ fill: 'var(--ink-3)' }} />
      </>
    ) : cell === 'liver' ? (
      <>
        <polygon points="50,6 74,18 74,42 50,54 26,42 26,18" strokeWidth={1.5} strokeLinejoin="round" style={{ fill: 'var(--surface-3)', stroke: 'var(--ink-3)' }} />
        <circle cx={50} cy={30} r={8} style={{ fill: 'var(--ink-3)' }} />
      </>
    ) : (
      <>
        <path d="M 14 36 Q 30 24 52 26 Q 76 26 88 34 Q 74 44 50 42 Q 28 44 14 36 Z" strokeWidth={1.5} style={{ fill: 'var(--surface-3)', stroke: 'var(--ink-3)' }} />
        <ellipse cx={50} cy={34} rx={9} ry={4.5} style={{ fill: 'var(--ink-3)' }} />
      </>
    );
  return (
    <svg width={100} height={60} viewBox="0 0 100 60" role="img" aria-label={cell === 'neuron' ? 'nervová buňka' : cell === 'liver' ? 'jaterní buňka' : 'kožní buňka'}>
      {body}
    </svg>
  );
}

export function Epigenetics() {
  const reduced = useReducedMotionPref();
  const [cell, setCell] = useState<CellType>('liver');
  const t = { duration: reduced ? 0 : 0.35 };
  return (
    <Figure
      title="Stejná DNA, jiné zapnuté geny"
      caption="Zjednodušeno: o tom, které geny se v buňce čtou, rozhodují hlavně řídicí bílkoviny (transkripční faktory). Epigenetické značky – methylace DNA, značky na histonech a těsnější sbalení chromatinu – pak zapnutý či vypnutý stav udržují i v dceřiných buňkách."
    >
      <div className="bl-stack">
        <div className={s.cellHead}>
          <CellIcon cell={cell} />
          <Segmented
            label="Typ buňky"
            value={cell}
            onChange={setCell}
            options={[
              { value: 'liver', label: 'jaterní' },
              { value: 'neuron', label: 'nervová' },
              { value: 'skin', label: 'kožní' },
            ]}
          />
          <p className={s.relText}>{CELL_TEXT[cell]} Pořadí bází je přitom ve všech třech buňkách stejné:</p>
        </div>
        <SequenceView seq={HBB_CDS.slice(0, 27)} group={3} startLabel="5′" endLabel="3′" label="Úsek DNA – stejný ve všech buňkách" />
        <ul className={s.geneList}>
          {GENES.map((g) => {
            const on = g.on.includes(cell);
            return (
              <li key={g.id} className={s.geneItem} data-on={on}>
                <svg width={92} height={34} viewBox="0 0 92 34" aria-hidden="true">
                  <rect x={4} y={16} width={84} height={8} rx={4} style={{ fill: on ? 'var(--good)' : 'var(--surface-3)' }} />
                  <path d="M 10 16 V 8 H 22" fill="none" strokeWidth={1.8} strokeLinecap="round" style={{ stroke: on ? 'var(--good)' : 'var(--ink-3)' }} />
                  <path d="M 19 5 L 23 8 L 19 11" fill="none" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" style={{ stroke: on ? 'var(--good)' : 'var(--ink-3)' }} />
                  {[34, 50, 66].map((x, i) => (
                    <motion.g key={x} initial={false} animate={{ opacity: on ? 0 : 1, y: on ? -6 : 0 }} transition={{ ...t, delay: reduced ? 0 : i * 0.05 }}>
                      <line x1={x} x2={x} y1={16} y2={8} strokeWidth={1.4} style={{ stroke: 'var(--ink-2)' }} />
                      <circle cx={x} cy={6} r={3.6} style={{ fill: 'var(--ink-2)' }} />
                    </motion.g>
                  ))}
                  <motion.path
                    d="M 30 30 q 6 -6 12 0 t 12 0 t 12 0 t 12 0"
                    fill="none"
                    strokeWidth={1.8}
                    strokeLinecap="round"
                    initial={false}
                    animate={{ opacity: on ? 1 : 0, pathLength: on ? 1 : 0 }}
                    transition={t}
                    style={{ stroke: 'var(--accent)' }}
                  />
                </svg>
                <div className={s.geneText}>
                  <span className="mono" style={{ fontWeight: 700 }}>
                    {g.id}
                  </span>
                  <span>{g.role}</span>
                </div>
                <span className={s.geneState}>{on ? 'zapnutý → RNA' : 'vypnutý'}</span>
              </li>
            );
          })}
        </ul>
      </div>
    </Figure>
  );
}
