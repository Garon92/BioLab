import { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Button, ChromosomeGlyph, Figure, Term } from '@/components';
import { useElementSize, useReducedMotionPref } from '@/lib/hooks';
import { createRng, randomSeed, type Rng } from '@/lib/random';
import { chromosome } from '@/lib/genetics/chromosomes';
import { NOTABLE_GENES } from '@/lib/genetics/genes';
import { solid } from '@/lib/genetics/meiosis';
import { formatInt, formatPercent, plural } from '@/lib/format';
import s from './oplozeni.module.css';

type Kind = 'X' | 'Y';

/** 8 spermií v „bazénu“: polovina nese X, polovina Y. */
const POOL: readonly Kind[] = ['X', 'Y', 'Y', 'X', 'Y', 'X', 'X', 'Y'];

const SRY = NOTABLE_GENES.find((g) => g.symbol === 'SRY');
const Y_INFO = chromosome('Y');
const X_INFO = chromosome('X');
const SRY_POS = SRY ? SRY.positionMb / Y_INFO.lengthMb : 0.05;

interface Tally {
  X: number;
  Y: number;
}

function initialTally(): { tally: Tally; last: Kind } {
  // semínko 19: 9 dcer a 11 synů, poslední syn – realistická ukázka bez umělé přesnosti
  const rng = createRng(19);
  const t: Tally = { X: 0, Y: 0 };
  let last: Kind = 'X';
  for (let i = 0; i < 20; i++) {
    last = rng.chance(0.5) ? 'X' : 'Y';
    t[last]++;
  }
  return { tally: t, last };
}

function tailD(phase: number, len: number): string {
  const n = 14;
  const pts: string[] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const x = -14 - t * len;
    const y = (1 + 3.5 * t) * Math.sin(phase + t * Math.PI * 2.6);
    pts.push(`${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(2)}`);
  }
  return pts.join(' ');
}

function BigSperm({ kind, angle, wiggle, len }: { kind: Kind; angle: number; wiggle: boolean; len: number }) {
  const frames = useMemo(() => [0, 1, 2, 3, 0].map((k) => tailD((k * Math.PI) / 2, len)), [len]);
  return (
    <g transform={`rotate(${angle})`}>
      <motion.path
        d={frames[0]}
        initial={false}
        animate={wiggle ? { d: frames } : { d: frames[0] }}
        transition={wiggle ? { duration: 0.6, repeat: Infinity, ease: 'linear' } : { duration: 0.2 }}
        fill="none"
        strokeWidth={1.4}
        strokeLinecap="round"
        style={{ stroke: 'var(--ink-3)' }}
      />
      <line x1={-9} y1={0} x2={-15} y2={0} strokeWidth={3} strokeLinecap="round" style={{ stroke: 'var(--origin-dad)' }} />
      <ellipse rx={13} ry={8.5} style={{ fill: 'var(--origin-dad)' }} />
      <text
        x={0}
        y={0}
        transform={`rotate(${-angle})`}
        dy="0.36em"
        fontSize={12}
        textAnchor="middle"
        style={{ fill: 'var(--origin-dad-ink)', fontWeight: 750, fontFamily: 'var(--font-mono)' }}
      >
        {kind}
      </text>
    </g>
  );
}

