import { useState } from 'react';
import { motion } from 'framer-motion';
import { Button, Figure, Icon, Term } from '@/components';
import { useElementSize, useReducedMotionPref } from '@/lib/hooks';
import s from './zajimavosti.module.css';

type Scenario = 'normal' | 'patDel' | 'matDel' | 'matUpd' | 'patUpd';
type GeneState = 'on' | 'off' | 'missing';

interface Copy {
  from: 'mom' | 'dad';
  deleted: boolean;
}

const SCENARIOS: { id: Scenario; label: string; copies: [Copy, Copy] }[] = [
  { id: 'normal', label: 'Bez delece', copies: [{ from: 'mom', deleted: false }, { from: 'dad', deleted: false }] },
  { id: 'patDel', label: 'Delece na otcově 15', copies: [{ from: 'mom', deleted: false }, { from: 'dad', deleted: true }] },
  { id: 'matDel', label: 'Delece na matčině 15', copies: [{ from: 'mom', deleted: true }, { from: 'dad', deleted: false }] },
  { id: 'matUpd', label: 'Obě 15 od matky', copies: [{ from: 'mom', deleted: false }, { from: 'mom', deleted: false }] },
  { id: 'patUpd', label: 'Obě 15 od otce', copies: [{ from: 'dad', deleted: false }, { from: 'dad', deleted: false }] },
];

/** SNORD116 (a sousední geny) funguje jen z otcovy kopie, UBE3A v neuronech jen z matčiny. */
function geneState(copy: Copy, gene: 'snord' | 'ube3a'): GeneState {
  if (copy.deleted) return 'missing';
  if (gene === 'snord') return copy.from === 'dad' ? 'on' : 'off';
  return copy.from === 'mom' ? 'on' : 'off';
}

const RESULT: Record<string, { title: string; text: string; tone: 'good' | 'bad' }> = {
  ok: { title: 'Bez syndromu', text: 'Od každého genu funguje právě jedna kopie – přesně tolik, kolik buňka potřebuje.', tone: 'good' },
  pws: {
    title: 'Praderův–Williho syndrom',
    text: 'Chybí funkční kopie genů, které pracují jen z otcova chromozomu. V kojeneckém věku ochablé svalstvo a slabé sání, později nezvladatelný hlad, nízký vzrůst a obvykle lehké mentální postižení.',
    tone: 'bad',
  },
  as: {
    title: 'Angelmanův syndrom',
    text: 'V neuronech chybí funkční UBE3A, který pracuje jen z matčina chromozomu. Výrazně opožděný vývoj, téměř chybějící řeč, poruchy rovnováhy, epileptické záchvaty a často veselý výraz s častým smíchem.',
    tone: 'bad',
  },
};

