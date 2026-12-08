import { useEffect, useRef, useState } from 'react';
import { Button, Figure, Stat, Switch } from '@/components';
import { FACTS } from '@/content/facts';
import { BASES, DNA_BASES, complement, type DnaBase } from '@/lib/genetics/dna';
import { formatInt, nbsp, plural } from '@/lib/format';
import { useElementSize, useRafLoop, useReducedMotionPref } from '@/lib/hooks';
import { createRng } from '@/lib/random';
import { errorRates, expectedErrors, formatBigCount, formatRate, type Layers } from './logic';
import s from './replikace.module.css';

// ───────────────────────── vrstvy ochrany ─────────────────────────

const LAYERS: { key: keyof Layers; title: string; text: string; factor: string }[] = [
  {
    key: 'select',
    title: 'Výběr správného nukleotidu',
    text: 'Polymeráza do vlákna pustí jen nukleotid, který k předloze tvarem sedí. Splete se zhruba jednou za 10 000 až 100 000 bází.',
    factor: '1 chyba na 10⁴–10⁵ bází',
  },
  {
    key: 'proof',
    title: 'Kontrolní čtení',
    text: 'Polymeráza po sobě hned kontroluje poslední přidanou bázi. Když nesedí, couvne, vystřihne ji a zkusí to znovu.',
    factor: 'asi 100× méně chyb',
  },
  {
    key: 'mmr',
    title: 'Oprava chybného párování',
    text: 'Za vidličkou projíždějí opravné bílkoviny. Najdou báze, které spolu nesedí, vystřihnou kus nového vlákna a postaví ho znovu.',
    factor: 'ještě asi 100–1000× méně',
  },
];

function countText(n: number): string {
  return n >= 1e6 ? formatBigCount(n) : formatInt(Math.round(n));
}

function errorsText(n: number): string {
  return `${countText(n)} ${plural(Math.round(n), 'chyba', 'chyby', 'chyb')}`;
}

// ───────────────────────── animace jedné chyby ─────────────────────────

type Branch = 'proof' | 'mmr' | 'none' | 'blind';

function branchOf(l: Layers): Branch {
  if (!l.select) return 'blind';
  if (l.proof) return 'proof';
  if (l.mmr) return 'mmr';
  return 'none';
}

/** předloha 3′→5′ zleva doprava; na pozici 5 je T, proti kterému se omylem postaví G */
const TEMPLATE = 'CATGCTAGCATG';
const PARTNER = complement(TEMPLATE);
const N = TEMPLATE.length;
const ERR = 5;
const DH = 262;
const CH = 30;
const END: Record<Branch, number> = { proof: 7.5, mmr: 9.4, none: 9.0, blind: 5.8 };

/**
 * Rozměry ukázky. Na úzkém displeji jsou buňky užší a písmo větší, aby písmena bází měla
 * na telefonu aspoň 12 px; výřez se navíc svisle stáhne na vlákna (víc místa potřebuje jen
 * rozestoupení po dalším dělení).
 */
interface DemoGeo {
  narrow: boolean;
  W: number;
  cell: number;
  cw: number;
  x0: number;
  /** písmeno báze */
  letter: number;
  /** popisky (na širokém displeji si nechávají původní velikosti) */
  label: number | null;
  /** 3′/5′ */
  end: number;
  polDx: number;
  polRx: number;
  polRy: number;
}

const WIDE: DemoGeo = { narrow: false, W: 500, cell: 36, cw: 30, x0: 34, letter: 16, label: null, end: 12, polDx: 24, polRx: 20, polRy: 17 };
const NARROW: DemoGeo = { narrow: true, W: 420, cell: 31, cw: 27, x0: 24, letter: 20, label: 18, end: 17, polDx: 21, polRx: 18, polRy: 16 };
/** svislý výřez úzké ukázky, dokud se vlákna nerozestoupí */
const NARROW_Y0 = 38;
const NARROW_H = 150;

const BLIND: DnaBase[] = (() => {
  const rng = createRng(11);
  return Array.from({ length: N }, () => rng.pick(DNA_BASES));
})();

