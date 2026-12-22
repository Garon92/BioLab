import { useState } from 'react';
import { motion } from 'framer-motion';
import { Figure, Legend, Segmented, StepPlayer } from '@/components';
import { nbsp } from '@/lib/format';
import { useReducedMotionPref, useStepper } from '@/lib/hooks';
import s from './therapies.module.css';

type TherapyId = 'casgevy' | 'kj' | 'lonvo';

interface Therapy {
  label: string;
  /** upravuje se v misce v laboratoři, nebo rovnou v játrech */
  inBody: boolean;
  where: string;
  tool: string;
  status: string;
  steps: readonly { title: string; text: string }[];
}

/** Stav k prosinci 2026, zdroje jsou na konci kapitoly (sources.ts). */
const THERAPIES: Readonly<Record<TherapyId, Therapy>> = {
  casgevy: {
    label: 'Casgevy',
    inBody: false,
    where: 'v laboratoři',
    tool: 'přestřihne se',
    status: 'schválená od roku 2023',
    steps: [
      { title: 'Odběr buněk', text: 'Pacientovi se srpkovitou anémií odeberou krvetvorné kmenové buňky. Z nich tělo vyrábí všechny krvinky.' },
      { title: 'Úprava v laboratoři', text: 'Cas9 v nich přestřihne zesilovač genu BCL11A, který po narození vypíná fetální hemoglobin. Mutaci v genu HBB tím neopraví.' },
      { title: 'Chemoterapie a návrat', text: 'Chemoterapie uvolní místo v kostní dřeni. Pak pacient dostane do žíly zpátky své vlastní upravené buňky.' },
      { title: 'Nové krvinky', text: 'Krvinky z upravených buněk vyrábějí fetální hemoglobin, jaký mělo tělo před narozením. Ten zastoupí ten pokažený.' },
    ],
  },
  kj: {
    label: 'lék pro KJ',
    inBody: true,
    where: 'přímo v játrech',
    tool: 'vymění se písmeno',
    status: 'dostalo ji jediné dítě',
    steps: [
      { title: 'Jedna chyba v genu', text: 'Chlapeček KJ se narodil s vážnou vadou genu CPS1. Jeho játra neuměla zpracovat dusík z bílkovin a v krvi se hromadil jedovatý amoniak.' },
      { title: 'Lék pro jedno dítě', text: 'Lékaři ve Filadelfii pro něj za půl roku připravili editor bází. Ten DNA nepřestřihne, jen v ní vymění jedno písmeno za jiné.' },
      { title: 'Infuze do žíly', text: 'Editor cestuje v drobných tukových kapénkách, které ho donesou do jater. KJ dostal v roce 2025 od února do dubna tři dávky.' },
      { title: 'Výsledek', text: 'KJ snese víc bílkovin a stačí mu méně léků. Je to ale jediný pacient a lékaři ho dál sledují.' },
    ],
  },
  lonvo: {
    label: 'lonvo-z',
    inBody: true,
    where: 'přímo v játrech',
    tool: 'přestřihne se',
    status: 'v USA čeká na schválení',
    steps: [
      { title: 'Otoky bez varování', text: 'Lidem s dědičným angioedémem náhle otéká kůže, břicho a někdy i hrdlo. Podílí se na tom bílkovina, kterou vyrábějí játra.' },
      { title: 'Gen, který se dá vypnout', text: 'Bez té bílkoviny bývají lidé zdraví. Její gen KLKB1 proto stačí vyřadit: Cas9 ho přestřihne a buňka ho slepí s chybou.' },
      { title: 'Jediná infuze', text: 'Tukové kapénky donesou do jater návod na Cas9. Stačí jedna dávka, protože změna v buňkách zůstane.' },
      { title: 'Výsledek', text: 'Léčení měli ve studii o 87 % méně záchvatů než lidé s placebem. Americký úřad má rozhodnout do 10. března 2027.' },
    ],
  },
};