export function SexDetermination() {
  const reduced = useReducedMotionPref();
  const [ref, size] = useElementSize<HTMLDivElement>();
  const W = Math.max(280, size.width || 640);
  const narrow = W < 560;
  const init = useMemo(initialTally, []);
  const [tally, setTally] = useState<Tally>(init.tally);
  const [last, setLast] = useState<Kind | null>(init.last);
  const [swimming, setSwimming] = useState<number | null>(null);
  const [gen, setGen] = useState(0);
  const rngRef = useRef<Rng | null>(null);
  const timers = useRef<number[]>([]);
  const rng = () => (rngRef.current ??= createRng(randomSeed()));
  useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), []);

  // rozvržení scény
  const H = narrow ? 372 : 236;
  const egg = narrow ? { cx: W / 2, cy: 100, r: 62 } : { cx: Math.min(170, W * 0.2), cy: 122, r: 80 };
  const homes = POOL.map((_, i) => {
    if (narrow) {
      const col = i % 4;
      const row = Math.floor(i / 4);
      return { x: W * (0.14 + col * 0.24), y: 272 + row * 64 };
    }
    const col = i % 4;
    const row = Math.floor(i / 4);
    const x0 = W * 0.46;
    const span = W - 40 - x0;
    return { x: x0 + (span * (col + 0.3)) / 4 + (row ? span / 9 : 0), y: 82 + row * 84 };
  });
  const angleTo = (hx: number, hy: number) => (Math.atan2(egg.cy - hy, egg.cx - hx) * 180) / Math.PI;

  const fertilizeOne = () => {
    if (swimming !== null) return;
    const kind: Kind = rng().chance(0.5) ? 'X' : 'Y';
    const candidates = POOL.map((k, i) => (k === kind ? i : -1)).filter((i) => i >= 0);
    const pick = candidates[rng().int(0, candidates.length - 1)];
    const finish = () => {
      setTally((t) => ({ ...t, [kind]: t[kind] + 1 }));
      setLast(kind);
    };
    if (reduced) {
      finish();
      return;
    }
    setSwimming(pick);
    setLast(null);
    timers.current.push(
      window.setTimeout(finish, 1150),
      window.setTimeout(() => {
        setSwimming(null);
        setGen((g) => g + 1);
      }, 1900),
    );
  };
  const fertilizeMany = () => {
    const r = rng();
    const add: Tally = { X: 0, Y: 0 };
    let k: Kind = 'X';
    for (let i = 0; i < 100; i++) {
      k = r.chance(0.5) ? 'X' : 'Y';
      add[k]++;
    }
    setTally((t) => ({ X: t.X + add.X, Y: t.Y + add.Y }));
    setLast(k);
  };
  const reset = () => {
    // vynulovat i vajíčko a rozplavanou spermii – jinak by „Zatím žádné oplození“ stálo vedle starého výsledku
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];
    setTally({ X: 0, Y: 0 });
    setLast(null);
    setSwimming(null);
    setGen((g) => g + 1);
  };

  const total = tally.X + tally.Y;
  const girls = total ? tally.X / total : 0.5;
  const chromLen = narrow ? 50 : 62;
  const xTop = egg.cy - chromLen / 2 - 2;

  return (
    <Figure
      title="Spermie s X, nebo s Y?"
      actions={
        <Button size="sm" variant="ghost" icon="restart" onClick={reset} disabled={total === 0}>
          Vynulovat
        </Button>
      }
      controls={
        <div className={s.sexControls}>
          <Button variant="primary" icon="spark" onClick={fertilizeOne} disabled={swimming !== null}>
            Oplodit náhodnou spermií
          </Button>
          <Button icon="dice" onClick={fertilizeMany} disabled={swimming !== null}>
            Oplodit 100×
          </Button>
        </div>
      }
    >
      <div className={s.sexGrid}>
        <div ref={ref} className={s.svgWrap}>
          <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Vajíčko s chromozomem X a spermie, z nichž polovina nese X a polovina Y" style={{ display: 'block', overflow: 'hidden' }}>
            {/* vajíčko */}
            <circle cx={egg.cx} cy={egg.cy} r={egg.r + 8} fill="none" strokeWidth={11} style={{ stroke: 'var(--accent)', strokeOpacity: 0.14 }} />
            <circle cx={egg.cx} cy={egg.cy} r={egg.r} strokeWidth={1.5} style={{ fill: 'var(--surface-2)', stroke: 'var(--line-strong)' }} />
            <text x={egg.cx} y={narrow ? 22 : 24} textAnchor="middle" fontSize={13} style={{ fontWeight: 650, fill: 'var(--ink)' }}>
              Vajíčko
              <tspan style={{ fontWeight: 500, fill: 'var(--ink-3)' }}> · vždy X</tspan>
            </text>
            <ChromosomeGlyph chromatids={[solid('mom')]} centromere={X_INFO.centromere} length={chromLen} width={narrow ? 11 : 13} x={egg.cx - 15} y={xTop} anchor="top" />
            <text x={egg.cx - 15} y={xTop + chromLen + 14} textAnchor="middle" fontSize={11} style={{ fill: 'var(--ink-3)', fontWeight: 600 }}>
              X
            </text>
            {last ? (
              <motion.g key={`${last}-${total}`} initial={reduced ? false : { opacity: 0, scale: 0.6 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.4 }}>
                <ChromosomeGlyph
                  chromatids={[solid('dad')]}
                  centromere={last === 'X' ? X_INFO.centromere : Y_INFO.centromere}
                  length={last === 'X' ? chromLen : (chromLen * Y_INFO.lengthMb) / X_INFO.lengthMb}
                  width={narrow ? 11 : 13}
                  x={egg.cx + 15}
                  y={xTop}
                  anchor="top"
                />
                <text x={egg.cx + 15} y={xTop + chromLen + 14} textAnchor="middle" fontSize={11} style={{ fill: 'var(--ink-3)', fontWeight: 600 }}>
                  {last}
                </text>
              </motion.g>
            ) : (
              <g>
                <rect x={egg.cx + 9} y={xTop} width={12} height={chromLen} rx={6} strokeDasharray="3 3" style={{ fill: 'none', stroke: 'var(--line-strong)' }} />
                <text x={egg.cx + 15} y={xTop + chromLen + 14} textAnchor="middle" fontSize={11} style={{ fill: 'var(--ink-3)', fontWeight: 600 }}>
                  ?
                </text>
              </g>
            )}
            <text x={egg.cx} y={egg.cy + egg.r + (narrow ? 34 : 30)} textAnchor="middle" fontSize={14} style={{ fontWeight: 700, fill: 'var(--ink)' }}>
              {last ? (last === 'X' ? '46,XX → dcera' : '46,XY → syn') : swimming !== null ? 'oplození…' : 'čeká na spermii'}
            </text>

            {/* spermie */}
            <text x={narrow ? W / 2 : W * 0.46 + (W - 40 - W * 0.46) / 2} y={narrow ? 236 : 24} textAnchor="middle" fontSize={13} style={{ fontWeight: 650, fill: 'var(--ink)' }}>
              Spermie
              <tspan style={{ fontWeight: 500, fill: 'var(--ink-3)' }}> · půl s X, půl s Y</tspan>
            </text>
            {POOL.map((kind, i) => {
              const h = homes[i];
              const a = angleTo(h.x, h.y);
              const isSwimming = swimming === i;
              const target = (() => {
                const d = Math.hypot(egg.cx - h.x, egg.cy - h.y);
                const k = (d - egg.r + 4) / d;
                return { x: (egg.cx - h.x) * k, y: (egg.cy - h.y) * k };
              })();
              return (
                <g key={`${i}-${gen}`} transform={`translate(${h.x} ${h.y})`}>
                  <motion.g
                    initial={gen === 0 || reduced ? false : { opacity: 0 }}
                    animate={isSwimming ? { x: target.x, y: target.y, opacity: [1, 1, 0], scale: [1, 1, 0.5] } : { x: 0, y: 0, opacity: 1, scale: 1 }}
                    transition={
                      isSwimming
                        ? { x: { duration: 1.05, ease: 'easeIn' }, y: { duration: 1.05, ease: 'easeIn' }, opacity: { duration: 1.35, times: [0, 0.78, 1] }, scale: { duration: 1.35, times: [0, 0.78, 1] } }
                        : { duration: 0.5 }
                    }
                  >
                    <BigSperm kind={kind} angle={a} wiggle={!reduced} len={narrow ? 36 : 48} />
                  </motion.g>
                </g>
              );
            })}
          </svg>
        </div>

        {/* výsledek pro čtečky obrazovky (text uvnitř SVG s role="img" se nepředčítá) */}
        <p className="visually-hidden" aria-live="polite">
          {last ? `Spermie nesla ${last}: ${last === 'X' ? 'dcera, 46,XX' : 'syn, 46,XY'}. Oplození celkem: ${formatInt(total)}.` : ''}
        </p>
        <div className={s.outcomes}>
          <OutcomeCard kind="X" count={tally.X} total={total} active={last === 'X'} />
          <OutcomeCard kind="Y" count={tally.Y} total={total} active={last === 'Y'} />
        </div>
        <div className={s.tally}>
          <div className={s.tallyHead}>
            <span>
              {total === 0 ? 'Zatím žádné oplození' : `Celkem ${formatInt(total)} ${plural(total, 'oplození', 'oplození', 'oplození')}`}
            </span>
          </div>
          <div
            className={s.tallyBar}
            role="img"
            aria-label={total > 0 ? `Dcery ${formatPercent(girls)}, synové ${formatPercent(1 - girls)}` : 'Zatím žádné oplození'}
          >
            {/* bez jediného oplození pruh nic neukazuje (dřív stál na 50 % jako „výsledek“) */}
            <span style={{ width: `${total > 0 ? girls * 100 : 0}%` }} />
            <span className={s.halfMark} aria-hidden="true" />
          </div>
          {/* který konec pruhu je co: výplň zleva = dcery, zbytek = synové, ryska = 50 % */}
          <div className={s.tallyLabels} aria-hidden="true">
            <span>
              <span className={s.tallySwatch} data-kind="girls" />
              dcery{total > 0 && <strong className="tabular"> {formatPercent(girls)}</strong>}
            </span>
            <span className={s.tallyMid}>50 %</span>
            <span>
              synové{total > 0 && <strong className="tabular"> {formatPercent(1 - girls)}</strong>}
              <span className={s.tallySwatch} data-kind="boys" />
            </span>
          </div>
          <p className={s.cardNote}>
            Čím víc oplození, tím blíž je poměr k 50 : 50. U několika dětí v jedné rodině ale klidně vyjdou samé dcery nebo samí synové.
          </p>
        </div>
      </div>
    </Figure>
  );
}