function GeneBox({
  x,
  y,
  w,
  label,
  state,
  reduced,
  animateIn,
  silencer,
}: {
  x: number;
  y: number;
  w: number;
  label: string;
  state: GeneState;
  reduced: boolean;
  /** po přepnutí situace se nově přidané značky umlčení animují (při prvním vykreslení ne) */
  animateIn: boolean;
  /** čím je gen umlčený: methylové značky (lízátka), nebo protisměrná RNA (vlnka) */
  silencer: 'methyl' | 'antisense';
}) {
  // obyčejný <rect>: u SVG prvků framer-motion změnu style.fill po prvním vykreslení nepromítne
  // (po přepnutí situace by krabička zůstala v původní barvě); barvu proto mění CSS přechod
  return (
    <g>
      <rect
        x={x}
        y={y}
        width={w}
        height={36}
        rx={8}
        strokeWidth={state === 'missing' ? 1.5 : 0}
        strokeDasharray={state === 'missing' ? '5 4' : undefined}
        style={{
          fill: state === 'on' ? 'var(--good-text)' : state === 'off' ? 'var(--surface-3)' : 'transparent',
          stroke: 'var(--ink-3)',
          transition: reduced ? undefined : 'fill 0.35s ease',
        }}
      />
      <text x={x + w / 2} y={y + 16} fontSize={13} textAnchor="middle" style={{ fill: state === 'on' ? 'var(--surface)' : 'var(--ink-2)', fontFamily: 'var(--font-mono)', fontWeight: 700 }}>
        {label}
      </text>
      <text x={x + w / 2} y={y + 30} fontSize={11} textAnchor="middle" style={{ fill: state === 'on' ? 'var(--surface)' : 'var(--ink-2)', fontWeight: 600 }}>
        {state === 'on' ? 'aktivní' : state === 'off' ? 'umlčený' : 'chybí'}
      </text>
      {/* značky umlčení se při přepnutí situace „usadí“ na gen (methylace), resp. vlnka RNA se vykreslí */}
      {state === 'off' && silencer === 'methyl' && (
        <motion.g aria-hidden="true" initial={reduced || !animateIn ? false : { opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>
          {[0.2, 0.5, 0.8].map((f) => (
            <g key={f}>
              <line x1={x + w * f} x2={x + w * f} y1={y} y2={y - 8} strokeWidth={1.4} style={{ stroke: 'var(--ink-3)' }} />
              <circle cx={x + w * f} cy={y - 10} r={3.4} style={{ fill: 'var(--ink-2)' }} />
            </g>
          ))}
        </motion.g>
      )}
      {state === 'off' && silencer === 'antisense' && (
        <g aria-hidden="true">
          {/* protisměrná RNA se přepisuje přes gen opačným směrem (zprava doleva) */}
          <motion.path
            d={`M ${x + w - 8} ${y - 8} q -6 -6 -12 0 t -12 0 t -12 0 t -12 0 t -12 0 t -12 0 t -12 0 t -12 0`}
            fill="none"
            strokeWidth={1.8}
            strokeLinecap="round"
            initial={reduced || !animateIn ? false : { pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 0.7, ease: 'easeOut' }}
            style={{ stroke: 'var(--accent)' }}
          />
          <motion.path
            d={`M ${x + w - 104} ${y - 8} l 6 -4 M ${x + w - 104} ${y - 8} l 6 4`}
            strokeWidth={1.8}
            strokeLinecap="round"
            initial={reduced || !animateIn ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.2, delay: reduced ? 0 : 0.6 }}
            style={{ stroke: 'var(--accent)' }}
          />
        </g>
      )}
    </g>
  );
}

export function Imprinting() {
  const reduced = useReducedMotionPref();
  const [scenario, setScenario] = useState<Scenario>('patDel');
  // první snímek je hotový v klidu, animují se až změny po kliknutí
  const [interacted, setInteracted] = useState(false);
  const sc = SCENARIOS.find((x) => x.id === scenario)!;
  const snordOn = sc.copies.filter((c) => geneState(c, 'snord') === 'on').length;
  const ube3aOn = sc.copies.filter((c) => geneState(c, 'ube3a') === 'on').length;
  const result = snordOn === 0 ? RESULT.pws : ube3aOn === 0 ? RESULT.as : RESULT.ok;

  // scénu kreslíme v pixelech podle skutečné šířky (nejvýš 540 px): na telefonu tak popisky
  // nezmenší pod 11 px a na tabletu nenarostou na dvojnásobek
  const [boxRef, box] = useElementSize<HTMLDivElement>();
  const W = Math.round(Math.min(540, Math.max(290, box.width || 430)));
  const chromY = [58, 186];
  const L = W - 30;
  const X = 14;
  const regionA = 0.24;
  const regionB = 0.36;

  return (
    <Figure
      title="Imprinting: záleží na tom, od koho chromozom je"
      legend={
        <ul className={s.miniLegend} style={{ display: 'flex', flexWrap: 'wrap', gap: '6px 18px' }}>
          <li>
            <span className={s.cellSwatch} style={{ background: 'var(--good)' }} /> gen aktivní
          </li>
          <li>
            <span className={s.cellSwatch} style={{ background: 'var(--surface-3)' }} /> umlčený (otisk rodiče)
          </li>
          <li>
            <span className={s.cellSwatch} style={{ background: 'transparent', boxShadow: 'inset 0 0 0 1.5px var(--ink-3)' }} /> chybí (delece)
          </li>
        </ul>
      }
      caption="Matčinu kopii SNORD116 a sousedních genů umlčí methylové značky (lízátka) v řídicím centru oblasti. Otcův UBE3A se v neuronech umlčí jinak: otcova kopie přes něj přepisuje protisměrnou RNA (vlnka), která jeho čtení zablokuje. Ukazujeme jen dva z mnoha genů oblasti."
    >
      <div className="bl-stack">
        <div className={s.buttonRow} role="group" aria-label="Situace">
          {SCENARIOS.map((x) => (
            <Button
              key={x.id}
              size="sm"
              pressed={x.id === scenario}
              onClick={() => {
                setInteracted(true);
                setScenario(x.id);
              }}
            >
              {x.label}
            </Button>
          ))}
        </div>
        <div className={s.twoCol}>
        <div ref={boxRef} style={{ minWidth: 0 }}>
        <svg viewBox={`0 0 ${W} 280`} width={W} height={280} style={{ display: 'block', maxWidth: '100%', height: 'auto', marginInline: 'auto' }} role="img" aria-label={`Dva chromozomy 15 a oblast 15q11–q13. Výsledek: ${result.title}`}>
          {sc.copies.map((copy, i) => {
            const y = chromY[i];
            const color = copy.from === 'mom' ? 'var(--origin-mom)' : 'var(--origin-dad)';
            const ra = X + L * regionA;
            const rb = X + L * regionB;
            return (
              <g key={i}>
                <text x={X + L} y={y - 22} fontSize={W < 360 ? 13 : 14} textAnchor="end" style={{ fill: 'var(--ink-2)', fontWeight: 650 }}>
                  chromozom 15{' '}
                  <tspan style={{ fill: copy.from === 'mom' ? 'var(--origin-mom-text)' : 'var(--origin-dad-text)', fontWeight: 750 }}>{copy.from === 'mom' ? 'od matky' : 'od otce'}</tspan>
                </text>
                {/* krátké raménko, centromera, dlouhé raménko */}
                <rect x={X} y={y - 9} width={L * 0.17} height={18} rx={9} style={{ fill: color }} />
                {!copy.deleted ? (
                  <rect x={X + L * 0.19} y={y - 11} width={L * 0.81} height={22} rx={11} style={{ fill: color }} />
                ) : (
                  <>
                    <rect x={X + L * 0.19} y={y - 11} width={ra - (X + L * 0.19)} height={22} rx={8} style={{ fill: color }} />
                    <rect x={rb} y={y - 11} width={X + L - rb} height={22} rx={11} style={{ fill: color }} />
                  </>
                )}
                {/* oblast 15q11–q13 */}
                <rect
                  x={ra}
                  y={y - 15}
                  width={rb - ra}
                  height={30}
                  rx={5}
                  fill="none"
                  strokeWidth={2}
                  strokeDasharray={copy.deleted ? '4 3' : undefined}
                  style={{ stroke: 'var(--ink)' }}
                />
                {i === 0 && (
                  <text x={(ra + rb) / 2} y={y - 22} fontSize={12} textAnchor="middle" style={{ fill: 'var(--ink)', fontWeight: 650 }}>
                    15q11–q13
                  </text>
                )}
                {/* výřez s geny */}
                <path d={`M ${ra} ${y + 15} L ${X} ${y + 28} M ${rb} ${y + 15} L ${X + L} ${y + 28}`} strokeWidth={1} strokeDasharray="2 3" style={{ stroke: 'var(--ink-3)' }} />
                <GeneBox x={X} y={y + 46} w={L * 0.6 - 6} label="SNORD116 a další" state={geneState(copy, 'snord')} reduced={reduced} animateIn={interacted} silencer="methyl" />
                <GeneBox
                  x={X + L * 0.6 + 4}
                  y={y + 46}
                  w={L * 0.4 - 4}
                  label="UBE3A"
                  state={geneState(copy, 'ube3a')}
                  reduced={reduced}
                  animateIn={interacted}
                  silencer="antisense"
                />
              </g>
            );
          })}
        </svg>
        </div>
        <div className="bl-stack" style={{ gap: 10 }}>
          <div className={s.geneTally}>
            <span>
              <b className="mono">SNORD116</b> funguje jen z otcovy kopie:{' '}
              <strong>{snordOn === 0 ? 'žádná funkční kopie' : `${snordOn} funkční kopie`}</strong>
            </span>
            <span>
              <b className="mono">UBE3A</b> v neuronech jen z matčiny: <strong>{ube3aOn === 0 ? 'žádná funkční kopie' : `${ube3aOn} funkční kopie`}</strong>
            </span>
            {(scenario === 'matUpd' || scenario === 'patUpd') && (
              <span>
                Obě kopie chromozomu od jednoho rodiče = <Term id="upd">uniparentální disomie</Term>. DNA je přitom úplná – chybí jen „otisk“
                druhého rodiče.
              </span>
            )}
          </div>
          <div className={s.verdictBox} data-tone={result.tone} aria-live="polite">
            <span className={s.verdictTitle}>
              <Icon name={result.tone === 'good' ? 'check' : 'warning'} size={18} /> {result.title}
            </span>
            <p>{result.text}</p>
          </div>
        </div>
      </div>
      </div>
    </Figure>
  );
}
