import { useMemo, useState, type ReactNode } from 'react';
import { ChapterLink, Figure, Legend, Term } from '@/components';
import { FACTS } from '@/content/facts';
import { createRng } from '@/lib/random';
import s from './gamety.module.css';

type RowId = 'dna' | 'mito' | 'stores' | 'centriole' | 'signal';

interface Row {
  id: RowId;
  title: string;
  /** podíl spermie 0…1 (zbytek vajíčko) */
  sperm: number;
  spermText: string;
  eggText: string;
  text: ReactNode;
}

const ROWS: readonly Row[] = [
  {
    id: 'dna',
    title: 'Chromozomy (jaderná DNA)',
    sperm: 0.5,
    spermText: '23 (22\u00a0+\u00a0X nebo Y)',
    eggText: '23 (22\u00a0+\u00a0X)',
    text: (
      <>
        Každá gameta přinese jednu sadu. V zygotě leží zatím ve dvou oddělených <Term id="prvojadro">prvojádrech</Term>, dohromady 46. Autozomy má dítě od každého rodiče
        přesně napůl; pohlavní chromozom X dostane od matky, X nebo Y od otce.
      </>
    ),
  },
  {
    id: 'mito',
    title: 'Mitochondrie a mtDNA',
    sperm: 0,
    spermText: 'asi 50–70 mitochondrií, skoro bez mtDNA',
    eggText: FACTS.mtDnaCopiesEgg.text,
    text: (
      <>
        Mitochondrie ze spermie se do vajíčka dostanou taky, jenže mtDNA v nich skoro žádná není – spermie se jí zbaví už při svém vzniku.
        Samotné mitochondrie pak zárodek během prvních dní cíleně rozloží. Všechna mitochondriální DNA dítěte je proto od matky – víc
        v kapitole <ChapterLink to="zajimavosti" />.
      </>
    ),
  },
  {
    id: 'stores',
    title: 'Zásoby: mRNA, bílkoviny, ribozomy',
    sperm: 0.03,
    spermText: 'skoro nic',
    eggText: 'všechno na první dny',
    text: (
      <>
        Zárodek se pak dělí, ale neroste: první dny žije ze zásob vajíčka. Vlastní geny embrya se naplno zapnou až kolem stadia 4–8 buněk,
        zhruba druhý až třetí den po oplození.
      </>
    ),
  },
  {
    id: 'centriole',
    title: 'Centriola',
    sperm: 1,
    spermText: 'centriola z krčku',
    eggText: 'žádná',
    text: (
      <>
        Vajíčko vlastní centrioly nemá, ztratilo je už během svého vývoje. Centriola ze spermie vytvoří hvězdici mikrotubulů, která přitáhne
        prvojádra k sobě, a pak řídí první dělicí vřeténko.
      </>
    ),
  },
  {
    id: 'signal',
    title: 'Startovací signál',
    sperm: 1,
    spermText: 'bílkovina PLCζ',
    eggText: 'odpoví vlnami vápníku',
    text: (
      <>
        Spermie přinese bílkovinu PLCζ (fosfolipázu C zeta). Ta ve vajíčku spustí opakované vlny vápníku, které vajíčko „probudí“: dokončí druhé
        dělení meiózy, uzavře se dalším spermiím a začne vývoj.
      </>
    ),
  },
];

const CX = 180;
const CY = 168;
const PLASM_R = 128;
const ZONA_IN = 139;
const ZONA_OUT = 153;

function useZygoteDots() {
  return useMemo(() => {
    const rng = createRng(46);
    const tailPts = [
      [206, 246],
      [224, 252],
      [242, 251],
      [258, 246],
      [272, 234],
      [284, 222],
    ];
    const avoid = (x: number, y: number) =>
      Math.hypot(x - 146, y - 150) < 46 ||
      Math.hypot(x - 222, y - 186) < 46 ||
      Math.hypot(x - 190, y - 236) < 20 ||
      tailPts.some(([px, py]) => Math.hypot(x - px, y - py) < 10);
    const mito: { x: number; y: number; rot: number }[] = [];
    const stores: { x: number; y: number; kind: 'dot' | 'rna'; rot: number }[] = [];
    let guard = 0;
    while (mito.length < 64 && guard++ < 4000) {
      const a = rng.next() * Math.PI * 2;
      const r = Math.sqrt(rng.next()) * (PLASM_R - 10);
      const x = CX + Math.cos(a) * r;
      const y = CY + Math.sin(a) * r;
      if (avoid(x, y) || mito.some((m) => Math.hypot(m.x - x, m.y - y) < 15)) continue;
      mito.push({ x, y, rot: rng.int(0, 179) });
    }
    guard = 0;
    while (stores.length < 70 && guard++ < 4000) {
      const a = rng.next() * Math.PI * 2;
      const r = Math.sqrt(rng.next()) * (PLASM_R - 8);
      const x = CX + Math.cos(a) * r;
      const y = CY + Math.sin(a) * r;
      if (avoid(x, y) || mito.some((m) => Math.hypot(m.x - x, m.y - y) < 8) || stores.some((m) => Math.hypot(m.x - x, m.y - y) < 10)) continue;
      stores.push({ x, y, kind: rng.chance(0.45) ? 'rna' : 'dot', rot: rng.int(0, 179) });
    }
    return { mito, stores };
  }, []);
}

