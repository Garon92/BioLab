import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from 'react';
import { animate } from 'framer-motion';
import { Button, Figure, Segmented, SequenceView, Term } from '@/components';
import { useElementSize, useReducedMotionPref } from '@/lib/hooks';
import { createRng } from '@/lib/random';
import s from './chromozomy.module.css';

type Part = 'p' | 'q' | 'centromera' | 'telomera' | 'chromatidy';
type State = 'before' | 'after';

const CEN = 0.36;
const MAX_SPLAY = 6;

const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** Obrys jednoho raménka od centromery (x = 0) směrem dir; r = poloměr, n = poloviční šířka krčku. */
function armPath(len: number, r: number, dir: 1 | -1): string {
  const n = r * 0.48;
  const k = Math.min(len * 0.2, r * 1.5);
  const X = (v: number) => dir * v;
  const sweep = dir === 1 ? 1 : 0;
  return [
    `M 0 ${-n}`,
    `C ${X(k * 0.5)} ${-n} ${X(k * 0.5)} ${-r} ${X(k)} ${-r}`,
    `L ${X(len - r)} ${-r}`,
    `A ${r} ${r} 0 0 ${sweep} ${X(len - r)} ${r}`,
    `L ${X(k)} ${r}`,
    `C ${X(k * 0.5)} ${r} ${X(k * 0.5)} ${n} 0 ${n}`,
    'Z',
  ].join(' ');
}

const PART_INFO: Record<Part, { title: string; text: ReactNode }> = {
  p: {
    title: 'Raménko p (krátké)',
    text: 'Kratší z obou ramének. Písmeno p je z francouzského petit, malý. Proužky se na raménkách číslují od centromery ke koncům: β-globin leží v proužku 11p15.4, tedy na krátkém raménku chromozomu 11.',
  },
  q: {
    title: 'Raménko q (dlouhé)',
    text: 'Delší raménko. Písmeno q prostě následuje v abecedě po p. Gen CFTR leží v proužku 7q31.2 – na dlouhém raménku chromozomu 7.',
  },
  centromera: {
    title: 'Centromera',
    text: (
      <>
        Zúžené místo, kde se po replikaci drží sesterské chromatidy pohromadě. Při dělení se na ni přes bílkovinný{' '}
        <Term id="kinetochor">kinetochor</Term> upnou vlákna dělicího vřeténka a odtáhnou chromatidy k pólům buňky. Tvoří ji dlouhé úseky
        opakující se DNA.
      </>
    ),
  },
  telomera: {
    title: 'Telomery',
    text: 'Konce chromozomu tvoří dlouhá řada opakování krátké sekvence TTAGGG: u člověka typicky 5 až 15 tisíc párů bází, tedy asi 800 až 2\u00a0500 opakování. Telomera chrání konec DNA, aby ho buňka nepovažovala za zlom. Ve většině tělních buněk se při každém dělení trochu zkrátí.',
  },
  chromatidy: {
    title: 'Chromatidy',
    text: '',
  },
};

