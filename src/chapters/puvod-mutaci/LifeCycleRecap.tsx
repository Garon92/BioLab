import { useState } from 'react';
import { motion } from 'framer-motion';
import { Figure } from '@/components';
import { FACTS } from '@/content/facts';
import { useReducedMotionPref } from '@/lib/hooks';
import { LightningGlyph } from './glyphs';
import { nb } from './text';
import s from './recap.module.css';

type Spot = 1 | 2 | 3 | 4;

const SPOTS: readonly { id: Spot; title: string; text: string }[] = [
  {
    id: 1,
    title: 'Kopírování při každém dělení',
    text: nb(
      `Před každým dělením buňka zkopíruje ${FACTS.genomeDiploidBp.text}. Skoro všechny chyby opraví, pár jich ale proklouzne. Buňky, ze kterých vznikají spermie, se dělí celý život – i proto nese spermie staršího otce víc nových mutací.`,
    ),
  },
  {
    id: 2,
    title: 'Poškození DNA',
    text: nb(
      'UV záření, kouř i vlastní chemie buňky DNA poškozují každý den. Co se neopraví nebo se opraví špatně, zůstane jako mutace. Takové mutace přibývají s časem i v buňkách, které se nedělí – třeba ve vajíčku, které čeká desítky let.',
    ),
  },
  {
    id: 3,
    title: 'Chyba v počtu chromozomů',
    text: nb(
      'Při meióze se chromozomy nemusí správně rozejít. Gameta pak má 24 nebo 22 chromozomů a zárodek trisomii nebo monosomii. Ve vajíčkách se to s věkem matky stává častěji.',
    ),
  },
  {
    id: 4,
    title: 'Tělo, nebo zárodečná linie',
    text: nb(
      `Mutace v buňkách těla zůstanou v tobě: můžou vytvořit mozaiku nebo přispět k nádoru. Dítě dostane jen to, co je ve spermii nebo ve vajíčku – včetně ${FACTS.deNovoPerChild.text}.`,
    ),
  },
];

// ── geometrie (viewBox 360 × 540) ──
const VW = 360;
const VH = 540;
const SOMA_X = 117;
const GERM_X = 290;
const L1 = [72, 162];
const L2 = [50, 94, 140, 184];
const L3 = [38, 61, 83, 105, 128, 150, 172, 195];
const Y = { zyg: 36, root: 126, l1: 172, l2: 219, l3: 266, end: 312, box0: 80, box1: 360, gam: 420, child: 498 };

/** kde se v obrázku ukáže která značka (může jich být víc) */
const BADGES: readonly { spot: Spot; x: number; y: number }[] = [
  { spot: 1, x: 186, y: 148 },
  { spot: 1, x: 318, y: 194 },
  { spot: 2, x: 204, y: 244 },
  { spot: 2, x: 318, y: 290 },
  { spot: 3, x: 322, y: 390 },
  { spot: 4, x: 228, y: 336 },
  { spot: 4, x: 326, y: 498 },
];

/** šestiúhelník = molekula (vlastní chemie buňky) */
const HEXAGON = Array.from({ length: 6 }, (_, k) => {
  const a = (k * Math.PI) / 3 + Math.PI / 6;
  return `${(Math.cos(a) * 7).toFixed(2)},${(Math.sin(a) * 7).toFixed(2)}`;
}).join(' ');

const curve = (x0: number, y0: number, x1: number, y1: number) => {
  const ym = (y0 + y1) / 2;
  return `M${x0} ${y0}C${x0} ${ym} ${x1} ${ym} ${x1} ${y1}`;
};

const SOMA_EDGES: string[] = [
  ...L1.map((x) => curve(SOMA_X, Y.root, x, Y.l1)),
  ...L2.map((x, i) => curve(L1[Math.floor(i / 2)], Y.l1, x, Y.l2)),
  ...L3.map((x, i) => curve(L2[Math.floor(i / 2)], Y.l2, x, Y.l3)),
  ...L3.flatMap((x) => [curve(x, Y.l3, x - 5, Y.end), curve(x, Y.l3, x + 5, Y.end)]),
];
const SOMA_NODES: [number, number][] = [[SOMA_X, Y.root], ...L1.map((x): [number, number] => [x, Y.l1]), ...L2.map((x): [number, number] => [x, Y.l2]), ...L3.map((x): [number, number] => [x, Y.l3])];
const GERM_NODES: [number, number][] = [Y.root, Y.l1, Y.l2, Y.l3].map((y): [number, number] => [GERM_X, y]);