/** Zjednodušená zygota: dvě prvojádra, centriola s hvězdicí, mitochondrie obou původů, zásoby, pólová tělíska. */
function Zygote({ focus }: { focus: RowId }) {
  const { mito, stores } = useZygoteDots();
  // zbytek spermie: celá spermie i s bičíkem se dostane dovnitř; mitochondrie střední části jsou označené k rozložení
  const spermMito = [
    { x: 206, y: 246 },
    { x: 215, y: 250 },
    { x: 224, y: 252.5 },
    { x: 233, y: 253 },
    { x: 242, y: 251.5 },
  ];
  const chromatin = (cx: number, cy: number, seed: number) => {
    const rng = createRng(seed);
    return Array.from({ length: 9 }, (_, i) => {
      const a = rng.next() * Math.PI * 2;
      const r = 6 + rng.next() * 20;
      const x = cx + Math.cos(a) * r;
      const y = cy + Math.sin(a) * r;
      const dx = 6 + rng.next() * 6;
      return `M ${x - dx} ${y} q ${dx / 2} ${-6 - (i % 3)} ${dx} 0 t ${dx} 0`;
    });
  };
  return (
    <svg viewBox="0 -12 360 352" width="100%" className={s.ledgerSvg} data-focus={focus} role="img" aria-label="Zygota: prvojádro z vajíčka a prvojádro ze spermie, centriola, mitochondrie a zásoby">
      {/* obal a cytoplazma */}
      <circle cx={CX} cy={CY} r={ZONA_OUT} className={s.lgZona} />
      <circle cx={CX} cy={CY} r={ZONA_IN} className={s.lgPvs} />
      <circle cx={CX} cy={CY} r={PLASM_R} className={s.lgPlasm} />
      {/* pólová tělíska (od vajíčka) */}
      <g className={`${s.lg} ${s.lgDna}`}>
        <circle cx={CX + 133.5 * Math.cos(-1.18)} cy={CY + 133.5 * Math.sin(-1.18)} r={6.4} className={s.lgPb} />
        <circle cx={CX + 133.5 * Math.cos(-0.98)} cy={CY + 133.5 * Math.sin(-0.98)} r={5.6} className={s.lgPb} />
      </g>
      {/* zásoby */}
      <g className={`${s.lg} ${s.lgStores}`}>
        {stores.map((d, i) =>
          d.kind === 'dot' ? (
            <circle key={i} cx={d.x} cy={d.y} r={2.1} className={s.lgStore} />
          ) : (
            <path key={i} d={`M ${d.x - 6} ${d.y} q 3 -4 6 0 t 6 0`} transform={`rotate(${d.rot} ${d.x} ${d.y})`} className={s.lgRna} />
          ),
        )}
      </g>
      {/* mitochondrie z vajíčka */}
      <g className={`${s.lg} ${s.lgMito}`}>
        {mito.map((m, i) => (
          <ellipse key={i} cx={m.x} cy={m.y} rx={5.2} ry={2.6} transform={`rotate(${m.rot} ${m.x} ${m.y})`} className={s.lgEggMito} />
        ))}
      </g>
      {/* zbytek bičíku a mitochondrie spermie */}
      <path d="M 198 242 C 214 252, 238 256, 254 249 S 276 233, 284 222" className={`${s.lg} ${s.lgTail}`} />
      <g className={`${s.lg} ${s.lgMito}`}>
        {spermMito.map((m, i) => (
          <g key={i}>
            <ellipse cx={m.x} cy={m.y} rx={4.6} ry={2.6} transform={`rotate(${12 - i * 6} ${m.x} ${m.y})`} className={s.lgSpermMito} />
            <path d={`M ${m.x - 2.5} ${m.y - 8.5} l 5 5 m 0 -5 l -5 5`} className={s.lgTag} />
          </g>
        ))}
      </g>
      {/* vápníkové vlny */}
      <g className={`${s.lg} ${s.lgSignal}`}>
        {[0, 1, 2].map((i) => (
          <circle key={i} cx={250} cy={214} r={30} className={s.caWave} style={{ animationDelay: `${i * 0.9}s` }} />
        ))}
        {[
          [246, 206],
          [256, 220],
          [240, 220],
          [252, 228],
        ].map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r={2.4} className={s.plcDot} />
        ))}
      </g>
      {/* prvojádra */}
      <g className={`${s.lg} ${s.lgDna}`}>
        <circle cx={146} cy={150} r={40} className={s.pnEgg} />
        {chromatin(146, 150, 7).map((d, i) => (
          <path key={i} d={d} className={s.pnEggChrom} />
        ))}
        <circle cx={222} cy={186} r={40} className={s.pnSperm} />
        {chromatin(222, 186, 9).map((d, i) => (
          <path key={i} d={d} className={s.pnSpermChrom} />
        ))}
      </g>
      {/* centriola a hvězdice mikrotubulů */}
      <g className={`${s.lg} ${s.lgCentriole}`}>
        <g className={s.aster}>
          {Array.from({ length: 18 }, (_, i) => {
            const a = (i / 18) * Math.PI * 2;
            const r1 = 7;
            const r2 = 26 + (i % 3) * 9;
            return <line key={i} x1={190 + Math.cos(a) * r1} y1={236 + Math.sin(a) * r1} x2={190 + Math.cos(a) * r2} y2={236 + Math.sin(a) * r2} className={s.asterRay} />;
          })}
        </g>
        <rect x={185} y={231} width={4} height={10} rx={1.5} className={s.centrioleRod} />
        <rect x={190} y={234} width={10} height={4} rx={1.5} className={s.centrioleRod} />
      </g>
      {/* popisky */}
      <g className={s.lgLabels}>
        <text x={146} y={150 - 48} textAnchor="middle" className={s.lgLabel}>
          z vajíčka
        </text>
        <text x={266} y={150} textAnchor="start" className={s.lgLabel}>
          ze spermie
        </text>
        <text x={CX + 30} y={CY - ZONA_OUT - 6} textAnchor="end" className={s.lgSmall}>
          pólová tělíska
        </text>
        <line x1={CX + 34} y1={CY - ZONA_OUT - 10} x2={CX + 133.5 * Math.cos(-1.18) - 4} y2={CY + 133.5 * Math.sin(-1.18) - 5} className={s.lgLead} />
      </g>
    </svg>
  );
}

