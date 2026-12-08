import { useState } from 'react';
import { Button, Figure, Legend, Segmented } from '@/components';
import { BASES, complement, type DnaBase } from '@/lib/genetics/dna';
import { HBB_CDS } from '@/lib/genetics/genes';
import { useReducedMotionPref } from '@/lib/hooks';
import { clamp01, easeInOut, lerp, useTween } from './anim';
import { pickPositions } from './logic';
import s from './dvousroubovice.module.css';

const TOP = HBB_CDS.slice(15, 25); // úsek kolem kodonu 6–8 genu HBB
const BOTTOM = complement(TOP);
const N = TOP.length;
const W = 400;
const H = 250;
const CELL = 34;
const X0 = 40;
const CW = 28;
const CH = 30;

const cx = (i: number) => X0 + i * CELL + CELL / 2;

function Chip({ x, y, base, ring, dim }: { x: number; y: number; base: DnaBase; ring?: boolean; dim?: number }) {
  return (
    <g opacity={dim ?? 1}>
      <rect x={x - CW / 2} y={y - CH / 2} width={CW} height={CH} rx={6} style={{ fill: BASES[base].color }} />
      {ring && <rect x={x - CW / 2 - 3} y={y - CH / 2 - 3} width={CW + 6} height={CH + 6} rx={8} fill="none" strokeWidth={2.5} style={{ stroke: 'var(--accent)' }} />}
      <text x={x} y={y + 5.5} fontSize={16} fontWeight={750} textAnchor="middle" style={{ fill: BASES[base].ink, fontFamily: 'var(--font-mono)' }}>
        {base}
      </text>
    </g>
  );
}

function Bonds({ x, y1, y2, base, opacity = 1 }: { x: number; y1: number; y2: number; base: string; opacity?: number }) {
  const n = base === 'G' || base === 'C' ? 3 : 2;
  const xs = n === 3 ? [-5, 0, 5] : [-3, 3];
  return (
    <g opacity={opacity}>
      {xs.map((dx) => (
        <line key={dx} x1={x + dx} x2={x + dx} y1={y1} y2={y2} strokeWidth={1.6} strokeDasharray="2.5 2" style={{ stroke: 'var(--ink-3)' }} />
      ))}
    </g>
  );
}

function StrandLine({ y, from = 0, to = N, kind }: { y: number; from?: number; to?: number; kind: 'old' | 'new' }) {
  if (to <= from) return null;
  return (
    <line
      x1={cx(from) - CELL / 2 + 4}
      x2={cx(to - 1) + CELL / 2 - 4}
      y1={y}
      y2={y}
      strokeWidth={kind === 'old' ? 7 : 6}
      strokeLinecap="round"
      style={{ stroke: kind === 'old' ? 'var(--backbone)' : 'var(--accent)' }}
    />
  );
}

function EndLabels({ y, left, right }: { y: number; left: string; right: string }) {
  return (
    <>
      <text x={X0 - 10} y={y + 5} fontSize={13} fontWeight={700} textAnchor="end" style={{ fill: 'var(--ink-2)' }}>
        {left}
      </text>
      <text x={X0 + N * CELL + 8} y={y + 5} fontSize={13} fontWeight={700} style={{ fill: 'var(--ink-2)' }}>
        {right}
      </text>
    </>
  );
}