const colX = (g: DemoGeo, i: number) => g.x0 + i * g.cell + g.cell / 2;

function clamp01(x: number): number {
  return x < 0 ? 0 : x > 1 ? 1 : x;
}

function appear(t: number, t0: number, d = 0.2): number {
  return clamp01((t - t0) / d);
}

function ease(x: number): number {
  const t = clamp01(x);
  return t * t * (3 - 2 * t);
}

const tAdd = (i: number) => 0.3 + 0.45 * i;

interface ChipDraw {
  i: number;
  base: DnaBase;
  y: number;
  o: number;
}

interface DemoFrame {
  rows: { y: number; kind: 'old' | 'new'; side: 1 | -1; from: number; to: number; o: number }[];
  chips: ChipDraw[];
  bonds: { i: number; y1: number; y2: number; base: string; o: number }[];
  rings: { i: number; y1: number; y2: number; tone: 'bad' | 'good'; o: number }[];
  pol: { x: number; y: number; o: number; cut: number } | null;
  mmr: { x: number; y1: number; y2: number; o: number } | null;
  labels: { x: number; y: number; text: string; o: number; anchor?: 'start' | 'middle' | 'end' }[];
  note: string;
  /** 0–1: jak moc se vlákna rozestoupila (větev „none“) */
  split: number;
}

