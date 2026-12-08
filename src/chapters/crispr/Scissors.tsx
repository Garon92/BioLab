import { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Button, Figure, Segmented, StepPlayer, type StepInfo } from '@/components';
import { complement } from '@/lib/genetics/dna';
import { useElementSize, useReducedMotionPref, useStepper } from '@/lib/hooks';
import { createRng, randomSeed } from '@/lib/random';
import { CUT, PAM_TOP, SICKLE_CDS, SICKLE_INDEX, TARGET, repairHdr, repairNhej, type RepairResult } from './model';
import s from './crispr.module.css';

const STEPS: StepInfo[] = [
  { title: 'Hledání adresy', text: 'Bílkovina Cas9 nese vodicí RNA – 20 písmen dlouhou „adresu“. Projíždí DNA a zkouší, kde vedle krátkého signálu PAM (NGG) sedí všech 20 písmen.' },
  { title: 'Cíl nalezen', text: 'Tady vodicí RNA pasuje na všech 20 míst a hned vedle je PAM (AGG na spodním vlákně). Jinde v genomu by se ani jedno písmeno nemělo shodovat tak dobře.' },
  { title: 'Střih', text: 'Cas9 přestřihne obě vlákna DNA – tři písmena od PAM, hned vedle srpkovité mutace v kodonu 7.' },
  { title: 'Buňka střih opraví', text: 'Přestřižená DNA je pro buňku nebezpečná, a tak ji hned spraví. Jak, záleží na tom, jestli má po ruce předlohu.' },
];

const CELL = 24;
const ROW = { guide: 22, top: 66, bottom: 98, result: 172 };
/** na úzkém displeji se scéna kreslí v pevném měřítku (čitelná písmena) a posouvá se do strany */
const NARROW_SCALE = 0.72;

type Repair = 'nhej' | 'hdr';

function verdict(r: RepairResult, repair: Repair): string {
  if (repair === 'hdr') return 'Gen je opravený: kodon 7 je zase GAG (kyselina glutamová) a vznikne zdravý β-globin.';
  if (r.analysis.kind === 'frameshift')
    return `${r.change[0].toUpperCase()}${r.change.slice(1)} – posunul se čtecí rámec. Od místa střihu se čtou jiné kodony a brzy přijde stop: gen je vyřazený.`;
  return `${r.change[0].toUpperCase()}${r.change.slice(1)} – celé trojice, rámec zůstal. Bílkovině chybí nebo přibyla aminokyselina a většinou nefunguje dobře.`;
}

