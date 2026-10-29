import { AnimatePresence, motion } from 'framer-motion';
import { fhLdlFold, type Origin } from '../scenarios';
import { Bilayer, OFILL, Particle, Tag, ZoneLabel, emitter, hash01, type SceneProps } from '../sceneKit';
import { MisfoldedGlyph } from './CfScene';

const SLOTS = 6;

/** Receptor LDLR: stopka přes membránu a „miska“ směrem do krve. Střed v místě membrány. */
function Receptor({ origin }: { origin: Origin }) {
  return (
    <g>
      <rect x={-2.6} y={-20} width={5.2} height={34} rx={2.6} style={{ fill: OFILL[origin] }} />
      <path d="M-12 31 Q-12 15 0 15 Q12 15 12 31" fill="none" strokeWidth={5} strokeLinecap="round" style={{ stroke: OFILL[origin] }} />
    </g>
  );
}

function GhostReceptor() {
  return (
    <g fill="none" strokeWidth={1.2} strokeDasharray="3 3" style={{ stroke: 'var(--ink-3)' }}>
      <rect x={-3} y={-20} width={6} height={34} rx={3} />
      <path d="M-12 31 Q-12 15 0 15 Q12 15 12 31" />
    </g>
  );
}

function ReceptorGlyph({ origin }: { origin: Origin }) {
  return (
    <g transform="scale(0.7)">
      <rect x={-2.6} y={-14} width={5.2} height={20} rx={2.6} style={{ fill: OFILL[origin] }} />
      <path d="M-11 14 Q-11 2 0 2 Q11 2 11 14" fill="none" strokeWidth={5} strokeLinecap="round" style={{ stroke: OFILL[origin] }} />
    </g>
  );
}

/** Částice LDL (nese cholesterol). */
export function LdlGlyph({ r = 7.5 }: { r?: number }) {
  return (
    <g>
      <circle r={r} strokeWidth={1.5} style={{ fill: 'var(--surface)', stroke: 'var(--ink-2)' }} />
      <circle r={r * 0.5} style={{ fill: 'var(--ink-3)' }} opacity={0.55} />
    </g>
  );
}

