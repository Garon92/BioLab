import { useRef, useState } from 'react';
import { Figure, StepPlayer } from '@/components';
import { BASES, complement, type DnaBase } from '@/lib/genetics/dna';
import { HBB_CDS } from '@/lib/genetics/genes';
import { useElementSize, useRafLoop, useReducedMotionPref, useStepper } from '@/lib/hooks';
import { clamp01, easeInOut, lerp, useInView, useTween } from './anim';
import { baseLength, baseShape, pointsAttr, sugarPentagon } from './shapes';
import s from './dvousroubovice.module.css';

const STEPS = [
  {
    title: 'Nukleotid – jedna stavební kostka',
    text: 'Každý článek DNA má tři části: fosfát, cukr deoxyribózu a jednu ze čtyř bází. Uhlíky cukru se číslují s čárkou: na uhlík 1′ se váže báze, uhlíky 3′ a 5′ se napojují na fosfáty.',
  },
  {
    title: 'Čtyři báze, dva tvary',
    text: 'A a G jsou puriny se dvěma kruhy, C a T pyrimidiny s jedním kruhem. Pořadí těchto čtyř „písmen“ je celý zápis dědičné informace.',
  },
  {
    title: 'Vlákno: cukr – fosfát – cukr',
    text: 'Fosfát dalšího nukleotidu se naváže na skupinu OH na 3′ uhlíku předchozího cukru. Vznikne pevná kostra a báze trčí do strany. Horní konec vlákna má volný fosfát na uhlíku 5′ (5′ konec), dolní volnou skupinu OH na uhlíku 3′ (3′ konec).',
  },
  {
    title: 'Druhé vlákno běží opačně',
    text: 'Partnerské vlákno je otočené vzhůru nohama: jeho 5′ konec je dole. Vlákna jsou protiběžná – jedno se čte shora dolů, druhé zdola nahoru.',
  },
  {
    title: 'Páry drží vodíkové můstky',
    text: 'Proti A stojí vždy T a drží je 2 vodíkové můstky, proti G vždy C se 3 můstky. Purin s pyrimidinem dají pokaždé stejnou šířku příčky.',
  },
  {
    title: 'Stočení do šroubovice',
    text: 'Celý žebřík se stočí do pravotočivé šroubovice. Na jednu otáčku připadá asi 10,5 páru bází – stejně jako u 3D modelu nahoře.',
  },
] as const;

const LEFT: DnaBase[] = ['A', 'G', 'C', 'T'];
const RIGHT: DnaBase[] = LEFT.map((b) => complement(b) as DnaBase);
const SIDE = 13; // strana kruhu báze
const X0 = 27; // začátek báze od středu cukru
const GAP = 16;
const C3: [number, number] = [-13.75, 9.99];
const C4: [number, number] = [-13.75, -9.99];
const C5: [number, number] = [-22, -22];
const P: [number, number] = [-22, -37];
const ROW = 72;
const Y0 = 92;
const SUGAR = sugarPentagon(0, 0, 17);

interface NT {
  x: number;
  y: number;
  s: number;
  r: number;
  o: number;
}

function tipOffset(b: DnaBase): number {
  return X0 + baseLength(b, SIDE);
}

const PAIR_D = tipOffset('A') + tipOffset('T') + GAP;

function rowLayout(W: number, scale: number, gap: number, y: number): NT[] {
  const widths = LEFT.map((b) => (33 + tipOffset(b)) * scale);
  const total = widths.reduce((a, b) => a + b, 0) + gap * (LEFT.length - 1);
  let x = (W - total) / 2;
  return widths.map((w) => {
    const nt = { x: x + 33 * scale, y, s: scale, r: 0, o: 1 };
    x += w + gap;
    return nt;
  });
}

/**
 * Úzká obrazovka (telefon): scéna je kreslená v šířce 460, ale výřez se stáhne jen na obsah
 * všech kroků (VIEW_NARROW), takže se celá kresba zvětší asi o pětinu. Řada nukleotidů a vzdálené
 * druhé vlákno jsou proto o kousek sevřenější, aby se do výřezu vešly.
 */
const VIEW_NARROW = { x: 42, y: 16, w: 376, h: 370 };

