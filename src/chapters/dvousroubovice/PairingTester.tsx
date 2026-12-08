import { useState, type KeyboardEvent } from 'react';
import { motion } from 'framer-motion';
import { Figure, Pill, Segmented } from '@/components';
import { BASES, DNA_BASES, type DnaBase } from '@/lib/genetics/dna';
import { useElementSize, useReducedMotionPref } from '@/lib/hooks';
import { WC_EDGE, evaluatePair, type PairEvaluation } from './logic';
import { baseShape, pointsAttr, sugarPentagon } from './shapes';
import s from './dvousroubovice.module.css';

const W = 380;
const H = 250;
const CY = 118;
const SIDE = 26;
const XS_L = 70; // střed levého cukru
const XS_R = 310; // střed pravého cukru
const X0 = 40; // od středu cukru k začátku báze
const SITE_DY = [-21, 0, 21];
/**
 * Na telefonu výřez ořízneme na kostru a báze (bez prázdných okrajů): atomy H, N, O jsou pak asi
 * o čtvrtinu větší a dají se přečíst.
 */
const VIEW_NARROW = '40 6 300 244';

function verdictText(l: DnaBase, r: DnaBase, ev: PairEvaluation): { tone: 'good' | 'bad'; label: string; text: string } {
  switch (ev.verdict) {
    case 'wc':
      return {
        tone: 'good',
        label: `${l}–${r} sedí`,
        text: `Purin s pyrimidinem mají přesně správnou šířku a vznikají ${ev.bonds} vodíkové můstky. Přesně takové páry v DNA najdeš.`,
      };
    case 'too-wide':
      return {
        tone: 'bad',
        label: 'Moc široké',
        text: 'Dva puriny se mezi vlákna nevejdou – narážejí do sebe a kostra by se v tomhle místě musela vyboulit.',
      };
    case 'too-narrow':
      return {
        tone: 'bad',
        label: 'Moc úzké',
        text: 'Dva pyrimidiny na sebe nedosáhnou – mezi nimi zůstane mezera a žádný můstek nevznikne.',
      };
    default:
      return ev.bonds === 0
        ? {
            tone: 'bad',
            label: 'Můstky nesedí',
            text: 'Šířka by seděla, ale proti vodíku stojí zase vodík a proti dusíku dusík. Báze se k sobě nemají čím přichytit.',
          }
        : {
            tone: 'bad',
            label: 'Můstky nesedí',
            text: `Šířka sedí, ale v téhle poloze vznikne můstek jen v ${ev.bonds} ze 3 míst. Pár se udrží, jen když se báze kousek posunou – je pak pokřivený a slabší. Polymeráza ho přesto občas postaví a opravné systémy takové páry hledají.`,
          };
  }
}

/** všechny možné verdikty – neviditelné kopie drží výšku rámečku, aby volby pod ním po klepnutí neuskakovaly */
const ALL_VERDICTS = [...new Map(DNA_BASES.flatMap((l) => DNA_BASES.map((r) => verdictText(l, r, evaluatePair(l, r)))).map((v) => [v.label + v.text, v])).values()];

function Site({ x, y, atom }: { x: number; y: number; atom: string }) {
  if (!atom) {
    return <circle cx={x} cy={y} r={2.6} style={{ fill: 'var(--ink-3)' }} />;
  }
  const donor = atom === 'H';
  return (
    <g>
      <circle cx={x} cy={y} r={8.5} strokeWidth={1.4} style={{ fill: donor ? 'var(--surface)' : 'var(--surface-3)', stroke: 'var(--ink-2)' }} />
      <text x={x} y={y + 3.8} fontSize={11} fontWeight={750} textAnchor="middle" style={{ fill: 'var(--ink)' }}>
        {atom}
      </text>
    </g>
  );
}