function frame(branch: Branch, t: number, g: DemoGeo): DemoFrame {
  const cx = (i: number) => colX(g, i);
  const nY = 106;
  const tY = 154;
  const chips: ChipDraw[] = [];
  const bonds: DemoFrame['bonds'] = [];
  const rings: DemoFrame['rings'] = [];
  const labels: DemoFrame['labels'] = [];
  const rows: DemoFrame['rows'] = [];
  let pol: DemoFrame['pol'] = null;
  let mmr: DemoFrame['mmr'] = null;
  let note = '';

  const correct = (i: number) => PARTNER[i] as DnaBase;
  const template = (i: number) => TEMPLATE[i] as DnaBase;

  if (branch === 'blind') {
    let wrong = 0;
    for (let i = 0; i < N; i++) {
      chips.push({ i, base: template(i), y: tY, o: 1 });
      const o = appear(t, tAdd(i));
      if (o > 0) {
        const b = BLIND[i];
        chips.push({ i, base: b, y: nY, o });
        if (b !== correct(i)) {
          wrong++;
          rings.push({ i, y1: nY, y2: tY, tone: 'bad', o });
        } else bonds.push({ i, y1: nY, y2: tY, base: b, o });
      }
    }
    const pos = Math.min(N - 1, Math.max(-0.5, (t - 0.3) / 0.45));
    pol = { x: cx(pos) + g.polDx, y: nY, o: 1 - appear(t, 5.4, 0.4), cut: 0 };
    rows.push({ y: tY, kind: 'old', side: 1, from: 0, to: N, o: 1 }, { y: nY, kind: 'new', side: -1, from: 0, to: Math.max(0, Math.floor(pos) + 1), o: 1 });
    note =
      t < 0.3
        ? 'Myšlenkový pokus: polymeráza bere nukleotidy naslepo…'
        : `Naslepo by nepasovaly zhruba 3 ze 4 bází. Tady nesedí ${wrong} z ${chips.length - N}.`;
    return { rows, chips, bonds, rings, pol, mmr, labels, note, split: 0 };
  }

  // polohy polymerázy (v jednotkách pozic) podle větve
  const synthEnd = branch === 'proof' ? 6.8 : 0.3 + 0.45 * (N - 1);
  let pos: number;
  if (branch === 'proof') {
    if (t < 0.3) pos = -0.5;
    else if (t < 2.55) pos = (t - 0.3) / 0.45;
    else if (t < 3.2) pos = ERR;
    else if (t < 3.6) pos = ERR - (t - 3.2) / 0.4;
    else if (t < 3.75) pos = ERR - 1;
    else if (t < 4.1) pos = ERR - 1 + (t - 3.75) / 0.35;
    else pos = Math.min(N - 1, ERR + (t - 4.1) / 0.45);
  } else {
    pos = t < 0.3 ? -0.5 : Math.min(N - 1, (t - 0.3) / 0.45);
  }
  const polLeave = branch === 'proof' ? appear(t, 7.0, 0.4) : appear(t, 5.4, 0.5);
  pol = { x: cx(pos) + g.polDx + 40 * polLeave, y: nY, o: 1 - polLeave, cut: branch === 'proof' ? clamp01(Math.min((t - 3.2) / 0.1, (3.75 - t) / 0.1)) : 0 };

  // ── rozestoupení po dalším dělení (větev „none“) ──
  const split = branch === 'none' ? ease((t - 6.0) / 0.8) : 0;
  const gY = nY + (52 - nY) * split; // vlákno s chybou
  const oY = tY + (208 - tY) * split; // původní předloha

  for (let i = 0; i < N; i++) chips.push({ i, base: template(i), y: oY, o: 1 });

  // nové vlákno
  let placed = -1;
  for (let i = 0; i < N; i++) {
    let start: number;
    if (branch === 'proof') start = i <= ERR ? tAdd(i) : 4.1 + 0.45 * (i - ERR);
    else start = tAdd(i);
    const o = appear(t, start);
    if (o <= 0) continue;
    placed = i;
    if (i === ERR) {
      if (branch === 'proof') {
        const gone = clamp01((t - 3.2) / 0.4);
        if (gone < 1) chips.push({ i, base: 'G', y: gY - 28 * gone, o: o * (1 - gone) });
        if (t < 3.2) rings.push({ i, y1: gY, y2: oY, tone: 'bad', o });
        const oa = appear(t, 3.75);
        if (oa > 0) {
          chips.push({ i, base: correct(i), y: gY, o: oa });
          bonds.push({ i, y1: gY, y2: oY, base: correct(i), o: oa });
          rings.push({ i, y1: gY, y2: oY, tone: 'good', o: oa });
        }
        continue;
      }
      if (branch === 'mmr' && t >= 6.4) {
        const gone = clamp01((t - 6.4) / 0.5);
        if (gone < 1) chips.push({ i, base: 'G', y: gY - 22 * gone, o: o * (1 - gone) });
        if (gone < 1) rings.push({ i, y1: gY, y2: oY, tone: 'bad', o: 1 - gone });
        continue;
      }
      chips.push({ i, base: 'G', y: gY, o });
      if (split < 1) rings.push({ i, y1: gY, y2: oY, tone: 'bad', o: o * (1 - split) });
      continue;
    }
    if (branch === 'mmr' && i >= 3 && i <= 8 && t >= 6.4) {
      const gone = clamp01((t - 6.4) / 0.5);
      if (gone < 1) chips.push({ i, base: correct(i), y: gY - 22 * gone, o: o * (1 - gone) });
      continue;
    }
    chips.push({ i, base: correct(i), y: gY, o });
    if (split < 0.05) bonds.push({ i, y1: gY, y2: oY, base: correct(i), o: o * (1 - split * 20) });
  }

  // oprava párování: vystřihne a znovu postaví úsek 3–8
  if (branch === 'mmr') {
    const mo = appear(t, 5.9, 0.4) * (1 - appear(t, 8.8, 0.4));
    if (mo > 0) mmr = { x: cx(ERR), y1: gY, y2: oY, o: mo };
    for (let i = 3; i <= 8; i++) {
      const oa = appear(t, 7.1 + 0.3 * (i - 3));
      if (oa <= 0) continue;
      chips.push({ i, base: correct(i), y: gY, o: oa });
      bonds.push({ i, y1: gY, y2: oY, base: correct(i), o: oa });
      if (i === ERR && t < 9.4) rings.push({ i, y1: gY, y2: oY, tone: 'good', o: oa });
    }
  }

  // další dělení: každé vlákno dostane nového partnera
  if (branch === 'none' && split > 0) {
    const pTop = gY + 46;
    const pBot = oY - 46;
    for (let i = 0; i < N; i++) {
      const o = appear(t, 6.9 + 0.1 * i, 0.25);
      if (o <= 0) continue;
      const gBase = (i === ERR ? 'G' : correct(i)) as DnaBase;
      const topPartner = complement(gBase) as DnaBase;
      chips.push({ i, base: topPartner, y: pTop, o });
      chips.push({ i, base: correct(i), y: pBot, o });
      bonds.push({ i, y1: gY, y2: pTop, base: topPartner, o });
      bonds.push({ i, y1: pBot, y2: oY, base: correct(i), o });
    }
    const ro = appear(t, 8.2, 0.4);
    if (ro > 0) {
      rings.push({ i: ERR, y1: gY, y2: pTop, tone: 'bad', o: ro });
      rings.push({ i: ERR, y1: pBot, y2: oY, tone: 'good', o: ro });
      // na úzkém displeji by se delší popisek od chybného páru doprava nevešel – jde doprostřed
      const lx = g.narrow ? g.W / 2 : cx(ERR) - 26;
      const anchor = g.narrow ? 'middle' : 'start';
      labels.push(
        { x: lx, y: gY - 36, text: 'trvalá mutace: pár G–C místo A–T', o: ro, anchor },
        { x: lx, y: oY + 46, text: 'beze změny: A–T', o: ro, anchor },
      );
    }
    rows.push(
      { y: pTop, kind: 'new', side: 1, from: 0, to: N, o: appear(t, 6.9, 0.4) },
      { y: pBot, kind: 'new', side: -1, from: 0, to: N, o: appear(t, 6.9, 0.4) },
    );
  }

  rows.push({ y: oY, kind: 'old', side: 1, from: 0, to: N, o: 1 }, { y: gY, kind: 'new', side: -1, from: 0, to: placed + 1, o: 1 });

  // vyprávění
  if (branch === 'proof') {
    note =
      t < 2.55
        ? 'Polymeráza staví nové vlákno podle předlohy…'
        : t < 3.2
          ? 'Chyba! Proti T se dostalo G.'
          : t < 4.1
            ? 'Kontrolní čtení: polymeráza couvne, chybnou bázi vystřihne a vloží správné A.'
            : t < synthEnd
              ? 'Opraveno hned na místě – kopírování pokračuje.'
              : 'Hotovo. Chybu zachytilo kontrolní čtení, než se stihla stát mutací.';
  } else if (branch === 'mmr') {
    note =
      t < 2.55
        ? 'Polymeráza staví nové vlákno podle předlohy…'
        : t < 5.9
          ? 'Chyba! Proti T se dostalo G. Kontrolní čtení je vypnuté, a tak polymeráza jede dál.'
          : t < 6.4
            ? 'Opravné bílkoviny najdou nesedící pár G–T…'
            : t < 7.1
              ? '…vystřihnou kus nového vlákna (poznají ho podle přerušení, která v něm zatím jsou)…'
              : t < 9.0
                ? '…a polymeráza ho postaví znovu.'
                : 'Opraveno. Chybu zachytila až oprava chybného párování.';
  } else {
    note =
      t < 2.55
        ? 'Polymeráza staví nové vlákno podle předlohy…'
        : t < 6.0
          ? 'Chyba! Proti T se dostalo G. Kontroly jsou vypnuté, nikdo ji neopraví.'
          : t < 8.2
            ? 'Buňka se znovu dělí: obě vlákna se rozestoupí a každé dostane nového partnera…'
            : 'Proti G se postavilo C. Z chyby se stala trvalá mutace v jedné ze dvou nových molekul.';
  }
  return { rows, chips, bonds, rings, pol, mmr, labels, note, split };
}

