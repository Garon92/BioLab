import { AnimatePresence, motion } from 'framer-motion';
import type { Origin } from '../scenarios';
import { OFILL, Particle, Tag, ZoneLabel, emitter, type SceneProps } from '../sceneKit';

type Mark = 'A' | 'B';

/** Cukerná značka na konci řetězce: A = trojúhelník, B = kolečko. Střed značky v 0,0. */
export function MarkGlyph({ mark, origin, size = 1 }: { mark: Mark; origin: Origin | null; size?: number }) {
  const fill = origin ? OFILL[origin] : 'var(--ink-2)';
  return mark === 'A' ? (
    <path d={`M0 ${-7 * size} L${6.6 * size} ${5 * size} L${-6.6 * size} ${5 * size} Z`} strokeWidth={1.5} strokeLinejoin="round" style={{ fill, stroke: 'var(--surface)' }} />
  ) : (
    <circle r={6 * size} strokeWidth={1.5} style={{ fill, stroke: 'var(--surface)' }} />
  );
}

/** Enzym (glykosyltransferáza) nese v „ústech“ svou cukernou značku. */
function EnzymeGlyph({ origin, mark }: { origin: Origin; mark: Mark }) {
  return (
    <g>
      <path d="M0 0 L8.5 -5 A10 10 0 1 0 8.5 5 Z" style={{ fill: OFILL[origin] }} />
      <g transform="translate(9 0)">
        <MarkGlyph mark={mark} origin={null} size={0.62} />
      </g>
    </g>
  );
}

/** Nefunkční (zkrácený) enzym – jen úlomek. */
function BrokenEnzymeGlyph({ origin }: { origin: Origin }) {
  return <path d="M-2 -9 A10 10 0 0 0 -2 9 L2 3 L-1 0 L3 -4 Z" strokeWidth={1.2} strokeDasharray="2 2" style={{ fill: OFILL[origin], stroke: 'var(--surface)' }} opacity={0.75} />;
}

export function AboScene({ w, h, mom, dad, reduced }: SceneProps) {
  const n = w < 420 ? 7 : w < 640 ? 9 : 11;
  const cx = w / 2;
  const topY = h * 0.5;
  const rx = w * 0.74;
  const ry = 200;
  const cy = topY + ry;
  const phiMax = Math.asin(Math.min(0.95, (w * 0.42) / rx));
  const stems = Array.from({ length: n }, (_, k) => {
    const phi = -phiMax + (2 * phiMax * k) / (n - 1);
    const bx = cx + rx * Math.sin(phi);
    const by = cy - ry * Math.cos(phi);
    const nx = ry * Math.sin(phi);
    const ny = -rx * Math.cos(phi);
    const len = Math.hypot(nx, ny);
    const ux = nx / len;
    const uy = ny / len;
    return { k, bx, by, ux, uy, ang: (Math.atan2(uy, ux) * 180) / Math.PI + 90 };
  });

  const parents: { o: Origin; a: string }[] = [
    { o: 'mom', a: mom },
    { o: 'dad', a: dad },
  ];
  const enz = parents.filter((p) => p.a === 'A' || p.a === 'B');
  const markerFor = (k: number) => (enz.length === 0 ? null : enz[k % enz.length]);
  const stemLen = 19;

  return (
    <g>
      <ZoneLabel x={w / 2} y={27} anchor="middle">
        výroba enzymů
      </ZoneLabel>
      {/* červená krvinka – výřez povrchu */}
      <ellipse
        cx={cx}
        cy={cy}
        rx={rx}
        ry={ry}
        strokeWidth={2}
        style={{ fill: 'color-mix(in oklab, var(--bad) 20%, var(--surface))', stroke: 'color-mix(in oklab, var(--bad) 55%, var(--surface))' }}
      />
      <Tag x={cx} y={h - 16}>
        červená krvinka
      </Tag>

      {stems.map((s) => {
        const m = markerFor(s.k);
        return (
          <g key={s.k} transform={`translate(${s.bx.toFixed(1)} ${s.by.toFixed(1)}) rotate(${s.ang.toFixed(1)})`}>
            <line x1={0} y1={0} x2={0} y2={m ? -stemLen - 3 : -stemLen} strokeWidth={2} strokeLinecap="round" style={{ stroke: 'var(--ink-3)' }} />
            <circle cy={-6.5} r={3.3} strokeWidth={1.3} style={{ fill: 'var(--surface)', stroke: 'var(--ink-3)' }} />
            <circle cy={-14} r={3.3} strokeWidth={1.3} style={{ fill: 'var(--surface)', stroke: 'var(--ink-3)' }} />
            <AnimatePresence initial={false}>
              {m && (
                <motion.g
                  key={`${m.o}${m.a}`}
                  initial={{ opacity: 0, scale: 0.2 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.2 }}
                  transition={{ duration: reduced ? 0 : 0.4, delay: reduced ? 0 : (s.k % 4) * 0.07 }}
                  style={{ transformBox: 'fill-box', transformOrigin: 'center' }}
                >
                  <g transform={`translate(0 ${-stemLen - 7})`}>
                    <MarkGlyph mark={m.a as Mark} origin={m.o} />
                  </g>
                </motion.g>
              )}
            </AnimatePresence>
          </g>
        );
      })}
      {/* uvnitř krvinky, ať se na úzkém displeji nepřekrývá s popisky enzymů nahoře */}
      {enz.length === 0 && (
        <Tag x={cx} y={topY + 42}>
          jen základní řetězec, žádná značka
        </Tag>
      )}

      {/* enzymy z obou kopií genu */}
      {parents.map(({ o, a }) => {
        const e = emitter(w, o);
        if (a === 'A' || a === 'B') {
          const mine = stems.filter((s) => markerFor(s.k)?.o === o);
          const targets = mine.filter((_, i) => i % Math.max(1, Math.round(mine.length / 3)) === 0).slice(0, 3);
          return targets.map((s, i) => {
            const tip = { x: s.bx + s.ux * (stemLen + 22), y: s.by + s.uy * (stemLen + 22) };
            return (
              <Particle
                key={`e${o}${s.k}-${w}-${mom}${dad}`}
                from={e}
                to={tip}
                ctrl={{ x: e.x, y: topY * 0.75 }}
                duration={3}
                phase={i / targets.length + (o === 'dad' ? 0.15 : 0)}
                reduced={reduced}
              >
                <EnzymeGlyph origin={o} mark={a} />
              </Particle>
            );
          });
        }
        return (
          <g key={`b${o}`}>
            {[0, 1].map((i) => (
              <Particle
                key={`x${o}${i}-${w}`}
                from={e}
                to={{ x: e.x, y: topY - 40 }}
                ctrl={{ x: e.x + (o === 'mom' ? -10 : 10), y: topY * 0.5 }}
                fate="degrade"
                stopAt={0.6}
                duration={2.6}
                phase={i * 0.5}
                reduced={reduced}
              >
                <BrokenEnzymeGlyph origin={o} />
              </Particle>
            ))}
            <Tag x={e.x} y={topY * 0.5 + 18}>
              nefunkční enzym
            </Tag>
            <Tag x={e.x} y={topY * 0.5 + 32} tone="muted">
              nic nepřidá
            </Tag>
          </g>
        );
      })}
    </g>
  );
}