function geometry(W: number) {
  const narrow = W < 600;
  const XL = narrow ? 128 : 232;
  return {
    narrow,
    XL,
    XR_FAR: narrow ? 340 : 486,
    XR: XL + PAIR_D,
    single: { x: narrow ? 221 : 262, y: narrow ? 198 : 226, s: narrow ? 1.85 : 2.3, r: 0, o: 1 },
    row: rowLayout(W, narrow ? 0.9 : 1.3, narrow ? 10 : 26, 232),
  };
}

type Geo = ReturnType<typeof geometry>;

/**
 * Vodorovný posun výřezu („kamera“) v kroku: v krocích 3–5 drží vlákno, resp. žebřík uprostřed
 * scény. Bez něj by samotné vlákno v kroku 3 viselo u levého okraje (místo je připravené pro
 * partnera, který přijede až v dalším kroku) – na telefonu hodně nápadně.
 */
function panAt(step: number, g: Geo, W: number): number {
  if (step < 2 || step > 4) return 0;
  // šipka a popisky konců vlevo od vlákna (na širší scéně i nápis „5′→3′“)
  const edge = g.narrow ? 58 : 110;
  const left = g.XL - edge;
  const right = step === 2 ? g.XL + tipOffset('A') : (step === 3 ? g.XR_FAR : g.XR) + edge;
  const viewCenter = g.narrow ? VIEW_NARROW.x + VIEW_NARROW.w / 2 : W / 2;
  return (left + right) / 2 - viewCenter;
}

function panTween(t: number, g: Geo, W: number): number {
  const a = Math.floor(t);
  const b = Math.min(STEPS.length - 1, a + 1);
  return lerp(panAt(a, g, W), panAt(b, g, W), easeInOut(clamp01(t - a)));
}

/** rozmístění 8 nukleotidů (L0–L3, R0–R3) v daném kroku */
function layoutAt(step: number, g: Geo): NT[] {
  const left: NT[] = LEFT.map((_, k) => {
    if (step === 0) return k === 0 ? g.single : { ...g.row[k], o: 0 };
    if (step === 1) return g.row[k];
    if (step >= 5) return { x: g.XL, y: Y0 + ROW * k, s: 1, r: 0, o: 0 };
    return { x: g.XL, y: Y0 + ROW * k, s: 1, r: 0, o: 1 };
  });
  const right: NT[] = RIGHT.map((_, k) => {
    const y = Y0 + ROW * k;
    if (step <= 2) return { x: g.XR_FAR + 80, y, s: 1, r: 180, o: 0 };
    if (step === 3) return { x: g.XR_FAR, y, s: 1, r: 180, o: 1 };
    if (step === 4) return { x: g.XR, y, s: 1, r: 180, o: 1 };
    return { x: g.XR, y, s: 1, r: 180, o: 0 };
  });
  return [...left, ...right];
}

function interpolate(t: number, g: Geo): NT[] {
  const a = Math.floor(t);
  const b = Math.min(STEPS.length - 1, a + 1);
  const f = easeInOut(clamp01(t - a));
  const la = layoutAt(a, g);
  const lb = layoutAt(b, g);
  return la.map((p, i) => ({
    x: lerp(p.x, lb[i].x, f),
    y: lerp(p.y, lb[i].y, f),
    s: lerp(p.s, lb[i].s, f),
    r: lerp(p.r, lb[i].r, f),
    o: lerp(p.o, lb[i].o, f),
  }));
}

function mapPt(nt: NT, lx: number, ly: number): [number, number] {
  const a = (nt.r * Math.PI) / 180;
  const c = Math.cos(a);
  const sn = Math.sin(a);
  return [nt.x + nt.s * (lx * c - ly * sn), nt.y + nt.s * (lx * sn + ly * c)];
}