/** Cas9 na skutečném genu HBB se srpkovitou mutací: hledání, střih a dva způsoby opravy. */
export function Scissors() {
  const stepper = useStepper({ count: STEPS.length, intervalMs: 3600 });
  const step = stepper.index;
  const [repair, setRepair] = useState<Repair>('hdr');
  const [seed, setSeed] = useState(3);
  const reduce = useReducedMotionPref();
  const [ref, box] = useElementSize<HTMLDivElement>();
  const narrow = box.width > 0 && box.width < 600;
  const [from, to] = narrow ? [12, 40] : [6, 46];
  const scrollRef = useRef<HTMLDivElement>(null);
  const n = to - from + 1;
  const W = n * CELL;
  const xAt = (i: number) => (i - from) * CELL;

  const result = useMemo(() => (repair === 'hdr' ? repairHdr() : repairNhej(createRng(seed))), [repair, seed]);
  // vodicí RNA: při hledání posunutá doleva, pak na cíli
  const guideStart = step === 0 ? TARGET[0] - (narrow ? 5 : 9) : TARGET[0];

  // na telefonu drž místo střihu uprostřed posuvné scény
  useEffect(() => {
    const el = scrollRef.current;
    if (!el || !narrow) return;
    el.scrollLeft = (xAt(CUT) + 8) * NARROW_SCALE - el.clientWidth / 2;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [narrow, box.width]);
  const cut = step >= 2;

  const topLetter = (i: number) => SICKLE_CDS[i];
  const guideLetter = (k: number) => complement(SICKLE_CDS[TARGET[0] + k]).replace('T', 'U');

  // výsledek opravy v okně: pole písmen s označením změn
  const resultRow = useMemo(() => {
    const out: { b: string; mark?: 'new' | 'gone' | 'fixed' }[] = [];
    for (let i = from; i <= to; i++) {
      const e = result.edit;
      if (e.kind === 'ins' && i === e.at) out.push({ b: e.base, mark: 'new' });
      if (e.kind === 'del' && i >= e.from && i < e.from + e.len) out.push({ b: '–', mark: 'gone' });
      else if (e.kind === 'sub' && i === e.at) out.push({ b: e.base, mark: 'fixed' });
      else out.push({ b: SICKLE_CDS[i] });
    }
    return out.slice(0, n + (result.edit.kind === 'ins' ? 1 : 0));
  }, [result, from, to, n]);

  return (
    <Figure
      title="Genové nůžky na genu pro hemoglobin"
      // volba opravy se objeví až v posledním kroku: pod přehrávačem, ať neodsune scénu a tlačítka kroků
      controls={
        step >= 3 ? (
          <>
            <Segmented
              label="Oprava"
              value={repair}
              onChange={(v) => setRepair(v as Repair)}
              options={[
                { value: 'hdr', label: 'podle dodané předlohy' },
                { value: 'nhej', label: 'jen slepit konce' },
              ]}
            />
            {repair === 'nhej' && (
              <Button size="sm" icon="shuffle" onClick={() => setSeed(randomSeed())}>
                Jiné slepení
              </Button>
            )}
            <p className={s.verdict} data-ok={repair === 'hdr' || undefined} aria-live="polite">
              {verdict(result, repair)}
            </p>
          </>
        ) : undefined
      }
      caption="Úsek skutečné kódující sekvence genu HBB se srpkovitou mutací (c.20A>T, kodon GTG). Vodicí RNA je doplňkem horního vlákna, PAM leží na spodním. Ve skutečnosti se vlákna v místě cíle rozpletou."
    >
      <div ref={ref} className={s.stage}>
        {/* na telefonu se scéna posouvá a konce vláken leží mimo ni – směr vláken ukážeme u levého okraje */}
        {narrow && (
          <div className={s.endsOverlay} aria-hidden="true">
            <span style={{ top: ROW.top * NARROW_SCALE }}>5′</span>
            <span style={{ top: ROW.bottom * NARROW_SCALE }}>3′</span>
          </div>
        )}
        <div ref={scrollRef} className={narrow ? s.stageScroll : undefined}>
          <svg
            // výška i s řádkem výsledku od začátku: v posledním kroku by jinak scéna narostla a odsunula tlačítka
            viewBox={`-8 0 ${W + 16} 200`}
            width={narrow ? (W + 16) * NARROW_SCALE : '100%'}
            role="img" aria-label={`${STEPS[step].title}. Úsek genu HBB, pozice ${from + 1} až ${to + 1}.`}>
            {/* PAM na spodním vlákně */}
            <rect x={xAt(PAM_TOP[0]) - 2} y={ROW.bottom - 16} width={3 * CELL + 4} height={24} rx={6} className={s.pam} data-on={step >= 1 || undefined} />
            <text x={xAt(PAM_TOP[0]) + (3 * CELL) / 2} y={ROW.bottom + 24} textAnchor="middle" className={s.pamLabel} data-on={step >= 1 || undefined}>
              PAM
            </text>
            {/* horní a spodní vlákno; po střihu se pravá část odsune */}
            {Array.from({ length: n }, (_, k) => {
              const i = from + k;
              const shift = cut && i >= CUT ? 10 : 0;
              return (
                <motion.g key={i} initial={false} animate={{ x: shift }} transition={{ duration: reduce ? 0 : 0.5 }}>
                  <text x={xAt(i) + CELL / 2} y={ROW.top} textAnchor="middle" className={s.base} data-sickle={i === SICKLE_INDEX || undefined}>
                    {topLetter(i)}
                  </text>
                  <text x={xAt(i) + CELL / 2} y={ROW.bottom} textAnchor="middle" className={s.base}>
                    {complement(topLetter(i))}
                  </text>
                </motion.g>
              );
            })}
            <text x={-6} y={ROW.top} textAnchor="end" className={s.end}>
              5′
            </text>
            <text x={-6} y={ROW.bottom} textAnchor="end" className={s.end}>
              3′
            </text>
            {/* vodicí RNA */}
            <motion.g initial={false} animate={{ x: xAt(guideStart) }} transition={{ duration: reduce ? 0 : 0.9, ease: 'easeInOut' }}>
              <rect x={-2} y={ROW.guide - 17} width={20 * CELL + 4} height={24} rx={8} className={s.guideBox} />
              {Array.from({ length: 20 }, (_, k) => {
                const pos = guideStart + k;
                const ok = complement(topLetter(pos)).replace('T', 'U') === guideLetter(k);
                return (
                  <text key={k} x={k * CELL + CELL / 2} y={ROW.guide} textAnchor="middle" className={s.guideBase} data-miss={!ok || undefined}>
                    {guideLetter(k)}
                  </text>
                );
              })}
            </motion.g>
            {/* místo střihu */}
            {cut && <line x1={xAt(CUT) + 5} x2={xAt(CUT) + 5} y1={ROW.top - 20} y2={ROW.bottom + 8} className={s.cut} />}
            {/* výsledek opravy */}
            {step >= 3 && (
              <g>
                <text x={xAt(CUT) - 6 * CELL} y={ROW.result - 26} className={s.resultLabel}>
                  Horní vlákno po opravě:
                </text>
                {resultRow.map((r, k) => (
                  <text key={k} x={k * CELL + CELL / 2} y={ROW.result} textAnchor="middle" className={s.base} data-mark={r.mark}>
                    {r.b}
                  </text>
                ))}
              </g>
            )}
          </svg>
        </div>
      </div>
      <StepPlayer stepper={stepper} steps={STEPS} />
    </Figure>
  );
}
