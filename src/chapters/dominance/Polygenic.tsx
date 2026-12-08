import { motion } from 'framer-motion';
import { useMemo, useState } from 'react';
import { Figure, Slider, Stat, Switch } from '@/components';
import { useElementSize, useReducedMotionPref } from '@/lib/hooks';
import { countLabel, formatInt, formatPercent, plural } from '@/lib/format';
import { HI, LO, heightDistribution } from './polygenicModel';
import s from './dominance.module.css';

const POLY_TEXTS = [
  'Kdyby výšku určoval jediný gen, byli by lidé jen ve třech výškách: malí, střední a vysocí. Tak to ale nevypadá.',
  'S každým dalším genem přibývají mezistupně. Posuň jezdec ještě dál.',
  'Se spoustou genů vznikne plynulá „zvonová“ křivka – většina lidí je kolem průměru, extrémy jsou vzácné. Takhle opravdu vypadá rozdělení výšky dospělých – zvlášť u mužů a zvlášť u žen.',
];

export function Polygenic() {
  const reduced = useReducedMotionPref();
  const [genes, setGenes] = useState(1);
  const [env, setEnv] = useState(false);
  const bars = useMemo(() => heightDistribution(genes, env), [genes, env]);
  const [ref, size] = useElementSize<HTMLDivElement>();
  const w = Math.max(280, size.width || 600);
  const h = 230;
  const m = { l: 22, r: 22, t: 22, b: 34 };
  const x = (cm: number) => m.l + ((cm - LO) / (HI - LO)) * (w - m.l - m.r);
  const pMax = Math.max(...bars.map((b) => b.p));
  const y = (p: number) => h - m.b - (p / pMax) * (h - m.t - m.b);
  const combos = genes * 2 + 1;
  const textIdx = genes === 1 && !env ? 0 : genes < 5 ? 1 : 2;

  return (
    <Figure
      title="Kolik genů ovlivňuje výšku?"
      controls={
        <>
          <Slider id="poly-genes" label="Počet genů" min={1} max={30} value={genes} onChange={setGenes} format={(v) => countLabel(v, 'gen', 'geny', 'genů')} />
          <Switch id="poly-env" label="Přidat vliv prostředí (výživa, nemoci v dětství…)" checked={env} onChange={setEnv} />
        </>
      }
      caption="Zjednodušený model: každý gen má dvě alely a každá „zvyšující“ alela přidá stejný kousek výšky; celkový rozptyl výšek v populaci necháváme stejný. Skutečnou výšku ovlivňují tisíce variant DNA a k tomu prostředí."
    >
      <div className={s.poly}>
        <div className={s.polyStats}>
          <Stat value={env ? 'plynulá' : formatInt(combos)} label={env ? 'škála výšek' : plural(combos, 'možná výška', 'možné výšky', 'možných výšek')} hint={env ? 'prostředí rozmaže jednotlivé stupně' : `${countLabel(genes, 'gen', 'geny', 'genů')} × 2 alely`} />
          {/* všechny tři texty v jedné buňce: výška podle nejdelšího, jezdec a přepínač pod obrázkem neuskakují */}
          <div className={s.polyTextBox}>
            {POLY_TEXTS.map((text, i) => (
              <p key={i} className={s.polyText} data-off={i !== textIdx || undefined} aria-hidden={i !== textIdx || undefined}>
                {text}
              </p>
            ))}
          </div>
        </div>
        <div ref={ref} className={s.polyChart}>
          <svg width="100%" height={h} viewBox={`0 0 ${w} ${h}`} role="img" aria-label={`Rozdělení výšky v modelu s ${countLabel(genes, 'genem', 'geny', 'geny')}${env ? ' a vlivem prostředí' : ''}`}>
            <line x1={m.l} x2={w - m.r} y1={h - m.b} y2={h - m.b} style={{ stroke: 'var(--axis)' }} />
            {[150, 160, 170, 180, 190, 200].map((cm) => (
              <g key={cm}>
                <line x1={x(cm)} x2={x(cm)} y1={h - m.b} y2={h - m.b + 5} style={{ stroke: 'var(--axis)' }} />
                <text x={x(cm)} y={h - m.b + 19} fontSize={11} textAnchor="middle" style={{ fill: 'var(--ink-2)' }} className="tabular">
                  {cm} cm
                </text>
              </g>
            ))}
            {bars.map((b, i) => {
              const bx = x(b.x0);
              const bw = Math.max(1.5, x(b.x1) - x(b.x0));
              const top = y(b.p);
              return (
                <motion.rect
                  key={`${genes}-${env}-${i}`}
                  x={bx}
                  width={bw}
                  rx={Math.min(3, bw / 2)}
                  initial={reduced ? false : { y: h - m.b, height: 0 }}
                  animate={{ y: top, height: Math.max(0, h - m.b - top) }}
                  transition={{ duration: reduced ? 0 : 0.45, delay: reduced ? 0 : Math.min(0.3, i * 0.004) }}
                  style={{ fill: 'var(--accent)' }}
                />
              );
            })}
            {!env &&
              bars.length <= 7 &&
              bars.map((b, i) => (
                <text key={`v${i}`} x={x((b.x0 + b.x1) / 2)} y={y(b.p) - 6} fontSize={11} textAnchor="middle" style={{ fill: 'var(--ink-2)' }} className="tabular">
                  {formatPercent(b.p)}
                </text>
              ))}
            <text x={m.l} y={12} fontSize={11} style={{ fill: 'var(--ink-3)' }}>
              podíl lidí
            </text>
          </svg>
        </div>
      </div>
    </Figure>
  );
}
