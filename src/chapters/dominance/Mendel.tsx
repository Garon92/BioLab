import { AnimatePresence, motion } from 'framer-motion';
import { useMemo } from 'react';
import { Figure, StepPlayer } from '@/components';
import { useElementSize, useReducedMotionPref, useStepper } from '@/lib/hooks';
import { createRng } from '@/lib/random';
import s from './dominance.module.css';

const STEPS = [
  {
    title: 'Čisté linie',
    text: 'Mendel začal s odrůdami, které se „nemíchaly“: rostliny z kulatých semen měly zase jen kulatá semena, ze svraštělých jen svraštělá. Pak je navzájem zkřížil – pyl jedné odrůdy přenesl na květ druhé.',
  },
  {
    title: '1. generace: všechna semena kulatá',
    text: 'Semena z tohoto křížení – první generace kříženců – byla všechna kulatá. Svraštělost jako by zmizela. Mendel napsal, že kulatost „dominuje“ – je dominantní.',
  },
  {
    title: '2. generace: svraštělá semena se vracejí',
    text: 'Z kulatých semen kříženců vyrostly rostliny a ty se opylily samy. Mezi jejich semeny se znovu objevila svraštělá: Mendel napočítal 5 474 kulatých a 1 850 svraštělých, tedy zhruba 3 : 1. Znak, který se umí schovat, nazval recesivní.',
  },
  {
    title: 'Vysvětlení: každá rostlina má dva „faktory“',
    text: 'Pro každý znak má rostlina dva dědičné faktory (dnes říkáme alely) a do každého pylového zrna či vajíčka dá jen jeden. Kříženec Rr tvoří napůl buňky s R a napůl s r. Jejich kombinace dávají 3 kulatá semena na 1 svraštělé.',
  },
  {
    title: 'O 124 let později: co se skrývá v DNA',
    text: 'V roce 1990 vědci zjistili, že alela r má v genu pro enzym větvící škrob vložený kus DNA navíc a enzym nefunguje. Semeno má méně škrobu a víc cukru, nasaje víc vody a při dozrávání se svraští. Jedna funkční kopie stačí – proto je R dominantní, stejně jako u cystické fibrózy.',
  },
];

const PEA_FILL = 'color-mix(in oklab, var(--accent) 20%, var(--surface))';

/** Semeno hrachu: kulaté, nebo svraštělé. */
function Pea({ r, wrinkled, x, y }: { r: number; wrinkled: boolean; x: number; y: number }) {
  if (!wrinkled) {
    return (
      <g transform={`translate(${x} ${y})`}>
        <circle r={r} strokeWidth={1.4} style={{ fill: PEA_FILL, stroke: 'var(--accent)' }} />
        {/* odlesk: „screen“ zesvětlí v obou motivech (výplň --surface by v tmavém motivu dělala tmavou skvrnu) */}
        <ellipse cx={-r * 0.32} cy={-r * 0.36} rx={r * 0.26} ry={r * 0.17} style={{ fill: 'var(--line-strong)', mixBlendMode: 'screen' }} opacity={0.9} />
      </g>
    );
  }
  const pts = Array.from({ length: 14 }, (_, i) => {
    const a = (i / 14) * Math.PI * 2;
    const rr = r * (i % 2 ? 0.8 : 0.97);
    return `${(Math.cos(a) * rr).toFixed(1)},${(Math.sin(a) * rr).toFixed(1)}`;
  });
  return (
    <g transform={`translate(${x} ${y})`}>
      <polygon points={pts.join(' ')} strokeWidth={1.4} strokeLinejoin="round" style={{ fill: PEA_FILL, stroke: 'var(--accent)' }} />
      <path d={`M${-r * 0.45} ${-r * 0.1} q${r * 0.3} ${r * 0.3} ${r * 0.6} 0 M${-r * 0.2} ${r * 0.35} q${r * 0.25} ${-r * 0.2} ${r * 0.5} 0`} fill="none" strokeWidth={1.1} style={{ stroke: 'var(--accent)' }} opacity={0.7} />
    </g>
  );
}

