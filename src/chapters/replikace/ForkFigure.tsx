import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Button, Figure, Segmented, Slider, StepPlayer, Term } from '@/components';
import { FACTS } from '@/content/facts';
import { formatPercent } from '@/lib/format';
import { useElementSize, useRafLoop, useReducedMotionPref, useStepper } from '@/lib/hooks';
import { FORK, forkState, stepTimes, timeline, yNew, yTemplate, type EnzymeState, type ForkState, type Range } from './forkModel';
import s from './replikace.module.css';

type Focus = 'helicase' | 'primase' | 'leadPol' | 'lagPol' | 'primer' | 'ligase' | null;

const STEPS: { title: string; text: ReactNode; focus: Focus }[] = [
  {
    title: 'Počátek replikace',
    text: (
      <>
        Kopírování začíná na místech zvaných <Term id="pocatek-replikace">počátky replikace</Term>. Nasedne sem{' '}
        <Term id="helikaza">helikáza</Term>. Obě vlákna jsou zatím spárovaná – obě jsou „stará“ a poslouží jako předlohy.
      </>
    ),
    focus: null,
  },
  {
    title: 'Helikáza rozplétá',
    text: 'Helikáza je bílkovinný prstenec, který jede po DNA a rozpojuje páry bází. Vzniká replikační vidlička: dvě samostatná vlákna, ke kterým se budou stavět nová.',
    focus: 'helicase',
  },
  {
    title: 'Primáza položí primery',
    text: (
      <>
        DNA polymeráza neumí začít na holém vlákně – umí jen prodlužovat už hotový kousek.{' '}
        <Term id="primaza">Primáza</Term> proto na obě předlohy položí krátký kousek RNA, primer ({FACTS.primerLengthNt.text}).
      </>
    ),
    focus: 'primase',
  },
  {
    title: 'Vedoucí vlákno roste plynule',
    text: 'Polymeráza přidává nukleotidy jen na 3′ konec – staví vždy od 5′ ke 3′. Na horní předloze to jde stejným směrem, kterým jede vidlička, takže vedoucí vlákno roste bez přerušení.',
    focus: 'leadPol',
  },
  {
    title: 'Opožďující se vlákno po kouscích',
    text: `Dolní předloha běží opačně. Polymeráza tu musí stavět od vidličky pryč, a tak vznikají krátké Okazakiho fragmenty – u člověka ${FACTS.okazakiLengthNt.text}. Každý potřebuje vlastní primer.`,
    focus: 'lagPol',
  },
  {
    title: 'Primery se nahradí DNA',
    text: 'Když polymeráza dojede k předchozímu fragmentu, RNA primer v cestě se odstraní (pomáhají s tím další enzymy) a mezeru vyplní DNA.',
    focus: 'primer',
  },
  {
    title: 'Ligáza zacelí švy',
    text: (
      <>
        Mezi fragmenty zůstane přerušená kostra vlákna. <Term id="ligaza">DNA ligáza</Term> ji spojí, takže z kousků vznikne
        jedno souvislé vlákno.
      </>
    ),
    focus: 'ligase',
  },
  {
    title: 'Dvě nové molekuly',
    text: 'Každá nová dvoušroubovice má jedno staré vlákno (předlohu) a jedno nové. Tomu se říká semikonzervativní replikace.',
    focus: null,
  },
];

function clamp01(x: number): number {
  return x < 0 ? 0 : x > 1 ? 1 : x;
}

