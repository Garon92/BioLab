import { motion } from 'framer-motion';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Figure, Legend, Switch, Term } from '@/components';
import { useElementSize, useReducedMotionPref, useStepper } from '@/lib/hooks';
import { BASES, baseColor, baseInk, complement, dnaToRna, type AnyBase } from '@/lib/genetics/dna';
import { HBB_CDS } from '@/lib/genetics/genes';
import { clamp } from '@/lib/format';
import { ScrubPlayer } from './ScrubPlayer';
import s from './bilkoviny.module.css';

const PITCH = 30;
const CHIP_W = 24;
const CHIP_H = 26;
const X0 = 44;
const CODING_Y = 62;
const TEMPLATE_Y = 112;
const HYBRID_Y = 154;
const MRNA_Y = 226;

const x = (i: number) => X0 + i * PITCH;

function Chip({ letter, cx, cy, ring = false }: { letter: string; cx: number; cy: number; ring?: boolean }) {
  return (
    <g>
      <rect
        x={cx - CHIP_W / 2}
        y={cy - CHIP_H / 2}
        width={CHIP_W}
        height={CHIP_H}
        rx={5}
        style={{ fill: baseColor(letter) }}
        className={ring ? s.chipRing : undefined}
      />
      <text x={cx} y={cy + 5} textAnchor="middle" className={s.chipText} style={{ fill: baseInk(letter) }}>
        {letter}
      </text>
    </g>
  );
}

const nameOf = (b: string) => BASES[b as AnyBase]?.nameCs ?? b;

