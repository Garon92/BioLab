import { useEffect, useMemo, useRef, useState } from 'react';
import { Button, Figure, Switch } from '@/components';
import { formatInt, formatPercent } from '@/lib/format';
import { useReducedMotionPref } from '@/lib/hooks';
import { createRng, randomSeed } from '@/lib/random';
import { simulateEye, tumorCount } from './model';
import s from './rakovina.module.css';

/** 60 kroků = prvních 5 let života po měsících */
const STEPS = 60;
const MU = 1.6e-4;
const GRID = 20;
const CELL = 10;

/** pozice buněk sítnice: mřížka 20 × 20 oříznutá do kruhu */
const POSITIONS = (() => {
  const out: { x: number; y: number }[] = [];
  const c = (GRID - 1) / 2;
  for (let r = 0; r < GRID; r++)
    for (let k = 0; k < GRID; k++) if ((r - c) ** 2 + (k - c) ** 2 <= (GRID / 2) ** 2) out.push({ x: k * CELL + CELL / 2, y: r * CELL + CELL / 2 });
  return out;
})();
const CELLS = POSITIONS.length;

/** Kolik dětí by v modelu mělo nádor (spočítáno přesně, ne simulací). */
function modelRisk(inherited: boolean) {
  const p = 1 - (1 - MU) ** STEPS;
  const cell = inherited ? p : p * p;
  const eye = 1 - (1 - cell) ** CELLS;
  return { child: 1 - (1 - eye) ** 2, both: eye * eye };
}

function ageText(step: number): string {
  const y = Math.floor(step / 12);
  const m = step % 12;
  if (y === 0) return `${m} měs.`;
  return m ? `${y} r. ${m} měs.` : `${y} ${y === 1 ? 'rok' : y < 5 ? 'roky' : 'let'}`;
}

function Eye({ hits, tumorAt, label }: { hits: Uint8Array; tumorAt: Int16Array; label: string }) {
  const n = hits.reduce((a, h) => a + (h >= 2 ? 1 : 0), 0);
  return (
    <figure className={s.eye}>
      <svg viewBox={`-6 -6 ${GRID * CELL + 12} ${GRID * CELL + 12}`} width="100%" role="img" aria-label={`${label}: ${n} ${n === 1 ? 'nádor' : n >= 2 && n <= 4 ? 'nádory' : 'nádorů'}`}>
        <circle cx={(GRID * CELL) / 2} cy={(GRID * CELL) / 2} r={(GRID * CELL) / 2 + 4} className={s.eyeBall} />
        {POSITIONS.map((p, i) => (
          <circle key={i} cx={p.x} cy={p.y} r={hits[i] >= 2 ? CELL * 0.62 : CELL * 0.36} className={hits[i] >= 2 ? s.cellTumor : hits[i] === 1 ? s.cellHit : s.cell} data-new={tumorAt[i] >= 0 || undefined} />
        ))}
      </svg>
      <figcaption className={s.eyeLabel}>
        {label}: <strong>{n}</strong> {n === 1 ? 'nádor' : n >= 2 && n <= 4 ? 'nádory' : 'nádorů'}
      </figcaption>
    </figure>
  );
}

/** Retinoblastom: nádor vznikne v buňce sítnice, která přijde o obě kopie genu RB1. */
export function TwoHit() {
  const [inherited, setInherited] = useState(true);
  const [seed, setSeed] = useState(5);
  const [step, setStep] = useState(STEPS);
  const reduce = useReducedMotionPref();
  const raf = useRef(0);

  const eyes = useMemo(() => {
    const rng = createRng(seed * 2 + (inherited ? 1 : 0));
    return [0, 1].map(() => simulateEye(rng, { cells: CELLS, steps: STEPS, mu: MU, inherited }));
  }, [seed, inherited]);

  const play = () => {
    cancelAnimationFrame(raf.current);
    if (reduce) {
      setStep(STEPS);
      return;
    }
    const start = performance.now();
    const tick = (now: number) => {
      const k = Math.min(STEPS, Math.floor(((now - start) / 3600) * STEPS));
      setStep(k);
      if (k < STEPS) raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
  };
  useEffect(() => () => cancelAnimationFrame(raf.current), []);

  const tumors = eyes.map((e) => tumorCount(e));
  const firstTumor = Math.min(...eyes.flatMap((e) => Array.from(e.tumorAt).filter((t) => t >= 0)), Infinity);
  const risk = modelRisk(inherited);
  const done = step >= STEPS;

  return (
    <Figure
      title="Dva zásahy do genu RB1"
      controlsPosition="top"
      actions={
        <>
          <Button size="sm" variant="primary" icon="play" onClick={play}>
            Spustit dětství
          </Button>
          <Button
            size="sm"
            icon="shuffle"
            onClick={() => {
              setSeed(randomSeed());
              setStep(STEPS);
            }}
          >
            Jiné dítě
          </Button>
        </>
      }
      controls={
        <Switch
          id="rb-inherited"
          label="Dítě zdědilo od rodiče jednu poškozenou kopii RB1"
          checked={inherited}
          onChange={(v) => {
            setInherited(v);
            setStep(STEPS);
          }}
        />
      }
      legend={
        <ul className={s.legend} aria-label="Legenda">
          <li>
            <span className={s.swatchCell} /> obě kopie RB1 fungují
          </li>
          <li>
            <span className={s.swatchHit} /> jedna kopie poškozená – buňka je pořád v pořádku
          </li>
          <li>
            <span className={s.swatchTumor} /> obě kopie pryč – z buňky roste nádor
          </li>
        </ul>
      }
      caption="Model je hodně zmenšený: skutečná sítnice má miliony buněk a zásahy jsou mnohem vzácnější. Nedědičná forma je v modelu proto častější než ve skutečnosti – jinak bys na nádor čekal tisíce kliknutí."
    >
      <div className={s.eyes}>
        <Eye hits={eyes[0].hitsByStep[step]} tumorAt={eyes[0].tumorAt} label="Pravé oko" />
        <Eye hits={eyes[1].hitsByStep[step]} tumorAt={eyes[1].tumorAt} label="Levé oko" />
      </div>
      <p className={s.readout} aria-live="polite">
        <strong>Věk: {ageText(step)}.</strong>{' '}
        {done &&
          (tumors[0] + tumors[1] === 0
            ? 'Do pěti let nevznikl žádný nádor.'
            : `První nádor vznikl ve věku ${ageText(firstTumor)}${tumors[0] > 0 && tumors[1] > 0 ? ', nádory jsou v obou očích' : ''}.`)}{' '}
        {done &&
          (inherited
            ? `V modelu má nádor skoro každé dítě se zděděnou kopií, v obou očích ${formatPercent(risk.both)}. Ve skutečnosti onemocní asi 9 z 10 takových dětí, většinou v obou očích.`
            : `V modelu má nádor ${formatPercent(risk.child, 1)} dětí bez zděděné kopie. Ve skutečnosti je retinoblastom mnohem vzácnější – asi 1 z 15 000–20 000 dětí – a nedědičná forma bývá jen v jednom oku.`)}
      </p>
      <p className={s.note}>Buněk v každém oku: {formatInt(CELLS)}.</p>
    </Figure>
  );
}
