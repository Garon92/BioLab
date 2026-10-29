import { AnimatePresence, motion } from 'framer-motion';
import { CF_THRESHOLD, type Origin } from '../scenarios';
import { Bilayer, OFILL, Particle, Tag, ZoneLabel, emitter, type SceneProps } from '../sceneKit';
import s from '../dominance.module.css';

const SLOTS = 6;

/** Kanál CFTR: dvě podjednotky kolem póru, střed v 0,0. */
function Channel({ origin }: { origin: Origin }) {
  return (
    <g>
      <rect x={-12.5} y={-22} width={10} height={44} rx={4.5} strokeWidth={1.2} style={{ fill: OFILL[origin], stroke: 'var(--surface)' }} />
      <rect x={2.5} y={-22} width={10} height={44} rx={4.5} strokeWidth={1.2} style={{ fill: OFILL[origin], stroke: 'var(--surface)' }} />
    </g>
  );
}

function GhostChannel() {
  return <rect x={-12.5} y={-22} width={25} height={44} rx={6} fill="none" strokeWidth={1.2} strokeDasharray="3 3" style={{ stroke: 'var(--ink-3)' }} />;
}

/** Hotová bílkovina CFTR na cestě do membrány. */
export function CftrGlyph({ origin }: { origin: Origin }) {
  return (
    <g>
      <rect x={-7} y={-9} width={6} height={18} rx={3} style={{ fill: OFILL[origin] }} />
      <rect x={1} y={-9} width={6} height={18} rx={3} style={{ fill: OFILL[origin] }} />
    </g>
  );
}

/** Špatně složená bílkovina – zmačkaný chuchvalec. */
export function MisfoldedGlyph({ origin }: { origin: Origin }) {
  return <path d="M-8 -5 L-3 -9 L0 -3 L6 -8 L5 0 L9 5 L2 4 L-2 9 L-5 3 L-9 2 Z" strokeWidth={1} style={{ fill: OFILL[origin], stroke: 'var(--surface)' }} opacity={0.85} />;
}

export function IonGlyph() {
  return (
    <g>
      <circle r={5.2} strokeWidth={1.4} style={{ fill: 'var(--surface)', stroke: 'var(--ink-2)' }} />
      <path d="M-2.6 0h5.2" strokeWidth={1.5} style={{ stroke: 'var(--ink-2)' }} />
    </g>
  );
}

/** Molekula vody (kapka). */
export function WaterGlyph() {
  return <path d="M0 -6 C3 -2 4.5 0.5 4.5 2.4 A4.5 4.5 0 0 1 -4.5 2.4 C-4.5 0.5 -3 -2 0 -6 Z" strokeWidth={1.2} style={{ fill: 'var(--surface)', stroke: 'var(--ink-3)' }} />;
}

/** Spodní okraj hlenu je vlnitý; stejná struktura cesty pro tenkou i tlustou vrstvu → plynulý přechod. */
function mucusPath(w: number, top: number, depth: number): string {
  const n = 12;
  const seg = w / n;
  let d = `M0 ${top} H${w} V${top + depth}`;
  for (let i = n; i > 0; i--) {
    const xa = i * seg;
    const xb = (i - 1) * seg;
    const amp = i % 2 ? 4 + depth * 0.06 : -(4 + depth * 0.06);
    d += ` Q${((xa + xb) / 2).toFixed(1)} ${(top + depth + amp).toFixed(1)} ${xb.toFixed(1)} ${top + depth}`;
  }
  return `${d} Z`;
}

