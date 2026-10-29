import { memo, useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { Button, Figure, Slider } from '@/components';
import { FACTS } from '@/content/facts';
import { useElementSize, useRafLoop, useReducedMotionPref } from '@/lib/hooks';
import { clamp, formatNumber, lerp } from '@/lib/format';
import { createRng } from '@/lib/random';
import { zoomFlight } from './camera';
import { easeInOutCubic, useInView } from './hooks';
import { nb } from './model';
import s from './gamety.module.css';

// ───────────────────────── geometrie světa (vše v µm) ─────────────────────────

const EGG_R = FACTS.eggDiameterUm.value / 2; // 55 µm
const PVS_R = 63; // vnější okraj štěrbiny mezi vajíčkem a obalem (asi 8 µm)
const ZONA_OUT = 79; // zona pellucida ~16 µm silná
const SPERM_LEN = FACTS.spermLengthUm.value; // 55 µm
const SPERM_TIP = { x: 116, y: 2 };
const SPERM_ANGLE = -9; // stupně; směr od hlavičky k bičíku
const RBC_D = 7.5;
const HAIR = { x0: 206, x1: 276 };
/** Výřez celého pohledu: na šířku (počítač) a otočený o 90° na výšku (telefon). */
const SCENE_WIDE = { x0: -106, x1: 284, y0: -122, y1: 112 };
const SCENE_TALL = { x0: -124, x1: 284, y0: -107, y1: 107 };
type Box = typeof SCENE_WIDE;
const boxCenter = (b: Box) => ({ x: (b.x0 + b.x1) / 2, y: (b.y0 + b.y1) / 2 });

// úseky spermie od špičky hlavičky (µm)
const HEAD_L = 5;
const NECK = [5, 5.7] as const;
const MID = [5.7, 10.2] as const;
const END_START = SPERM_LEN - 4;

const deg = (d: number) => (d * Math.PI) / 180;
function polar(r: number, angleDeg: number): [number, number] {
  return [r * Math.cos(deg(angleDeg)), r * Math.sin(deg(angleDeg))];
}
function spermToWorld(lx: number, ly: number): [number, number] {
  const a = deg(SPERM_ANGLE);
  return [SPERM_TIP.x + lx * Math.cos(a) - ly * Math.sin(a), SPERM_TIP.y + lx * Math.sin(a) + ly * Math.cos(a)];
}

/** červená krvinka hned vedle hlavičky spermie – pro srovnání při přiblížení */
const RBC = (() => {
  const [x, y] = spermToWorld(2.6, 7.4);
  return { x, y, d: RBC_D };
})();

const SPINDLE_ANGLE = -52;
const SPINDLE_C = polar(42, SPINDLE_ANGLE);
/** 1. pólové tělísko leží ve štěrbině mezi vajíčkem a obalem – je v ní trochu zploštělé */
const PB_ANGLE = -64;
const PB_RAD = 3.8; // poloosa napříč štěrbinou
const PB_TAN = 6.6; // poloosa podél povrchu vajíčka
const PB_C = polar(EGG_R + PB_RAD + 0.25, PB_ANGLE);

// ───────────────────────── části a popisy ─────────────────────────

type PartId =
  | 'hlavicka'
  | 'akrozom'
  | 'krcek'
  | 'stredni'
  | 'bicik'
  | 'chromozomy'
  | 'cytoplazma'
  | 'mitochondrie'
  | 'zona'
  | 'corona'
  | 'telisko';

interface PartInfo {
  id: PartId;
  owner: 'sperm' | 'egg';
  label: string;
  size: string;
  text: ReactNode;
  /** kam se zaměří kamera */
  focus: [number, number];
  /** kam ukazuje popisek (výchozí = focus) */
  anchor?: [number, number];
  /** přibližný poloměr části v µm – popisek se odsadí mimo ni */
  radius: number;
  /** kolik µm se má po přiblížení vejít na kratší stranu obrazu */
  span: number;
}

const PARTS: readonly PartInfo[] = [
  {
    id: 'hlavicka',
    owner: 'sperm',
    label: 'Hlavička s jádrem',
    size: 'asi 5 µm dlouhá',
    focus: spermToWorld(2.4, 3.6),
    anchor: spermToWorld(2.6, 0),
    radius: 2.6,
    span: 16,
    text: (
      <>
        Skoro celou hlavičku vyplní jádro s 23 chromozomy. Histony, na které je DNA v jiných buňkách namotaná, tu z velké části (asi z 85&nbsp;%)
        nahradily menší bílkoviny protaminy. Ty DNA stáhnou mnohem hustěji, skoro jako krystal. Cytoplazmy zbyla jen tenká vrstvička.
      </>
    ),
  },
  {
    id: 'akrozom',
    owner: 'sperm',
    label: 'Akrozom',
    size: 'čepička přes přední část hlavičky',
    focus: spermToWorld(1.3, 0),
    anchor: spermToWorld(0.9, -0.6),
    radius: 1.6,
    span: 6.5,
    text: (
      <>
        Váček s enzymy, který sedí jako čepička na přední části jádra. U vajíčka se otevře a enzymy pomůžou spermii prorazit obal vajíčka
        (zonu pellucidu).
      </>
    ),
  },
  {
    id: 'krcek',
    owner: 'sperm',
    label: 'Krček s centriolou',
    size: 'necelý 1 µm',
    focus: spermToWorld(5.35, 0),
    radius: 0.8,
    span: 5,
    text: (
      <>
        Spojuje hlavičku s bičíkem. Je v něm centriola – spermie ji předá vajíčku a zygota z ní postaví centrum, které řídí dělicí vřeténko
        prvního dělení. Vajíčko vlastní centrioly nemá.
      </>
    ),
  },
  {
    id: 'stredni',
    owner: 'sperm',
    label: 'Střední část s mitochondriemi',
    size: 'asi 4–5 µm',
    focus: spermToWorld(8, 0),
    radius: 2.4,
    span: 9,
    text: (
      <>
        Kolem začátku bičíku je do šroubovice stočeno asi 50–70 mitochondrií. Vyrábějí energii (ATP) pro pohyb bičíku. Do vajíčka se dostanou
        taky, jenže vlastní mtDNA v nich skoro žádná není – spermie se jí zbaví už při svém vzniku. Samotné mitochondrie pak zárodek během
        prvních dní rozloží.
      </>
    ),
  },
  {
    id: 'bicik',
    owner: 'sperm',
    label: 'Bičík',
    size: 'asi 45 µm',
    focus: spermToWorld(29, 0),
    anchor: spermToWorld(36, 0),
    radius: 4,
    span: 62,
    text: (
      <>
        Dlouhý ocásek, který se vlní a tlačí spermii dopředu. Uvnitř vede svazek mikrotubulů; bílkovinné motory je po sobě posouvají a tím bičík
        ohýbají.
      </>
    ),
  },
  {
    id: 'chromozomy',
    owner: 'egg',
    label: 'Chromozomy na vřeténku',
    size: 'vřeténko asi 10–15 µm',
    focus: SPINDLE_C,
    radius: 6.5,
    span: 24,
    text: (
      <>
        Zralé vajíčko nemá jádro. Jeho 23 chromozomů – každý ještě ze dvou chromatid – čeká seřazených na dělicím vřeténku těsně pod povrchem,
        zastavených uprostřed druhého dělení meiózy. Dokončí ho, až když dovnitř pronikne spermie.
      </>
    ),
  },
  {
    id: 'cytoplazma',
    owner: 'egg',
    label: 'Cytoplazma se zásobami',
    size: 'skoro celý objem vajíčka',
    focus: [-14, 12],
    anchor: [-24, 22],
    radius: 3,
    span: 150,
    text: (
      <>
        Zásoby mRNA, bílkovin, ribozomů a živin. Z nich zárodek žije první dny, než si zapne vlastní geny (kolem stadia 4–8 buněk). Pod povrchem
        leží drobná granula, která po oplození zablokují vstup dalším spermiím.
      </>
    ),
  },
  {
    id: 'mitochondrie',
    owner: 'egg',
    label: 'Mitochondrie',
    size: 'stovky tisíc kopií mtDNA',
    focus: [-26, 18],
    radius: 2,
    span: 42,
    text: (
      <>
        Vajíčko nese {FACTS.mtDnaCopiesEgg.text} (mitochondrií jsme nakreslili jen zlomek). Všechny mitochondrie dítěte pocházejí odsud – proto
        se mitochondriální DNA dědí jen po matce.
      </>
    ),
  },
  {
    id: 'zona',
    owner: 'egg',
    label: 'Zona pellucida',
    size: 'silná asi 15–20 µm',
    focus: polar((PVS_R + ZONA_OUT) / 2, 158),
    radius: 8,
    span: 70,
    text: (
      <>
        Průhledný obal z bílkovin s cukry. Spermie se na něj musí navázat a prorazit ho. Po oplození obal ztvrdne a další spermie už nepustí.
      </>
    ),
  },
  {
    id: 'corona',
    owner: 'egg',
    label: 'Corona radiata',
    size: 'buňky asi 10 µm',
    focus: polar(89, 200),
    radius: 6,
    span: 90,
    text: (
      <>
        Drobné buňky z folikulu, které vajíčko obklopují i po ovulaci. Spermie se musí protlačit mezi nimi. Kreslíme jen dvě vrstvy; ve
        skutečnosti jich bývá víc.
      </>
    ),
  },
  {
    id: 'telisko',
    owner: 'egg',
    label: '1. pólové tělísko',
    size: 'asi 10–15 µm',
    focus: PB_C,
    radius: 6,
    span: 30,
    text: (
      <>
        Drobná buňka, kterou vajíčko odškrtilo v prvním dělení meiózy. Odnesla si polovinu chromozomů – jeden z každého páru – ale skoro žádnou
        cytoplazmu. Leží v úzké štěrbině pod obalem a brzy zanikne.
      </>
    ),
  },
];

const PART_BY_ID = Object.fromEntries(PARTS.map((p) => [p.id, p])) as Record<PartId, PartInfo>;

// ───────────────────────── kamera ─────────────────────────

interface View {
  fx: number;
  fy: number;
  z: number;
  /** během přeletu kamery: skutečný střed pohledu (jinak se počítá z fx, fy a z) */
  cx?: number;
  cy?: number;
}

const Z_MAX = 40;
const zoomToSlider = (z: number) => (Math.log(z) / Math.log(Z_MAX)) * 100;
const sliderToZoom = (v: number) => Math.pow(Z_MAX, v / 100);
/** bez vybrané části se přibližuje k hlavičce spermie */
const HEAD_FOCUS = { fx: PART_BY_ID.hlavicka.focus[0], fy: PART_BY_ID.hlavicka.focus[1] };

/** Střed pohledu: při malém přiblížení celý obraz, při větším se střed přesune na zaměřenou část. */
function cameraCenter(v: View, box: Box): { x: number; y: number } {
  if (v.cx !== undefined && v.cy !== undefined) return { x: v.cx, y: v.cy };
  const t = clamp((v.z - 1) / 2.2, 0, 1);
  const f = t * t * (3 - 2 * t);
  const c0 = boxCenter(box);
  return { x: lerp(c0.x, v.fx, f), y: lerp(c0.y, v.fy, f) };
}

/**
 * Pohled, který k cíli plynule doletí. `span` = kolik µm je vidět na kratší straně obrazu při přiblížení 1×,
 * `box` = výřez celého pohledu (oba se mění jen se šířkou obrazovky).
 */
function useAnimatedView(target: View, animate: boolean, span: number, box: Box): View {
  const [view, setView] = useState(target);
  const cur = useRef(target);
  const geo = useRef({ span, box });
  geo.current = { span, box };
  useEffect(() => {
    if (!animate) {
      cur.current = target;
      setView(target);
      return;
    }
    const { span: sp, box: bx } = geo.current;
    const from = cur.current;
    const c0 = cameraCenter(from, bx);
    const c1 = cameraCenter(target, bx);
    const flight = zoomFlight({ x: c0.x, y: c0.y, w: sp / from.z }, { x: c1.x, y: c1.y, w: sp / target.z });
    const duration = clamp(flight.length * 650, 550, 1500);
    const t0 = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const t = Math.min(1, (now - t0) / duration);
      let v: View = target;
      if (t < 1) {
        const p = flight.at(easeInOutCubic(t));
        v = { fx: target.fx, fy: target.fy, z: sp / p.w, cx: p.x, cy: p.y };
        raf = requestAnimationFrame(tick);
      }
      cur.current = v;
      setView(v);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target.fx, target.fy, target.z, animate]); // eslint-disable-line react-hooks/exhaustive-deps
  return view;
}

// ───────────────────────── statický svět ─────────────────────────

interface Dot {
  x: number;
  y: number;
  r: number;
  rot?: number;
}

function makeEggDots() {
  const rng = createRng(110);
  const inSpindle = (x: number, y: number) => Math.hypot(x - SPINDLE_C[0], y - SPINDLE_C[1]) < 8;
  const granules: Dot[] = [];
  const mito: Dot[] = [];
  const cortical: Dot[] = [];
  let guard = 0;
  while (granules.length < 320 && guard++ < 6000) {
    const a = rng.next() * Math.PI * 2;
    const r = Math.sqrt(rng.next()) * (EGG_R - 3.5);
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (inSpindle(x, y)) continue;
    granules.push({ x, y, r: 0.35 + rng.next() * 0.45 });
  }
  guard = 0;
  while (mito.length < 230 && guard++ < 6000) {
    const a = rng.next() * Math.PI * 2;
    const r = Math.sqrt(rng.next()) * (EGG_R - 3);
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (inSpindle(x, y)) continue;
    mito.push({ x, y, r: 0.55 + rng.next() * 0.25, rot: rng.next() * 180 });
  }
  const nCort = 130;
  for (let i = 0; i < nCort; i++) {
    const a = (i / nCort) * Math.PI * 2 + rng.next() * 0.02;
    const r = EGG_R - 1.4 - rng.next() * 0.9;
    cortical.push({ x: Math.cos(a) * r, y: Math.sin(a) * r, r: 0.32 });
  }
  const corona: Dot[] = [];
  const ring = (radius: number, cellR: number, keep: number) => {
    const n = Math.round((2 * Math.PI * radius) / (cellR * 2.15));
    for (let i = 0; i < n; i++) {
      if (rng.next() > keep) continue;
      const a = (i / n) * Math.PI * 2 + (rng.next() - 0.5) * 0.04;
      const rr = radius + (rng.next() - 0.5) * 2.4;
      corona.push({ x: Math.cos(a) * rr, y: Math.sin(a) * rr, r: cellR * (0.88 + rng.next() * 0.24), rot: rng.next() * 360 });
    }
  };
  ring(ZONA_OUT + 5.8, 5.4, 1);
  ring(ZONA_OUT + 16.6, 5.4, 0.72);
  // chromozomy na metafázní ploténce (23 – každý ze dvou chromatid)
  const ux = Math.cos(deg(SPINDLE_ANGLE + 90));
  const uy = Math.sin(deg(SPINDLE_ANGLE + 90));
  const vx = Math.cos(deg(SPINDLE_ANGLE));
  const vy = Math.sin(deg(SPINDLE_ANGLE));
  const chroms: Dot[] = [];
  for (let i = 0; i < 23; i++) {
    const t = -3.7 + (7.4 * i) / 22 + (rng.next() - 0.5) * 0.15;
    const off = (i % 2 === 0 ? -0.18 : 0.18) + (rng.next() - 0.5) * 0.12;
    chroms.push({ x: SPINDLE_C[0] + vx * t + ux * off, y: SPINDLE_C[1] + vy * t + uy * off, r: 0.55 + rng.next() * 0.5 });
  }
  return { granules, mito, cortical, corona, chroms };
}

const EGG_DOTS = makeEggDots();

/** 23 chromozomů v 1. pólovém tělísku – shluk drobných tyčinek uvnitř zploštělého tělíska */
const PB_CHROMS: readonly Dot[] = (() => {
  const rng = createRng(23);
  const [rx, ry] = polar(1, PB_ANGLE); // napříč štěrbinou
  const [tx, ty] = [-ry, rx]; // podél povrchu
  const out: Dot[] = [];
  let guard = 0;
  while (out.length < 23 && guard++ < 3000) {
    const a = rng.next() * Math.PI * 2;
    const rr = Math.sqrt(rng.next());
    const u = Math.cos(a) * rr * (PB_RAD - 1.5);
    const v = Math.sin(a) * rr * (PB_TAN - 2);
    const x = PB_C[0] + rx * u + tx * v;
    const y = PB_C[1] + ry * u + ty * v;
    if (out.some((o) => Math.hypot(o.x - x, o.y - y) < 0.66)) continue;
    out.push({ x, y, r: 0.32 + rng.next() * 0.32, rot: rng.next() * 180 });
  }
  return out;
})();

type Select = (id: PartId) => void;

const World = memo(function World({ onSelect, clipId }: { onSelect: { current: Select }; clipId: string }) {
  const sel = (id: PartId) => () => onSelect.current(id);
  const { granules, mito, cortical, corona, chroms } = EGG_DOTS;
  const spindleAxis = SPINDLE_ANGLE + 90;
  const poleA = [SPINDLE_C[0] + Math.cos(deg(spindleAxis)) * 6.2, SPINDLE_C[1] + Math.sin(deg(spindleAxis)) * 6.2];
  const poleB = [SPINDLE_C[0] - Math.cos(deg(spindleAxis)) * 6.2, SPINDLE_C[1] - Math.sin(deg(spindleAxis)) * 6.2];
  const plate = (t: number): [number, number] => [SPINDLE_C[0] + Math.cos(deg(SPINDLE_ANGLE)) * t, SPINDLE_C[1] + Math.sin(deg(SPINDLE_ANGLE)) * t];
  const ns = { vectorEffect: 'non-scaling-stroke' as const };
  return (
    <g>
      {/* vlas jako měřítko */}
      <g className={s.hair}>
        <rect x={HAIR.x0} y={-420} width={HAIR.x1 - HAIR.x0} height={840} className={s.hairBody} {...ns} />
        {Array.from({ length: 96 }, (_, i) => {
          const y = -420 + i * 8.8;
          return <path key={i} d={`M ${HAIR.x0} ${y + 3} Q ${(HAIR.x0 + HAIR.x1) / 2} ${y - 2.5} ${HAIR.x1} ${y + 3}`} className={s.hairScale} {...ns} />;
        })}
      </g>

      {/* vajíčko */}
      <g className={s.partCorona} onClick={sel('corona')}>
        {corona.map((c, i) => (
          <g key={i}>
            <circle cx={c.x} cy={c.y} r={c.r} className={s.coronaCell} {...ns} />
            <circle cx={c.x + Math.cos(deg(c.rot ?? 0)) * c.r * 0.25} cy={c.y + Math.sin(deg(c.rot ?? 0)) * c.r * 0.25} r={c.r * 0.38} className={s.coronaNucleus} />
          </g>
        ))}
      </g>
      <g className={s.partZona} onClick={sel('zona')}>
        <circle cx={0} cy={0} r={(PVS_R + ZONA_OUT) / 2} strokeWidth={ZONA_OUT - PVS_R} className={s.zonaBody} />
        <circle cx={0} cy={0} r={ZONA_OUT} className={s.zonaLine} {...ns} />
        <circle cx={0} cy={0} r={PVS_R} className={s.zonaLine} {...ns} />
      </g>
      <g className={s.partPlasm} onClick={sel('cytoplazma')}>
        <circle cx={0} cy={0} r={EGG_R} className={s.ooplasm} {...ns} />
        {granules.map((d, i) => (
          <circle key={i} cx={d.x} cy={d.y} r={d.r} className={s.granule} />
        ))}
        {cortical.map((d, i) => (
          <circle key={i} cx={d.x} cy={d.y} r={d.r} className={s.cortical} />
        ))}
      </g>
      <g className={s.partMito} onClick={sel('mitochondrie')}>
        {mito.map((d, i) => (
          <ellipse key={i} cx={d.x} cy={d.y} rx={d.r} ry={d.r * 0.5} transform={`rotate(${d.rot} ${d.x} ${d.y})`} className={s.mito} />
        ))}
      </g>
      <g className={s.partSpindle} onClick={sel('chromozomy')}>
        <ellipse cx={SPINDLE_C[0]} cy={SPINDLE_C[1]} rx={6.4} ry={4.4} transform={`rotate(${spindleAxis} ${SPINDLE_C[0]} ${SPINDLE_C[1]})`} className={s.spindleBody} {...ns} />
        {[poleA, poleB].map((p, k) =>
          Array.from({ length: 9 }, (_, i) => {
            const [x, y] = plate(-3.9 + (7.8 * i) / 8);
            return <line key={`${k}-${i}`} x1={p[0]} y1={p[1]} x2={x} y2={y} className={s.spindleFiber} {...ns} />;
          }),
        )}
        {chroms.map((c, i) => (
          <rect
            key={i}
            x={c.x - 0.28}
            y={c.y - c.r}
            width={0.56}
            height={c.r * 2}
            rx={0.26}
            transform={`rotate(${spindleAxis - 90} ${c.x} ${c.y})`}
            className={s.eggChrom}
          />
        ))}
      </g>
      <g className={s.partPb} onClick={sel('telisko')}>
        <ellipse
          cx={PB_C[0]}
          cy={PB_C[1]}
          rx={PB_RAD}
          ry={PB_TAN}
          transform={`rotate(${PB_ANGLE} ${PB_C[0]} ${PB_C[1]})`}
          className={s.polarBody}
          {...ns}
        />
        {PB_CHROMS.map((c, i) => (
          <rect key={i} x={c.x - 0.2} y={c.y - c.r} width={0.4} height={c.r * 2} rx={0.18} transform={`rotate(${c.rot ?? 0} ${c.x} ${c.y})`} className={s.eggChrom} />
        ))}
      </g>

      {/* červená krvinka */}
      <g>
        <circle cx={RBC.x} cy={RBC.y} r={RBC.d / 2} className={s.rbc} {...ns} />
        <circle cx={RBC.x} cy={RBC.y} r={RBC.d / 4.4} className={s.rbcCenter} />
      </g>

      {/* spermie (bez bičíku – ten se vlní zvlášť) */}
      <g transform={`translate(${SPERM_TIP.x} ${SPERM_TIP.y}) rotate(${SPERM_ANGLE})`}>
        <clipPath id={clipId}>
          <ellipse cx={HEAD_L / 2} cy={0} rx={HEAD_L / 2 - 0.12} ry={1.38} />
        </clipPath>
        <g className={s.partMid} onClick={sel('stredni')}>
          <rect x={MID[0]} y={-0.52} width={MID[1] - MID[0]} height={1.04} rx={0.45} className={s.midpiece} {...ns} />
          {Array.from({ length: 11 }, (_, i) => {
            const x = MID[0] + 0.25 + i * 0.4;
            return <line key={i} x1={x} y1={-0.5} x2={x + 0.32} y2={0.5} className={s.mitoStripe} {...ns} />;
          })}
          <rect x={MID[1] - 0.12} y={-0.5} width={0.24} height={1} className={s.annulus} />
        </g>
        <g className={s.partNeck} onClick={sel('krcek')}>
          <rect x={NECK[0] - 0.05} y={-0.48} width={NECK[1] - NECK[0] + 0.1} height={0.96} rx={0.3} className={s.neck} {...ns} />
          <rect x={5.16} y={-0.27} width={0.36} height={0.54} rx={0.08} className={s.centriole} />
        </g>
        <g className={s.partHead} onClick={sel('hlavicka')}>
          <ellipse cx={HEAD_L / 2} cy={0} rx={HEAD_L / 2} ry={1.5} className={s.head} {...ns} />
          <ellipse cx={2.78} cy={0} rx={2.02} ry={1.18} className={s.nucleus} />
        </g>
        <g className={s.partAcro} onClick={sel('akrozom')}>
          <rect x={-0.2} y={-1.6} width={2.85} height={3.2} clipPath={`url(#${clipId})`} className={s.acrosome} />
        </g>
      </g>
    </g>
  );
});

/** Vlnící se bičík – jediná část scény, která se překresluje každý snímek. */
function Tail({ k, animate }: { k: number; animate: boolean }) {
  const [phase, setPhase] = useState(0.8);
  useRafLoop((dt) => setPhase((p) => (p + dt * 3.2) % (Math.PI * 2)), animate);
  const pts: string[] = [];
  const start = MID[1];
  const span = SPERM_LEN - start;
  for (let x = start; x <= SPERM_LEN + 1e-6; x += 0.5) {
    const u = (x - start) / span;
    const amp = 3.4 * Math.pow(u, 1.15);
    const y = amp * Math.sin((2 * Math.PI * (x - start)) / 23 - phase);
    pts.push(`${x.toFixed(2)} ${y.toFixed(3)}`);
  }
  const main = `M ${pts.slice(0, Math.round((END_START - start) / 0.5) + 1).join(' L ')}`;
  const end = `M ${pts.slice(Math.round((END_START - start) / 0.5)).join(' L ')}`;
  const w = Math.max(0.55, 1.4 / k);
  const wEnd = Math.max(0.28, 1 / k);
  return (
    <g transform={`translate(${SPERM_TIP.x} ${SPERM_TIP.y}) rotate(${SPERM_ANGLE})`} className={s.partTail}>
      <path d={main} className={s.tailHalo} strokeWidth={w + Math.max(1.6, 5 / k)} fill="none" />
      <path d={main} className={s.tail} strokeWidth={w} fill="none" strokeLinecap="round" />
      <path d={end} className={s.tail} strokeWidth={wEnd} fill="none" strokeLinecap="round" />
    </g>
  );
}

// ───────────────────────── komponenta ─────────────────────────

const SCALE_STEPS = [0.5, 1, 2, 5, 10, 20, 50, 100];

function scaleBarLabel(um: number): string {
  if (um >= 100) return `${formatNumber(um / 1000, 1)} mm`;
  return `${formatNumber(um, 1)} µm`;
}

export function ScaleCompare() {
  const reduced = useReducedMotionPref();
  const clipId = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const [wrapRef, size] = useElementSize<HTMLDivElement>();
  const inView = useInView(wrapRef);
  const [selected, setSelected] = useState<PartId | null>(null);
  const [target, setTarget] = useState<View>({ ...HEAD_FOCUS, z: 1 });
  const [animate, setAnimate] = useState(false);

  const W = Math.max(280, size.width || 640);
  const tall = W < 560;
  const box = tall ? SCENE_TALL : SCENE_WIDE;
  const H = Math.round(tall ? clamp(W * 1.28, 380, 560) : clamp(W * 0.6, 250, 430));
  // na výšku je scéna otočená o 90° po směru hodinových ručiček: svět +x = dolů, svět +y = doleva
  const spanX = tall ? box.y1 - box.y0 : box.x1 - box.x0;
  const spanY = tall ? box.x1 - box.x0 : box.y1 - box.y0;
  const k0 = Math.min(W / spanX, H / spanY);
  const view = useAnimatedView(target, animate && !reduced, Math.min(W, H) / k0, box);
  const k = k0 * view.z;
  const c = cameraCenter(view, box);
  const toScreen = (x: number, y: number): [number, number] =>
    tall ? [-(y - c.y) * k + W / 2, (x - c.x) * k + H / 2] : [(x - c.x) * k + W / 2, (y - c.y) * k + H / 2];
  const worldTransform = tall
    ? `translate(${W / 2} ${H / 2}) rotate(90) scale(${k}) translate(${-c.x} ${-c.y})`
    : `translate(${W / 2 - c.x * k} ${H / 2 - c.y * k}) scale(${k})`;

  const select = (id: PartId) => {
    const p = PART_BY_ID[id];
    setSelected(id);
    setAnimate(true);
    setTarget({ fx: p.focus[0], fy: p.focus[1], z: clamp(Math.min(W, H) / p.span / k0, 1, Z_MAX) });
  };
  const selectRef = useRef<Select>(select);
  selectRef.current = select;

  const reset = () => {
    setSelected(null);
    setAnimate(true);
    setTarget((t) => ({ fx: t.fx, fy: t.fy, z: 1 }));
  };

  /** posuvník přibližuje k vybrané části, a když žádná vybraná není, k hlavičce spermie */
  const onZoom = (v: number) => {
    const focus = selected ? { fx: PART_BY_ID[selected].focus[0], fy: PART_BY_ID[selected].focus[1] } : HEAD_FOCUS;
    setAnimate(false);
    setTarget({ ...focus, z: sliderToZoom(v) });
  };

  // měřítko
  let bar = SCALE_STEPS[0];
  for (const st of SCALE_STEPS) if (st * k <= W * 0.26) bar = st;

  // popisky celých objektů (jen když jsou na scéně)
  const inside = (x: number, y: number, m = 8) => x > m && x < W - m && y > m && y < H - m;
  type ObjLabel = { at: [number, number]; lines: string[]; anchor: 'start' | 'middle' | 'end'; dy?: number; lead?: [number, number] };
  const LINE_H = 15;
  /** popisek musí být na scéně celý – jinak ho vynecháme, ať z něj nezbude ořezaný kus */
  const labelFits = (l: ObjLabel) => {
    const [x, y0] = toScreen(l.at[0], l.at[1]);
    const y = y0 + (l.dy ?? 0);
    const w = Math.max(...l.lines.map((t) => t.length)) * 6.3;
    const left = l.anchor === 'start' ? x : l.anchor === 'end' ? x - w : x - w / 2;
    return left > 4 && left + w < W - 4 && y - 9 > 1 && y + (l.lines.length - 1) * LINE_H + 4 < H - 2;
  };
  const objLabels: ObjLabel[] = [];
  const spermMid = spermToWorld(30, 0);
  const hairMid = (HAIR.x0 + HAIR.x1) / 2;
  if (view.z < 4.5) {
    if (tall) {
      objLabels.push({ at: [-110, 0], lines: ['vajíčko · asi 0,1 mm'], anchor: 'middle' });
      objLabels.push({ at: [spermMid[0] - 6, -10], lines: ['spermie', `asi ${formatNumber(SPERM_LEN, 0)} µm`], anchor: 'start' });
      objLabels.push({ at: [RBC.x + 14, RBC.y + 16], lines: ['červená krvinka', '7,5 µm'], anchor: 'end', lead: [RBC.x + 3, RBC.y + 3] });
      objLabels.push({ at: [hairMid - 4, 96], lines: ['lidský vlas · asi 70 µm'], anchor: 'start' });
    } else {
      objLabels.push({ at: [0, -108], lines: ['vajíčko · asi 0,1 mm'], anchor: 'middle' });
      objLabels.push({ at: [spermMid[0], -15], lines: [`spermie · asi ${formatNumber(SPERM_LEN, 0)} µm`], anchor: 'middle' });
      objLabels.push({ at: [hairMid, -108], lines: ['lidský vlas', 'asi 70 µm'], anchor: 'middle' });
      // dva řádky, ať popisek nezasahuje do vlasu
      objLabels.push({ at: [RBC.x + 4, RBC.y + 16], lines: ['červená krvinka', '7,5 µm'], anchor: 'start', lead: [RBC.x + 1.5, RBC.y + 3.5] });
    }
  } else {
    const [rx, ry] = toScreen(RBC.x, RBC.y);
    const r = (RBC.d / 2) * k;
    const lines = ['červená krvinka 7,5 µm'];
    // popisek nesmí ležet přes měřítko vlevo dole (čára + text nad ní)
    const barRight = 14 + Math.max(bar * k, 44) + 10;
    const clearOfBar = (y: number) => rx + 72 < 0 || rx - 72 > barRight || y + 5 < H - 38;
    const fits = (y: number) => inside(rx - 70, y, 0) && inside(rx + 70, y, 0) && clearOfBar(y);
    if (fits(ry + r + 18)) objLabels.push({ at: [RBC.x, RBC.y], dy: r + 18, lines, anchor: 'middle' });
    else if (fits(ry - r - 8)) objLabels.push({ at: [RBC.x, RBC.y], dy: -r - 8, lines, anchor: 'middle' });
    else if (r > 70 && fits(ry + 4)) objLabels.push({ at: [RBC.x, RBC.y], dy: 4, lines, anchor: 'middle' });
  }
  const shownLabels = objLabels.filter(labelFits);

  const sel = selected ? PART_BY_ID[selected] : null;
  const selLabel = (() => {
    if (!sel) return null;
    const [wx, wy] = sel.anchor ?? sel.focus;
    const [ax, ay] = toScreen(wx, wy);
    if (!inside(ax, ay, 0)) return null;
    const textW = sel.label.length * 7.1 + 16;
    const d = Math.max(26, sel.radius * k * 0.75 + 16);
    let lx = ax + d;
    let ly = ay - d;
    if (lx + textW > W - 6) lx = ax - d - textW;
    if (ly < 22) ly = ay + d;
    lx = clamp(lx, 6, W - textW - 6);
    ly = clamp(ly, 22, H - 30);
    return { ax, ay, lx, ly, textW, text: sel.label };
  })();

  const owners: { owner: 'sperm' | 'egg'; title: string }[] = [
    { owner: 'sperm', title: 'Spermie' },
    { owner: 'egg', title: 'Vajíčko' },
  ];

  return (
    <Figure
      title="Vajíčko a spermie ve stejném měřítku"
      actions={
        <Button size="sm" icon="restart" onClick={reset} disabled={selected === null && view.z < 1.01}>
          Celý pohled
        </Button>
      }
      caption={
        <>
          Všechno je nakresleno ve stejném měřítku podle skutečných rozměrů: vajíčko bez obalu {nb(FACTS.eggDiameterUm.text)}, spermie{' '}
          {nb(FACTS.spermLengthUm.text)}. Rozmístění mitochondrií a zásob uvnitř vajíčka je schematické a nakreslili jsme jen zlomek z nich.
        </>
      }
    >
      <div className={s.scaleLayout}>
        <div className={s.scaleMain}>
          <div ref={wrapRef} className={s.scaleStage}>
            <svg
              width={W}
              height={H}
              viewBox={`0 0 ${W} ${H}`}
              className={s.scaleSvg}
              data-sel={selected ?? ''}
              role="img"
              aria-label="Vajíčko, spermie, červená krvinka a vlas ve stejném měřítku"
            >
              <g transform={worldTransform}>
                <World onSelect={selectRef} clipId={clipId} />
                <Tail k={k} animate={inView && !reduced} />
                {k * SPERM_LEN < 150 && (
                  <rect
                    x={SPERM_TIP.x - 4}
                    y={SPERM_TIP.y - 12}
                    width={SPERM_LEN + 6}
                    height={18}
                    fill="transparent"
                    style={{ cursor: 'pointer' }}
                    onClick={() => select('hlavicka')}
                  />
                )}
              </g>
              {shownLabels.map((l, i) => {
                const [x, y0] = toScreen(l.at[0], l.at[1]);
                const y = y0 + (l.dy ?? 0);
                const lead = l.lead ? toScreen(l.lead[0], l.lead[1]) : null;
                return (
                  <g key={i}>
                    {lead && <line x1={lead[0]} y1={lead[1]} x2={x + (l.anchor === 'end' ? 2 : -2)} y2={y - 4} className={s.leader} />}
                    {l.lines.map((line, j) => (
                      <text key={j} x={x} y={y + j * LINE_H} textAnchor={l.anchor} className={s.sceneLabel}>
                        {line}
                      </text>
                    ))}
                  </g>
                );
              })}
              {selLabel && (
                <g pointerEvents="none">
                  <line x1={selLabel.ax} y1={selLabel.ay} x2={selLabel.lx + (selLabel.lx > selLabel.ax ? 0 : selLabel.textW)} y2={selLabel.ly} className={s.selLeader} />
                  <circle cx={selLabel.ax} cy={selLabel.ay} r={3} className={s.selDot} />
                  <rect x={selLabel.lx} y={selLabel.ly - 13} width={selLabel.textW} height={22} rx={11} className={s.selPill} />
                  <text x={selLabel.lx + selLabel.textW / 2} y={selLabel.ly + 2.5} textAnchor="middle" className={s.selText}>
                    {selLabel.text}
                  </text>
                </g>
              )}
              <g transform={`translate(14 ${H - 16})`} pointerEvents="none">
                <line x1={0} y1={0} x2={bar * k} y2={0} className={s.scaleBar} />
                <line x1={0} y1={-4} x2={0} y2={4} className={s.scaleBar} />
                <line x1={bar * k} y1={-4} x2={bar * k} y2={4} className={s.scaleBar} />
                <text x={0} y={-8} className={s.scaleText}>
                  {scaleBarLabel(bar)}
                </text>
              </g>
            </svg>
          </div>
          {/* posuvník hned pod scénou, ať je při přibližování vidět i na telefonu */}
          <Slider
            id="gam-zoom"
            label="Přiblížení"
            min={0}
            max={100}
            step={0.5}
            value={zoomToSlider(target.z)}
            onChange={onZoom}
            format={(v) => {
              const z = sliderToZoom(v);
              return `${formatNumber(z, z < 10 ? 1 : 0)}×`;
            }}
            hint="Přibližuje k vybrané části (bez výběru k hlavičce spermie)."
          />
        </div>

        <div className={s.scaleInfo}>
          {owners.map((o) => (
            <div key={o.owner} className={s.chipGroup} role="group" aria-label={`Části: ${o.title}`}>
              <span className={s.chipGroupTitle} data-owner={o.owner}>
                {o.title}
              </span>
              <div className={s.chips}>
                {PARTS.filter((p) => p.owner === o.owner).map((p) => (
                  <Button key={p.id} size="sm" pressed={selected === p.id} onClick={() => select(p.id)}>
                    {p.label}
                  </Button>
                ))}
              </div>
            </div>
          ))}
          <div className={s.infoCard} aria-live="polite">
            {sel ? (
              <>
                <span className={s.infoOwner} data-owner={sel.owner}>
                  <span className={s.infoOwnerName}>{sel.owner === 'sperm' ? 'spermie' : 'vajíčko'}</span> · {nb(sel.size)}
                </span>
                <h3 className={s.infoTitle}>{sel.label}</h3>
                <p className={s.infoText}>{sel.text}</p>
              </>
            ) : (
              <>
                <span className={s.infoOwner}>
                  <span className={s.infoOwnerName}>obě buňky</span>
                </span>
                <h3 className={s.infoTitle}>Vajíčko proti spermii</h3>
                <p className={s.infoText}>
                  Vajíčko měří na průměr zhruba dvakrát víc, než je dlouhá celá spermie i s bičíkem. Do jeho průměru by se za sebou vešlo 22 hlaviček
                  spermií. Vyber část buňky a scéna se k ní přiblíží.
                </p>
              </>
            )}
          </div>
        </div>
      </div>
    </Figure>
  );
}