const W = 360;
const H = 242;
const LENS = { x: 268, y: 156, r: 60 };
const LIVER = { x: 86, y: 103 };
const MARROW = { x: 92, y: 141 };
/** buňky zblízka: jedna uprostřed a šest kolem */
const CELLS = [[0, 0], ...[0, 60, 120, 180, 240, 300].map((a) => [Math.cos((a * Math.PI) / 180) * 34, Math.sin((a * Math.PI) / 180) * 34])];
/** krvinky z upravených buněk rozeseté po těle */
const BLOOD = [[92, 30], [78, 78], [104, 82], [92, 100], [80, 120], [106, 122], [58, 104], [127, 106], [80, 168], [105, 172], [78, 200], [107, 204]];
/** jak daleko za sebou jdou kapénky nebo buňky na cestě */
const TRAIL = [0.06, 0.24, 0.42, 0.6, 0.78, 0.96];

/** Bod na oblouku mezi tělem a miskou. */
function arc(t: number, up: number): [number, number] {
  const x0 = MARROW.x + 12;
  const x1 = LENS.x - LENS.r;
  return [x0 + (x1 - x0) * t, MARROW.y + (LENS.y - MARROW.y) * t - up * 4 * t * (1 - t)];
}

function Body() {
  return (
    <g className={s.body}>
      <circle cx={92} cy={32} r={17} />
      <rect x={68} y={56} width={48} height={90} rx={18} />
      <path d="M70 70 L55 128 M114 70 L129 128" strokeWidth={14} />
      <path d="M81 138 L79 216 M103 138 L105 216" strokeWidth={18} />
    </g>
  );
}