export function Transcription() {
  const reduce = useReducedMotionPref();
  const [wrapRef, size] = useElementSize<HTMLDivElement>();
  const width = size.width || 900;
  const narrow = width < 560;
  const n = clamp(Math.floor((width - (narrow ? 50 : 210)) / PITCH), 8, 24);
  const [compare, setCompare] = useState(false);
  /** kolik posledních bází mRNA drží v bublině spárovaných s matricí */
  const HYBRID = narrow ? 4 : 7;
  // čipy, které existují už při prvním vykreslení, se neanimují (scéna je hotová hned)
  const mounted = useRef(false);
  useEffect(() => {
    mounted.current = true;
  }, []);

  const coding = HBB_CDS.slice(0, n);
  const template = complement(coding);
  const rna = dnaToRna(coding);

  const stepper = useStepper({ count: n + 2, intervalMs: 1100, initial: 12 });
  // po prvním změření šířky nastav rozpracovaný stav (kus mRNA už hotový)
  const didInit = useRef(false);
  const { goTo } = stepper;
  useEffect(() => {
    if (size.width > 0 && !didInit.current) {
      didInit.current = true;
      goTo(Math.min(12, n - 2));
    }
  }, [size.width, n, goTo]);
  const k = stepper.index;
  const done = k === n + 1;
  /** počet už přepsaných bází */
  const p = Math.min(k, n);

  const vbW = x(n - 1) + (narrow ? 34 : 176);
  const vbH = 250;

  const isOpen = (i: number) => !done && i >= p - HYBRID && i <= p;
  const polX = done ? x(n + 4) : x(Math.max(p - HYBRID / 2, -1.2));
  // popisek enzymu zůstane celý vidět, i když je polymeráza napůl za okrajem scény
  const polLabelX = clamp(polX, 62, vbW - 62);

  const t = reduce ? { duration: 0 } : { duration: 0.42, ease: [0.3, 0.7, 0.3, 1] as const };

  const narration = useMemo(() => {
    if (k === 0) {
      return {
        title: 'RNA polymeráza dojela ke startovnímu ATG',
        text: 'Enzym rozplete kousek dvoušroubovice. Jako předlohu použije jen jedno vlákno – matricové (prostřední řada). Horní, kódující vlákno se nepřepisuje.',
      };
    }
    if (done) {
      return {
        title: 'Hotovo: mRNA se uvolní',
        text: 'Za polymerázou se DNA zase zavře a gen zůstane nedotčený. Nová mRNA je kopií kódujícího vlákna, jen místo T má U. Ve skutečnosti takhle polymeráza projde celým genem, i s introny.',
      };
    }
    const i = k - 1;
    const tb = template[i];
    const rb = rna[i];
    const cb = coding[i];
    return {
      title: `Báze ${k}: proti ${tb} přijde ${rb}`,
      text:
        `Na matricovém vlákně je ${tb} (${nameOf(tb)}), polymeráza k němu přiloží ${rb} (${nameOf(rb)}). ` +
        (rb === 'U' ? 'RNA nemá thymin – kde má kódující vlákno T, má mRNA U.' : `Stejné písmeno, ${cb}, je na kódujícím vlákně.`),
    };
  }, [k, done, template, rna, coding]);

  const rnaY = (i: number) => (!done && i >= p - HYBRID ? HYBRID_Y : MRNA_Y);

  return (
    <Figure
      title="Přepis: RNA polymeráza čte matricové vlákno"
      actions={<Switch id="tx-compare" label="Porovnat mRNA s kódujícím vláknem" checked={compare} onChange={setCompare} />}
      legend={
        narrow ? (
          <Legend
            items={[
              { label: 'nahoře kódující vlákno DNA', color: 'var(--line-strong)' },
              { label: 'uprostřed matricové vlákno DNA', color: 'var(--line-strong)' },
              { label: 'dole nová mRNA', color: 'var(--base-u)' },
            ]}
          />
        ) : undefined
      }
      caption={
        <>
          Prvních {n} bází genu HBB od startovního ATG. Ve skutečnosti přepis začíná o 50 bází dřív: polymeráza nasedá na řídicí úsek před genem
          (<Term id="promotor">promotor</Term>) a přepíše i začátek mRNA, který se nepřekládá.
        </>
      }
    >
      <div className="bl-stack">
        <div ref={wrapRef} className={s.wideScene}>
          <svg viewBox={`0 0 ${vbW} ${vbH}`} width="100%" className={s.clipSvg} role="img" aria-label={`Přepis genu HBB do mRNA, přepsáno ${p} z ${n} bází.`}>
            {/* RNA polymeráza */}
            <motion.g initial={false} animate={{ x: polX, opacity: done ? 0 : 1 }} transition={t}>
              <ellipse cx={0} cy={106} rx={PITCH * (HYBRID / 2 + 1.4)} ry={76} className={s.enzymeBig} />
              <path d="M -26 16 L 26 16" className={s.dirArrow} markerEnd="url(#tx-arrow)" />
            </motion.g>
            <motion.text
              y={202}
              textAnchor="middle"
              className={s.enzymeLabel}
              initial={false}
              animate={{ x: polLabelX, opacity: done ? 0 : 1 }}
              transition={t}
            >
              RNA polymeráza
            </motion.text>
            <defs>
              <marker id="tx-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
                <path d="M 0 0 L 10 5 L 0 10 z" className={s.arrowHeadAccent} />
              </marker>
            </defs>

            {/* vodíkové můstky v zavřené DNA */}
            {Array.from({ length: n }, (_, i) => (
              <motion.line
                key={`hb${i}`}
                x1={x(i)}
                x2={x(i)}
                y1={CODING_Y + CHIP_H / 2}
                y2={TEMPLATE_Y - CHIP_H / 2}
                className={s.hbond}
                initial={false}
                animate={{ opacity: isOpen(i) ? 0 : 1 }}
                transition={t}
              />
            ))}

            {/* srovnání: svislé vodítko z kódujícího vlákna k mRNA */}
            {compare &&
              Array.from({ length: p }, (_, i) =>
                rnaY(i) === MRNA_Y ? (
                  <line key={`cmp${i}`} x1={x(i)} x2={x(i)} y1={CODING_Y + CHIP_H / 2 + 2} y2={MRNA_Y - CHIP_H / 2 - 2} className={s.compareLine} />
                ) : null,
              )}

            {/* kódující vlákno */}
            {Array.from({ length: n }, (_, i) => (
              <motion.g key={`c${i}`} initial={false} animate={{ y: isOpen(i) ? -14 : 0 }} transition={t}>
                <Chip letter={coding[i]} cx={x(i)} cy={CODING_Y} ring={compare && coding[i] === 'T' && i < p} />
              </motion.g>
            ))}
            {/* matricové vlákno */}
            {Array.from({ length: n }, (_, i) => (
              <motion.g key={`t${i}`} initial={false} animate={{ y: isOpen(i) ? 9 : 0 }} transition={t}>
                <Chip letter={template[i]} cx={x(i)} cy={TEMPLATE_Y} />
              </motion.g>
            ))}

            {/* párování nové RNA s matricí uvnitř bubliny */}
            {Array.from({ length: p }, (_, i) =>
              rnaY(i) === HYBRID_Y ? (
                <line
                  key={`pair${i}`}
                  x1={x(i)}
                  x2={x(i)}
                  y1={TEMPLATE_Y + 9 + CHIP_H / 2}
                  y2={HYBRID_Y - CHIP_H / 2}
                  className={i === p - 1 && !done ? s.pairActive : s.hbond}
                />
              ) : null,
            )}

            {/* páteř mRNA: jedna souvislá molekula od 5′ konce až po bázi, kterou polymeráza právě přidala */}
            {Array.from({ length: Math.max(0, p - 1) }, (_, k) => {
              const i = k + 1;
              return (
                <motion.line
                  key={`rb${i}`}
                  x1={x(i - 1)}
                  x2={x(i)}
                  initial={false}
                  animate={{ y1: rnaY(i - 1), y2: rnaY(i) }}
                  transition={t}
                  className={s.rnaLink}
                />
              );
            })}

            {/* mRNA */}
            {Array.from({ length: p }, (_, i) => (
              <motion.g
                key={`r${i}`}
                initial={reduce || !mounted.current ? false : { opacity: 0, y: TEMPLATE_Y - HYBRID_Y + 20, scale: 0.6 }}
                animate={{ opacity: 1, y: rnaY(i) - HYBRID_Y, scale: 1 }}
                transition={t}
              >
                <Chip letter={rna[i]} cx={x(i)} cy={HYBRID_Y} ring={compare && rna[i] === 'U'} />
              </motion.g>
            ))}

            {/* konce vláken */}
            <text x={14} y={CODING_Y + 4} className={s.endLabel}>
              5′
            </text>
            <text x={x(n - 1) + 18} y={CODING_Y + 4} className={s.endLabel}>
              3′
            </text>
            <text x={14} y={TEMPLATE_Y + 4} className={s.endLabel}>
              3′
            </text>
            <text x={x(n - 1) + 18} y={TEMPLATE_Y + 4} className={s.endLabel}>
              5′
            </text>
            {p > 0 && (
              <>
                {/* 5′ konec jde s první bází – dokud je v bublině, je nahoře u matrice */}
                <motion.text x={14} initial={false} animate={{ y: rnaY(0) + 4 }} transition={t} className={s.endLabel}>
                  5′
                </motion.text>
                <motion.text
                  initial={false}
                  animate={{ x: x(p - 1) + 18, y: rnaY(p - 1) + 4 }}
                  transition={t}
                  className={s.endLabel}
                >
                  3′
                </motion.text>
              </>
            )}

            {/* popisky řad */}
            {/* lem v barvě pozadí: přes popisky přejíždí obrys polymerázy, text musí zůstat čitelný */}
            {!narrow && (
              <g className={s.labelHalo}>
                <text x={x(n - 1) + 40} y={CODING_Y + 4} className={s.rowLabel}>
                  kódující vlákno
                </text>
                <text x={x(n - 1) + 40} y={TEMPLATE_Y + 4} className={s.rowLabel}>
                  matricové vlákno
                </text>
                <text x={x(n - 1) + 40} y={MRNA_Y + 4} className={s.rowLabelStrong}>
                  mRNA
                </text>
                <text x={x(n - 1) + 40} y={CODING_Y + 20} className={s.rowHint}>
                  DNA, 5′→3′
                </text>
                <text x={x(n - 1) + 40} y={TEMPLATE_Y + 20} className={s.rowHint}>
                  DNA, 3′→5′
                </text>
                <text x={x(n - 1) + 40} y={MRNA_Y + 20} className={s.rowHint}>
                  RNA, roste 5′→3′
                </text>
              </g>
            )}
          </svg>
        </div>
        <ScrubPlayer
          stepper={stepper}
          stepLabel={k === 0 ? 'Začátek' : done ? 'Konec' : `Báze ${k} / ${n}`}
          title={narration.title}
          text={narration.text}
          scrubLabel="Poloha RNA polymerázy"
          speeds={[
            { value: 0.5, label: '0,5×', title: 'Pomalu' },
            { value: 1, label: '1×', title: 'Normálně' },
            { value: 2, label: '2×', title: 'Rychle' },
          ]}
        />
      </div>
    </Figure>
  );
}
