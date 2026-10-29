import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Figure, Segmented } from '@/components';
import { FACTS } from '@/content/facts';
import { formatInt, formatNumber, formatPercent } from '@/lib/format';
import { useElementSize, useReducedMotionPref } from '@/lib/hooks';
import { createRng } from '@/lib/random';
import { formatLength, stuffing } from './scale';
import s from './calc.module.css';

type OptionId = 'vlas' | 'spageta' | 'lano';

interface Option {
  id: OptionId;
  label: string;
  thicknessM: number;
  thickText: string;
  /** 2. pád množného čísla: „70 km vlasu“ */
  of: string;
  ball: string;
  ref: { m: number; label: string; compare: string };
}

const OPTIONS: readonly Option[] = [
  {
    id: 'vlas',
    label: 'Lidský vlas',
    thicknessM: FACTS.hairThicknessUm.value * 1e-6,
    thickText: '0,07\u00a0mm',
    of: 'vlasu',
    ball: 'asi jako bowlingová koule',
    ref: { m: 42195, label: 'maraton (42,2\u00a0km)', compare: 'asi 1,7\u00a0maratonu' },
  },
  {
    id: 'spageta',
    label: 'Špageta',
    thicknessM: 2e-3,
    thickText: '2\u00a0mm',
    of: 'špaget',
    ball: 'jako tři a půl člověka na sobě',
    ref: { m: 493e3, label: 'Česko od západu na východ (asi 493\u00a0km)', compare: 'asi čtyřikrát napříč Českem' },
  },
  {
    id: 'lano',
    label: 'Lano',
    thicknessM: 2e-2,
    thickText: '2\u00a0cm',
    of: 'lana',
    ball: 'skoro jako Petřínská rozhledna (63,5\u00a0m)',
    ref: { m: 40075e3, label: 'obvod Země (40\u00a0075\u00a0km)', compare: 'polovina cesty kolem Země' },
  },
];

const DNA_D = FACTS.helixDiameterNm.value * 1e-9;
const DNA_L = FACTS.dnaPerCellMeters.value;
const NUC_D = FACTS.nucleusDiameterUm.value * 1e-6;
const PERSON_M = 1.7;

/** spleť vlákna v kouli o poloměru 100 (kreslí se zmenšená podle velikosti koule) */
function scribble(seed: number, steps: number): string {
  const rng = createRng(seed);
  let x = (rng.next() - 0.5) * 60;
  let y = (rng.next() - 0.5) * 60;
  let a = rng.next() * Math.PI * 2;
  const pts: string[] = [`M ${x.toFixed(1)} ${y.toFixed(1)}`];
  for (let i = 0; i < steps; i++) {
    a += (rng.next() - 0.5) * 1.6;
    let nx = x + Math.cos(a) * 9;
    let ny = y + Math.sin(a) * 9;
    const r = Math.hypot(nx, ny);
    if (r > 92) {
      a += Math.PI * (0.6 + rng.next() * 0.5);
      nx = (nx / r) * 92;
      ny = (ny / r) * 92;
    }
    x = nx;
    y = ny;
    pts.push(`L ${x.toFixed(1)} ${y.toFixed(1)}`);
  }
  return pts.join(' ');
}

const SCRIBBLE_A = scribble(3, 420);
const SCRIBBLE_B = scribble(8, 420);

const GROUND = 270;
const SCENE_H = 228;
const BALL_X = 170;
const PERSON_X = 372;