function RepairScene({ reduced }: { reduced: boolean }) {
  const [damaged, setDamaged] = useState<number[]>([]);
  const [target, setTarget] = useState(0);
  const [round, setRound] = useState(1);
  const r = useTween(target, reduced ? 0 : 520);
  const repaired = (k: number) => r >= k + 0.98;
  const working = damaged.findIndex((_, k) => r > k + 0.02 && r < k + 0.98);
  const allDone = damaged.length > 0 && target === damaged.length && r >= damaged.length - 0.02;
  const yT = 92;
  const yB = 152;

  const status =
    damaged.length === 0
      ? 'Obě vlákna nesou stejnou informaci, jen „v negativu“. Zkus jedno z nich poškodit.'
      : allDone
        ? `Opraveno. Každá chybějící báze se doplnila podle partnera na spodním vlákně – informace se neztratila.`
        : target > 0
          ? 'Opravný enzym čte spodní vlákno a podle něj doplňuje chybějící báze…'
          : `Na horním vlákně chybí ${damaged.length} báze. Spodní vlákno ale pořád „ví“, co tam patří.`;

  return (
    <>
      <svg viewBox={`0 0 ${W} ${H - 40}`} width="100%" role="img" aria-label={status} style={{ overflow: 'hidden' }}>
        <StrandLine y={yT - CH / 2 - 7} kind="old" />
        <StrandLine y={yB + CH / 2 + 7} kind="old" />
        <EndLabels y={yT} left="5′" right="3′" />
        <EndLabels y={yB} left="3′" right="5′" />
        {TOP.split('').map((b, i) => {
          const k = damaged.indexOf(i);
          const isDamaged = k >= 0 && !repaired(k);
          const fresh = k >= 0 && repaired(k);
          return (
            <g key={i}>
              {!isDamaged && <Bonds x={cx(i)} y1={yT + CH / 2 + 3} y2={yB - CH / 2 - 3} base={b} />}
              {isDamaged ? (
                <g>
                  <rect x={cx(i) - CW / 2} y={yT - CH / 2} width={CW} height={CH} rx={6} fill="none" strokeWidth={2} strokeDasharray="4 3" style={{ stroke: 'var(--bad)' }} />
                  <text x={cx(i)} y={yT + 6} fontSize={16} fontWeight={700} textAnchor="middle" style={{ fill: 'var(--bad)' }}>
                    ?
                  </text>
                </g>
              ) : (
                <Chip x={cx(i)} y={yT} base={b as DnaBase} ring={fresh} />
              )}
              <Chip x={cx(i)} y={yB} base={BOTTOM[i] as DnaBase} ring={working >= 0 && damaged[working] === i} />
            </g>
          );
        })}
        {working >= 0 && (
          <g>
            <path
              d={`M${cx(damaged[working]) + 22},${yB - 8} C${cx(damaged[working]) + 40},${(yT + yB) / 2} ${cx(damaged[working]) + 40},${(yT + yB) / 2} ${cx(damaged[working]) + 22},${yT + 8}`}
              fill="none"
              strokeWidth={2}
              markerEnd="url(#ts-arrow)"
              style={{ stroke: 'var(--accent)' }}
            />
          </g>
        )}
        <text x={X0} y={30} fontSize={13} fontWeight={650} style={{ fill: 'var(--ink-2)' }}>
          horní vlákno
        </text>
        <text x={X0} y={H - 52} fontSize={13} fontWeight={650} style={{ fill: 'var(--ink-2)' }}>
          spodní vlákno (předloha pro opravu)
        </text>
        <defs>
          <marker id="ts-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M0,0 L10,5 L0,10 z" style={{ fill: 'var(--accent)' }} />
          </marker>
        </defs>
      </svg>
      <div className={s.twiceBar}>
        <Button
          icon="warning"
          variant={damaged.length === 0 || allDone ? 'primary' : 'secondary'}
          disabled={damaged.length > 0 && !allDone}
          onClick={() => {
            setTarget(0);
            setDamaged(pickPositions(round * 7919, N, 3));
            setRound((x) => x + 1);
          }}
        >
          Poškoď horní vlákno
        </Button>
        <Button icon="check" variant={damaged.length > 0 && !allDone ? 'primary' : 'secondary'} disabled={damaged.length === 0 || target > 0} onClick={() => setTarget(damaged.length)}>
          Oprav podle spodního
        </Button>
      </div>
      <p className={s.twiceStatus} aria-live="polite">
        {status}
      </p>
    </>
  );
}