function OutcomeCard({ kind, count, total, active }: { kind: Kind; count: number; total: number; active: boolean }) {
  const len = 54;
  const yLen = (len * Y_INFO.lengthMb) / X_INFO.lengthMb;
  return (
    <div className={s.outcome} data-active={active || undefined}>
      <span className={s.cardTitle}>Spermie s {kind}</span>
      <div className={s.outcomeBody}>
        <svg width={92} height={len + 26} viewBox={`0 0 92 ${len + 26}`} aria-hidden="true" style={{ flex: 'none' }}>
          <ChromosomeGlyph chromatids={[solid('mom')]} centromere={X_INFO.centromere} length={len} width={11} x={22} y={6} anchor="top" />
          <ChromosomeGlyph
            chromatids={[solid('dad')]}
            centromere={kind === 'X' ? X_INFO.centromere : Y_INFO.centromere}
            length={kind === 'X' ? len : yLen}
            width={11}
            x={44}
            y={6}
            anchor="top"
          />
          {kind === 'Y' && (
            <g>
              <line x1={51} y1={6 + yLen * SRY_POS} x2={60} y2={6 + yLen * SRY_POS} strokeWidth={1.2} style={{ stroke: 'var(--ink)' }} />
              <rect x={37.5} y={6 + yLen * SRY_POS - 1.2} width={13} height={2.4} style={{ fill: 'var(--highlight)' }} />
              <text x={62} y={6 + yLen * SRY_POS + 4} fontSize={10.5} style={{ fill: 'var(--ink)', fontWeight: 700, fontFamily: 'var(--font-mono)' }}>
                SRY
              </text>
            </g>
          )}
          <text x={22} y={len + 22} fontSize={10.5} textAnchor="middle" style={{ fill: 'var(--ink-3)', fontWeight: 600 }}>
            X
          </text>
          <text x={44} y={len + 22} fontSize={10.5} textAnchor="middle" style={{ fill: 'var(--ink-3)', fontWeight: 600 }}>
            {kind}
          </text>
        </svg>
        <div className={s.outcomeText}>
          <span className={s.outcomeResult}>
            <span className="mono">{kind === 'X' ? 'XX' : 'XY'}</span> → {kind === 'X' ? 'dcera' : 'syn'}
          </span>
          <span className={s.muted}>pravděpodobnost 50 %</span>
          <span className="tabular">
            <strong>{formatInt(count)}×</strong>
            {total > 0 && <span className={s.muted}> ({formatPercent(count / total)})</span>}
          </span>
        </div>
      </div>
      {kind === 'Y' && (
        <p className={s.cardNote}>
          Gen <Term id="sry">SRY</Term> na Y zapne zhruba v 6.⁠–⁠7. týdnu po oplození vývoj varlat.
        </p>
      )}
      {kind === 'X' && <p className={s.cardNote}>Bez genu SRY se ze stejného základu pohlavní žlázy vyvine vaječník.</p>}
    </div>
  );
}