function SiteLegend() {
  const icon = (atom: string, donor: boolean) => (
    <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true">
      <circle cx="10" cy="10" r="8.5" strokeWidth="1.4" style={{ fill: donor ? 'var(--surface)' : 'var(--surface-3)', stroke: 'var(--ink-2)' }} />
      <text x="10" y="14" fontSize="11" fontWeight="750" textAnchor="middle" style={{ fill: 'var(--ink)' }}>
        {atom}
      </text>
    </svg>
  );
  return (
    <ul className={s.siteLegend} aria-label="Legenda">
      <li>
        {icon('H', true)} vodík, který báze nabízí
      </li>
      <li>
        {icon('O', false)}
        {icon('N', false)} atom, který vodík přijme
      </li>
      <li>
        <svg width="22" height="10" viewBox="0 0 22 10" aria-hidden="true">
          <line x1="1" x2="21" y1="5" y2="5" strokeWidth="2.4" strokeDasharray="4 3" style={{ stroke: 'var(--ink)' }} />
        </svg>
        vodíkový můstek
      </li>
      <li>
        <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true" strokeWidth="2.4" strokeLinecap="round" style={{ stroke: 'var(--bad)' }}>
          <line x1="2" x2="12" y1="2" y2="12" />
          <line x1="2" x2="12" y1="12" y2="2" />
        </svg>
        střet (dva vodíky nebo dva příjemci)
      </li>
    </ul>
  );
}

function BaseOnSugar({ base, side, reduced, showSites }: { base: DnaBase; side: 'L' | 'R'; reduced: boolean; showSites: boolean }) {
  const shape = baseShape(base, X0, SIDE);
  const sx = side === 'L' ? XS_L : XS_R;
  // pravá báze je zrcadlově otočená k levé
  const tr = side === 'L' ? `translate(${sx} ${CY})` : `translate(${sx} ${CY}) scale(-1 1)`;
  const letterX = side === 'L' ? sx + shape.letterX : sx - shape.letterX;
  const tipX = side === 'L' ? sx + shape.tipX : sx - shape.tipX;
  const sites = WC_EDGE[base];
  const dir = side === 'L' ? 1 : -1;
  return (
    <motion.g
      initial={reduced ? false : { opacity: 0, x: -24 * dir }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: reduced ? 0 : 0.35, ease: 'easeOut' }}
    >
      <g transform={tr}>
        <line x1={20} y1={0} x2={X0} y2={0} strokeWidth={3} style={{ stroke: 'var(--ink-3)' }} />
        {shape.rings.map((ring, i) => (
          <polygon key={i} points={pointsAttr(ring)} strokeWidth={2.4} strokeLinejoin="round" opacity={0.95} style={{ fill: BASES[base].color, stroke: 'var(--surface)' }} />
        ))}
      </g>
      <text x={letterX} y={CY + 8} fontSize={22} fontWeight={750} textAnchor="middle" style={{ fill: BASES[base].ink }}>
        {base}
      </text>
      {showSites && sites.map((site, i) => {
        const y = CY + SITE_DY[i];
        const x = tipX - dir * 3;
        return (
          <g key={i}>
            {i !== 1 && <line x1={tipX} y1={CY + Math.sign(SITE_DY[i]) * 13} x2={x} y2={y} strokeWidth={2} style={{ stroke: 'var(--ink-3)' }} />}
            <Site x={x} y={y} atom={site.atom} />
          </g>
        );
      })}
    </motion.g>
  );
}