export function CfScene({ w, h, mom, dad, reduced }: SceneProps) {
  const mY = Math.round(h * 0.54);
  const x0 = w * 0.13;
  const x1 = w * 0.87;
  const slotX = (k: number) => x0 + ((x1 - x0) * k) / (SLOTS - 1);
  const owner = (k: number): Origin => (k % 2 === 0 ? 'mom' : 'dad');
  const works: Record<Origin, boolean> = { mom: mom === 'N', dad: dad === 'N' };
  const fn = (works.mom ? 0.5 : 0) + (works.dad ? 0.5 : 0);
  const thin = fn >= CF_THRESHOLD;
  const slots = Array.from({ length: SLOTS }, (_, k) => k);
  const present = slots.filter((k) => works[owner(k)]);
  const mucusTop = mY + 16;
  const depth = thin ? 34 : 84;
  const ciliaY = mY + 16;

  return (
    <g>
      {/* vnitřek buňky */}
      <rect x={0} y={0} width={w} height={mY} style={{ fill: 'var(--surface-2)' }} opacity={0.7} />
      <ZoneLabel x={w / 2} y={27} anchor="middle">
        uvnitř buňky
      </ZoneLabel>

      {/* hlen a řasinky pod membránou */}
      <motion.path
        initial={false}
        animate={{ d: mucusPath(w, mucusTop, depth) }}
        transition={{ duration: reduced ? 0 : 0.9, ease: [0.2, 0.7, 0.2, 1] }}
        style={{ fill: thin ? 'var(--surface-3)' : 'color-mix(in oklab, var(--ink-3) 42%, var(--surface-3))' }}
      />
      {Array.from({ length: Math.floor(w / 13) }, (_, i) => {
        const x = 7 + i * 13;
        return (
          <path
            key={i}
            d={`M${x} ${ciliaY} q3 9 0 18`}
            fill="none"
            strokeWidth={1.4}
            strokeLinecap="round"
            className={thin ? s.cilium : s.ciliumStuck}
            style={{ stroke: 'var(--ink-3)', animationDelay: `${(i % 7) * -0.23}s` }}
          />
        );
      })}
      <Tag x={w / 2} y={thin ? mucusTop + depth + 18 : mucusTop + depth - 14} tone="ink">
        {thin ? 'řídký hlen – řasinky ho snadno odsunou' : 'hustý, lepkavý hlen – řasinky se v něm zaseknou'}
      </Tag>
      <ZoneLabel x={8} y={h - 10}>
        venku: dýchací cesty
      </ZoneLabel>

      <Bilayer w={w} y={mY} />

      {/* kanály v membráně */}
      {slots.map((k) => (
        <g key={`ghost${k}`} transform={`translate(${slotX(k)} ${mY})`}>
          <GhostChannel />
        </g>
      ))}
      <AnimatePresence initial={false}>
        {present.map((k) => (
          <motion.g
            key={`ch${k}`}
            initial={{ opacity: 0, scale: 0.4 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.4 }}
            transition={{ duration: reduced ? 0 : 0.45, delay: reduced ? 0 : (k % 3) * 0.08 }}
            style={{ transformBox: 'fill-box', transformOrigin: 'center' }}
          >
            <g transform={`translate(${slotX(k)} ${mY})`}>
              <Channel origin={owner(k)} />
            </g>
          </motion.g>
        ))}
      </AnimatePresence>

      {/* chloridy proudí ven funkčními kanály */}
      {present.map((k, i) => (
        <Particle key={`ion${k}-${w}`} from={{ x: slotX(k), y: mY - 46 }} to={{ x: slotX(k), y: mY + 50 }} duration={1.9} phase={(i * 0.37) % 1} reduced={reduced}>
          <IonGlyph />
        </Particle>
      ))}
      {/* za chloridy jde voda – hlen zůstává řídký */}
      {present.map((k, i) => (
        <Particle
          key={`w${k}-${w}`}
          from={{ x: slotX(k) + 13, y: mY + 18 }}
          to={{ x: slotX(k) + 22, y: mY + 62 }}
          duration={2.3}
          phase={(i * 0.37 + 0.45) % 1}
          reduced={reduced}
        >
          <WaterGlyph />
        </Particle>
      ))}
      {present.length > 0 ? (
        <>
          <Tag x={slotX(present[0]) + 16} y={mY - 27} anchor="start">
            kanál CFTR
          </Tag>
          {/* popisek iontů vlevo od proudu pod membránou – nahoře by kolidoval s popisky nefunkční kopie */}
          <Tag x={slotX(present[0]) - 10} y={mY + 42} anchor="end" tone="muted">
            Cl⁻
          </Tag>
        </>
      ) : (
        <Tag x={w / 2} y={mY - 28}>
          žádný funkční kanál
        </Tag>
      )}

      {/* výroba bílkoviny z obou kopií genu */}
      {(['mom', 'dad'] as const).map((o) => {
        const e = emitter(w, o);
        const mine = slots.filter((k) => owner(k) === o);
        if (works[o]) {
          return mine.map((k, i) => (
            <Particle
              key={`p${o}${k}-${w}-${mom}${dad}`}
              from={e}
              to={{ x: slotX(k), y: mY - 30 }}
              ctrl={{ x: e.x, y: mY * 0.55 }}
              duration={3.1}
              phase={i / mine.length + (o === 'dad' ? 0.17 : 0)}
              reduced={reduced}
            >
              <CftrGlyph origin={o} />
            </Particle>
          ));
        }
        return (
          <g key={`bad${o}`}>
            {[0, 1].map((i) => (
              <Particle
                key={`d${o}${i}-${w}`}
                from={e}
                to={{ x: e.x + (o === 'mom' ? 14 : -14), y: mY - 30 }}
                ctrl={{ x: e.x, y: mY * 0.5 }}
                fate="degrade"
                stopAt={0.5}
                duration={2.6}
                phase={i * 0.5}
                reduced={reduced}
              >
                <MisfoldedGlyph origin={o} />
              </Particle>
            ))}
            <Tag x={e.x} y={mY * 0.5 + 22}>
              špatně složený CFTR
            </Tag>
            <Tag x={e.x} y={mY * 0.5 + 36} tone="muted">
              buňka ho rozloží
            </Tag>
          </g>
        );
      })}
    </g>
  );
}
