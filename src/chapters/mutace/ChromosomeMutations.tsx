import { AnimatePresence, motion } from 'framer-motion';
import { useState } from 'react';
import { Button, Figure, Segmented } from '@/components';
import { useElementSize, useReducedMotionPref } from '@/lib/hooks';
import s from './mutace.module.css';

type TypeId = 'del' | 'dup' | 'inv' | 'trans' | 'rob';

interface Seg {
  id: string;
  label: string;
  /** chromozom, ze kterého úsek pochází (0 nebo 1) – určuje výplň */
  from: 0 | 1;
  /** krátké raménko akrocentrického chromozomu – kreslí se úzce */
  tiny?: boolean;
  /** gen, který na úseku leží (popisek nad ním) */
  gene?: string;
}

interface Row {
  name: string;
  segs: string[];
  /** centromera leží za úsekem s tímto indexem */
  cenAfter: number;
}

interface TypeDef {
  label: string;
  /** popisek tlačítka */
  action: string;
  segs: Record<string, Seg>;
  before: Row[];
  after: Row[];
  /** úseky, kterých se změna týká (zvýraznění) */
  hot: string[];
  /** nové kopie: id → id originálu (kvůli animaci „odkud“) */
  copies?: Record<string, string>;
  /** obloukem nahoru (+) nebo dolů (−) při přesunu */
  arcs?: Record<string, number>;
  what: string;
  effect: string;
  example: { title: string; text: string };
}

const A_TO_G = ['A', 'B', 'C', 'D', 'E', 'F', 'G'];
const baseSegs = (from: 0 | 1, labels: string[]): Record<string, Seg> => Object.fromEntries(labels.map((l) => [l, { id: l, label: l, from }]));