export function PairingTester() {
  const reduced = useReducedMotionPref();
  const [sceneRef, scene] = useElementSize<HTMLDivElement>();
  const narrow = scene.width > 0 && scene.width < 420;
  const [left, setLeft] = useState<DnaBase>('A');
  const [right, setRight] = useState<DnaBase>('T');
  const ev = evaluatePair(left, right);
  const v = verdictText(left, right, ev);
  const tipL = XS_L + baseShape(left, X0, SIDE).tipX;
  const tipR = XS_R - baseShape(right, X0, SIDE).tipX;
  const opts = DNA_BASES.map((b) => ({ value: b, label: b, title: BASES[b].nameCs }));

  return (
    <Figure
      title="Které báze se k sobě hodí?"
      legend={<SiteLegend />}
      caption="Pohled shora na jednu příčku žebříku. Horní strana míří do velkého žlábku DNA, dolní do malého. Kostra drží oba cukry ve stálé vzdálenosti."
    >
      <div className={s.pairTester}>
        <div ref={sceneRef} className={s.pairTesterScene}>
          <svg viewBox={narrow ? VIEW_NARROW : `0 0 ${W} ${H}`} width="100%" role="img" aria-label={`Pár ${left}–${right}: ${v.label}. ${v.text}`} style={{ overflow: 'hidden' }}>
            {/* kostra – dva cukry ve stálé vzdálenosti */}
            {[XS_L, XS_R].map((x) => (
              <g key={x}>
                <line x1={x} x2={x} y1={20} y2={H - 46} strokeWidth={10} strokeLinecap="round" opacity={0.35} style={{ stroke: 'var(--backbone)' }} />
                <polygon points={pointsAttr(sugarPentagon(x, CY, 20))} strokeWidth={2} transform={x === XS_R ? `rotate(180 ${x} ${CY})` : undefined} style={{ fill: 'var(--backbone)', stroke: 'var(--ink-3)' }} />
              </g>
            ))}
            <text x={XS_L} y={H - 22} textAnchor="middle" fontSize={13} style={{ fill: 'var(--ink-2)' }}>
              kostra
            </text>
            <text x={XS_R} y={H - 22} textAnchor="middle" fontSize={13} style={{ fill: 'var(--ink-2)' }}>
              kostra
            </text>
            <path d={`M${XS_L},${H - 40} V${H - 34} H${XS_R} V${H - 40}`} fill="none" strokeWidth={1.2} style={{ stroke: 'var(--line-strong)' }} />
            <text x={(XS_L + XS_R) / 2} y={H - 8} textAnchor="middle" fontSize={12} style={{ fill: 'var(--ink-3)' }}>
              stálá vzdálenost
            </text>

            {/* oblast střetu u dvou purinů */}
            {ev.verdict === 'too-wide' && (
              <rect x={tipR - 2} y={CY - 30} width={tipL - tipR + 4} height={60} rx={4} opacity={0.45} style={{ fill: 'var(--bad)' }} />
            )}

            <BaseOnSugar key={`L-${left}`} base={left} side="L" reduced={reduced} showSites={ev.verdict !== 'too-wide'} />
            <BaseOnSugar key={`R-${right}`} base={right} side="R" reduced={reduced} showSites={ev.verdict !== 'too-wide'} />

            {/* můstky a střety mezi hranami */}
            {ev.verdict !== 'too-wide' &&
              ev.verdict !== 'too-narrow' &&
              ev.sites.map((res, i) => {
                const y = CY + SITE_DY[i];
                const x1 = tipL + 6;
                const x2 = tipR - 6;
                if (res === 'bond') {
                  return (
                    <motion.line
                      key={`${left}${right}${i}`}
                      x1={x1}
                      x2={x2}
                      y1={y}
                      y2={y}
                      strokeWidth={2.6}
                      strokeDasharray="4 3"
                      initial={reduced ? false : { opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ delay: reduced ? 0 : 0.3 + i * 0.08 }}
                      style={{ stroke: 'var(--ink)' }}
                    />
                  );
                }
                if (res === 'clash') {
                  const mx = (x1 + x2) / 2;
                  return (
                    <g key={`${left}${right}${i}`} strokeWidth={2.6} strokeLinecap="round" style={{ stroke: 'var(--bad)' }}>
                      <line x1={mx - 5} x2={mx + 5} y1={y - 5} y2={y + 5} />
                      <line x1={mx - 5} x2={mx + 5} y1={y + 5} y2={y - 5} />
                    </g>
                  );
                }
                return null;
              })}
            {ev.verdict === 'too-narrow' && (
              <g>
                <line x1={tipL + 8} x2={tipR - 8} y1={CY} y2={CY} strokeWidth={1.6} strokeDasharray="2 4" style={{ stroke: 'var(--bad)' }} />
                <text x={(tipL + tipR) / 2} y={CY - 38} textAnchor="middle" fontSize={13} fontWeight={650} style={{ fill: 'var(--bad)' }}>
                  mezera
                </text>
              </g>
            )}
            {ev.verdict === 'too-wide' && (
              <text x={(tipL + tipR) / 2} y={CY - 40} textAnchor="middle" fontSize={13} fontWeight={650} style={{ fill: 'var(--bad)' }}>
                nevejdou se
              </text>
            )}
            <text x={(XS_L + XS_R) / 2} y={24} fontSize={12} textAnchor="middle" style={{ fill: 'var(--ink-3)' }}>
              ↑ k velkému žlábku
            </text>
            <text x={(XS_L + XS_R) / 2} y={CY + 66} fontSize={12} textAnchor="middle" style={{ fill: 'var(--ink-3)' }}>
              ↓ k malému žlábku
            </text>
          </svg>
          <div className={s.verdictBox}>
            {ALL_VERDICTS.map((g) => (
              <div key={g.label + g.text} className={s.verdict} data-ghost aria-hidden="true">
                <Pill tone={g.tone}>{g.label}</Pill>
                <span>{g.text}</span>
              </div>
            ))}
            <div className={s.verdict} aria-live="polite">
              <Pill tone={v.tone}>{v.label}</Pill>
              <span>{v.text}</span>
            </div>
          </div>
        </div>

        <div className={s.pairTesterSide}>
          <Segmented label="Báze vlevo" options={opts} value={left} onChange={setLeft} />
          <Segmented label="Báze vpravo" options={opts} value={right} onChange={setRight} />
          <div className={s.matrixBlock}>
            <span className={s.matrixLabel}>Všech 16 kombinací (vlevo × vpravo)</span>
            <div className={s.matrix} role="group" aria-label="Všechny kombinace bází – mezi políčky se pohybuješ šipkami">
              <span />
              {DNA_BASES.map((b) => (
                <span key={b} className={s.matrixHead}>
                  {b}
                </span>
              ))}
              {DNA_BASES.map((l) => (
                <MatrixRow key={l} l={l} left={left} right={right} onPick={(a, b) => { setLeft(a); setRight(b); }} />
              ))}
            </div>
            <span className={s.matrixHint}>Číslo = počet vodíkových můstků, × = nesedí.</span>
          </div>
        </div>
      </div>
    </Figure>
  );
}

