import { AnimatePresence, motion } from 'framer-motion';
import type { Origin } from '../scenarios';
import { OFILL, Particle, Tag, ZoneLabel, emitter, hash01, type SceneProps } from '../sceneKit';

/** Barva bílkoviny podle kopie genu; bez původu (legenda) neutrální. */
const fillOf = (origin: Origin | null) => (origin ? OFILL[origin] : 'var(--ink-2)');

/** Běžný huntingtin – složená bílkovina. */
export function HuntingtinGlyph({ origin }: { origin: Origin | null }) {
  return <path d="M-6 -2 Q-6 -7 -1 -6 Q4 -9 6 -3 Q8 3 2 5 Q-3 8 -6 3 Z" strokeWidth={1} style={{ fill: fillOf(origin), stroke: 'var(--surface)' }} />;
}

/** Mutovaný huntingtin: stejné tělo bílkoviny + dlouhý řetízek glutaminů (polyQ). */
export function PolyQGlyph({ origin }: { origin: Origin | null }) {
  const beads = [0, 1, 2, 3, 4, 5];
  return (
    <g>
      {beads.map((i) => (
        <circle key={i} cx={7 + i * 4.2} cy={i % 2 ? 2 : -2} r={2.3} strokeWidth={0.8} style={{ fill: fillOf(origin), stroke: 'var(--surface)' }} />
      ))}
      <path d="M-6 -2 Q-6 -7 -1 -6 Q4 -9 6 -3 Q8 3 2 5 Q-3 8 -6 3 Z" strokeWidth={1} style={{ fill: fillOf(origin), stroke: 'var(--surface)' }} />
    </g>
  );
}

interface Dendrite {
  d: string;
  fork: string;
}

function dendrites(cx: number, cy: number, rx: number, ry: number, w: number, h: number): Dendrite[] {
  const out: Dendrite[] = [];
  const specs = [
    { a: 200, len: 0.95 },
    { a: 160, len: 0.85 },
    { a: 240, len: 0.7 },
    { a: 300, len: 0.7 },
    { a: 340, len: 0.9 },
    { a: 20, len: 1.05 },
  ];
  for (const s of specs) {
    const rad = (s.a * Math.PI) / 180;
    const sx = cx + Math.cos(rad) * rx * 0.92;
    const sy = cy - Math.sin(rad) * ry * 0.92;
    const L = Math.min(w * 0.22, 120) * s.len;
    let ex = sx + Math.cos(rad) * L;
    let ey = sy - Math.sin(rad) * L * 0.75;
    ex = Math.max(6, Math.min(w - 6, ex));
    ey = Math.max(30, Math.min(h - 6, ey));
    const mx = (sx + ex) / 2 + Math.sin(rad) * 10;
    const my = (sy + ey) / 2 + Math.cos(rad) * 10;
    const fx = mx + Math.cos(rad + 0.7) * L * 0.42;
    const fy = my - Math.sin(rad + 0.7) * L * 0.32;
    out.push({
      d: `M${sx.toFixed(1)} ${sy.toFixed(1)} Q${mx.toFixed(1)} ${my.toFixed(1)} ${ex.toFixed(1)} ${ey.toFixed(1)}`,
      fork: `M${mx.toFixed(1)} ${my.toFixed(1)} L${Math.max(6, Math.min(w - 6, fx)).toFixed(1)} ${Math.max(30, fy).toFixed(1)}`,
    });
  }
  return out;
}