const TYPES: Record<TypeId, TypeDef> = {
  del: {
    label: 'Delece',
    action: 'Proveď deleci',
    segs: baseSegs(0, A_TO_G),
    before: [{ name: 'chromozom', segs: A_TO_G, cenAfter: 1 }],
    after: [{ name: 'chromozom', segs: ['A', 'B', 'C', 'F', 'G'], cenAfter: 1 }],
    hot: ['D', 'E'],
    what: 'Kus chromozomu se ztratí – i se všemi geny, které na něm ležely.',
    effect: 'Geny z chybějícího úseku má buňka jen jednou (z druhého chromozomu páru). U mnoha genů jedna kopie nestačí.',
    example: {
      title: 'Delece 22q11.2 – DiGeorgeův syndrom',
      text: 'Na jednom chromozomu 22 chybí asi 3 miliony párů bází s desítkami genů. Projeví se vrozenou srdeční vadou, oslabenou imunitou nebo rozštěpem patra. Má ji zhruba 1 ze 4 000 dětí a většinou vzniká nově – rodiče ji nemají.',
    },
  },
  dup: {
    label: 'Duplikace',
    action: 'Proveď duplikaci',
    segs: { ...baseSegs(0, A_TO_G), D2: { id: 'D2', label: 'D', from: 0 }, E2: { id: 'E2', label: 'E', from: 0 } },
    before: [{ name: 'chromozom', segs: A_TO_G, cenAfter: 1 }],
    after: [{ name: 'chromozom', segs: ['A', 'B', 'C', 'D', 'E', 'D2', 'E2', 'F', 'G'], cenAfter: 1 }],
    hot: ['D', 'E', 'D2', 'E2'],
    copies: { D2: 'D', E2: 'E' },
    what: 'Kus chromozomu se zkopíruje a je tam dvakrát za sebou.',
    effect: 'Geny ze zdvojeného úseku má buňka třikrát místo dvakrát, a vyrábí tak víc jejich bílkovin. I nadbytek může škodit.',
    example: {
      title: 'Duplikace 17p12 – Charcotova-Marieho-Toothova choroba 1A',
      text: 'Zdvojený úsek s genem PMP22 vede k nadbytku bílkoviny, která tvoří obaly nervů, a nervy pomalu chřadnou. Je to nejčastější forma dědičného poškození periferních nervů. Zdvojení jsou ale i surovinou evoluce: geny pro α- a β-globin vznikly zdvojením jednoho prastarého genu.',
    },
  },
  inv: {
    label: 'Inverze',
    action: 'Proveď inverzi',
    segs: baseSegs(0, A_TO_G),
    before: [{ name: 'chromozom', segs: A_TO_G, cenAfter: 1 }],
    after: [{ name: 'chromozom', segs: ['A', 'B', 'C', 'F', 'E', 'D', 'G'], cenAfter: 1 }],
    hot: ['D', 'E', 'F'],
    arcs: { D: -1, E: -0.35, F: 1 },
    what: 'Úsek se vylomí, otočí a vrátí zpátky obráceně.',
    effect: 'Nic nechybí ani nepřebývá, takže nositel bývá zdravý – pokud zlom nepřetne důležitý gen. Potíže může mít až při tvorbě spermií a vajíček.',
    example: {
      title: 'Inverze v genu F8 – hemofilie A',
      text: 'Jeden konec inverze leží uvnitř genu pro srážecí faktor VIII na chromozomu X (v jeho 22. intronu), druhý až za genem. Otočení gen roztrhne na dvě části, které se už nepřečtou jako celek. Stojí za skoro polovinou případů těžké hemofilie A.',
    },
  },
  trans: {
    label: 'Translokace',
    action: 'Vyměň úseky',
    // chromozom 22 je akrocentrický (maličké raménko p); BCR leží blízko centromery (22q11), ABL1 u konce 9q (9q34)
    segs: {
      ...baseSegs(0, A_TO_G),
      F: { id: 'F', label: 'F', from: 0, gene: 'ABL1' },
      p22: { id: 'p22', label: 'p', from: 1, tiny: true },
      ...baseSegs(1, ['M', 'N', 'O', 'P']),
      M: { id: 'M', label: 'M', from: 1, gene: 'BCR' },
    },
    before: [
      { name: 'chromozom 9', segs: A_TO_G, cenAfter: 1 },
      { name: 'chromozom 22', segs: ['p22', 'M', 'N', 'O', 'P'], cenAfter: 0 },
    ],
    after: [
      { name: 'chromozom 9', segs: ['A', 'B', 'C', 'D', 'E', 'N', 'O', 'P'], cenAfter: 1 },
      { name: 'Filadelfský chromozom (22)', segs: ['p22', 'M', 'F', 'G'], cenAfter: 0 },
    ],
    hot: ['F', 'G', 'N', 'O', 'P'],
    what: 'Dva různé chromozomy si vymění kusy.',
    effect: 'Když se nic neztratí, nositel bývá zdravý. Zlom ale může spojit dva geny do jednoho nového – fúzního.',
    example: {
      title: 'Filadelfský chromozom t(9;22) – chronická myeloidní leukemie',
      text: 'Konec chromozomu 9 s větší částí genu ABL1 se přesune na chromozom 22 a připojí se k začátku genu BCR. Vznikne fúzní gen BCR-ABL1 a jeho bílkovina neustále pohání dělení buněk. Chromozom 22 přitom víc ztratí, než dostane, proto je filadelfský chromozom nápadně malý. Mutace vzniká somaticky v krvetvorné buňce kostní dřeně, nedědí se. Lék imatinib tuhle bílkovinu cíleně vypíná.',
    },
  },
  rob: {
    label: 'Robertsonská',
    action: 'Spoj chromozomy',
    segs: {
      p14: { id: 'p14', label: 'p', from: 0, tiny: true },
      ...baseSegs(0, ['K', 'L', 'M', 'N', 'O']),
      p21: { id: 'p21', label: 'p', from: 1, tiny: true },
      ...baseSegs(1, ['R', 'S', 'T']),
    },
    before: [
      { name: 'chromozom 14', segs: ['p14', 'K', 'L', 'M', 'N', 'O'], cenAfter: 0 },
      { name: 'chromozom 21', segs: ['p21', 'R', 'S', 'T'], cenAfter: 0 },
    ],
    after: [
      { name: 'srostlý chromozom 14;21', segs: ['T', 'S', 'R', 'K', 'L', 'M', 'N', 'O'], cenAfter: 2 },
      { name: '', segs: [], cenAfter: -1 },
    ],
    hot: ['R', 'S', 'T'],
    what: 'Dva chromozomy s maličkým krátkým raménkem srostou v centromeře. Krátká raménka se ztratí – jejich geny ale buňka má i na jiných chromozomech.',
    effect: 'Nositel má jen 45 chromozomů a bývá zdravý. Jeho spermie nebo vajíčka ale můžou nést materiál chromozomu 21 navíc.',
    example: {
      title: 'Translokace 14;21 – dědičná forma Downova syndromu',
      text: 'Dítě nositele může zdědit srostlý chromozom 14;21 a k tomu dva běžné chromozomy 21 – má pak materiál chromozomu 21 třikrát. Translokací vznikají asi 3–4 % případů Downova syndromu, jen u části z nich je přenašečem rodič. Robertsonskou translokaci nese zhruba 1 z 1 000 lidí.',
    },
  },
};