export function FhScene({ w, h, mom, dad, reduced }: SceneProps) {
  const mY = Math.round(h * 0.38);
  const x0 = w * 0.13;
  const x1 = w * 0.87;
  const slotX = (k: number) => x0 + ((x1 - x0) * k) / (SLOTS - 1);
  const owner = (k: number): Origin => (k % 2 === 0 ? 'mom' : 'dad');
  const works: Record<Origin, boolean> = { mom: mom === 'N', dad: dad === 'N' };
  const slots = Array.from({ length: SLOTS }, (_, k) => k);
  const present = slots.filter((k) => works[owner(k)]);
  const fold = fhLdlFold(present.length === SLOTS ? 2 : present.length > 0 ? 1 : 0);
  const count = Math.round(5 * fold);
  const bloodTop = mY + 15;
  const ldl = Array.from({ length: 30 }, (_, i) => ({
    i,
    x: 14 + hash01(i + 3) * (w - 28),
    y: bloodTop + 46 + hash01(i + 71) * (h - bloodTop - 92),
    dx: (hash01(i + 13) - 0.5) * 16,
    dy: (hash01(i + 29) - 0.5) * 10,
    dur: 3 + hash01(i + 5) * 2.5,
  })).slice(0, count);

  return (
    <g>
      <rect x={0} y={0} width={w} height={mY} style={{ fill: 'var(--surface-2)' }} opacity={0.7} />
      <ZoneLabel x={w / 2} y={27} anchor="middle">
        jaterní buňka
      </ZoneLabel>
      <rect x={0} y={bloodTop} width={w} height={h - bloodTop} style={{ fill: 'color-mix(in oklab, var(--bad) 13%, var(--surface))' }} />
      <ZoneLabel x={8} y={h - 10}>
        krev
      </ZoneLabel>
      <g transform={`translate(${w - 12} ${h - 14})`}>
        <Tag x={-16} y={4} anchor="end" tone="muted">
          LDL s cholesterolem
        </Tag>
        <LdlGlyph r={6} />
      </g>

      {/* LDL volně v krvi – čím méně receptorů, tím víc ho zůstane */}
      <AnimatePresence initial={false}>
        {ldl.map((p) => (
          <motion.g
            key={p.i}
            initial={{ opacity: 0, scale: 0.3 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.3 }}
            transition={{ duration: reduced ? 0 : 0.5, delay: reduced ? 0 : (p.i % 6) * 0.05 }}
            style={{ transformBox: 'fill-box', transformOrigin: 'center' }}
          >
            <motion.g
              initial={false}
              animate={reduced ? { x: p.x, y: p.y } : { x: [p.x, p.x + p.dx, p.x], y: [p.y, p.y + p.dy, p.y] }}
              transition={reduced ? { duration: 0 } : { duration: p.dur, repeat: Infinity, ease: 'easeInOut' }}
            >
              <LdlGlyph />
            </motion.g>
          </motion.g>
        ))}
      </AnimatePresence>

      <Bilayer w={w} y={mY} />
      {slots.map((k) => (
        <g key={`g${k}`} transform={`translate(${slotX(k)} ${mY})`}>
          <GhostReceptor />
        </g>
      ))}
      <AnimatePresence initial={false}>
        {present.map((k) => (
          <motion.g
            key={`r${k}`}
            initial={{ opacity: 0, scale: 0.4 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.4 }}
            transition={{ duration: reduced ? 0 : 0.45, delay: reduced ? 0 : (k % 3) * 0.08 }}
            style={{ transformBox: 'fill-box', transformOrigin: 'center' }}
          >
            <g transform={`translate(${slotX(k)} ${mY})`}>
              <Receptor origin={owner(k)} />
            </g>
          </motion.g>
        ))}
      </AnimatePresence>
      {present.length > 0 ? (
        <Tag x={slotX(present[0]) + 15} y={mY - 26} anchor="start">
          receptor LDLR
        </Tag>
      ) : (
        <Tag x={w / 2} y={mY - 26}>
          žádný funkční receptor
        </Tag>
      )}

      {/* receptor zachytí LDL a vtáhne ho do buňky */}
      {present.map((k, i) => (
        <Particle
          key={`u${k}-${w}`}
          from={{ x: slotX(k) + (k % 2 ? 18 : -18), y: h - 40 }}
          to={{ x: slotX(k), y: mY - 30 }}
          ctrl={{ x: slotX(k), y: mY + 60 }}
          duration={3.6}
          phase={(i * 0.31) % 1}
          reduced={reduced}
        >
          <LdlGlyph r={6.5} />
        </Particle>
      ))}

      {/* výroba receptorů */}
      {(['mom', 'dad'] as const).map((o) => {
        const e = emitter(w, o);
        const mine = slots.filter((k) => owner(k) === o);
        if (works[o]) {
          return mine.map((k, i) => (
            <Particle
              key={`p${o}${k}-${w}-${mom}${dad}`}
              from={e}
              to={{ x: slotX(k), y: mY - 26 }}
              ctrl={{ x: e.x, y: mY * 0.6 }}
              duration={2.9}
              phase={i / mine.length + (o === 'dad' ? 0.2 : 0)}
              reduced={reduced}
            >
              <ReceptorGlyph origin={o} />
            </Particle>
          ));
        }
        return (
          <g key={`b${o}`}>
            {[0, 1].map((i) => (
              <Particle
                key={`d${o}${i}-${w}`}
                from={e}
                to={{ x: e.x + (o === 'mom' ? 12 : -12), y: mY - 26 }}
                ctrl={{ x: e.x, y: mY * 0.5 }}
                fate="degrade"
                stopAt={0.55}
                duration={2.6}
                phase={i * 0.5}
                reduced={reduced}
              >
                <MisfoldedGlyph origin={o} />
              </Particle>
            ))}
            <Tag x={e.x} y={mY * 0.5 + 12}>
              nefunkční receptor
            </Tag>
          </g>
        );
      })}
    </g>
  );
}