export function ZygoteLedger() {
  const [focus, setFocus] = useState<RowId>('dna');
  // popis se otevře jen pod klepnutým řádkem a ostatní zůstanou, jak jsou: nad prstem se nic nesbalí,
  // takže řádek neuskočí ani ve zvětšeném okně, kde u horního okraje už není kam posouvat
  const [open, setOpen] = useState<ReadonlySet<RowId>>(() => new Set<RowId>(['dna']));
  const tap = (id: RowId) => {
    const next = new Set(open);
    // klepnutí na vybraný řádek popis zavře nebo znovu otevře, jiný řádek se vybere a otevře
    if (id === focus && next.has(id)) next.delete(id);
    else next.add(id);
    setFocus(id);
    setOpen(next);
  };
  return (
    <Figure
      title="Co dítě dostane od spermie a co od vajíčka"
      legend={
        <Legend
          items={[
            { label: 'ze spermie (od otce)', color: 'var(--origin-dad)' },
            { label: 'z vajíčka (od matky)', color: 'var(--origin-mom)' },
          ]}
        />
      }
      caption="Zygota několik hodin po oplození, schematicky a bez měřítka."
    >
      <div className={s.ledger}>
        <div className={s.ledgerArt}>
          <Zygote focus={focus} />
        </div>
        <div className={s.ledgerRows} role="list">
          {ROWS.map((r) => {
            const on = r.id === focus;
            const expanded = open.has(r.id);
            return (
              <div key={r.id} role="listitem" className={s.ledgerItem}>
                <button type="button" className={s.ledgerRow} aria-pressed={on} aria-expanded={expanded} onClick={() => tap(r.id)}>
                  <span className={s.ledgerTitle}>{r.title}</span>
                  <span className={s.ledgerBar} aria-hidden="true">
                    <span className={s.ledgerSperm} style={{ width: `${r.sperm * 100}%` }} />
                    <span className={s.ledgerEgg} style={{ width: `${(1 - r.sperm) * 100}%` }} />
                  </span>
                  <span className={s.ledgerSides}>
                    <span>
                      <span className={s.ledgerKey}>spermie:</span> {r.spermText}
                    </span>
                    <span>
                      <span className={s.ledgerKey}>vajíčko:</span> {r.eggText}
                    </span>
                  </span>
                </button>
                {expanded && <p className={s.ledgerText}>{r.text}</p>}
              </div>
            );
          })}
        </div>
      </div>
    </Figure>
  );
}