/** Tři léčby krok za krokem: úprava buněk v laboratoři, nebo přímo v těle. */
export function Therapies() {
  const [id, setId] = useState<TherapyId>('casgevy');
  const therapy = THERAPIES[id];
  const stepper = useStepper({ count: 4, intervalMs: 5200 });
  const step = stepper.index;
  const reduce = useReducedMotionPref();
  const { inBody } = therapy;
  const t = reduce ? { duration: 0 } : { duration: 0.7, ease: [0.4, 0, 0.2, 1] as const };
  const show = (on: boolean) => ({ initial: false, animate: { opacity: on ? 1 : 0 }, transition: reduce ? { duration: 0 } : { duration: 0.35 } }) as const;

  // které buňky zblízka jsou upravené: v misce všechny, v játrech jen část
  const edited = (k: number) => (inBody ? step === 3 && k % 3 !== 1 : step >= 1);
  const bag = { x: 206, y: 34 };
  /** kapénky: v pytlíku, na cestě hadičkou do ruky a do jater, pak zmizí v buňkách */
  const drop = (k: number): [number, number] => {
    if (step <= 1) return [bag.x - 8 + (k % 3) * 8, bag.y - 6 + Math.floor(k / 3) * 11];
    if (step === 3) return [LIVER.x, LIVER.y];
    return [[196, 60], [172, 82], [148, 102], [127, 112], [108, 96], [90, 102]][k] as [number, number];
  };
  const cell = (k: number): [number, number] => {
    if (step === 0) return arc(TRAIL[k], 34);
    if (step === 2) return arc(1 - TRAIL[k], -34);
    return step === 1 ? [LENS.x, LENS.y] : [MARROW.x, MARROW.y];
  };

  return (
    <Figure
      title="Tři léčby, dvě cesty k buňkám"
      controlsPosition="top"
      controls={
        <Segmented
          label="Která léčba"
          options={(Object.keys(THERAPIES) as TherapyId[]).map((k) => ({ value: k, label: THERAPIES[k].label }))}
          value={id}
          onChange={(next) => {
            setId(next);
            stepper.reset();
          }}
        />
      }
      legend={
        <Legend
          items={[
            { label: 'upravená buňka', color: 'var(--accent)', shape: 'circle' },
            { label: 'neupravená buňka', color: 'var(--surface-3)', shape: 'circle', outline: 'var(--line-strong)' },
          ]}
        />
      }
      caption="Kreslíme zjednodušeně. V játrech se úprava povede jen v části buněk, často to ale stačí. Stav k prosinci 2026."
    >
      <div className={s.layout}>
        <svg className={s.svg} viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${therapy.label}, krok ${step + 1}: ${therapy.steps[step].title}`}>
          <Body />
          {/* kde v těle se léčí */}
          <motion.g {...show(inBody)}>
            <path d="M68 104 q1 -15 24 -14 q22 1 23 7 q-4 13 -21 14 q-23 4 -26 -7 Z" className={s.organ} data-on={step === 3 || undefined} />
          </motion.g>
          <motion.g {...show(!inBody)}>
            <path d="M75 140 q17 -11 34 0 q3 14 -8 13 q-9 -5 -18 0 q-11 1 -8 -13 Z" className={s.organ} data-on={step === 3 || undefined} />
            <path d="M73 149 L52 168" className={s.leader} />
            <text x={4} y={184} fontSize={13.5} className={s.label}>
              kostní
              <tspan x={4} dy={17}>
                dřeň
              </tspan>
            </text>
          </motion.g>
          <motion.g {...show(!inBody && step === 3)}>
            {BLOOD.map(([x, y]) => (
              <circle key={`${x}-${y}`} cx={x} cy={y} r={4} className={s.cell} data-on />
            ))}
          </motion.g>

          {/* buňky zblízka: miska v laboratoři, nebo výřez z jater */}
          <motion.path {...show(inBody)} d={`M${LIVER.x + 26} ${LIVER.y - 4} L${LENS.x - 40} ${LENS.y - 45} M${LIVER.x + 14} ${LIVER.y + 9} L${LENS.x - 52} ${LENS.y + 30}`} className={s.leader} />
          <circle cx={LENS.x} cy={LENS.y} r={LENS.r} className={s.lens} data-dish={!inBody || undefined} />
          <motion.g {...show(inBody || step === 1)}>
            {CELLS.map(([x, y], k) => (
              <g key={k} transform={`translate(${LENS.x + x} ${LENS.y + y})`}>
                <circle r={14.5} className={s.cell} data-on={edited(k) || undefined} style={{ transitionDelay: reduce ? undefined : `${k * 70}ms` }} />
                <circle r={5} className={s.nucleus} data-on={edited(k) || undefined} />
              </g>
            ))}
          </motion.g>
          <text x={LENS.x} y={LENS.y + LENS.r + 21} textAnchor="middle" fontSize={13.5} className={s.label}>
            {inBody ? 'játra zblízka' : 'miska v laboratoři'}
          </text>
          {/* pytlík s infuzí a kapénky */}
          <motion.g {...show(inBody && step >= 1)}>
            <path d={`M${bag.x} 58 q0 22 -28 24 q-32 4 -51 30`} className={s.tube} />
            <rect x={bag.x - 18} y={8} width={36} height={48} rx={8} className={s.bag} />
            <text x={bag.x + 26} y={26} fontSize={13.5} className={s.label}>
              infuze
            </text>
            <text x={bag.x + 26} y={43} fontSize={12.5} className={s.note}>
              s kapénkami
            </text>
          </motion.g>
          {TRAIL.map((_, k) => {
            const [x, y] = drop(k);
            return (
              <motion.g key={`kapenka-${k}`} initial={false} animate={{ x, y, opacity: inBody && step >= 1 && step < 3 ? 1 : 0 }} transition={t}>
                <circle r={4.6} className={s.drop} />
                <circle r={1.7} className={s.cargo} />
              </motion.g>
            );
          })}

          {/* krvetvorné buňky na cestě do misky a zpátky */}
          <motion.g {...show(!inBody && (step === 0 || step === 2))}>
            <path d={`M${arc(0, 0)[0]} ${MARROW.y} Q${(MARROW.x + 12 + LENS.x - LENS.r) / 2} ${(MARROW.y + LENS.y) / 2 + (step === 2 ? 68 : -68)} ${LENS.x - LENS.r} ${LENS.y}`} className={s.leader} />
          </motion.g>
          {TRAIL.map((_, k) => {
            const [x, y] = cell(k);
            return (
              <motion.g key={`bunka-${k}`} initial={false} animate={{ x, y, opacity: !inBody && (step === 0 || step === 2) ? 1 : 0 }} transition={t}>
                <circle r={6} className={s.cell} data-on={step >= 1 || undefined} />
              </motion.g>
            );
          })}
        </svg>
        <div className={s.side}>
          <StepPlayer stepper={stepper} steps={therapy.steps.map((x) => ({ title: nbsp(x.title), text: nbsp(x.text) }))} showSpeed={false} />
          <dl className={s.facts}>
            <div>
              <dt>Kde se upravuje</dt>
              <dd>{therapy.where}</dd>
            </div>
            <div>
              <dt>Co se stane s DNA</dt>
              <dd>{therapy.tool}</dd>
            </div>
            <div>
              <dt>Stav</dt>
              <dd>{therapy.status}</dd>
            </div>
          </dl>
        </div>
      </div>
    </Figure>
  );
}