function MatrixRow({ l, left, right, onPick }: { l: DnaBase; left: DnaBase; right: DnaBase; onPick: (a: DnaBase, b: DnaBase) => void }) {
  // klávesnice: matice je jedna zastávka Tabu, mezi políčky se chodí šipkami (výběr jde s fokusem)
  const onKey = (r: DnaBase) => (e: KeyboardEvent<HTMLButtonElement>) => {
    const last = DNA_BASES.length - 1;
    let li = DNA_BASES.indexOf(l);
    let ri = DNA_BASES.indexOf(r);
    if (e.key === 'ArrowDown') li = Math.min(last, li + 1);
    else if (e.key === 'ArrowUp') li = Math.max(0, li - 1);
    else if (e.key === 'ArrowRight') ri = Math.min(last, ri + 1);
    else if (e.key === 'ArrowLeft') ri = Math.max(0, ri - 1);
    else if (e.key === 'Home') ri = 0;
    else if (e.key === 'End') ri = last;
    else return;
    e.preventDefault();
    const a = DNA_BASES[li];
    const b = DNA_BASES[ri];
    onPick(a, b);
    e.currentTarget.parentElement?.querySelector<HTMLButtonElement>(`[data-pair="${a}${b}"]`)?.focus();
  };
  return (
    <>
      <span className={s.matrixHead}>{l}</span>
      {DNA_BASES.map((r) => {
        const ev = evaluatePair(l, r);
        const ok = ev.verdict === 'wc';
        return (
          <button
            key={r}
            type="button"
            className={s.matrixCell}
            data-ok={ok || undefined}
            aria-pressed={l === left && r === right}
            aria-label={`${l}–${r}: ${ok ? `sedí, ${ev.bonds} vodíkové můstky` : 'nesedí'}`}
            data-pair={`${l}${r}`}
            tabIndex={l === left && r === right ? 0 : -1}
            onClick={() => onPick(l, r)}
            onKeyDown={onKey(r)}
          >
            {ok ? ev.bonds : '×'}
          </button>
        );
      })}
    </>
  );
}