export function NucleusCalculator() {
  const reduced = useReducedMotionPref();
  const [sceneRef, scene] = useElementSize<HTMLDivElement>();
  // popisky ve scéně drží čitelnou velikost i na úzkém displeji (viewBox je 520 jednotek široký)
  const fk = scene.width > 0 ? Math.min(1.9, Math.max(1, 500 / scene.width)) : 1;
  const [id, setId] = useState<OptionId>('spageta');
  const opt = OPTIONS.find((o) => o.id === id)!;
  const r = useMemo(() => stuffing(opt.thicknessM, DNA_D, DNA_L, NUC_D), [opt]);

  const upm = SCENE_H / Math.max(r.nucleusM, PERSON_M);
  const ballR = (r.nucleusM * upm) / 2;
  const personH = PERSON_M * upm;
  const tr = reduced ? { duration: 0 } : { duration: 0.8, ease: [0.3, 0.7, 0.2, 1] as const };
  const tiny = personH < 24;

  const refShare = opt.ref.m / r.lengthM;
  const dnaW = refShare > 1 ? 1 / refShare : 1;
  const refW = refShare > 1 ? 1 : refShare;

  return (
    <Figure
      title="Kolik DNA se vejde do jádra"
      caption={
        <>
          Počítáme s průměrem DNA {formatLength(DNA_D)}, {formatLength(DNA_L)} DNA v buňce a jádrem o průměru{' '}
          {formatLength(NUC_D)}. Vše zvětšíme stejným poměrem, takže tvary i poměry zůstanou zachované. Spleť vlákna v kouli
          je jen naznačená – skutečné vlákno by bylo {formatInt(NUC_D / DNA_D)}× tenčí, než je průměr koule.
        </>
      }
    >
      <div className={s.calc}>
        <div className={s.sceneCol}>
          <Segmented
            label="Kdyby byla DNA tlustá jako…"
            value={id}
            onChange={setId}
            options={OPTIONS.map((o) => ({ value: o.id, label: `${o.label} · ${o.thickText}` }))}
          />
          <div ref={sceneRef} className={s.scene}>
            <svg viewBox="0 0 520 300" width="100%" role="img" aria-label={`Zvětšené jádro o průměru ${formatLength(r.nucleusM)} vedle člověka vysokého 1,7 m`}>
              <line x1={20} y1={GROUND} x2={500} y2={GROUND} strokeWidth={1.5} style={{ stroke: 'var(--line-strong)' }} />
              {/* koule = zvětšené jádro */}
              <motion.g
                initial={false}
                animate={{ x: BALL_X, y: GROUND - ballR, scale: ballR / 100 }}
                transition={tr}
                style={{ originX: 0.5, originY: 0.5 }}
              >
                <circle r={100} className={s.ball} vectorEffect="non-scaling-stroke" />
                <path d={SCRIBBLE_A} fill="none" className={s.threadA} vectorEffect="non-scaling-stroke" />
                <path d={SCRIBBLE_B} fill="none" className={s.threadB} vectorEffect="non-scaling-stroke" />
              </motion.g>
              {/* člověk pro měřítko */}
              <motion.g
                initial={false}
                animate={{ x: PERSON_X, y: GROUND, scale: personH / 170 }}
                transition={tr}
                style={{ originX: 0.5, originY: 1 }}
              >
                <circle cx={0} cy={-158} r={12} className={s.person} />
                <path d="M -17 -138 Q 0 -143 17 -138 Q 24 -134 23 -124 L 18 -88 L 19 -72 Q 0 -66 -19 -72 L -18 -88 L -23 -124 Q -24 -134 -17 -138 Z" className={s.person} />
                <path d="M -21 -128 L -30 -72 M 21 -128 L 30 -72 M -9 -74 L -11 -4 M 9 -74 L 11 -4" strokeWidth={12} strokeLinecap="round" className={s.personLimb} />
              </motion.g>
              <motion.text
                initial={false}
                animate={{ x: BALL_X, y: Math.min(GROUND - 2 * ballR - 10 * fk, GROUND - 40) }}
                transition={tr}
                textAnchor="middle"
                fontSize={14 * fk}
                fontWeight={700}
                className={s.sceneLabel}
              >
                jádro: průměr {formatLength(r.nucleusM)}
              </motion.text>
              <motion.text
                initial={false}
                animate={{ x: PERSON_X, y: tiny ? GROUND - 46 : GROUND - personH - 10 * fk }}
                transition={tr}
                textAnchor="middle"
                fontSize={13 * fk}
                className={s.sceneLabelSoft}
              >
                člověk 1,7 m
              </motion.text>
              {tiny && <line x1={PERSON_X} y1={GROUND - 40} x2={PERSON_X} y2={GROUND - personH - 4} strokeWidth={1.2} style={{ stroke: 'var(--ink-3)' }} />}
            </svg>
          </div>
        </div>

        <div className={s.side}>
          <p className={s.result}>
            <strong>
              {formatLength(r.lengthM, 0)} {opt.of}
            </strong>{' '}
            nacpaných do koule o&nbsp;průměru <strong>{formatLength(r.nucleusM)}</strong>.
          </p>
          <p className={s.resultNote}>
            Koule by byla {opt.ball}. Takovou spleť nese každá tvoje buňka s jádrem.
          </p>

          <table className={s.formula}>
            <tbody>
              <tr>
                <th scope="row">zvětšení</th>
                <td>
                  {opt.thickText} ÷ {formatLength(DNA_D)}
                </td>
                <td className={s.eq}>= {formatInt(r.factor)}×</td>
              </tr>
              <tr>
                <th scope="row">délka DNA</th>
                <td>
                  {formatNumber(DNA_L)} m × {formatInt(r.factor)}
                </td>
                <td className={s.eq}>= {formatLength(r.lengthM, 0)}</td>
              </tr>
              <tr>
                <th scope="row">průměr jádra</th>
                <td>
                  {formatLength(NUC_D)} × {formatInt(r.factor)}
                </td>
                <td className={s.eq}>= {formatLength(r.nucleusM)}</td>
              </tr>
            </tbody>
          </table>

          <div className={s.bars} aria-label="Porovnání délky">
            <div className={s.barRow}>
              <span className={s.barLabel}>
                DNA jedné buňky ({opt.label.toLowerCase()}): {formatLength(r.lengthM, 0)}
              </span>
              <span className={s.barTrack}>
                <span className={s.barDna} style={{ width: `${(dnaW * 100).toFixed(1)}%` }} />
              </span>
            </div>
            <div className={s.barRow}>
              <span className={s.barLabel}>{opt.ref.label}</span>
              <span className={s.barTrack}>
                <span className={s.barRef} style={{ width: `${(refW * 100).toFixed(1)}%` }} />
              </span>
            </div>
            <p className={s.barNote}>To je {opt.ref.compare}.</p>
          </div>

          <p className={s.share}>
            A přitom samotná DNA zabere jen asi <strong>{formatPercent(r.volumeShare)}</strong> objemu jádra. Potíž není v
            místě, ale v tom, aby se vlákno nezamotalo a buňka v něm našla, co zrovna potřebuje.
          </p>
        </div>
      </div>
    </Figure>
  );
}
