import { AnimatePresence, motion } from 'framer-motion';
import type { Origin } from '../scenarios';
import { OFILL, Particle, Tag, ZoneLabel, emitter, type SceneProps } from '../sceneKit';

/** HbA = kolečko, HbS = zakulacený čtvereček („lepivé“ místo). Bez původu (legenda) neutrální barvou. */
export function HbGlyph({ origin, kind }: { origin: Origin | null; kind: 'A' | 'S' }) {
  const fill = origin ? OFILL[origin] : 'var(--ink-2)';
  return kind === 'A' ? (
    <circle r={4.4} strokeWidth={1} style={{ fill, stroke: 'var(--surface)' }} />
  ) : (
    <rect x={-4.2} y={-4.2} width={8.4} height={8.4} rx={1.6} strokeWidth={1} style={{ fill, stroke: 'var(--surface)' }} />
  );
}

function discPath(rx: number, ry: number): string {
  return `M${-rx} 0 A${rx} ${ry} 0 1 0 ${rx} 0 A${rx} ${ry} 0 1 0 ${-rx} 0 Z`;
}

function sicklePath(rx: number, ry: number): string {
  const t = rx * 0.98;
  return [
    `M${-t} ${ry * 0.15}`,
    `Q${-t * 0.6} ${-ry * 1.25} 0 ${-ry * 1.2}`,
    `Q${t * 0.6} ${-ry * 1.25} ${t} ${ry * 0.15}`,
    `Q${t * 0.95} ${ry * 0.4} ${t * 0.85} ${ry * 0.22}`,
    `Q${t * 0.5} ${-ry * 0.45} 0 ${-ry * 0.45}`,
    `Q${-t * 0.5} ${-ry * 0.45} ${-t * 0.85} ${ry * 0.22}`,
    `Q${-t * 0.95} ${ry * 0.4} ${-t} ${ry * 0.15}`,
    'Z',
  ].join(' ');
}

interface Mol {
  o: Origin;
  kind: 'A' | 'S';
}

/** Složení hemoglobinu v jedné krvince (12 molekul) podle alel. */
function molecules(mom: string, dad: string): Mol[] {
  const kindOf = (a: string): 'A' | 'S' => (a === 'S' ? 'S' : 'A');
  if (mom === dad) return Array.from({ length: 12 }, (_, i) => ({ o: i % 2 === 0 ? 'mom' : 'dad', kind: kindOf(mom) }));
  // nosič: zhruba 60 % HbA a 40 % HbS
  const aFrom: Origin = mom === 'A' ? 'mom' : 'dad';
  const sFrom: Origin = aFrom === 'mom' ? 'dad' : 'mom';
  const pattern = [0, 1, 0, 0, 1, 0, 1, 0, 0, 1, 0, 1];
  return pattern.map((p) => (p === 0 ? { o: aFrom, kind: 'A' } : { o: sFrom, kind: 'S' }));
}