function easeInOut(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function along(fy: (x: number) => number, a: number, b: number, step = 5): string {
  if (b <= a) return '';
  let d = `M${a.toFixed(1)},${fy(a).toFixed(1)}`;
  for (let x = a + step; x < b; x += step) d += ` L${x.toFixed(1)},${fy(x).toFixed(1)}`;
  d += ` L${b.toFixed(1)},${fy(b).toFixed(1)}`;
  return d;
}

function covers(ranges: readonly (Range | null)[], x: number): boolean {
  for (const r of ranges) if (r && x >= r[0] - 0.5 && x <= r[1] + 0.5) return true;
  return false;
}

/** malé šipky 5′→3′ přímo na vlákně */
function chevrons(fy: (x: number) => number, ranges: readonly Range[], dir: 1 | -1, every: number, phase: number): string {
  let d = '';
  for (const [a, b] of ranges) {
    const first = Math.ceil((a + 10 - phase) / every) * every + phase;
    for (let x = first; x < b - 10; x += every) {
      const y = fy(x);
      const h = 3.2;
      d += ` M${(x - dir * 2.4).toFixed(1)},${(y - h).toFixed(1)} L${(x + dir * 2.4).toFixed(1)},${y.toFixed(1)} L${(x - dir * 2.4).toFixed(1)},${(y + h).toFixed(1)}`;
    }
  }
  return d;
}

function EnzymeLabel({ x, y, text, focus, anchor = 'middle', fs }: { x: number; y: number; text: string; focus: boolean; anchor?: 'start' | 'middle' | 'end'; fs: number }) {
  return (
    <text x={x} y={y} textAnchor={anchor} fontSize={fs} fontWeight={focus ? 750 : 600} style={{ fill: focus ? 'var(--ink)' : 'var(--ink-2)' }} className={s.svgLabel}>
      {text}
    </text>
  );
}

function enzymeStyle(focus: boolean, dim: boolean) {
  return {
    fill: focus ? 'var(--accent-soft)' : 'var(--surface-3)',
    stroke: focus ? 'var(--accent)' : 'var(--ink-2)',
    opacity: dim ? 0.55 : 1,
  };
}

/** šířka výřezu scény na úzké obrazovce (kamera pak jede za děním) */
const NARROW_W = 470;
/** velikost písma popisků na úzké a široké obrazovce */
const NARROW_FS = 15;
const WIDE_FS = 13;
/** popisek helikázy: odsazení od středu prstence a šířka (× velikost písma) */
const HEL_LABEL_DX = 26;
const HEL_LABEL_W = 4.1;

/**
 * Levý okraj výřezu na úzké obrazovce: vidlička asi v 60 % šířky, a když krok mluví o enzymu,
 * který je dál vlevo (ligáza, polymeráza u primeru), posune se kamera tak, aby byl vidět i on –
 * ale jen tak daleko, aby se popisek helikázy vpravo ještě vešel celý.
 */
function cameraX(st: ForkState, focus: Focus | undefined, Wv: number): number {
  let vx = st.xf - Wv * 0.6;
  let fx: number | null = null;
  if (focus === 'helicase') fx = st.helicase?.x ?? null;
  else if (focus === 'primase') fx = st.primases.length ? Math.min(...st.primases.map((p) => p.x)) : null;
  else if (focus === 'leadPol') fx = st.leadPol?.x ?? null;
  else if (focus === 'lagPol') fx = st.lagPol?.x ?? null;
  else if (focus === 'primer') fx = st.lagPol ? st.lagPol.x - 24 : null;
  else if (focus === 'ligase') fx = st.ligase?.x ?? null;
  if (fx !== null) vx = Math.min(vx, fx - 70);
  if (st.helicase) vx = Math.max(vx, st.helicase.x + HEL_LABEL_DX + HEL_LABEL_W * NARROW_FS + 8 - Wv);
  return Math.max(0, Math.min(FORK.W - Wv, vx));
}

/** šířky jmen vláken (× velikost písma, změřeno v prohlížeči) s malou rezervou */
const LEAD_NAME_W = 8.7;
const LAG_NAME_W = 11.3;
/** jméno opožďujícího se vlákna má smysl, až když na něm roste první skutečný Okazakiho fragment */
const T_LAG_NAME = timeline().fragments[1]?.sigma ?? 5;

/**
 * Nejlevější místo v intervalu [L, R], kam se vejde popisek šířky w, aniž by zasáhl
 * do některé z překážek (vodorovné úseky). null = nevejde se.
 */
function fitLabel(L: number, R: number, w: number, blocks: Range[]): number | null {
  let x = L;
  for (const [a, b] of [...blocks].sort((p, q) => p[0] - q[0])) {
    if (b <= x) continue;
    if (x + w <= a) break;
    x = b;
  }
  return x + w <= R ? x : null;
}

function ForkScene({ st, focus, narrow, vx }: { st: ForkState; focus?: Focus; narrow: boolean; vx: number }) {
  const c = FORK;
  const { xf, apart } = st;
  const Wv = narrow ? NARROW_W : c.W;
  const right = vx + Wv + 12;
  const fs = narrow ? NARROW_FS : WIDE_FS;
  const stepMode = focus !== undefined;
  const dimOf = (f: Exclude<Focus, null>) => stepMode && focus !== null && focus !== f;
  // Popisky enzymů drží uvnitř výřezu: vidlička odjíždí za pravý okraj a poslední fragment začíná
  // až za ním, takže popisek vystředěný na enzymu by byl useknutý. Enzym mimo výřez popisek nemá.
  const viewR = vx + Wv;
  const labelHalf = (text: string) => (text.length * fs * 0.56) / 2;
  const fitX = (x: number, text: string) => Math.min(Math.max(x, vx + labelHalf(text) + 4), viewR - labelHalf(text) - 4);
  const inView = (x: number) => x > vx - 4 && x < viewR + 4;

  const yT = (x: number) => yTemplate('top', x, xf, apart);
  const yB = (x: number) => yTemplate('bottom', x, xf, apart);
  const nT = (x: number) => yNew('top', x, xf, apart);
  const nB = (x: number) => yNew('bottom', x, xf, apart);

  const lp0 = c.X0 + 6;
  const labelTop = c.yc - c.D - 16 - 14 * apart;
  const labelBottom = c.yc + c.D + 28 + 14 * apart;
  const leadRanges: Range[] = [];
  let leadPrimerDraw: Range | null = null;
  if (st.leadPrimer) {
    const gone = st.leadPrimerGone;
    const cut = st.leadPrimer[0] + (st.leadPrimer[1] - st.leadPrimer[0]) * gone;
    if (gone > 0) leadRanges.push([st.leadPrimer[0], cut]);
    if (st.leadPrimer[1] - cut > 0.3) leadPrimerDraw = [cut, st.leadPrimer[1]];
  }
  if (st.leadDna) leadRanges.push(st.leadDna);
  const lagRanges = st.lagDna;

  // příčky (báze) – pevné pozice na DNA
  let rungDuplex = '';
  let rungPaired = '';
  let rungStub = '';
  for (let x = c.X0 + 4; x <= right; x += 9) {
    if (x >= xf) {
      const a = yT(x);
      const b = yB(x);
      if (Math.abs(b - a) > 4) rungDuplex += ` M${x},${Math.min(a, b) + 2.5} L${x},${Math.max(a, b) - 2.5}`;
      continue;
    }
    const tTop = yT(x);
    const tBot = yB(x);
    if (covers([...leadRanges, leadPrimerDraw], x)) rungPaired += ` M${x},${tTop + 2.5} L${x},${nT(x) - 2.5}`;
    else rungStub += ` M${x},${tTop + 2.5} L${x},${tTop + 9}`;
    if (covers([...lagRanges, ...st.lagPrimers], x)) rungPaired += ` M${x},${tBot - 2.5} L${x},${nB(x) + 2.5}`;
    else rungStub += ` M${x},${tBot - 2.5} L${x},${tBot - 9}`;
  }

  const enzymes: ReactNode[] = [];
  const halos: ReactNode[] = [];
  const h = st.helicase;
  if (h) {
    const f = focus === 'helicase';
    const r1 = 21;
    const r2 = 11;
    const hex = (r: number) =>
      [0, 1, 2, 3, 4, 5]
        .map((k) => {
          const a = (Math.PI / 3) * k + Math.PI / 6;
          return `${(h.x + r * Math.cos(a)).toFixed(1)},${(h.y + r * Math.sin(a)).toFixed(1)}`;
        })
        .join(' L');
    if (f) halos.push(<circle key="hel" cx={h.x} cy={h.y} r={31} className={s.halo} />);
    enzymes.push(
      <g key="hel">
        <path d={`M${hex(r1)} Z M${hex(r2)} Z`} fillRule="evenodd" strokeWidth={f ? 2.6 : 1.6} style={enzymeStyle(f, dimOf('helicase'))} />
        {/* Helikáza odjíždí z obrazu: popisek těsně před okrajem zprůhlední (posunutý doleva by vjel do polymerázy).
            Šířka stejná jako u kamery (HEL_LABEL_W), která na úzké obrazovce nechává popisku rezervu 8 jednotek. */}
        <g opacity={clamp01((viewR - 2 - (h.x + HEL_LABEL_DX + HEL_LABEL_W * fs)) / (narrow ? 6 : 30))}>
          <EnzymeLabel x={h.x + HEL_LABEL_DX} y={h.y - 24} text="helikáza" anchor="start" focus={f} fs={fs} />
        </g>
      </g>,
    );
  }
  // Enzymy se objevují krátkým prolnutím v reálném čase (CSS), ne podle času simulace –
  // po pauze nebo posunu jezdce tak nikdy nezůstanou napůl průhledné.
  st.primases.forEach((p: EnzymeState) => {
    if (p.o < 0.5) return;
    const f = focus === 'primase';
    const top = p.y < c.yc;
    const py = p.y + (top ? 17 : -17);
    const key = `pri${Math.round(p.x)}`;
    if (f) halos.push(<circle key={key} cx={p.x} cy={py} r={23} className={`${s.halo} ${s.enzymeIn}`} />);
    const lx = fitX(p.x + 4, 'primáza');
    enzymes.push(
      <g key={key} className={s.enzymeIn}>
        <rect x={p.x - 15} y={py - 10} width={30} height={20} rx={8} strokeWidth={f ? 2.6 : 1.6} style={enzymeStyle(f, dimOf('primase'))} />
        {inView(p.x) && (
          <>
            <EnzymeLabel x={lx} y={top ? labelTop : labelBottom} text="primáza" focus={f} fs={fs} />
            <line x1={lx} x2={p.x + 4} y1={top ? labelTop + 5 : labelBottom - 15} y2={top ? yT(p.x) - 5 : yB(p.x) + 5} strokeWidth={1} strokeDasharray="2 2" style={{ stroke: 'var(--ink-3)' }} />
          </>
        )}
      </g>,
    );
  });
  const pol = (e: EnzymeState | null, key: 'leadPol' | 'lagPol') => {
    if (!e || e.o < 0.5) return;
    const f = focus === key || (key === 'lagPol' && focus === 'primer');
    const top = key === 'leadPol';
    const ox = top ? -8 : 8;
    if (f) halos.push(<ellipse key={key} cx={e.x + ox} cy={e.y} rx={32} ry={24} className={`${s.halo} ${s.enzymeIn}`} />);
    const lx = fitX(e.x + ox, 'DNA polymeráza');
    enzymes.push(
      <g key={key} className={s.enzymeIn}>
        <path
          d={top
            ? `M${e.x + 10},${e.y - 6} C${e.x + 12},${e.y - 18} ${e.x - 24},${e.y - 20} ${e.x - 26},${e.y - 4} C${e.x - 28},${e.y + 14} ${e.x + 10},${e.y + 18} ${e.x + 11},${e.y + 6} Z`
            : `M${e.x - 10},${e.y + 6} C${e.x - 12},${e.y + 18} ${e.x + 24},${e.y + 20} ${e.x + 26},${e.y + 4} C${e.x + 28},${e.y - 14} ${e.x - 10},${e.y - 18} ${e.x - 11},${e.y - 6} Z`}
          strokeWidth={f ? 2.6 : 1.6}
          style={enzymeStyle(f, dimOf(key === 'lagPol' && focus === 'primer' ? 'primer' : key))}
        />
        {inView(e.x) && (
          <>
            <EnzymeLabel x={lx} y={top ? labelTop : labelBottom} text="DNA polymeráza" focus={f} fs={fs} />
            <line x1={lx} x2={e.x + ox} y1={top ? labelTop + 5 : labelBottom - 15} y2={top ? Math.min(yT(e.x) - 5, e.y - 20) : Math.max(yB(e.x) + 5, e.y + 20)} strokeWidth={1} strokeDasharray="2 2" style={{ stroke: 'var(--ink-3)' }} />
          </>
        )}
      </g>,
    );
  };
  pol(st.leadPol, 'leadPol');
  pol(st.lagPol, 'lagPol');
  if (st.ligase && st.ligase.o >= 0.5) {
    const l = st.ligase;
    const f = focus === 'ligase';
    if (f) halos.push(<circle key="lig" cx={l.x} cy={l.y} r={24} className={`${s.halo} ${s.enzymeIn}`} />);
    const lx = fitX(l.x, 'ligáza');
    enzymes.push(
      <g key="lig" className={s.enzymeIn}>
        <circle cx={l.x} cy={l.y} r={12} strokeWidth={f ? 2.6 : 1.6} style={enzymeStyle(f, dimOf('ligase'))} />
        {inView(l.x) && (
          <>
            <EnzymeLabel x={lx} y={labelBottom} text="ligáza" focus={f} fs={fs} />
            <line x1={lx} x2={l.x} y1={labelBottom - 15} y2={yB(l.x) + 5} strokeWidth={1} strokeDasharray="2 2" style={{ stroke: 'var(--ink-3)' }} />
          </>
        )}
      </g>,
    );
  }

  const strandW = narrow ? 6 : 5.5;
  // Jména vláken leží v mezeře mezi novými vlákny: vedoucí těsně pod horním, opožďující se nad
  // spodním – tak vysoko, aby jim nepřekážela polymeráza ani ligáza. Hledá se pro ně volné místo
  // v levé části výřezu (na úzké obrazovce tedy i při posunuté kameře) a před vidličkou.
  const nameL = Math.max(vx + 12, c.X0 + 22);
  const nameR = Math.min(vx + Wv - 10, xf - c.A + 20);
  const leadNameX = fitLabel(nameL, nameR, LEAD_NAME_W * fs, []);
  const lagNameX = fitLabel(
    nameL,
    nameR,
    LAG_NAME_W * fs,
    st.primases.filter((p) => p.o >= 0.5 && p.y > c.yc).map((p): Range => [p.x - 19, p.x + 19]),
  );
  const namesOn = st.t > 3.2 && st.apart < 0.5;
  const leadNameOn = namesOn && leadNameX !== null;
  const lagNameOn = namesOn && st.t >= T_LAG_NAME && lagNameX !== null;
  // popisek počátku zmizí dřív, než se na něj při otevírání vidličky posune spodní vlákno
  const originO = 1 - clamp01((st.t - 0.35) / 0.4);
  const primerFocus = focus === 'primer';

  return (
    <svg
      viewBox={`${vx.toFixed(1)} 0 ${Wv} ${c.H}`}
      width="100%"
      role="img"
      aria-label="Replikační vidlička: helikáza rozplétá DNA, primáza klade primery, polymeráza staví vedoucí vlákno plynule a opožďující se vlákno po Okazakiho fragmentech, ligáza je spojuje."
      style={{ overflow: 'hidden', display: 'block' }}
    >
      {halos}
      {/* příčky */}
      <path d={rungDuplex} strokeWidth={2.2} style={{ stroke: 'var(--line-strong)' }} />
      <path d={rungPaired} strokeWidth={2.2} style={{ stroke: 'var(--line-strong)' }} />
      <path d={rungStub} strokeWidth={2.2} strokeLinecap="round" style={{ stroke: 'var(--line-strong)' }} />

      {/* staré vlákno – předlohy */}
      <path d={along(yT, c.X0, right)} fill="none" strokeWidth={strandW} strokeLinecap="round" style={{ stroke: 'var(--backbone)' }} />
      <path d={along(yB, c.X0, right)} fill="none" strokeWidth={strandW} strokeLinecap="round" style={{ stroke: 'var(--backbone)' }} />

      {/* nová DNA */}
      {leadRanges.map((r, i) => (
        <path key={`ld${i}`} d={along(nT, r[0], r[1])} fill="none" strokeWidth={strandW} strokeLinecap="butt" style={{ stroke: 'var(--accent)' }} />
      ))}
      {lagRanges.map((r, i) => (
        <path key={`gd${i}`} d={along(nB, r[0], r[1])} fill="none" strokeWidth={strandW} strokeLinecap="butt" style={{ stroke: 'var(--accent)' }} />
      ))}

      {/* RNA primery */}
      {[...(leadPrimerDraw ? [{ r: leadPrimerDraw, top: true }] : []), ...st.lagPrimers.map((r) => ({ r, top: false }))].map(({ r, top }, i) => {
        const fy = top ? nT : nB;
        return (
          <g key={`pr${i}`}>
            {primerFocus && (
              <rect x={r[0] - 7} y={fy((r[0] + r[1]) / 2) - 10} width={r[1] - r[0] + 14} height={20} rx={10} fill="none" strokeWidth={2} strokeDasharray="4 3" style={{ stroke: 'var(--accent)' }} />
            )}
            <path d={along(fy, r[0], r[1])} fill="none" strokeWidth={strandW + 3} strokeLinecap="round" style={{ stroke: 'var(--highlight-ink)' }} />
            <path d={along(fy, r[0], r[1])} fill="none" strokeWidth={strandW} strokeLinecap="round" style={{ stroke: 'var(--highlight)' }} />
          </g>
        );
      })}

      {/* švy mezi fragmenty před spojením */}
      {st.nicks
        .filter((n) => n.seal < 1)
        .map((n) => (
          <line key={`n${n.x}`} x1={n.x} x2={n.x} y1={nB(n.x) - 6} y2={nB(n.x) + 6} strokeWidth={3} opacity={1 - n.seal} style={{ stroke: 'var(--surface)' }} />
        ))}

      {/* směr 5′→3′ */}
      <path d={chevrons(yT, [[c.X0, Math.min(xf - c.A, right)]], -1, 120, 30)} fill="none" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" style={{ stroke: 'var(--surface)' }} />
      <path d={chevrons(yB, [[c.X0, Math.min(xf - c.A, right)]], 1, 120, 30)} fill="none" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" style={{ stroke: 'var(--surface)' }} />
      <path d={chevrons(nT, leadRanges, 1, 120, 90)} fill="none" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" style={{ stroke: 'var(--accent-ink)' }} />
      <path d={chevrons(nB, lagRanges, -1, 120, 90)} fill="none" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" style={{ stroke: 'var(--accent-ink)' }} />

      {/* popisky konců vlevo */}
      <g style={{ fontSize: fs, fontWeight: 700 }}>
        <text x={c.X0 - 9} y={yT(c.X0) + 4.5} textAnchor="end" style={{ fill: 'var(--ink-2)' }}>
          3′
        </text>
        <text x={c.X0 - 9} y={yB(c.X0) + 4.5} textAnchor="end" style={{ fill: 'var(--ink-2)' }}>
          5′
        </text>
        {st.leadPrimer && xf > c.X0 + 40 && (
          <text x={c.X0 - 9} y={nT(c.X0) + 4.5} textAnchor="end" style={{ fill: 'var(--accent)' }}>
            5′
          </text>
        )}
        {covers(lagRanges, lp0 + 1) && (
          <text x={c.X0 - 9} y={nB(c.X0) + 4.5} textAnchor="end" style={{ fill: 'var(--accent)' }}>
            3′
          </text>
        )}
      </g>

      {/* počátek replikace */}
      {originO > 0.01 && (
        <g opacity={originO}>
          <path d={`M${c.X0},${c.yc + 22} l-7,12 h14 z`} style={{ fill: 'var(--ink-2)' }} />
          <text x={c.X0 - 8} y={c.yc + 52} fontSize={fs} fontWeight={650} style={{ fill: 'var(--ink)' }} className={s.svgLabel}>
            počátek replikace
          </text>
        </g>
      )}

      {/* jména vláken (prolnou se, když se objeví nebo jim začne něco překážet) */}
      <g style={{ fontSize: fs }} className={s.svgLabel}>
        <text
          x={leadNameX ?? nameL}
          y={nT(leadNameX ?? nameL) + 25}
          fontWeight={650}
          className={s.strandName}
          style={{ fill: 'var(--ink)', opacity: leadNameOn ? 1 : 0 }}
        >
          vedoucí vlákno →
        </text>
        <text
          x={lagNameX ?? nameL}
          y={nB(lagNameX ?? nameL) - 24}
          fontWeight={650}
          className={s.strandName}
          style={{ fill: 'var(--ink)', opacity: lagNameOn ? 1 : 0 }}
        >
          ← opožďující se vlákno
        </text>
      </g>

      {/* dceřiné molekuly */}
      {st.apart > 0.02 && (
        <g opacity={st.apart} style={{ fontSize: fs }} className={s.svgLabel}>
          <text x={vx + Wv / 2} y={yT(vx + Wv / 2) - 16} textAnchor="middle" fontWeight={700} style={{ fill: 'var(--ink)' }}>
            molekula 1: staré + nové vlákno
          </text>
          <text x={vx + Wv / 2} y={yB(vx + Wv / 2) + 28} textAnchor="middle" fontWeight={700} style={{ fill: 'var(--ink)' }}>
            molekula 2: nové + staré vlákno
          </text>
        </g>
      )}

      {enzymes}
    </svg>
  );
}

const SPEEDS = [
  { value: '0.5', label: '0,5×' },
  { value: '1', label: '1×' },
  { value: '2', label: '2×' },
] as const;

export function ForkFigure() {
  const reduced = useReducedMotionPref();
  const tl = useMemo(() => timeline(), []);
  const times = useMemo(() => stepTimes(), []);
  const [mode, setMode] = useState<'steps' | 'play'>('steps');
  const stepper = useStepper({ count: STEPS.length, intervalMs: (i) => (i === STEPS.length - 1 ? 5000 : 5600) });
  const [t, setT] = useState(0);
  const tRef = useRef(0);
  const animRef = useRef(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState<'0.5' | '1' | '2'>('1');
  const [ref, size] = useElementSize<HTMLDivElement>();
  const narrow = size.width > 0 && size.width < 620;

  const setTime = useCallback((v: number) => {
    tRef.current = v;
    setT(v);
  }, []);

  const stopAnim = useCallback(() => {
    if (animRef.current) cancelAnimationFrame(animRef.current);
    animRef.current = 0;
  }, []);

  const animateTo = useCallback(
    (target: number) => {
      stopAnim();
      const from = tRef.current;
      if (reduced || Math.abs(target - from) < 1e-3) {
        setTime(target);
        return;
      }
      const dur = Math.min(2600, 700 + Math.abs(target - from) * 380);
      const start = performance.now();
      const tick = (now: number) => {
        const p = clamp01((now - start) / dur);
        setTime(from + (target - from) * easeInOut(p));
        animRef.current = p < 1 ? requestAnimationFrame(tick) : 0;
      };
      animRef.current = requestAnimationFrame(tick);
    },
    [reduced, setTime, stopAnim],
  );

  useEffect(() => () => stopAnim(), [stopAnim]);

  useEffect(() => {
    if (mode === 'steps') animateTo(times[stepper.index]);
  }, [mode, stepper.index, times, animateTo]);

  useRafLoop(
    (dt) => {
      let n = tRef.current + dt * Number(speed);
      if (n >= tl.tTotal) {
        n = tl.tTotal;
        setPlaying(false);
      }
      setTime(n);
    },
    mode === 'play' && playing,
  );

  const switchMode = (m: 'steps' | 'play') => {
    if (m === mode) return;
    stopAnim();
    setPlaying(false);
    stepper.pause();
    if (m === 'steps') {
      let idx = 0;
      times.forEach((tt, i) => {
        if (tt <= tRef.current + 0.01) idx = i;
      });
      stepper.goTo(idx);
    }
    setMode(m);
  };

  const st = forkState(t, FORK, tl);
  const focus = mode === 'steps' ? STEPS[stepper.index].focus : undefined;
  const progress = t / tl.tTotal;

  // kamera na úzké obrazovce: v krocích plynule mezi záběry jednotlivých kroků (ať je vidět enzym,
  // o kterém krok mluví), v plynulém režimu jede za vidličkou
  const stepCams = useMemo(() => times.map((tt, i) => cameraX(forkState(tt, FORK, tl), STEPS[i].focus, NARROW_W)), [times, tl]);
  let vx = 0;
  if (narrow) {
    if (mode === 'steps') {
      let i = 0;
      while (i < times.length - 2 && t > times[i + 1]) i++;
      const span = times[i + 1] - times[i];
      const f = span > 0 ? clamp01((t - times[i]) / span) : 1;
      vx = stepCams[i] + (stepCams[i + 1] - stepCams[i]) * f;
    } else {
      vx = cameraX(st, undefined, NARROW_W);
    }
  }

  return (
    <Figure
      title="Replikační vidlička"
      actions={
        <Segmented
          label="Režim"
          hideLabel
          value={mode}
          onChange={switchMode}
          options={[
            { value: 'steps', label: 'Po krocích' },
            { value: 'play', label: 'Plynule' },
          ]}
        />
      }
      legend={
        <ul className={s.forkLegend} aria-label="Legenda">
          <li>
            <span className={s.swLine} data-kind="old" /> staré vlákno (předloha)
          </li>
          <li>
            <span className={s.swLine} data-kind="new" /> nové vlákno DNA
          </li>
          <li>
            <span className={s.swLine} data-kind="primer" /> RNA primer
          </li>
          <li>
            <svg width="16" height="12" viewBox="0 0 16 12" aria-hidden="true">
              <rect x="0" y="3" width="16" height="6" rx="3" style={{ fill: 'var(--backbone)' }} />
              <path d="M6.5,3.6 L9.5,6 L6.5,8.4" fill="none" strokeWidth="1.5" style={{ stroke: 'var(--surface)' }} />
            </svg>
            šipky na vláknech ukazují směr 5′→3′
          </li>
        </ul>
      }
    >
      <div ref={ref} className={s.forkStage}>
        <ForkScene st={st} focus={focus} narrow={narrow} vx={vx} />
      </div>
      {mode === 'steps' ? (
        <StepPlayer stepper={stepper} steps={STEPS} />
      ) : (
        <div className={s.playBar}>
          <div className={s.playButtons}>
            <Button reserve={['Pauza', 'Znovu', 'Přehrát']}
              variant="primary"
              icon={playing ? 'pause' : 'play'}
              onClick={() => {
                if (playing) {
                  setPlaying(false);
                } else {
                  if (tRef.current >= tl.tTotal - 0.01) setTime(0);
                  setPlaying(true);
                }
              }}
            >
              {playing ? 'Pauza' : t >= tl.tTotal - 0.01 ? 'Znovu' : 'Přehrát'}
            </Button>
            <Button iconOnly icon="restart" aria-label="Na začátek" title="Na začátek" onClick={() => { setPlaying(false); setTime(0); }} />
            <Segmented label="Rychlost" hideLabel value={speed} onChange={setSpeed} options={SPEEDS} />
          </div>
          <Slider
            id="rep-scrub"
            label="Průběh"
            min={0}
            max={1000}
            value={Math.round(progress * 1000)}
            onChange={(v) => {
              setPlaying(false);
              setTime((v / 1000) * tl.tTotal);
            }}
            format={(v) => formatPercent(v / 1000)}
          />
          <p className={s.playStats} aria-live="off">
            Okazakiho fragmentů: <strong className="tabular">{st.fragmentsStarted}</strong> · vedoucí vlákno: <strong>1 souvislý kus</strong>
          </p>
        </div>
      )}
    </Figure>
  );
}