function Chip({ c, g }: { c: ChipDraw; g: DemoGeo }) {
  if (c.o <= 0.01) return null;
  const x = colX(g, c.i);
  return (
    <g opacity={c.o}>
      <rect x={x - g.cw / 2} y={c.y - CH / 2} width={g.cw} height={CH} rx={6} style={{ fill: BASES[c.base].color }} />
      <text x={x} y={c.y + g.letter * 0.344} fontSize={g.letter} fontWeight={750} textAnchor="middle" style={{ fill: BASES[c.base].ink, fontFamily: 'var(--font-mono)' }}>
        {c.base}
      </text>
    </g>
  );
}

/** vodorovná poloha popisku tak, aby se celý vešel do výřezu */
function clampLabel(x: number, width: number, g: DemoGeo): number {
  return Math.max(width / 2 + 4, Math.min(g.W - width / 2 - 4, x));
}

function MismatchDemo({ layers, reduced }: { layers: Layers; reduced: boolean }) {
  const branch = branchOf(layers);
  const [t, setT] = useState(END[branch]);
  const tRef = useRef(END[branch]);
  const [playing, setPlaying] = useState(false);
  const prevBranch = useRef(branch);
  const [boxRef, box] = useElementSize<HTMLDivElement>();
  const svgRef = useRef<SVGSVGElement>(null);
  const inView = useRef(true);
  /** vrstva se přepnula, když ukázka nebyla vidět: přehraje se, až na ni čtenář dojede */
  const waiting = useRef(false);
  const g = box.width > 0 && box.width < 440 ? NARROW : WIDE;

  const play = () => {
    waiting.current = false;
    if (reduced) {
      tRef.current = END[branch];
      setT(END[branch]);
      return;
    }
    tRef.current = 0;
    setT(0);
    setPlaying(true);
  };

  // Na telefonu je ukázka pod výsledkem, daleko od přepínačů. Přehrávat ji mimo obrazovku
  // nemá smysl a posouvat stránku by čtenáře vytrhlo – počká, až bude vidět.
  useEffect(() => {
    const el = svgRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(
      (entries) => {
        const e = entries[entries.length - 1];
        if (!e) return;
        inView.current = e.isIntersecting && e.intersectionRatio >= 0.6;
        if (inView.current && waiting.current) {
          waiting.current = false;
          setPlaying(true);
        }
      },
      { threshold: [0, 0.6, 1] },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // po přepnutí vrstvy se ukázka přehraje znovu
  useEffect(() => {
    if (prevBranch.current === branch) return;
    prevBranch.current = branch;
    if (reduced) {
      waiting.current = false;
      tRef.current = END[branch];
      setT(END[branch]);
      setPlaying(false);
      return;
    }
    tRef.current = 0;
    setT(0);
    waiting.current = !inView.current;
    setPlaying(inView.current);
  }, [branch, reduced]);

  useRafLoop((dt) => {
    let n = tRef.current + dt;
    if (n >= END[branch]) {
      n = END[branch];
      setPlaying(false);
    }
    tRef.current = n;
    setT(n);
  }, playing);

  const f = frame(branch, t, g);
  const note = nbsp(f.note);
  const cx = (i: number) => colX(g, i);
  const fs = (wide: number) => g.label ?? wide;
  const ringPad = g.cell - g.cw - 1;
  // úzký výřez: jen pás s vlákny; při rozestoupení (větev „none“) se plynule zvětší na celou výšku
  const vbY = g.narrow ? NARROW_Y0 * (1 - f.split) : 0;
  const vbH = g.narrow ? NARROW_H + (DH - NARROW_H) * f.split : DH;
  const oldY = f.rows.find((r) => r.kind === 'old')?.y ?? 144;
  return (
    <div ref={boxRef} className={s.demo}>
      <div className={s.demoHead}>
        <span className={s.genKicker}>Detail: co se stane s jednou chybou</span>
        <Button reserve={['Pauza', 'Přehrát znovu']} size="sm" icon={playing ? 'pause' : 'play'} onClick={() => (playing ? setPlaying(false) : play())}>
          {playing ? 'Pauza' : 'Přehrát znovu'}
        </Button>
      </div>
      <svg ref={svgRef} viewBox={`0 ${vbY.toFixed(1)} ${g.W} ${vbH.toFixed(1)}`} width="100%" role="img" aria-label={note} style={{ overflow: 'hidden', display: 'block' }}>
        {f.rows.map((r, k) =>
          r.to > r.from ? (
            <line
              key={`row${k}`}
              x1={cx(r.from) - g.cell / 2 + 3}
              x2={cx(r.to - 1) + g.cell / 2 - 3}
              y1={r.y + r.side * (CH / 2 + 7)}
              y2={r.y + r.side * (CH / 2 + 7)}
              strokeWidth={6}
              strokeLinecap="round"
              opacity={r.o}
              style={{ stroke: r.kind === 'old' ? 'var(--backbone)' : 'var(--accent)' }}
            />
          ) : null,
        )}
        {f.bonds.map((b, k) => {
          const n = b.base === 'G' || b.base === 'C' ? 3 : 2;
          const xs = n === 3 ? [-5, 0, 5] : [-3, 3];
          const y1 = Math.min(b.y1, b.y2) + CH / 2 + 3;
          const y2 = Math.max(b.y1, b.y2) - CH / 2 - 3;
          return (
            <g key={`b${k}`} opacity={b.o}>
              {xs.map((dx) => (
                <line key={dx} x1={cx(b.i) + dx} x2={cx(b.i) + dx} y1={y1} y2={y2} strokeWidth={1.6} strokeDasharray="2.5 2" style={{ stroke: 'var(--ink-3)' }} />
              ))}
            </g>
          );
        })}
        {f.rings.map((r, k) => (
          <rect
            key={`r${k}`}
            x={cx(r.i) - g.cw / 2 - ringPad}
            y={Math.min(r.y1, r.y2) - CH / 2 - 5}
            width={g.cw + 2 * ringPad}
            height={Math.abs(r.y2 - r.y1) + CH + 10}
            rx={10}
            fill="none"
            strokeWidth={2.6}
            opacity={r.o}
            style={{ stroke: r.tone === 'bad' ? 'var(--bad)' : 'var(--good)' }}
          />
        ))}
        {f.chips.map((c, k) => (
          <Chip key={`c${k}`} c={c} g={g} />
        ))}
        {f.mmr && (
          <g opacity={f.mmr.o}>
            <rect
              x={cx(3) - g.cw / 2 - (g.narrow ? 4 : 8)}
              y={Math.min(f.mmr.y1, f.mmr.y2) - CH / 2 - 12}
              width={cx(8) - cx(3) + g.cw + (g.narrow ? 8 : 16)}
              height={Math.abs(f.mmr.y2 - f.mmr.y1) + CH + 24}
              rx={14}
              strokeWidth={2}
              strokeDasharray="5 4"
              style={{ fill: 'var(--accent-soft)', stroke: 'var(--accent)', fillOpacity: 0.35 }}
            />
            <text x={(cx(3) + cx(8)) / 2} y={Math.min(f.mmr.y1, f.mmr.y2) - CH / 2 - (g.narrow ? 18 : 20)} textAnchor="middle" fontSize={fs(14)} fontWeight={700} className={s.svgLabel} style={{ fill: 'var(--ink)' }}>
              oprava chybného párování
            </text>
          </g>
        )}
        {f.pol && f.pol.o > 0.01 && (
          <g opacity={f.pol.o}>
            <ellipse cx={f.pol.x} cy={f.pol.y} rx={g.polRx} ry={g.polRy} strokeWidth={1.8} style={{ fill: 'var(--surface-3)', stroke: 'var(--ink-2)' }} />
            <text
              x={g.narrow ? clampLabel(f.pol.x, 5.7 * fs(13), g) : f.pol.x}
              y={g.narrow ? f.pol.y - 30 : f.pol.y - 31}
              textAnchor="middle"
              fontSize={fs(13)}
              fontWeight={650}
              className={s.svgLabel}
              style={{ fill: 'var(--ink-2)' }}
            >
              polymeráza
            </text>
            {f.pol.cut > 0 && (
              <text
                x={g.narrow ? clampLabel(f.pol.x, 8.4 * fs(13), g) : f.pol.x}
                y={g.narrow ? f.pol.y - 50 : f.pol.y - 49}
                textAnchor="middle"
                fontSize={fs(13)}
                fontWeight={750}
                opacity={f.pol.cut}
                className={s.svgLabel}
                style={{ fill: 'var(--accent)' }}
              >
                ✂ kontrolní čtení
              </text>
            )}
          </g>
        )}
        {f.labels.map((l, k) => (
          <text key={`l${k}`} x={l.x} y={l.y} textAnchor={l.anchor ?? 'middle'} fontSize={fs(13.5)} fontWeight={700} opacity={l.o} className={s.svgLabel} style={{ fill: 'var(--ink)' }}>
            {l.text}
          </text>
        ))}
        <text x={g.x0 - (g.narrow ? 5 : 8)} y={oldY + (g.narrow ? 6 : 5)} fontSize={g.end} fontWeight={700} textAnchor="end" style={{ fill: 'var(--ink-3)' }}>
          3′
        </text>
        <text x={g.x0 + N * g.cell + (g.narrow ? 5 : 8)} y={oldY + (g.narrow ? 6 : 5)} fontSize={g.end} fontWeight={700} style={{ fill: 'var(--ink-3)' }}>
          5′
        </text>
      </svg>
      <p className={s.demoNote} aria-live="polite">
        {note}
      </p>
    </div>
  );
}

// ───────────────────────── celý panel ─────────────────────────

export function ErrorLayers() {
  const reduced = useReducedMotionPref();
  const [layers, setLayers] = useState<Layers>({ select: true, proof: true, mmr: true });
  const rates = errorRates(layers);
  const counts = rates.map((r) => expectedErrors(r));
  const final = counts[2];
  const genome = FACTS.genomeDiploidBp.value;
  const pages = genome / 1800;

  return (
    <Figure title="Kolik chyb by vzniklo?">
      <div className={s.errLayout}>
        <div className={s.pipeline}>
          <div className={s.pipeIn}>
            Kopíruje se <strong>{FACTS.genomeDiploidBp.text}</strong> (celý genom tělní buňky)
          </div>
          {LAYERS.map((L, k) => {
            const on = layers[L.key];
            return (
              <div key={L.key} className={s.layerWrap}>
                <div className={s.layer} data-on={on || undefined}>
                  <div className={s.layerTop}>
                    <span className={s.layerNum}>{k + 1}</span>
                    <Switch id={`rep-layer-${L.key}`} label={<strong>{L.title}</strong>} checked={on} onChange={(v) => setLayers((x) => ({ ...x, [L.key]: v }))} />
                  </div>
                  <p className={s.layerText}>{nbsp(L.text)}</p>
                  <span className={s.layerFactor} data-muted={(on && k > 0 && !layers.select) || undefined}>
                    {!on
                      ? k === 0
                        ? 'vypnuto: nukleotidy naslepo, nesedí 3 ze 4'
                        : 'vypnuto: nic nezachytí'
                      : k > 0 && !layers.select
                        ? 'naslepo nepomůže: na takovou záplavu chyb nestačí'
                        : L.factor}
                  </span>
                </div>
                <div className={s.flow} aria-hidden="true">
                  <span className={s.flowArrow}>↓</span>
                  projde <strong>{errorsText(counts[k])}</strong>
                </div>
              </div>
            );
          })}
        </div>
        <div className={s.errSide}>
          <div className={s.errResult} data-bad={final > 20 || undefined}>
            <Stat
              value={final >= 1e6 ? formatBigCount(final) : `≈ ${formatInt(Math.round(final))}`}
              label={`${plural(Math.round(final), 'chyba', 'chyby', 'chyb')} při jednom zkopírování celého genomu`}
              hint={`to je ${formatRate(rates[2])} bází`}
            />
            <p className={s.errAnalogy}>
              {nbsp(layers.select
                ? `Jako opsat ${formatBigCount(pages)} normostran textu a udělat ${final <= 10 ? 'jen ' : ''}${countText(final)} ${plural(Math.round(final), 'překlep', 'překlepy', 'překlepů')}.`
                : 'Jako opisovat knihu naslepo: zhruba tři ze čtyř písmen by byla špatně. Kontrolní čtení ani oprava párování to nezachrání – jsou stavěné na vzácné chyby.')}
            </p>
            {layers.select && layers.proof && layers.mmr && (
              <p className={s.errFine}>Skutečné odhady jsou 1 chyba na 10⁹ až 10¹⁰ bází – tedy zhruba 0,6 až 6 nových chyb na každé zkopírování genomu.</p>
            )}
          </div>
          <MismatchDemo layers={layers} reduced={reduced} />
        </div>
      </div>
    </Figure>
  );
}