export function SickleScene({ w, h, mom, dad, reduced }: SceneProps) {
  const nCells = w < 460 ? 2 : 3;
  const sickle = mom === 'S' && dad === 'S';
  const cy = h * 0.6;
  const spacing = w / (nCells + 1);
  const rx = Math.min(82, spacing * 0.42);
  const ry = rx * 0.62;
  const mols = molecules(mom, dad);
  const tilt = [-14, 9, -6];

  // poloha molekul: v kulaté krvince rozptýlené, v srpku seřazené do vláken
  const posDisc = (i: number, c: number) => {
    const r = Math.sqrt((i + 0.5) / 12) * 0.74;
    const th = i * 2.39996 + c * 1.3;
    return { x: rx * r * Math.cos(th), y: ry * r * Math.sin(th) };
  };
  const posFiber = (i: number) => {
    const row = i % 2;
    const t = Math.floor(i / 2) / 5; // 0…1 podél vlákna
    const x = (-0.72 + 1.44 * t) * rx;
    const yMid = -ry * 0.4 - ry * 0.42 * (1 - Math.pow(2 * t - 1, 2));
    return { x, y: yMid + (row ? 4.5 : -4.5) };
  };

  return (
    <g>
      <ZoneLabel x={w / 2} y={27} anchor="middle">
        výroba hemoglobinu
      </ZoneLabel>
      <ZoneLabel x={8} y={h - 10}>
        krev
      </ZoneLabel>
      {Array.from({ length: nCells }, (_, c) => {
        const x = spacing * (c + 1);
        return (
          <g key={c} transform={`translate(${x.toFixed(1)} ${cy.toFixed(1)})`}>
          <motion.g
            initial={false}
            animate={{ rotate: sickle ? tilt[c] : 0 }}
            transition={{ duration: reduced ? 0 : 0.7 }}
            style={{ transformBox: 'fill-box', transformOrigin: 'center' }}
          >
            <AnimatePresence initial={false}>
              <motion.path
                key={sickle ? 'sickle' : 'disc'}
                d={sickle ? sicklePath(rx, ry) : discPath(rx, ry)}
                initial={{ opacity: 0, scale: 0.92 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 1.04 }}
                transition={{ duration: reduced ? 0 : 0.6 }}
                strokeWidth={2}
                style={{
                  fill: 'color-mix(in oklab, var(--bad) 20%, var(--surface))',
                  stroke: 'color-mix(in oklab, var(--bad) 55%, var(--surface))',
                  transformBox: 'fill-box',
                  transformOrigin: 'center',
                }}
              />
            </AnimatePresence>
            {!sickle && <ellipse rx={rx * 0.5} ry={ry * 0.42} style={{ fill: 'color-mix(in oklab, var(--bad) 30%, var(--surface))' }} opacity={0.6} />}
            {mols.map((m, i) => {
              const p = sickle ? posFiber(i) : posDisc(i, c);
              return (
                <motion.g key={i} initial={false} animate={{ x: p.x, y: p.y }} transition={{ duration: reduced ? 0 : 0.8, ease: [0.2, 0.7, 0.2, 1] }}>
                  <HbGlyph origin={m.o} kind={m.kind} />
                </motion.g>
              );
            })}
            {sickle && (
              <path
                d={`M${(-0.72 * rx).toFixed(1)} ${(-ry * 0.4).toFixed(1)} Q0 ${(-ry * 1.24).toFixed(1)} ${(0.72 * rx).toFixed(1)} ${(-ry * 0.4).toFixed(1)}`}
                fill="none"
                strokeWidth={1.4}
                strokeDasharray="1 3"
                style={{ stroke: 'var(--ink-2)' }}
              />
            )}
          </motion.g>
          </g>
        );
      })}
      {/* na úzké scéně výš, ať se nepřekrývá s popiskem „krev“ vlevo dole */}
      <Tag x={w / 2} y={nCells === 2 ? h - 32 : h - 12}>
        {sickle ? 'srpky ucpávají drobné cévy' : mom !== dad ? 'oba hemoglobiny vedle sebe, krvinky kulaté' : 'kulaté, pružné krvinky'}
      </Tag>

      {(['mom', 'dad'] as const).map((o) => {
        const e = emitter(w, o);
        const kind = (o === 'mom' ? mom : dad) === 'S' ? 'S' : 'A';
        return [0, 1, 2].map((i) => {
          const c = o === 'mom' ? i % nCells : nCells - 1 - (i % nCells);
          const tx = spacing * (c + 1) + (i - 1) * rx * 0.25;
          return (
            <Particle key={`p${o}${i}-${w}-${mom}${dad}`} from={e} to={{ x: tx, y: cy - ry * 0.2 }} ctrl={{ x: e.x, y: cy - ry - 40 }} duration={3} phase={i / 3 + (o === 'dad' ? 0.16 : 0)} reduced={reduced}>
              <HbGlyph origin={o} kind={kind} />
            </Particle>
          );
        });
      })}
    </g>
  );
}