export function LifeCycleRecap() {
  const reduced = useReducedMotionPref();
  const [active, setActive] = useState<Spot>(1);
  const on = (spot: Spot) => active === spot;

  return (
    <Figure title="Kde všude vznikají mutace">
      <div className={s.recap} data-active={active}>
        {/* na úzké obrazovce je obrázek nad kartami a drží se u horního okraje, ať je po kliknutí na kartu vidět, co se zvýraznilo */}
        <div className={s.stage}>
          <svg viewBox={`0 0 ${VW} ${VH}`} className={s.svg} role="img" aria-label={`Koloběh od zygoty přes tělo a zárodečnou linii ke spermii či vajíčku a dalšímu dítěti. Zvýrazněno: ${SPOTS[active - 1].title}.`}>
            {/* zygota */}
            <circle cx={180} cy={Y.zyg} r={15} className={s.cell} />
            <circle cx={180} cy={Y.zyg} r={5} className={s.nucleus} />
            <text x={204} y={Y.zyg + 4} className={s.label}>
              zygota
            </text>
            <path d={curve(180, Y.zyg + 15, SOMA_X, Y.box0 + 22)} className={s.edgeSoma} />
            <path d={curve(180, Y.zyg + 15, GERM_X, Y.box0 + 22)} className={s.edgeGerm} data-hl={on(4) || undefined} />

            {/* tělo */}
            <rect x={12} y={Y.box0} width={336} height={Y.box1 - Y.box0} rx={14} className={s.body} />
            <rect x={232} y={Y.box0 + 6} width={110} height={Y.box1 - Y.box0 - 12} rx={10} className={s.germArea} data-hl={on(4) || undefined} />
            <line x1={227} x2={227} y1={Y.box0 + 8} y2={Y.box1 - 8} className={s.divider} />
            <text x={24} y={Y.box0 + 22} className={s.boxLabel}>
              buňky těla
            </text>
            <text x={GERM_X} y={Y.box0 + 21} textAnchor="middle" className={s.boxLabelGerm}>
              zárodečná
            </text>
            <text x={GERM_X} y={Y.box0 + 33} textAnchor="middle" className={s.boxLabelGerm}>
              linie
            </text>
            <path d={`M${SOMA_X} ${Y.box0 + 22}V${Y.root}`} className={s.edgeSoma} />
            <path d={`M${GERM_X} ${Y.box0 + 38}V${Y.root}`} className={s.edgeGerm} data-hl={on(4) || undefined} />

            {/* rodokmen buněk těla */}
            <g className={s.somaTree} data-dim={on(4) || undefined}>
              {SOMA_EDGES.map((d, i) => (
                <path key={i} d={d} className={s.edgeSoma} />
              ))}
              {SOMA_NODES.map(([x, y], i) => (
                <circle key={i} cx={x} cy={y} r={i === 0 ? 5 : 4} className={s.node} data-hl={on(1) || undefined} />
              ))}
              <line x1={30} x2={204} y1={Y.end + 4} y2={Y.end + 4} className={s.endBar} />
              <text x={SOMA_X} y={Y.end + 24} textAnchor="middle" className={s.endText} data-hl={on(4) || undefined}>
                zůstane v tobě
              </text>
            </g>

            {/* zárodečná linie */}
            <path d={`M${GERM_X} ${Y.root}V${Y.box1 + 4}`} className={s.edgeGerm} data-hl={on(4) || undefined} />
            {GERM_NODES.map(([x, y], i) => (
              <g key={i}>
                <path d={curve(x, y, x - 22, y + 30)} className={s.edgeGermSide} />
                <circle cx={x} cy={y} r={4.5} className={s.nodeGerm} data-hl={on(1) || undefined} />
              </g>
            ))}

            {/* poškození: v kůži třeba UV ze slunce, všude (i v zárodečné linii) vlastní chemie buňky */}
            <g className={s.damage} data-hl={on(2) || undefined} aria-hidden="true">
              <g transform="translate(211 207)">
                <circle r={5} />
                {Array.from({ length: 8 }, (_, k) => {
                  const a = (k * Math.PI) / 4;
                  return <line key={k} x1={Math.cos(a) * 7.5} y1={Math.sin(a) * 7.5} x2={Math.cos(a) * 10.5} y2={Math.sin(a) * 10.5} />;
                })}
              </g>
              <g transform="translate(328 252)">
                <polygon points={HEXAGON} />
                <circle r={2.2} />
              </g>
            </g>

            {/* meióza a gamety */}
            <path d={`M${GERM_X} ${Y.box1 + 4}V${Y.gam - 16}`} className={s.edgeMeiosis} data-hl={on(3) || on(4) || undefined} />
            <text x={GERM_X - 14} y={392} textAnchor="end" className={s.label}>
              meióza
            </text>
            <g transform={`translate(${GERM_X - 16} ${Y.gam})`} className={s.sperm}>
              <path d="M -7 0 C -16 5, -24 -5, -36 0" className={s.tail} />
              <ellipse cx={0} cy={0} rx={7.5} ry={5} />
            </g>
            <circle cx={GERM_X + 22} cy={Y.gam} r={12} className={s.egg} />
            <circle cx={GERM_X + 22} cy={Y.gam} r={3.6} className={s.nucleus} />
            <text x={GERM_X} y={Y.gam + 30} textAnchor="middle" className={s.small}>
              spermie nebo vajíčko
            </text>

            {/* oplození a dítě */}
            <path d={`M${GERM_X} ${Y.gam + 38}V${Y.child - 14}`} className={s.edgeGerm} data-hl={on(4) || undefined} />
            <path d={`M${GERM_X - 70} ${Y.gam + 58}C${GERM_X - 40} ${Y.gam + 58} ${GERM_X - 20} ${Y.gam + 58} ${GERM_X - 4} ${Y.child - 22}`} className={s.edgeOther} />
            <text x={GERM_X - 74} y={Y.gam + 62} textAnchor="end" className={s.small}>
              gameta druhého rodiče
            </text>
            <circle cx={GERM_X} cy={Y.child} r={14} className={s.cell} />
            <circle cx={GERM_X} cy={Y.child} r={5} className={s.nucleus} />
            <text x={GERM_X - 22} y={Y.child + 4} textAnchor="end" className={s.label}>
              dítě
            </text>

            {/* značky míst, kde vznikají mutace */}
            {/* značky jsou jen zkratka pro myš a dotyk – klávesnicí se vybírá v kartách vedle */}
            {BADGES.map((b, i) => (
              <g key={i} className={s.badge} onClick={() => setActive(b.spot)}>
                <g transform={`translate(${b.x} ${b.y})`}>
                  <circle r={15} className={s.badgeHit} />
                  <motion.g
                    initial={false}
                    animate={on(b.spot) && !reduced ? { scale: [1, 1.18, 1] } : { scale: 1 }}
                    transition={on(b.spot) && !reduced ? { duration: 1.6, repeat: Infinity, ease: 'easeInOut' } : { duration: 0.2 }}
                  >
                    <g className={s.badgeGlyph} data-on={on(b.spot) || undefined}>
                      <LightningGlyph r={9} />
                    </g>
                    <circle cx={9} cy={-9} r={7.5} className={s.badgeNum} data-on={on(b.spot) || undefined} />
                    <text x={9} y={-5.6} textAnchor="middle" className={s.badgeNumText} data-on={on(b.spot) || undefined}>
                      {b.spot}
                    </text>
                  </motion.g>
                </g>
              </g>
            ))}
          </svg>
        </div>

        <ol className={s.cards}>
          {SPOTS.map((p) => (
            <li key={p.id}>
              <button type="button" className={s.card} aria-pressed={on(p.id)} onClick={() => setActive(p.id)}>
                <span className={s.cardNum}>{p.id}</span>
                <span className={s.cardBody}>
                  <span className={s.cardTitle}>{p.title}</span>
                  <span className={s.cardText}>{p.text}</span>
                </span>
              </button>
            </li>
          ))}
        </ol>
      </div>
    </Figure>
  );
}