export function Anatomy() {
  const [state, setState] = useState<State>('before');
  const [part, setPart] = useState<Part>('centromera');
  const [progress, setProgress] = useState(0);
  const reduced = useReducedMotionPref();
  const [ref, size] = useElementSize<HTMLDivElement>();
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const anim = useRef<{ stop: () => void } | null>(null);

  useEffect(() => {
    const target = state === 'after' ? 1 : 0;
    anim.current?.stop();
    if (reduced) {
      setProgress(target);
      return;
    }
    anim.current = animate(progress, target, {
      duration: 1.1,
      ease: [0.4, 0, 0.2, 1],
      onUpdate: (v) => setProgress(v),
    });
    return () => anim.current?.stop();
    // progress je výchozí bod animace, ne závislost
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state, reduced]);

  // geometrie v pixelech podle šířky panelu
  const W = Math.max(300, Math.min(660, size.width || 560));
  const H = W < 420 ? 214 : 236;
  const r = W < 420 ? 13 : 16; // poloměr chromatidy
  const L = W * 0.74;
  const x0 = (W - L) / 2;
  const cenX = x0 + CEN * L;
  const cy = H / 2 + 4;
  const pLen = CEN * L;
  const qLen = (1 - CEN) * L;
  const sep = smooth(0, 0.6, progress);
  const splay = smooth(0.55, 1, progress) * MAX_SPLAY;
  const off = sep * (r + 2.5);

  const bands = useMemo(() => {
    const rng = createRng(31);
    const out: { at: number; w: number }[] = [];
    let p = 0.05;
    while (p < 0.95) {
      const w = 0.015 + rng.next() * 0.035;
      if (Math.abs(p - CEN) > 0.05) out.push({ at: p, w });
      p += w + 0.04 + rng.next() * 0.06;
    }
    return out;
  }, []);

  const pPath = armPath(pLen, r, -1);
  const qPath = armPath(qLen, r, 1);
  const chromatids = sep > 0.001 ? [0, 1] : [0];

  const hi = (p: Part) => part === p;

  const renderArm = (i: number, arm: 'p' | 'q') => {
    const dirSign = i === 0 ? -1 : 1; // horní chromatida nahoru, dolní dolů
    const angle = arm === 'p' ? -dirSign * splay : dirSign * splay;
    const path = arm === 'p' ? pPath : qPath;
    const len = arm === 'p' ? pLen : qLen;
    const clip = `${uid}-${i}-${arm}`;
    const sign = arm === 'p' ? -1 : 1;
    return (
      <g key={arm} transform={`rotate(${angle})`}>
        <clipPath id={clip}>
          <path d={path} />
        </clipPath>
        <g clipPath={`url(#${clip})`} onClick={() => setPart(arm)} style={{ cursor: 'pointer' }}>
          <rect x={arm === 'p' ? -len : 0} y={-r} width={len} height={r * 2} style={{ fill: 'var(--origin-other)' }} />
          {bands
            .filter((b) => (arm === 'p' ? b.at < CEN : b.at > CEN))
            .map((b, j) => {
              const from = arm === 'p' ? (CEN - b.at - b.w) * L : (b.at - CEN) * L;
              return <rect key={j} x={arm === 'p' ? -from - b.w * L : from} y={-r} width={b.w * L} height={r * 2} style={{ fill: 'var(--ink)', opacity: 0.16 }} />;
            })}
          {/* opakování TTAGGG na konci – jemné proužky */}
          {[3, 6, 9, 12].map((d) => (
            <line key={d} x1={sign * (len - d)} x2={sign * (len - d)} y1={-r} y2={r} strokeWidth={1} style={{ stroke: 'var(--surface)', opacity: 0.7 }} />
          ))}
          {hi('telomera') && <rect x={arm === 'p' ? -len : len - 15} y={-r} width={15} height={r * 2} style={{ fill: 'var(--highlight)', opacity: 0.9 }} />}
        </g>
        <path
          d={path}
          fill="none"
          strokeWidth={hi(arm) || (hi('chromatidy') && sep > 0.5) ? 2.4 : 1}
          style={{ stroke: hi(arm) || (hi('chromatidy') && sep > 0.5) ? 'var(--accent)' : 'var(--ink)', strokeOpacity: hi(arm) || hi('chromatidy') ? 1 : 0.45 }}
          pointerEvents="none"
        />
        {/* klikací konec = telomera */}
        <circle cx={sign * (len - r * 0.6)} cy={0} r={r * 1.1} fill="transparent" onClick={() => setPart('telomera')} style={{ cursor: 'pointer' }} />
      </g>
    );
  };

  const tipY = (i: number, arm: 'p' | 'q') => {
    const dirSign = i === 0 ? -1 : 1;
    const angle = ((arm === 'p' ? -dirSign : dirSign) * splay * Math.PI) / 180;
    const len = (arm === 'p' ? pLen : qLen) - r * 0.4;
    const sx = arm === 'p' ? -1 : 1;
    return { x: cenX + sx * len * Math.cos(angle), y: cy + dirSign * off + sx * len * Math.sin(angle) };
  };
  const topTipL = tipY(0, 'p');
  const topTipR = tipY(0, 'q');
  // spodní okraj tvaru (dolní chromatida) – popisky ramének ho sledují
  const lowP = tipY(chromatids.length - 1, 'p').y;
  const lowQ = tipY(chromatids.length - 1, 'q').y;
  const bottomY = Math.max(lowP, lowQ, cy + off) + r + 24;
  // celek se svisle vystředí: bez replikace je tvar nižší
  const shiftY = (1 - sep) * 26;
  const labelY = 22;
  // na úzkém panelu by se popisky telomer překrývaly s centromerou – dáme je o řádek níž, ke krajům
  const narrowScene = W < 460;
  const teloY = narrowScene ? labelY + 20 : labelY;
  const teloL = narrowScene ? 4 : x0 + 4;
  const teloR = narrowScene ? W - 4 : x0 + L - 4;

  const chromInfo =
    state === 'after'
      ? 'Po replikaci tvoří chromozom dvě sesterské chromatidy (1 a 2) – dvě stejné molekuly DNA spojené v centromeře. Pořád je to jeden chromozom: buňka má dál 46 chromozomů, ale 92 chromatid. Při mitóze se chromatidy rozejdou a každá nová buňka dostane jednu.'
      : 'Před replikací je chromozom jedna chromatida, tedy jedna souvislá molekula DNA. Takhle vypadá většinu života buňky – jen ne stažený jako tady, ale rozvolněný.';

  const info: { title: string; text: ReactNode } =
    part === 'chromatidy' ? { title: state === 'after' ? 'Dvě sesterské chromatidy' : 'Jedna chromatida', text: chromInfo } : PART_INFO[part];

  const partButtons: { id: Part; label: string }[] = [
    { id: 'telomera', label: 'telomery' },
    { id: 'p', label: 'raménko p' },
    { id: 'centromera', label: 'centromera' },
    { id: 'q', label: 'raménko q' },
    { id: 'chromatidy', label: state === 'after' ? 'chromatidy' : 'chromatida' },
  ];

  return (
    <Figure
      title="Stavba chromozomu"
      actions={
        <Segmented
          label="Stav chromozomu"
          hideLabel
          value={state}
          onChange={setState}
          options={[
            { value: 'before', label: 'před replikací' },
            { value: 'after', label: 'po replikaci' },
          ]}
        />
      }
      caption="Chromozom je tu kreslený stažený, aby byly vidět jeho části. Proužky jsou jen schematické."
    >
      <div className={s.anatomy}>
        <div ref={ref} className={s.anatomyScene}>
          <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} className={s.anatomySvg} role="img" aria-label={`Chromozom ${state === 'after' ? 'po replikaci: dvě sesterské chromatidy spojené v centromeře' : 'před replikací: jedna chromatida'}`}>
            <g transform={`translate(0 ${shiftY})`}>
            {/* popisky nahoře */}
            <SceneLabel x={teloL} y={teloY} anchor="start" text="telomera" active={hi('telomera')} onClick={() => setPart('telomera')} />
            <SceneLabel x={teloR} y={teloY} anchor="end" text="telomera" active={hi('telomera')} onClick={() => setPart('telomera')} />
            <SceneLabel x={cenX} y={labelY} anchor="middle" text="centromera" active={hi('centromera')} onClick={() => setPart('centromera')} />
            <Leader x1={teloL + 10} y1={teloY + 6} x2={topTipL.x} y2={topTipL.y - r + 2} active={hi('telomera')} />
            <Leader x1={teloR - 10} y1={teloY + 6} x2={topTipR.x} y2={topTipR.y - r + 2} active={hi('telomera')} />
            <Leader x1={cenX} y1={labelY + 6} x2={cenX} y2={cy - off - r * 0.48 - 4} active={hi('centromera')} />

            <g transform={`translate(${cenX} ${cy})`}>
              {chromatids.map((i) => (
                <g key={i} transform={`translate(0 ${i === 0 ? -off : off})`}>
                  {renderArm(i, 'p')}
                  {renderArm(i, 'q')}
                </g>
              ))}
              {/* soudržnost v centromeře */}
              {sep > 0.05 && (
                <rect x={-r * 0.32} y={-off} width={r * 0.64} height={off * 2} rx={r * 0.3} style={{ fill: 'var(--ink-2)', opacity: Math.min(1, sep * 1.5) }} pointerEvents="none" />
              )}
              <rect
                x={-r * 0.9}
                y={-off - r * 0.9}
                width={r * 1.8}
                height={off * 2 + r * 1.8}
                rx={r * 0.9}
                fill="transparent"
                strokeWidth={2.4}
                strokeDasharray={hi('centromera') ? undefined : '0 1'}
                style={{ stroke: hi('centromera') ? 'var(--accent)' : 'transparent', cursor: 'pointer' }}
                onClick={() => setPart('centromera')}
              />
            </g>

            {/* popisky dole */}
            <SceneLabel x={cenX - pLen / 2} y={bottomY} anchor="middle" text="raménko p" active={hi('p')} onClick={() => setPart('p')} />
            <SceneLabel x={cenX + qLen / 2} y={bottomY} anchor="middle" text="raménko q" active={hi('q')} onClick={() => setPart('q')} />
            {state === 'after' && sep > 0.6 && (
              <g style={{ opacity: smooth(0.6, 0.9, progress) }}>
                <text x={x0 + L + 2} y={cy - off + 4} fontSize={12} className={s.sceneNum}>
                  1
                </text>
                <text x={x0 + L + 2} y={cy + off + 4} fontSize={12} className={s.sceneNum}>
                  2
                </text>
              </g>
            )}
            </g>
          </svg>
        </div>

        <div className={s.partBar} role="group" aria-label="Části chromozomu">
          {partButtons.map((b) => (
            <Button key={b.id} size="sm" pressed={part === b.id} onClick={() => setPart(b.id)}>
              {b.label}
            </Button>
          ))}
        </div>

        <div className={s.partCard} aria-live="polite">
          <div className={s.partCardHead}>
            <span className={s.partTitle}>{info.title}</span>
            <span className={s.partCount}>
              {state === 'after' ? '46 chromozomů = 92 chromatid' : '46 chromozomů = 46 chromatid'}
            </span>
          </div>
          <p className={s.partText}>{info.text}</p>
          {part === 'telomera' && (
            <div className={s.telo}>
              <SequenceView seq="TTAGGGTTAGGGTTAGGG" group={6} startLabel="…" endLabel="→ konec" label="Opakování TTAGGG na konci chromozomu" />
            </div>
          )}
        </div>
      </div>
    </Figure>
  );
}

function SceneLabel({
  x,
  y,
  text,
  anchor,
  active,
  onClick,
}: {
  x: number;
  y: number;
  text: string;
  anchor: 'start' | 'middle' | 'end';
  active: boolean;
  onClick: () => void;
}) {
  return (
    <text
      x={x}
      y={y}
      textAnchor={anchor}
      fontSize={13}
      className={s.sceneLabel}
      data-active={active}
      onClick={onClick}
      aria-hidden="true"
    >
      {text}
    </text>
  );
}

function Leader({ x1, y1, x2, y2, active }: { x1: number; y1: number; x2: number; y2: number; active: boolean }) {
  return (
    <line
      x1={x1}
      y1={y1}
      x2={x2}
      y2={y2}
      strokeWidth={active ? 1.6 : 1}
      strokeDasharray={active ? undefined : '3 3'}
      style={{ stroke: active ? 'var(--accent)' : 'var(--ink-3)' }}
      pointerEvents="none"
    />
  );
}