function Label({ x, y, children, mono = false, size = 11.5, tone = 'ink-2' }: { x: number; y: number; children: React.ReactNode; mono?: boolean; size?: number; tone?: string }) {
  return (
    <text x={x} y={y} fontSize={size} textAnchor="middle" style={{ fill: `var(--${tone})`, fontFamily: mono ? 'var(--font-mono)' : undefined, fontWeight: 600 }}>
      {children}
    </text>
  );
}

const fade = (reduced: boolean, delay = 0) => ({
  initial: reduced ? false : ({ opacity: 0, y: 8 } as const),
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0 },
  transition: { duration: reduced ? 0 : 0.45, delay: reduced ? 0 : delay },
});

export function MendelStory() {
  const reduced = useReducedMotionPref();
  const stepper = useStepper({ count: STEPS.length, intervalMs: 6500 });
  const [ref, size] = useElementSize<HTMLDivElement>();
  const w = Math.max(290, size.width || 640);
  const h = 270;
  const i = stepper.index;
  const cx = w / 2;
  const f2 = useMemo(() => createRng(18).shuffle([...Array(18).fill(false), ...Array(6).fill(true)] as boolean[]), []);
  const cols = w < 420 ? 8 : 12;
  const rows = Math.ceil(24 / cols);
  const gap = Math.min(30, (w - 120) / cols);

  return (
    <Figure title="Mendelův pokus s hrachem">
      <div className={s.mendel}>
        <div ref={ref} className={s.mendelScene}>
          <svg width="100%" height={h} viewBox={`0 0 ${w} ${h}`} role="img" aria-label={`${STEPS[i].title}. ${STEPS[i].text}`}>
            <AnimatePresence mode="wait" initial={false}>
              {i <= 2 ? (
                <motion.g key="cross" {...fade(reduced)}>
                  {/* rodiče */}
                  <Label x={22} y={22} size={10.5} tone="ink-3">
                    P
                  </Label>
                  <Pea r={17} wrinkled={false} x={cx - 70} y={44} />
                  <Label x={cx - 70} y={80} mono>
                    RR
                  </Label>
                  <text x={cx} y={50} fontSize={20} textAnchor="middle" style={{ fill: 'var(--ink-3)' }}>
                    ×
                  </text>
                  <Pea r={17} wrinkled x={cx + 70} y={44} />
                  <Label x={cx + 70} y={80} mono>
                    rr
                  </Label>
                  <Label x={cx - 70} y={100} size={10.5} tone="ink-3">
                    kulatá
                  </Label>
                  <Label x={cx + 70} y={100} size={10.5} tone="ink-3">
                    svraštělá
                  </Label>

                  {i < 1 && (
                    <g aria-hidden="true">
                      <Label x={22} y={130} size={10.5} tone="ink-3">
                        F1
                      </Label>
                      {[-2, -1, 0, 1, 2].map((k) => (
                        <circle key={k} cx={cx + k * 32} cy={128} r={11} fill="none" strokeDasharray="3 3" style={{ stroke: 'var(--line-strong)' }} />
                      ))}
                      <Label x={cx} y={156} size={10.5} tone="ink-3">
                        1. generace – jaká semena vzniknou?
                      </Label>
                    </g>
                  )}
                  {i < 2 && (
                    <g aria-hidden="true">
                      <Label x={22} y={190} size={10.5} tone="ink-3">
                        F2
                      </Label>
                      {Array.from({ length: 24 }, (_, k) => (
                        <circle key={k} cx={cx + ((k % cols) - (cols - 1) / 2) * gap} cy={184 + Math.floor(k / cols) * 24} r={8} fill="none" strokeDasharray="3 3" style={{ stroke: 'var(--line)' }} />
                      ))}
                      <Label x={cx} y={184 + rows * 24 + 8} size={10.5} tone="ink-3">
                        2. generace – ?
                      </Label>
                    </g>
                  )}
                  {i >= 1 && (
                    <motion.g key="f1" {...fade(reduced, 0.15)}>
                      <Label x={22} y={130} size={10.5} tone="ink-3">
                        F1
                      </Label>
                      {[-2, -1, 0, 1, 2].map((k) => (
                        <Pea key={k} r={11} wrinkled={false} x={cx + k * 32} y={128} />
                      ))}
                      <Label x={cx} y={156} size={10.5} tone="ink-3">
                        všechna Rr, všechna kulatá
                      </Label>
                    </motion.g>
                  )}

                  {i >= 2 && (
                    <motion.g key="f2" {...fade(reduced, 0.15)}>
                      <Label x={22} y={190} size={10.5} tone="ink-3">
                        F2
                      </Label>
                      {f2.map((wr, k) => {
                        const c = k % cols;
                        const r = Math.floor(k / cols);
                        return (
                          <motion.g key={k} initial={reduced ? false : { opacity: 0, scale: 0.4 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: reduced ? 0 : 0.3, delay: reduced ? 0 : 0.25 + k * 0.03 }} style={{ transformBox: 'fill-box', transformOrigin: 'center' }}>
                            <Pea r={9} wrinkled={wr} x={cx + (c - (cols - 1) / 2) * gap} y={184 + r * 24} />
                          </motion.g>
                        );
                      })}
                      <Label x={cx} y={184 + rows * 24 + 8} size={12} tone="ink">
                        5 474 kulatých : 1 850 svraštělých ≈ 3 : 1
                      </Label>
                    </motion.g>
                  )}
                </motion.g>
              ) : i === 3 ? (
                <motion.g key="punnett" {...fade(reduced)}>
                  {(() => {
                    const C = Math.min(88, (w - 120) / 2.6);
                    const ox = cx - C + 18;
                    const oy = 46;
                    const cells = [
                      ['R', 'R'],
                      ['R', 'r'],
                      ['r', 'R'],
                      ['r', 'r'],
                    ];
                    return (
                      <g>
                        <Label x={ox - 30} y={oy - 12} size={10.5} tone="ink-3">
                          Rr × Rr
                        </Label>
                        {/* kdo je kdo: gamety otcovské rostliny (pyl) nahoře, mateřské (vajíčka) vlevo */}
                        <Label x={ox + C} y={oy - 34} size={10} tone="ink-3">
                          pylová zrna
                        </Label>
                        <text x={ox - 46} y={oy + C} fontSize={10} textAnchor="middle" transform={`rotate(-90 ${ox - 46} ${oy + C})`} style={{ fill: 'var(--ink-3)', fontWeight: 600 }}>
                          vajíčka
                        </text>
                        {['R', 'r'].map((a, j) => (
                          <g key={`c${a}`}>
                            <circle cx={ox + C * j + C / 2} cy={oy - 16} r={12} style={{ fill: 'var(--surface-3)', stroke: 'var(--line-strong)' }} />
                            <Label x={ox + C * j + C / 2} y={oy - 12} mono>
                              {a}
                            </Label>
                          </g>
                        ))}
                        {['R', 'r'].map((a, j) => (
                          <g key={`r${a}`}>
                            <circle cx={ox - 22} cy={oy + C * j + C / 2} r={12} style={{ fill: 'var(--surface-3)', stroke: 'var(--line-strong)' }} />
                            <Label x={ox - 22} y={oy + C * j + C / 2 + 4} mono>
                              {a}
                            </Label>
                          </g>
                        ))}
                        {cells.map(([a, b], k) => {
                          const c = k % 2;
                          const r = Math.floor(k / 2);
                          const wr = a === 'r' && b === 'r';
                          return (
                            <motion.g key={k} initial={reduced ? false : { opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: reduced ? 0 : 0.35, delay: reduced ? 0 : 0.2 + k * 0.25 }}>
                              <rect x={ox + C * c + 2} y={oy + C * r + 2} width={C - 4} height={C - 4} rx={8} style={{ fill: 'var(--surface-2)', stroke: 'var(--line)' }} />
                              <Pea r={C * 0.2} wrinkled={wr} x={ox + C * c + C / 2} y={oy + C * r + C * 0.4} />
                              <Label x={ox + C * c + C / 2} y={oy + C * r + C * 0.84} mono size={11}>
                                {a === 'r' && b === 'R' ? 'Rr' : `${a}${b}`}
                              </Label>
                            </motion.g>
                          );
                        })}
                        <Label x={cx} y={oy + 2 * C + 28} size={12} tone="ink">
                          3 kulatá (RR, Rr, Rr) : 1 svraštělé (rr)
                        </Label>
                      </g>
                    );
                  })()}
                </motion.g>
              ) : (
                <motion.g key="dna" {...fade(reduced)}>
                  {(['R', 'r'] as const).map((al, row) => {
                    const y0 = 66 + row * 112;
                    const narrowS = w < 440;
                    const gx = Math.max(14, cx - Math.min(260, w * 0.46));
                    const gw = narrowS ? Math.min(104, w * 0.34) : Math.min(150, w * 0.36);
                    const ex = gx + gw + (narrowS ? 34 : Math.min(70, w * 0.12));
                    const px = Math.min(w - 34, ex + (narrowS ? 72 : Math.min(110, w * 0.2)));
                    return (
                      <motion.g key={al} initial={reduced ? false : { opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: reduced ? 0 : 0.4, delay: reduced ? 0 : row * 0.35 }}>
                        <Label x={gx + gw / 2} y={y0 - 16} size={narrowS ? 10.5 : 11} tone="ink-3">
                          {al === 'R' ? (narrowS ? 'R: funkční gen' : 'alela R: gen pro enzym') : narrowS ? 'r: vložený kus DNA' : 'alela r: vložený kus DNA'}
                        </Label>
                        <rect x={gx} y={y0 - 7} width={gw} height={14} rx={4} style={{ fill: 'var(--surface-3)', stroke: 'var(--line-strong)' }} />
                        {al === 'r' && <rect x={gx + gw * 0.42} y={y0 - 10} width={gw * 0.22} height={20} rx={4} style={{ fill: 'var(--highlight)', stroke: 'var(--ink-2)' }} />}
                        <Label x={gx + gw / 2} y={y0 + 28} mono size={12} tone="ink">
                          {al}
                        </Label>
                        <path d={`M${gx + gw + 8} ${y0} H${ex - 22}`} strokeWidth={1.6} style={{ stroke: 'var(--ink-3)' }} />
                        <path d={`M${ex - 28} ${y0 - 5} L${ex - 22} ${y0} L${ex - 28} ${y0 + 5}`} fill="none" strokeWidth={1.6} style={{ stroke: 'var(--ink-3)' }} />
                        {al === 'R' ? (
                          <g transform={`translate(${ex} ${y0})`}>
                            <path d="M0 0 L9 -5 A10.5 10.5 0 1 0 9 5 Z" style={{ fill: 'var(--accent)' }} />
                            <Label x={0} y={28} size={10.5} tone="ink-3">
                              enzym
                            </Label>
                          </g>
                        ) : (
                          <g transform={`translate(${ex} ${y0})`}>
                            <path d="M-2 -10 A10.5 10.5 0 0 0 -2 10 L2 3 L-1 0 L3 -4 Z" strokeDasharray="2 2" style={{ fill: 'var(--accent)', stroke: 'var(--surface)' }} opacity={0.6} />
                            <Label x={0} y={28} size={10.5} tone="ink-3">
                              bez enzymu
                            </Label>
                          </g>
                        )}
                        <path d={`M${ex + 18} ${y0} H${px - 30}`} strokeWidth={1.6} style={{ stroke: 'var(--ink-3)' }} />
                        <path d={`M${px - 36} ${y0 - 5} L${px - 30} ${y0} L${px - 36} ${y0 + 5}`} fill="none" strokeWidth={1.6} style={{ stroke: 'var(--ink-3)' }} />
                        <Pea r={17} wrinkled={al === 'r'} x={px} y={y0} />
                        <Label x={px} y={y0 + 44} size={10.5} tone="ink-3">
                          {al === 'R' ? 'škrob → kulaté' : narrowS ? 'cukr → svraští' : 'cukr a voda → svraští'}
                        </Label>
                      </motion.g>
                    );
                  })}
                </motion.g>
              )}
            </AnimatePresence>
          </svg>
        </div>
        <StepPlayer stepper={stepper} steps={STEPS} />
      </div>
    </Figure>
  );
}