export function HdScene({ w, h, mom, dad, reduced }: SceneProps) {
  const cx = w / 2;
  const cy = h * 0.6;
  const rx = Math.min(130, w * 0.3);
  const ry = 60;
  const parents: { o: Origin; a: string }[] = [
    { o: 'mom', a: mom },
    { o: 'dad', a: dad },
  ];
  const nH = parents.filter((p) => p.a === 'H').length;
  const damaged = nH > 0;
  const nuc = { x: cx - rx * 0.42, y: cy + 2 };
  const agg = { x: cx + rx * 0.4, y: cy + 6 };
  const dends = dendrites(cx, cy, rx, ry, w, h);

  // místa běžného huntingtinu v těle neuronu
  const spots = (o: Origin) =>
    [0, 1, 2].map((i) => {
      const seed = (o === 'mom' ? 10 : 40) + i * 3;
      return {
        x: cx + (hash01(seed) - 0.5) * rx * 1.1,
        y: cy - ry * 0.55 + hash01(seed + 1) * ry * 0.35 + (i === 2 ? ry * 0.75 : 0),
      };
    });

  // kousky shluku
  const pieces = parents.flatMap((p, pi) =>
    p.a === 'H'
      ? Array.from({ length: 6 }, (_, i) => {
          const j = pi * 6 + i;
          const ang = j * 2.4;
          const r = 3 + 3.4 * Math.sqrt(j);
          return { key: `${p.o}${i}`, o: p.o, x: agg.x + Math.cos(ang) * r, y: agg.y + Math.sin(ang) * r * 0.8, rot: hash01(j + 7) * 360 };
        })
      : [],
  );

  return (
    <g>
      <ZoneLabel x={w / 2} y={27} anchor="middle">
        nervová buňka (neuron)
      </ZoneLabel>
      {/* dendrity a axon */}
      {dends.map((d, i) => (
        <g key={i}>
          <path d={d.d} fill="none" strokeWidth={7} strokeLinecap="round" style={{ stroke: 'var(--line-strong)' }} strokeDasharray={damaged ? '26 7 9 9' : undefined} />
          <path d={d.fork} fill="none" strokeWidth={4} strokeLinecap="round" style={{ stroke: 'var(--line-strong)' }} opacity={damaged ? 0.35 : 1} />
        </g>
      ))}
      {/* tělo neuronu */}
      <ellipse cx={cx} cy={cy} rx={rx} ry={ry} strokeWidth={2} style={{ fill: 'var(--surface-2)', stroke: 'var(--line-strong)' }} />
      <ellipse cx={nuc.x} cy={nuc.y} rx={Math.min(32, rx * 0.3)} ry={24} strokeWidth={1.3} strokeDasharray="4 3" style={{ fill: 'var(--surface)', stroke: 'var(--ink-3)' }} />
      <text x={nuc.x} y={nuc.y + 4} fontSize={10.5} textAnchor="middle" style={{ fill: 'var(--ink-3)' }}>
        jádro
      </text>

      {/* běžný huntingtin pracuje v buňce */}
      {parents.map(({ o, a }) =>
        a === 'h'
          ? spots(o).map((p, i) => (
              <motion.g
                key={`n${o}${i}`}
                initial={false}
                animate={reduced ? { x: p.x, y: p.y } : { x: [p.x, p.x + 3, p.x], y: [p.y, p.y - 3, p.y] }}
                transition={reduced ? { duration: 0 } : { duration: 2.4 + i * 0.4, repeat: Infinity, ease: 'easeInOut' }}
              >
                <HuntingtinGlyph origin={o} />
              </motion.g>
            ))
          : null,
      )}

      {/* shluk škodlivé bílkoviny */}
      <AnimatePresence initial={false}>
        {damaged && (
          <motion.circle
            key="halo"
            cx={agg.x}
            cy={agg.y}
            initial={{ r: 0, opacity: 0 }}
            animate={{ r: 14 + nH * 6, opacity: 0.14 }}
            exit={{ r: 0, opacity: 0 }}
            transition={{ duration: reduced ? 0 : 0.5 }}
            style={{ fill: 'var(--ink)' }}
          />
        )}
      </AnimatePresence>
      <AnimatePresence initial={false}>
        {pieces.map((p) => (
          <motion.g
            key={p.key}
            initial={{ opacity: 0, scale: 0.3 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.3 }}
            transition={{ duration: reduced ? 0 : 0.4 }}
            style={{ transformBox: 'fill-box', transformOrigin: 'center' }}
          >
            <g transform={`translate(${p.x.toFixed(1)} ${p.y.toFixed(1)}) rotate(${p.rot.toFixed(0)}) scale(0.8)`}>
              <PolyQGlyph origin={p.o} />
            </g>
          </motion.g>
        ))}
      </AnimatePresence>
      {damaged && (
        <Tag x={agg.x} y={cy + ry + 18}>
          shluky škodlivého huntingtinu
        </Tag>
      )}
      <Tag x={w / 2} y={h - 8} tone={damaged ? 'ink' : 'muted'}>
        {damaged ? 'neuron se postupně poškozuje' : 'zdravý neuron'}
      </Tag>

      {/* výroba z obou kopií */}
      {parents.map(({ o, a }) => {
        const e = emitter(w, o);
        if (a === 'h') {
          return spots(o).map((p, i) => (
            <Particle key={`ph${o}${i}-${w}-${mom}${dad}`} from={e} to={p} ctrl={{ x: e.x, y: cy - ry - 30 }} duration={3.2} phase={i / 3 + (o === 'dad' ? 0.12 : 0)} reduced={reduced}>
              <HuntingtinGlyph origin={o} />
            </Particle>
          ));
        }
        return [0, 1, 2].map((i) => (
          <Particle key={`pq${o}${i}-${w}-${mom}${dad}`} from={e} to={agg} ctrl={{ x: e.x, y: cy - ry - 20 }} duration={3.4} phase={i / 3 + (o === 'dad' ? 0.2 : 0)} reduced={reduced}>
            <PolyQGlyph origin={o} />
          </Particle>
        ));
      })}
    </g>
  );
}