export function ChromosomeMutations() {
  const reduce = useReducedMotionPref();
  const [wrapRef, size] = useElementSize<HTMLDivElement>();
  const narrow = size.width > 0 && size.width < 600;
  const [type, setType] = useState<TypeId>('del');
  const [done, setDone] = useState(false);
  const T = TYPES[type];

  const SEG_W = narrow ? 34 : 60;
  const TINY_W = narrow ? 14 : 22;
  const SEG_H = narrow ? 34 : 38;
  const CEN = narrow ? 10 : 14;
  const W = narrow ? 360 : 720;
  const rows = done ? T.after : T.before;
  const twoRows = T.before.length > 1;
  const ROW_Y = twoRows ? [66, 172] : [narrow ? 70 : 86];
  const H = twoRows ? 240 : narrow ? 130 : 160;

  /** polohy úseků: id → {x, y} (levý okraj, střed řady) */
  const layout = (rs: Row[]) => {
    const pos: Record<string, { x: number; y: number; w: number }> = {};
    const cens: { x: number; y: number }[] = [];
    rs.forEach((r, ri) => {
      const widths = r.segs.map((id) => (T.segs[id].tiny ? TINY_W : SEG_W));
      const total = widths.reduce((a, b) => a + b + 3, 0) + (r.segs.length ? CEN : 0);
      let x = Math.max(8, (W - total) / 2);
      r.segs.forEach((id, i) => {
        pos[id] = { x, y: ROW_Y[ri] ?? ROW_Y[0], w: widths[i] };
        x += widths[i] + 3;
        if (i === r.cenAfter) {
          cens.push({ x: x + CEN / 2 - 1.5, y: ROW_Y[ri] ?? ROW_Y[0] });
          x += CEN;
        }
      });
    });
    return { pos, cens };
  };
  const { pos, cens } = layout(rows);
  const beforePos = layout(T.before).pos;

  const tr = (id: string) => {
    if (reduce) return { duration: 0 };
    const arc = T.arcs?.[id];
    return { duration: arc !== undefined ? 1.1 : 0.9, ease: [0.4, 0, 0.2, 1] as const, delay: done ? 0.35 : 0 };
  };

  const hasGenes = Object.values(T.segs).some((sg) => sg.gene);
  const rowNames = rows.map((r, i) => ({ name: r.name, y: (ROW_Y[i] ?? ROW_Y[0]) - SEG_H / 2 - (hasGenes ? 28 : 14) }));

  const choose = (t: TypeId) => {
    setType(t);
    setDone(false);
  };

  return (
    <Figure
      title="Velké mutace: změny ve stavbě chromozomů"
      actions={
        <Segmented<TypeId>
          label="Typ změny"
          hideLabel
          value={type}
          onChange={choose}
          options={(Object.keys(TYPES) as TypeId[]).map((k) => ({ value: k, label: TYPES[k].label }))}
        />
      }
      caption="Písmena označují úseky chromozomu, ne jednotlivé geny – jeden úsek může nést stovky genů. Kreslíme jen jeden chromozom z páru."
    >
      <div className={s.chromLayout}>
        <div ref={wrapRef} className={s.chromScene}>
          <svg viewBox={`0 0 ${W} ${H}`} width="100%" className={s.clipSvg} role="img" aria-label={`${T.label}: ${T.what}`}>
            <AnimatePresence initial={false}>
              {rowNames.map((r, i) =>
                r.name ? (
                  <motion.text
                    key={`${type}-${done}-${i}`}
                    x={W / 2}
                    y={r.y}
                    textAnchor="middle"
                    className={s.svgLabel}
                    initial={reduce ? false : { opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0, transition: { duration: reduce ? 0 : 0.12 } }}
                    transition={{ duration: reduce ? 0 : 0.3, delay: reduce ? 0 : done ? 0.9 : 0.1 }}
                  >
                    {r.name}
                  </motion.text>
                ) : null,
              )}
            </AnimatePresence>
            {rows.map((r, ri) => {
              if (!r.segs.length) return null;
              const first = pos[r.segs[0]];
              const last = pos[r.segs[r.segs.length - 1]];
              const y = ROW_Y[ri] ?? ROW_Y[0];
              return (
                <motion.rect
                  key={`body-${type}-${ri}`}
                  initial={false}
                  animate={{ x: first.x - 5, width: last.x + last.w - first.x + 10 }}
                  transition={reduce ? { duration: 0 } : { duration: 0.9, delay: done ? 0.35 : 0 }}
                  y={y - SEG_H / 2 - 5}
                  height={SEG_H + 10}
                  rx={(SEG_H + 10) / 2}
                  className={s.chromBody}
                />
              );
            })}
            {cens.map((c, i) => (
              <motion.g key={`cen-${i}`} initial={false} animate={{ x: c.x, y: c.y }} transition={reduce ? { duration: 0 } : { duration: 0.9, delay: done ? 0.35 : 0 }}>
                <path d={`M -7 ${-SEG_H / 2} L 0 -4 L 7 ${-SEG_H / 2} Z M -7 ${SEG_H / 2} L 0 4 L 7 ${SEG_H / 2} Z`} className={s.centromere} />
                <rect x={-1.5} y={-SEG_H / 2} width={3} height={SEG_H} rx={1.5} className={s.centromere} />
              </motion.g>
            ))}
            <AnimatePresence initial={false} custom={type}>
              {Object.keys(pos).map((id) => {
                const seg = T.segs[id];
                const p = pos[id];
                const src = T.copies?.[id];
                const start = src && done ? beforePos[src] : beforePos[id];
                const arc = T.arcs?.[id];
                const isHot = T.hot.includes(id);
                const animate =
                  arc !== undefined && done && !reduce
                    ? { x: [start.x, (start.x + p.x) / 2, p.x], y: [p.y, p.y + arc * 44, p.y], opacity: 1 }
                    : { x: p.x, y: p.y, opacity: 1 };
                return (
                  <motion.g
                    key={`${type}-${id}`}
                    custom={type}
                    variants={{
                      // úsek, který zmizí mutací, odletí nahoru; při přepnutí typu se jen prolne
                      gone: (cur: TypeId) =>
                        reduce || cur !== type ? { opacity: 0, transition: { duration: reduce ? 0 : 0.2 } } : { y: p.y - 52, opacity: 0, transition: { duration: 0.6 } },
                    }}
                    initial={src && done && !reduce ? { x: start.x, y: start.y - 6, opacity: 0 } : false}
                    animate={animate}
                    exit="gone"
                    transition={tr(id)}
                  >
                    <rect
                      x={0}
                      y={-SEG_H / 2}
                      width={p.w}
                      height={SEG_H}
                      rx={seg.tiny ? p.w / 2 : 8}
                      className={seg.from === 0 ? s.segA : s.segB}
                      data-hot={isHot || undefined}
                    />
                    {!seg.tiny && (
                      <text x={p.w / 2} y={narrow ? 5 : 6} textAnchor="middle" className={s.segText}>
                        {seg.label}
                      </text>
                    )}
                    {seg.gene && (
                      <text x={p.w / 2} y={-SEG_H / 2 - 6} textAnchor="middle" className={s.geneLabel}>
                        {seg.gene}
                      </text>
                    )}
                    {type === 'inv' && isHot && (
                      <path
                        d={
                          done
                            ? `M ${p.w * 0.72} ${SEG_H / 2 - 7} L ${p.w * 0.28} ${SEG_H / 2 - 7}`
                            : `M ${p.w * 0.28} ${SEG_H / 2 - 7} L ${p.w * 0.72} ${SEG_H / 2 - 7}`
                        }
                        className={s.dirTick}
                        markerEnd="url(#chrom-tick)"
                      />
                    )}
                  </motion.g>
                );
              })}
            </AnimatePresence>
            {type === 'del' && done && (
              <motion.g initial={reduce ? false : { opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: reduce ? 0 : 0.4, delay: reduce ? 0 : 1.1 }}>
                <line
                  x1={pos.F.x - 1.5}
                  x2={pos.F.x - 1.5}
                  y1={pos.F.y - SEG_H / 2 - 8}
                  y2={pos.F.y + SEG_H / 2 + 8}
                  className={s.delMark}
                />
                <text x={pos.F.x - 1.5} y={pos.F.y + SEG_H / 2 + 24} textAnchor="middle" className={s.fusionLabel}>
                  tady chybí D a E
                </text>
              </motion.g>
            )}
            {type === 'trans' && done && (
              <motion.g initial={reduce ? false : { opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: reduce ? 0 : 0.4, delay: reduce ? 0 : 1.3 }}>
                <rect
                  x={pos.M.x - 4}
                  y={pos.M.y - SEG_H / 2 - 4}
                  width={pos.M.w + pos.F.w + 11}
                  height={SEG_H + 8}
                  rx={11}
                  className={s.fusionBox}
                />
                <text x={pos.M.x + pos.M.w + 1.5} y={pos.M.y + SEG_H / 2 + 20} textAnchor="middle" className={s.fusionLabel}>
                  fúzní gen BCR-ABL1
                </text>
              </motion.g>
            )}
            {type === 'rob' && done && (
              <motion.text
                x={W / 2}
                y={ROW_Y[1]}
                textAnchor="middle"
                className={s.svgSmall}
                initial={reduce ? false : { opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: reduce ? 0 : 0.4, delay: reduce ? 0 : 1.2 }}
              >
                krátká raménka se ztratila
              </motion.text>
            )}
            <defs>
              <marker id="chrom-tick" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="4" markerHeight="4" orient="auto">
                <path d="M 0 0 L 10 5 L 0 10 z" className={s.dirTickHead} />
              </marker>
            </defs>
          </svg>
          <div className="bl-row">
            {!done ? (
              <Button
                variant="primary"
                icon="play"
                onClick={() => setDone(true)}
              >
                {T.action}
              </Button>
            ) : (
              <Button icon="restart" onClick={() => setDone(false)}>
                Vrátit zpět
              </Button>
            )}
          </div>
        </div>
        <div className={s.chromText} aria-live="polite">
          <p className={s.chromWhat}>
            <strong>{type === 'rob' ? 'Robertsonská translokace' : T.label}:</strong> {T.what}
          </p>
          <p className={s.chromEffect}>{T.effect}</p>
          <div className={s.example}>
            <span className={s.exampleKicker}>Skutečně</span>
            <strong className={s.exampleTitle}>{T.example.title}</strong>
            <p>{T.example.text}</p>
          </div>
        </div>
      </div>
    </Figure>
  );
}