function CopyScene({ reduced }: { reduced: boolean }) {
  const [target, setTarget] = useState(0);
  const c = useTween(target, reduced ? 0 : 1300);
  const sep = easeInOut(clamp01(c));
  const fill = clamp01(c - 1);
  const yTopOld = lerp(120, 34, sep);
  const yBotOld = lerp(180, 266, sep);
  const yNew1 = yTopOld + 58; // nové vlákno pod starým horním
  const yNew2 = yBotOld - 58; // nové vlákno nad starým spodním
  const shown = fill * N;
  // nové vlákno se staví 5′→3′: pod horním zprava doleva, nad spodním zleva doprava
  const visible1 = (i: number) => N - 1 - i < shown - 0.3;
  const visible2 = (i: number) => i < shown - 0.3;
  const done = c >= 1.98;
  const status = done
    ? 'Vznikly dvě stejné molekuly. Každá má jedno staré vlákno (předlohu) a jedno nové.'
    : c > 0.02
      ? 'Vlákna se rozestoupila a ke každému se staví nový partner…'
      : 'Rozpleť molekulu: každé vlákno poslouží jako předloha pro nové.';
  const count1 = TOP.split('').filter((_, i) => visible1(i)).length;
  const count2 = TOP.split('').filter((_, i) => visible2(i)).length;
  const from1 = N - count1;

  return (
    <>
      <svg viewBox={`0 0 ${W} 300`} width="100%" role="img" aria-label={status} style={{ overflow: 'hidden' }}>
        <StrandLine y={yTopOld - CH / 2 - 7} kind="old" />
        <StrandLine y={yBotOld + CH / 2 + 7} kind="old" />
        {fill > 0 && <StrandLine y={yNew1 + CH / 2 + 7} from={from1} to={N} kind="new" />}
        {fill > 0 && <StrandLine y={yNew2 - CH / 2 - 7} from={0} to={count2} kind="new" />}
        <EndLabels y={yTopOld} left="5′" right="3′" />
        <EndLabels y={yBotOld} left="3′" right="5′" />
        {done && (
          <>
            <EndLabels y={yNew1} left="3′" right="5′" />
            <EndLabels y={yNew2} left="5′" right="3′" />
          </>
        )}
        {TOP.split('').map((b, i) => (
          <g key={i}>
            {sep < 0.15 && <Bonds x={cx(i)} y1={yTopOld + CH / 2 + 3} y2={yBotOld - CH / 2 - 3} base={b} opacity={1 - sep / 0.15} />}
            {visible1(i) && <Bonds x={cx(i)} y1={yTopOld + CH / 2 + 3} y2={yNew1 - CH / 2 - 3} base={b} />}
            {visible2(i) && <Bonds x={cx(i)} y1={yNew2 + CH / 2 + 3} y2={yBotOld - CH / 2 - 3} base={b} />}
            <Chip x={cx(i)} y={yTopOld} base={b as DnaBase} />
            <Chip x={cx(i)} y={yBotOld} base={BOTTOM[i] as DnaBase} />
            {visible1(i) && <Chip x={cx(i)} y={yNew1} base={BOTTOM[i] as DnaBase} />}
            {visible2(i) && <Chip x={cx(i)} y={yNew2} base={b as DnaBase} />}
          </g>
        ))}
        {done && (
          <g style={{ fontSize: 13, fontWeight: 650 }}>
            <text x={X0} y={(yNew1 + yNew2) / 2 - 5} style={{ fill: 'var(--ink-2)' }}>
              ▲ kopie 1: staré horní + nové vlákno
            </text>
            <text x={X0} y={(yNew1 + yNew2) / 2 + 15} style={{ fill: 'var(--ink-2)' }}>
              ▼ kopie 2: nové + staré spodní vlákno
            </text>
          </g>
        )}
      </svg>
      <div className={s.twiceBar}>
        <Button icon="play" variant={target === 0 ? 'primary' : 'secondary'} disabled={target !== 0} onClick={() => setTarget(2)}>
          Rozpleť a zkopíruj
        </Button>
        <Button icon="restart" variant={done ? 'primary' : 'ghost'} disabled={target === 0} onClick={() => setTarget(0)}>
          Znovu
        </Button>
      </div>
      <p className={s.twiceStatus} aria-live="polite">
        {status}
      </p>
    </>
  );
}

export function TwiceStored() {
  const reduced = useReducedMotionPref();
  const [mode, setMode] = useState<'repair' | 'copy'>('repair');
  return (
    <Figure
      title="Jedna informace, dvě vlákna"
      actions={
        <Segmented
          label="Ukázka"
          hideLabel
          value={mode}
          onChange={setMode}
          options={[
            { value: 'repair', label: 'Oprava' },
            { value: 'copy', label: 'Kopírování' },
          ]}
        />
      }
      legend={
        <Legend
          items={
            mode === 'copy'
              ? [
                  { label: 'původní vlákno', color: 'var(--backbone)', shape: 'line' },
                  { label: 'nově postavené vlákno', color: 'var(--accent)', shape: 'line' },
                ]
              : [
                  { label: 'vlákno DNA', color: 'var(--backbone)', shape: 'line' },
                  { label: 'báze doplněná podle partnera', color: 'transparent', outline: 'var(--accent)' },
                ]
          }
        />
      }
    >
      <div className={s.twice}>{mode === 'repair' ? <RepairScene reduced={reduced} /> : <CopyScene reduced={reduced} />}</div>
    </Figure>
  );
}