/** jeden nukleotid: tvary se otáčejí, písmena zůstávají rovně */
function Nucleotide({ base, nt, ohOpacity, narrow }: { base: DnaBase; nt: NT; ohOpacity: number; narrow: boolean }) {
  if (nt.o <= 0.01) return null;
  const shape = baseShape(base, X0, SIDE);
  const [px, py] = mapPt(nt, P[0], P[1]);
  const [lx, ly] = mapPt(nt, shape.letterX, 0);
  const [ox, oy] = mapPt(nt, -25, 32);
  // písmena mají spodní mez, i když je nukleotid zmenšený (na telefonu aspoň 11–12 px,
  // na tabletu aspoň asi 11 px)
  const fs = narrow ? 15 * Math.max(nt.s, 1) : 14 * nt.s;
  const fsP = Math.max(9.5 * nt.s, narrow ? 15 : 11);
  const fsOH = Math.max(8.5 * nt.s, narrow ? 14 : 10.5);
  return (
    <g opacity={nt.o}>
      <g transform={`translate(${nt.x} ${nt.y}) rotate(${nt.r}) scale(${nt.s})`}>
        <line x1={C4[0]} y1={C4[1]} x2={C5[0]} y2={C5[1]} strokeWidth={2.4} style={{ stroke: 'var(--ink-3)' }} />
        <line x1={C5[0]} y1={C5[1]} x2={P[0]} y2={P[1]} strokeWidth={2.4} style={{ stroke: 'var(--ink-3)' }} />
        <line x1={17} y1={0} x2={X0} y2={0} strokeWidth={2.4} style={{ stroke: 'var(--ink-3)' }} />
        {ohOpacity > 0.01 && (
          <line x1={C3[0]} y1={C3[1]} x2={-21} y2={22} strokeWidth={2.4} opacity={ohOpacity} style={{ stroke: 'var(--ink-3)' }} />
        )}
        <circle cx={P[0]} cy={P[1]} r={11} strokeWidth={1.6} style={{ fill: 'var(--surface-3)', stroke: 'var(--ink-2)' }} />
        <polygon points={pointsAttr(SUGAR)} strokeWidth={1.6} strokeLinejoin="round" style={{ fill: 'var(--backbone)', stroke: 'var(--ink-3)' }} />
        {shape.rings.map((ring, i) => (
          <polygon key={i} points={pointsAttr(ring)} strokeWidth={1.6} strokeLinejoin="round" style={{ fill: BASES[base].color, stroke: 'var(--surface)' }} />
        ))}
      </g>
      <text x={px} y={py + fsP * 0.38} fontSize={fsP} fontWeight={700} textAnchor="middle" style={{ fill: 'var(--ink)' }}>
        P
      </text>
      <text x={lx} y={ly + fs * 0.36} fontSize={fs} fontWeight={750} textAnchor="middle" style={{ fill: BASES[base].ink }}>
        {base}
      </text>
      {ohOpacity > 0.01 && (
        <text x={ox} y={oy + fsOH * 0.353} fontSize={fsOH} fontWeight={650} textAnchor="middle" opacity={ohOpacity} style={{ fill: 'var(--ink-2)' }}>
          OH
        </text>
      )}
    </g>
  );
}

const TWIST_SEQ = HBB_CDS.slice(0, 14);
const TWIST_PARTNER = complement(TWIST_SEQ);

/** pseudo-3D žebřík, který se stáčí (twist 0 = plochý, 1 = šroubovice) */
function TwistLadder({ W, twist, phase, opacity, narrow }: { W: number; twist: number; phase: number; opacity: number; narrow: boolean }) {
  if (opacity <= 0.01) return null;
  const cx = W / 2 - (narrow ? 30 : 40);
  const Rl = narrow ? 62 : 74;
  const y0 = 46;
  const dy = 22.5;
  const pts = TWIST_SEQ.split('').map((_, i) => {
    const a = twist * i * ((2 * Math.PI) / 10.5) + phase * twist;
    return { y: y0 + i * dy, x1: cx + Rl * Math.cos(a), x2: cx - Rl * Math.cos(a), z: Math.sin(a) };
  });
  const segs: JSX.Element[] = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const p = pts[i];
    const q = pts[i + 1];
    const z1 = (p.z + q.z) / 2;
    segs.push(
      <line key={`a${i}`} x1={p.x1} y1={p.y} x2={q.x1} y2={q.y} strokeWidth={6} strokeLinecap="round" opacity={0.35 + 0.65 * ((z1 + 1) / 2)} style={{ stroke: 'var(--backbone)' }} />,
      <line key={`b${i}`} x1={p.x2} y1={p.y} x2={q.x2} y2={q.y} strokeWidth={6} strokeLinecap="round" opacity={0.35 + 0.65 * ((1 - z1) / 2)} style={{ stroke: 'var(--backbone)' }} />,
    );
  }
  const turnTop = pts[0].y;
  const turnBottom = y0 + 10.5 * dy;
  const bx = cx + Rl + (narrow ? 20 : 30);
  return (
    <g opacity={opacity}>
      {pts.map((p, i) => {
        const mid = (p.x1 + p.x2) / 2;
        const top = TWIST_SEQ[i] as DnaBase;
        const bottom = TWIST_PARTNER[i] as DnaBase;
        return (
          <g key={i}>
            <line x1={p.x1} y1={p.y} x2={mid} y2={p.y} strokeWidth={7} opacity={0.35 + 0.65 * ((p.z + 1) / 2)} style={{ stroke: BASES[top].color }} />
            <line x1={mid} y1={p.y} x2={p.x2} y2={p.y} strokeWidth={7} opacity={0.35 + 0.65 * ((1 - p.z) / 2)} style={{ stroke: BASES[bottom].color }} />
          </g>
        );
      })}
      {segs}
      <g opacity={clamp01(twist * 1.4 - 0.4)}>
        <path d={`M${bx - 6},${turnTop} H${bx} V${turnBottom} H${bx - 6}`} fill="none" strokeWidth={1.5} style={{ stroke: 'var(--ink-2)' }} />
        <text x={bx + 8} y={(turnTop + turnBottom) / 2 - 8} fontSize={narrow ? 16 : 14} fontWeight={650} style={{ fill: 'var(--ink)' }}>
          1 otáčka
        </text>
        <text x={bx + 8} y={(turnTop + turnBottom) / 2 + 12} fontSize={narrow ? 15 : 13} style={{ fill: 'var(--ink-2)' }}>
          ≈ 10,5 páru bází
        </text>
      </g>
    </g>
  );
}

export function NucleotideSteps() {
  const reduced = useReducedMotionPref();
  const stepper = useStepper({ count: STEPS.length, intervalMs: 5200 });
  const t = useTween(stepper.index, reduced ? 0 : 950);
  const [ref, size] = useElementSize<HTMLDivElement>();
  const W = size.width > 0 && size.width < 560 ? 460 : 640;
  const H = 400;
  const g = geometry(W);
  const nts = interpolate(t, g);
  const pan = panTween(t, g, W);
  const fsLabel = g.narrow ? 16 : 14;

  const inView = useInView(ref);
  // plynulé otáčení šroubovice v posledním kroku
  const [phase, setPhase] = useState(0);
  const phaseRef = useRef(0);
  useRafLoop(
    (dt) => {
      phaseRef.current += dt * 0.9;
      setPhase(phaseRef.current);
    },
    !reduced && inView && t > 4.98,
  );

  const near = (k: number) => clamp01(1 - Math.abs(t - k) / 0.55);
  const strandL = clamp01((t - 1.4) / 0.6) * (1 - clamp01((t - 4) / 0.5));
  const strandR = nts[4].o;
  const bondsO = clamp01((t - 3.5) / 0.5) * (1 - clamp01((t - 4) / 0.4));
  const ladderO = clamp01((t - 4.2) / 0.6);
  const twist = easeInOut(clamp01((t - 4.2) / 0.8));
  const single = nts[0];

  const links = (side: 'L' | 'R') => {
    const out: JSX.Element[] = [];
    for (let k = 0; k < 3; k++) {
      const from = side === 'L' ? nts[k] : nts[4 + k + 1];
      const to = side === 'L' ? nts[k + 1] : nts[4 + k];
      const [x1, y1] = mapPt(from, C3[0], C3[1]);
      const [x2, y2] = mapPt(to, P[0], P[1]);
      const o = side === 'L' ? strandL : strandR;
      if (o > 0.01) out.push(<line key={side + k} x1={x1} y1={y1} x2={x2} y2={y2} strokeWidth={2.4} opacity={o} style={{ stroke: 'var(--ink-3)' }} />);
    }
    return out;
  };

  const XL = g.XL;
  const XRcur = nts[4].x;

  return (
    <Figure title="Z čeho je vlákno DNA">
      <div ref={ref} className={s.nucleoScene}>
        <svg
          viewBox={g.narrow ? `${VIEW_NARROW.x + pan} ${VIEW_NARROW.y} ${VIEW_NARROW.w} ${VIEW_NARROW.h}` : `${pan} 0 ${W} ${H}`}
          width="100%"
          role="img"
          aria-label={`${STEPS[stepper.index].title}. ${STEPS[stepper.index].text}`}
          style={{ overflow: 'hidden' }}
        >
          {/* spoje kostry pod nukleotidy */}
          {links('L')}
          {links('R')}

          {/* vodíkové můstky */}
          {bondsO > 0.01 &&
            LEFT.map((b, k) => {
              const y = Y0 + ROW * k;
              const lt = XL + tipOffset(b);
              const rt = XRcur - tipOffset(RIGHT[k]);
              const ys = BASES[b].hBonds === 3 ? [-8, 0, 8] : [-5, 5];
              return ys.map((dy) => (
                <line key={`${k}-${dy}`} x1={lt + 2} x2={rt - 2} y1={y + dy} y2={y + dy} strokeWidth={2} strokeDasharray="3 2.5" opacity={bondsO} style={{ stroke: 'var(--ink)' }} />
              ));
            })}

          {LEFT.map((b, k) => (
            <Nucleotide key={`L${k}`} base={b} nt={nts[k]} narrow={g.narrow} ohOpacity={k === 3 ? 1 : 1 - clamp01((t - 1.3) / 0.6)} />
          ))}
          {RIGHT.map((b, k) => (
            <Nucleotide key={`R${k}`} base={b} nt={nts[4 + k]} narrow={g.narrow} ohOpacity={k === 0 ? 1 : 0} />
          ))}

          {/* krok 1: popisky nukleotidu */}
          {near(0) > 0.01 && (
            <g opacity={near(0)} style={{ fontSize: fsLabel }}>
              {(() => {
                const [px, py] = mapPt(single, P[0], P[1]);
                const [s1x, s1y] = mapPt(single, 5.25, 16.17);
                const [s2x, s2y] = mapPt(single, 15, 30);
                const [stx, sty] = mapPt(single, 16, 38);
                const [bx, by] = mapPt(single, baseShape('A', X0, SIDE).letterX - 10, -20);
                const [c1x, c1y] = mapPt(single, 18, -5);
                const [c3x, c3y] = mapPt(single, -8, 26);
                const [c5x, c5y] = mapPt(single, C5[0], C5[1]);
                return (
                  <>
                    <line x1={px - 30} y1={py} x2={px - 14} y2={py} strokeWidth={1.2} style={{ stroke: 'var(--ink-3)' }} />
                    <text x={px - 34} y={py + 5} textAnchor="end" fontWeight={650}>
                      fosfát
                    </text>
                    <line x1={s1x + 2} y1={s1y + 3} x2={s2x} y2={s2y} strokeWidth={1.2} style={{ stroke: 'var(--ink-3)' }} />
                    <text x={stx} y={sty + 4} fontWeight={650}>
                      deoxyribóza
                    </text>
                    <text x={stx} y={sty + 22} style={{ fill: 'var(--ink-2)' }}>
                      (cukr)
                    </text>
                    <line x1={bx} y1={by - 6} x2={bx} y2={by - 26} strokeWidth={1.2} style={{ stroke: 'var(--ink-3)' }} />
                    <text x={bx} y={by - 32} textAnchor="middle" fontWeight={650}>
                      báze (adenin)
                    </text>
                    <text x={c1x} y={c1y} fontSize={fsLabel - 2} fontWeight={700} style={{ fill: 'var(--accent)' }}>
                      1′
                    </text>
                    <text x={c3x} y={c3y} fontSize={fsLabel - 2} fontWeight={700} style={{ fill: 'var(--accent)' }}>
                      3′
                    </text>
                    <text x={c5x - 18} y={c5y + 4} fontSize={fsLabel - 2} fontWeight={700} style={{ fill: 'var(--accent)' }}>
                      5′
                    </text>
                  </>
                );
              })()}
            </g>
          )}

          {/* krok 2: puriny a pyrimidiny */}
          {near(1) > 0.01 && (
            <g opacity={near(1)} style={{ fontSize: fsLabel }}>
              {(() => {
                const r = g.row;
                const purL = r[0].x - 33 * r[0].s;
                const purR = r[1].x + tipOffset('G') * r[1].s;
                const pyrL = r[2].x - 33 * r[2].s;
                const pyrR = r[3].x + tipOffset('T') * r[3].s;
                const y = 232 - 82;
                return (
                  <>
                    <path d={`M${purL},${y + 10} V${y} H${purR} V${y + 10}`} fill="none" strokeWidth={1.4} style={{ stroke: 'var(--ink-3)' }} />
                    <text x={(purL + purR) / 2} y={y - 22} textAnchor="middle" fontWeight={700}>
                      puriny
                    </text>
                    <text x={(purL + purR) / 2} y={y - 6} textAnchor="middle" style={{ fill: 'var(--ink-2)' }}>
                      dva kruhy
                    </text>
                    <path d={`M${pyrL},${y + 10} V${y} H${pyrR} V${y + 10}`} fill="none" strokeWidth={1.4} style={{ stroke: 'var(--ink-3)' }} />
                    <text x={(pyrL + pyrR) / 2} y={y - 22} textAnchor="middle" fontWeight={700}>
                      pyrimidiny
                    </text>
                    <text x={(pyrL + pyrR) / 2} y={y - 6} textAnchor="middle" style={{ fill: 'var(--ink-2)' }}>
                      jeden kruh
                    </text>
                    {LEFT.map((b, k) => (
                      <text key={b} x={r[k].x + 12 * r[k].s} y={232 + 62} textAnchor="middle" fontSize={fsLabel - 1} style={{ fill: 'var(--ink-2)' }}>
                        {BASES[b].nameCs}
                      </text>
                    ))}
                  </>
                );
              })()}
            </g>
          )}

          {/* konce vláken a směr */}
          {strandL > 0.01 && (
            <g opacity={strandL} style={{ fontSize: fsLabel }}>
              <text x={XL - 22} y={Y0 - 60} textAnchor="middle" fontWeight={750} style={{ fill: 'var(--accent)' }}>
                5′
              </text>
              <text x={XL - 25} y={Y0 + ROW * 3 + 58} textAnchor="middle" fontWeight={750} style={{ fill: 'var(--accent)' }}>
                3′
              </text>
              <line x1={XL - 58} x2={XL - 58} y1={Y0 - 30} y2={Y0 + ROW * 3 + 20} strokeWidth={2} markerEnd="url(#nt-arrow)" style={{ stroke: 'var(--ink-2)' }} />
              {!g.narrow && (
                <text x={XL - 70} y={Y0 + ROW * 1.5} textAnchor="end" fontSize={13} style={{ fill: 'var(--ink-2)' }}>
                  5′→3′
                </text>
              )}
            </g>
          )}
          {strandR > 0.01 && (
            <g opacity={strandR} style={{ fontSize: fsLabel }}>
              <text x={XRcur + 25} y={Y0 - 52} textAnchor="middle" fontWeight={750} style={{ fill: 'var(--accent)' }}>
                3′
              </text>
              <text x={XRcur + 22} y={Y0 + ROW * 3 + 70} textAnchor="middle" fontWeight={750} style={{ fill: 'var(--accent)' }}>
                5′
              </text>
              <line x1={XRcur + 58} x2={XRcur + 58} y1={Y0 + ROW * 3 + 30} y2={Y0 - 20} strokeWidth={2} markerEnd="url(#nt-arrow)" style={{ stroke: 'var(--ink-2)' }} />
              {!g.narrow && (
                <text x={XRcur + 70} y={Y0 + ROW * 1.5} fontSize={13} style={{ fill: 'var(--ink-2)' }}>
                  5′→3′
                </text>
              )}
            </g>
          )}

          {/* počty můstků */}
          {bondsO > 0.01 && (
            <g opacity={bondsO} style={{ fontSize: g.narrow ? 15 : 13 }}>
              {LEFT.map((b, k) => (
                <text key={b} x={(XL + tipOffset(b) + XRcur - tipOffset(RIGHT[k])) / 2} y={Y0 + ROW * k + 30} textAnchor="middle" style={{ fill: 'var(--ink-2)' }}>
                  {BASES[b].hBonds} můstky
                </text>
              ))}
            </g>
          )}

          <TwistLadder W={W} twist={twist} phase={phase} opacity={ladderO} narrow={g.narrow} />

          <defs>
            <marker id="nt-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
              <path d="M0,0 L10,5 L0,10 z" style={{ fill: 'var(--ink-2)' }} />
            </marker>
          </defs>
        </svg>
      </div>
      {/* tlačítka hned pod scénou: délka vyprávění se mezi kroky mění a „Další krok“ by jinak uskakoval */}
      <StepPlayer stepper={stepper} steps={STEPS} narrationPosition="bottom" />
    </Figure>
  );
}
