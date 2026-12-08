import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from 'react';
import { motion } from 'framer-motion';
import { Button, Figure, Legend, Segmented } from '@/components';
import { FACTS } from '@/content/facts';
import { useElementSize, useReducedMotionPref } from '@/lib/hooks';
import {
  ADULT_LEAF,
  ADULT_STRAND,
  GAMETES,
  MOMENTS,
  PLACES,
  PLACE_LABEL,
  SOMATIC_PLACES,
  STRANDS,
  carrierGamete,
  cloneOf,
  laneFraction,
  laneStatus,
  momentOf,
  placeOf,
  refFor,
  refKey,
  type CellRef,
  type Clone,
  type Moment,
  type Place,
} from './lineage';
import {
  GEO_H,
  GEO_V,
  adultClone,
  adultPos,
  earlyEdges,
  founderPos,
  gameteLinks,
  gametePos,
  lanePath,
  mixEdges,
  pt,
  strandForks,
  strandPath,
  strandTree,
  type TreeGeo,
} from './lineageLayout';
import { scenarioText, type KidsAnswer } from './lineageText';
import { LightningGlyph } from './glyphs';
import s from './puvod.module.css';

const INITIAL: CellRef = { kind: 'c2', i: 1 };

const MOMENT_LABEL: Record<Moment, string> = {
  gameta: 've spermii či vajíčku',
  deleni1: '1. dělení',
  zarodek: 'raný zárodek',
  organy: 'zakládání orgánů',
  dospelost: 'dospělost',
};

const KIDS_LABEL: Record<KidsAnswer, string> = { ano: 'ano', možná: 'možná', ne: 'ne' };

interface Applied {
  ref: CellRef;
  run: number;
}

function nodeMutated(clone: Clone | null, id: string): boolean {
  if (!clone) return false;
  if (id === 'root') return clone.root;
  const [kind, n] = id.split('-');
  if (kind === 'c1') return clone.c1.includes(Number(n));
  if (kind === 'c2') return clone.c2.includes(Number(n));
  return false;
}

function refPos(g: TreeGeo, ref: CellRef): { x: number; y: number; r: number } {
  switch (ref.kind) {
    case 'root': {
      const [x, y] = pt(g, g.t.R, g.lR);
      return { x, y, r: g.rRoot };
    }
    case 'c1': {
      const [x, y] = pt(g, g.t.C1, g.lC1[ref.i]);
      return { x, y, r: g.rC1 };
    }
    case 'c2': {
      const [x, y] = pt(g, g.t.C2, g.lC2[ref.i]);
      return { x, y, r: g.rC2 };
    }
    case 'founder': {
      const [x, y] = founderPos(g, ref.place, ref.strand);
      return { x, y, r: 3.4 };
    }
    case 'adult': {
      const [x, y] = adultPos(g, ref.place);
      return { x, y, r: 3.4 };
    }
  }
}

function startT(g: TreeGeo, clone: Clone): number {
  switch (clone.start) {
    case 'R':
      return g.t.R - g.rRoot - 6;
    case 'C1':
      return g.t.C1 - g.rC1 - 5;
    case 'C2':
      return g.t.C2 - g.rC2 - 5;
    case 'L0':
      return g.t.L0 - 8;
    case 'A':
      return g.t.A - 8;
  }
}

function cellLabel(ref: CellRef): string {
  return scenarioText(ref).cell;
}

export function LineageTree() {
  const reduced = useReducedMotionPref();
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const [wrapRef, size] = useElementSize<HTMLDivElement>();
  const vertical = size.width > 0 && size.width < 720;
  const g = vertical ? GEO_V : GEO_H;

  const [selected, setSelected] = useState<CellRef>(INITIAL);
  const [lastPlace, setLastPlace] = useState<Place>('kuze');
  const [applied, setApplied] = useState<Applied | null>({ ref: INITIAL, run: 0 });
  const runs = useRef(0);
  const played = useRef(0);

  const clone = useMemo(() => (applied ? cloneOf(applied.ref) : null), [applied]);
  const pending = !applied || refKey(applied.ref) !== refKey(selected);
  const shown = applied ? scenarioText(applied.ref) : null;
  const moment = momentOf(selected);
  const selPlace = placeOf(selected) ?? lastPlace;

  const animate = !!applied && applied.run > played.current && !reduced;
  useEffect(() => {
    if (applied) played.current = Math.max(played.current, applied.run);
  }, [applied]);

  const early = useMemo(() => earlyEdges(g), [g]);
  const mix = useMemo(() => mixEdges(g, PLACES), [g]);
  const links = useMemo(() => gameteLinks(g), [g]);
  const trees = useMemo(
    () => PLACES.map((p) => Array.from({ length: STRANDS }, (_, e) => ({ place: p, strand: e, tree: strandTree(g, p, e), poly: strandPath(g, p, e), forks: strandForks(g, p, e) }))).flat(),
    [g],
  );

  const earlyNodes = useMemo(() => {
    const out: { id: string; x: number; y: number; r: number }[] = [];
    const [rx, ry] = pt(g, g.t.R, g.lR);
    out.push({ id: 'root', x: rx, y: ry, r: g.rRoot });
    g.lC1.forEach((l, j) => {
      const [x, y] = pt(g, g.t.C1, l);
      out.push({ id: `c1-${j}`, x, y, r: g.rC1 });
    });
    g.lC2.forEach((l, i) => {
      const [x, y] = pt(g, g.t.C2, l);
      out.push({ id: `c2-${i}`, x, y, r: g.rC2 });
    });
    return out;
  }, [g]);

  const select = (ref: CellRef) => {
    setSelected(ref);
    const p = placeOf(ref);
    if (p) setLastPlace(p);
    if (!applied || refKey(applied.ref) !== refKey(ref)) setApplied(null);
  };

  const fire = () => {
    runs.current += 1;
    setApplied({ ref: selected, run: runs.current });
  };

  // ── časování šíření (clip „stírání“ podél osy času) ──
  const end = g.orient === 'h' ? g.W : g.H;
  const ts = clone ? startT(g, clone) : end;
  const full = end - (g.t.R - g.rRoot - 6);
  const duration = 0.55 + 1.75 * ((end - ts) / full);
  const clipId = `${uid}-wipe`;
  const horizontal = g.orient === 'h';
  const wipeFrom = horizontal ? { width: 0 } : { height: 0 };
  const wipeTo = horizontal ? { width: end - ts } : { height: end - ts };

  const sel = refPos(g, selected);
  const origin = applied ? refPos(g, applied.ref) : null;

  // klikací místa jsou jen zkratka pro myš a dotyk (uvnitř role="img" by čtečky tlačítka stejně nepřečetly
  // a 32 zastávek tabulátoru by klávesnici jen zdrželo) – klávesnicí se vybírá přepínači nad obrázkem
  const hit = (ref: CellRef, x: number, y: number, r: number, label: string) => (
    <g key={refKey(ref) + '-hit'} className={s.hit} onClick={() => select(ref)}>
      <title>{label}</title>
      <circle cx={x} cy={y} r={r} className={s.hitArea} />
      <circle cx={x} cy={y} r={Math.max(5, r - 2)} className={s.hitRing} />
    </g>
  );

  const laneTone = (p: Place) => (p === 'zarodecna' ? s.germ : s.soma);

  // ── popisky ──
  const font = g.font;
  const small = g.small;

  const labels =
    g.orient === 'h' ? (
      <g className={s.treeText}>
        {[
          { t: g.t.R, text: 'zygota' },
          { t: g.t.C1, text: '2 buňky' },
          { t: g.t.C2, text: '4 buňky' },
          { t: g.t.L0 - 4, text: 'zakládání orgánů', sub: '3.–8. týden' },
          { t: (g.t.F1 + g.t.F2) / 2 + 10, text: 'plod a dítě', sub: 'buněk přibývá' },
          { t: g.t.A, text: 'dospělost', sub: 'biliony buněk' },
        ].map((l) => (
          <g key={l.text}>
            <text x={l.t} y={20} fontSize={font} textAnchor="middle" className={s.stageLabel}>
              {l.text}
            </text>
            {l.sub && (
              <text x={l.t} y={35} fontSize={small - 0.5} textAnchor="middle" className={s.stageSub}>
                {l.sub}
              </text>
            )}
          </g>
        ))}
        <line x1={g.t.A} x2={g.t.A} y1={44} y2={g.H - 8} className={s.guide} />
        <line x1={g.t.L0 - 60} x2={g.W - 6} y1={g.divider} y2={g.divider} className={s.divider} />
        {SOMATIC_PLACES.map((p) => {
          const st = clone ? laneStatus(clone, p) : null;
          const c = g.lane[p];
          return (
            <g key={p}>
              <text x={g.t.L1 + 14} y={st ? c - 3 : c + 4.5} fontSize={font + 0.5} className={s.laneLabel}>
                {PLACE_LABEL[p]}
              </text>
              {st && (
                <text x={g.t.L1 + 14} y={c + 13} fontSize={small} className={s.laneStatus}>
                  {st}
                </text>
              )}
            </g>
          );
        })}
        <text x={g.t.G + 14} y={g.lane.zarodecna - 5} fontSize={font} className={s.laneLabelGerm}>
          spermie
        </text>
        <text x={g.t.G + 14} y={g.lane.zarodecna + 11} fontSize={font} className={s.laneLabelGerm}>
          nebo vajíčka
        </text>
      </g>
    ) : (
      <g className={s.treeText}>
        <text x={g.lR + g.rRoot + 7} y={g.t.R + 4} fontSize={font} className={s.stageLabel}>
          zygota
        </text>
        <text x={g.lR} y={g.t.C1 + 4} fontSize={font} textAnchor="middle" className={s.stageLabel}>
          2 buňky
        </text>
        <text x={g.lR} y={g.t.C2 + 22} fontSize={font} textAnchor="middle" className={s.stageLabel}>
          4 buňky
        </text>
        {[
          { t: (g.t.L0 + g.t.F1) / 2 - 6, text: '3.–8. týden' },
          { t: (g.t.F1 + g.t.F2) / 2 + 6, text: 'plod, dítě' },
          { t: (g.t.A + g.t.L1) / 2, text: 'dospělost' },
        ].map((l) => (
          <text key={l.text} x={0} y={0} fontSize={small} textAnchor="middle" className={s.stageSub} transform={`translate(11 ${l.t}) rotate(-90)`}>
            {l.text}
          </text>
        ))}
        <line x1={22} x2={g.W - 6} y1={g.t.A} y2={g.t.A} className={s.guide} />
        <line x1={g.divider} x2={g.divider} y1={g.t.L0 - 14} y2={g.H - 6} className={s.divider} />
        {SOMATIC_PLACES.map((p) => {
          const st = clone ? laneStatus(clone, p) : null;
          const c = g.lane[p];
          return (
            <g key={p}>
              <text x={c} y={g.t.L1 + 22} fontSize={font} textAnchor="middle" className={s.laneLabel}>
                {PLACE_LABEL[p]}
              </text>
              {st && clone && (
                <g aria-hidden="true">
                  <rect x={c - 16} y={g.t.L1 + 29} width={32} height={6} rx={3} className={s.gaugeTrack} />
                  <rect
                    x={c - 16}
                    y={g.t.L1 + 29}
                    width={Math.max(3, 32 * laneFraction(clone, p))}
                    height={6}
                    rx={3}
                    className={s.laneGauge}
                  />
                </g>
              )}
            </g>
          );
        })}
        <text x={g.lane.zarodecna} y={g.t.G + 22} fontSize={small} textAnchor="middle" className={s.laneLabelGerm}>
          spermie
        </text>
        <text x={g.lane.zarodecna} y={g.t.G + 35} fontSize={small} textAnchor="middle" className={s.laneLabelGerm}>
          či vajíčka
        </text>
      </g>
    );

  // ── popis scény pro čtečky ──
  const aria = applied
    ? `Rodokmen buněk od zygoty. ${scenarioText(applied.ref).title}. Předá se dětem: ${KIDS_LABEL[scenarioText(applied.ref).kids]}.`
    : `Rodokmen buněk od zygoty. Vybraná buňka: ${cellLabel(selected)}.`;

  const isAdultLink = (strand: number, leaf: number) => clone?.adult === 'zarodecna' && strand === ADULT_STRAND && leaf === ADULT_LEAF;

  return (
    <Figure
      title="Rodokmen buněk: kam se mutace dostane"
      legend={
        <div className={s.legendRow}>
          <Legend
            items={[
              { label: 'buňky těla (somatické)', color: 'var(--ink-3)', shape: 'line' },
              { label: 'zárodečná linie – budoucí spermie nebo vajíčka', color: 'var(--accent)', shape: 'line' },
              { label: 'buňky s mutací', color: 'var(--highlight)' },
            ]}
          />
        </div>
      }
      caption={
        <>
          Každá čára je linie buněk: kdo z koho vznikl dělením. Za každou čárou je ve skutečnosti obrovské množství buněk – dospělý jich má{' '}
          {FACTS.cellsInBody.text.replace(/\sbuněk$/, '')}. Každá ze čtyř buněk raného zárodku tu založí čtvrtinu každé tkáně; ve skutečnosti přispívají nerovnoměrně
          a orgány zakládá mnohem víc buněk.
        </>
      }
    >
      <div className={s.treeWrap} ref={wrapRef}>
        <div className={s.treeControls}>
          <Segmented<Moment>
            label="Kdy mutace vznikne?"
            value={moment}
            onChange={(m) => select(refFor(m, lastPlace))}
            options={MOMENTS.map((m) => ({ value: m, label: MOMENT_LABEL[m] }))}
          />
          {moment === 'organy' || moment === 'dospelost' ? (
            <Segmented<Place>
              label="V které tkáni?"
              value={selPlace}
              onChange={(p) => select(refFor(moment, p))}
              options={PLACES.map((p) => ({ value: p, label: PLACE_LABEL[p] }))}
            />
          ) : (
            <p className={s.treeNote}>
              {moment === 'gameta'
                ? 'Mutace je už ve spermii nebo ve vajíčku – zygota ji předá všem buňkám.'
                : 'Tak brzy ještě nejsou žádné orgány. Potomci těchto buněk se promíchají a založí všechny tkáně.'}
            </p>
          )}
          <div className={s.fireRow}>
            <Button variant="primary" icon="spark" onClick={fire} aria-describedby={`${uid}-picked`}>
              Vyvolej mutaci
            </Button>
            <span id={`${uid}-picked`} className={s.picked}>
              <span className={s.pickedLabel}>Vybraná buňka:</span> {cellLabel(selected)}
            </span>
          </div>
        </div>

        <svg
          className={s.treeSvg}
          viewBox={`0 0 ${g.W} ${g.H}`}
          style={{ maxWidth: g.orient === 'v' ? 460 : undefined }}
          role="img"
          aria-label={aria}
        >
          <defs>
            <clipPath id={clipId}>
              {clone && (
                <motion.rect
                  key={`${applied?.run ?? 0}-${g.orient}`}
                  x={horizontal ? ts : 0}
                  y={horizontal ? 0 : ts}
                  width={horizontal ? undefined : g.W}
                  height={horizontal ? g.H : undefined}
                  initial={animate ? wipeFrom : false}
                  animate={wipeTo}
                  transition={{ duration: animate ? duration : 0, ease: [0.45, 0.05, 0.4, 1] }}
                />
              )}
            </clipPath>
          </defs>

          {labels}

          {/* dráhy tkání */}
          {PLACES.map((p) => (
            <path key={p} d={lanePath(g, p)} className={`${s.lane} ${laneTone(p)}`} />
          ))}

          {/* zvýrazněné pruhy (pod čarami) */}
          <g clipPath={`url(#${clipId})`}>
            {clone &&
              trees
                .filter((tr) => clone.strands[tr.place].includes(tr.strand))
                .map((tr) => <path key={`hs-${tr.place}-${tr.strand}`} d={tr.poly} className={s.hlFill} />)}
            {clone?.adult && <path d={adultClone(g, clone.adult).wedge} className={s.hlFill} />}
          </g>

          {/* hrany: raný zárodek, promíchání, rodokmeny uvnitř tkání, spojnice ke gametám */}
          <g className={s.edges}>
            {early.map((e) => (
              <path key={e.to} d={e.d} className={s.edgeEarly} />
            ))}
            {mix.map((m) => (
              <path key={`${m.cell}-${m.place}`} d={m.d} className={m.place === 'zarodecna' ? s.edgeMixGerm : s.edgeMix} />
            ))}
            {trees.map((tr) => (
              <path key={`t-${tr.place}-${tr.strand}`} d={tr.tree} className={tr.place === 'zarodecna' ? s.edgeGerm : s.edgeSoma} />
            ))}
            {links.map((l, i) => (
              <path key={`gl-${i}`} d={l.d} className={s.edgeLink} />
            ))}
          </g>

          {/* zvýrazněné hrany */}
          <g clipPath={`url(#${clipId})`} className={s.hlEdges}>
            {clone && (
              <>
                {early
                  .filter((e) => nodeMutated(clone, e.from))
                  .map((e) => (
                    <path key={`he-${e.to}`} d={e.d} />
                  ))}
                {mix
                  .filter((m) => clone.c2.includes(m.cell))
                  .map((m) => (
                    <path key={`hm-${m.cell}-${m.place}`} d={m.d} />
                  ))}
                {trees
                  .filter((tr) => clone.strands[tr.place].includes(tr.strand))
                  .map((tr) => (
                    <path key={`ht-${tr.place}-${tr.strand}`} d={tr.tree} className={s.hlThin} />
                  ))}
                {links
                  .filter((l) => (clone.strands.zarodecna.includes(l.strand) && l.gamete === carrierGamete(l.strand)) || isAdultLink(l.strand, l.leaf))
                  .map((l, i) => (
                    <path key={`hl-${i}`} d={l.d} className={s.hlThin} />
                  ))}
                {clone.adult && <path d={adultClone(g, clone.adult).line} />}
              </>
            )}
          </g>

          {/* popisky tělo / zárodečná linie – nad hranami, ať je zvýrazněná větev nepřeškrtne */}
          {g.orient === 'h' ? (
            <g className={s.treeText} aria-hidden="true">
              <text x={g.t.L0 - 60} y={g.divider - 7} fontSize={small - 1} className={s.groupLabel}>
                ↑ TĚLO · SOMATICKÉ BUŇKY
              </text>
              <text x={g.t.L0 - 60} y={g.divider + 15} fontSize={small - 1} className={s.groupLabelGerm}>
                ↓ ZÁRODEČNÁ LINIE
              </text>
            </g>
          ) : (
            // na výšku: závorka pod čtyřmi tkáněmi těla a popisek pod zárodečnou linií
            <g className={s.treeText} aria-hidden="true">
              <path
                d={`M${g.lane.kuze - g.w1 / 2 + 4} ${g.t.L1 + 44}v5H${g.lane.jatra + g.w1 / 2 - 4}v-5`}
                className={s.groupBracket}
              />
              <text x={(g.lane.kuze + g.lane.jatra) / 2} y={g.t.L1 + 64} fontSize={small - 1} textAnchor="middle" className={s.groupLabel}>
                TĚLO · SOMATICKÉ BUŇKY
              </text>
              <text x={g.lane.zarodecna} y={g.t.G + 52} fontSize={small - 1} textAnchor="middle" className={s.groupLabelGerm}>
                ZÁRODEČNÁ
              </text>
              <text x={g.lane.zarodecna} y={g.t.G + 64} fontSize={small - 1} textAnchor="middle" className={s.groupLabelGerm}>
                LINIE
              </text>
            </g>
          )}

          {/* buňky */}
          <g>
            {trees.map((tr) =>
              tr.forks.map(([x, y], i) => <circle key={`fk-${tr.place}-${tr.strand}-${i}`} cx={x} cy={y} r={1.9} className={tr.place === 'zarodecna' ? s.forkGerm : s.forkSoma} />),
            )}
            {PLACES.map((p) =>
              Array.from({ length: STRANDS }, (_, e) => {
                const [x, y] = founderPos(g, p, e);
                return <circle key={`fd-${p}-${e}`} cx={x} cy={y} r={3.4} className={p === 'zarodecna' ? s.founderGerm : s.founder} />;
              }),
            )}
            {PLACES.map((p) => {
              const [x, y] = adultPos(g, p);
              return <circle key={`ad-${p}`} cx={x} cy={y} r={3.4} className={p === 'zarodecna' ? s.founderGerm : s.founder} />;
            })}
            {earlyNodes.map((n) => (
              <g key={n.id}>
                <circle cx={n.x} cy={n.y} r={n.r} className={s.cellNode} />
                <circle cx={n.x} cy={n.y} r={n.r * 0.36} className={s.nucleus} />
              </g>
            ))}
            {Array.from({ length: GAMETES }, (_, i) => {
              const [x, y] = gametePos(g, i);
              return <circle key={`gm-${i}`} cx={x} cy={y} r={g.gR} className={s.gamete} />;
            })}
          </g>

          {/* buňky s mutací */}
          <g clipPath={`url(#${clipId})`}>
            {clone && (
              <>
                {earlyNodes
                  .filter((n) => nodeMutated(clone, n.id))
                  .map((n) => (
                    <g key={`h-${n.id}`}>
                      <circle cx={n.x} cy={n.y} r={n.r} className={s.hlNode} />
                      <circle cx={n.x} cy={n.y} r={n.r * 0.36} className={s.hlNucleus} />
                    </g>
                  ))}
                {PLACES.map((p) =>
                  clone.strands[p].map((e) => {
                    const [x, y] = founderPos(g, p, e);
                    return <circle key={`hf-${p}-${e}`} cx={x} cy={y} r={3.6} className={s.hlNode} />;
                  }),
                )}
                {clone.adult &&
                  (() => {
                    const [x, y] = adultPos(g, clone.adult);
                    return <circle cx={x} cy={y} r={3.8} className={s.hlNode} />;
                  })()}
                {clone.gametes.map((i) => {
                  const [x, y] = gametePos(g, i);
                  return <circle key={`hg-${i}`} cx={x} cy={y} r={g.gR + 0.6} className={s.hlNode} />;
                })}
                {clone.partialGamete !== null &&
                  (() => {
                    const [x, y] = gametePos(g, clone.partialGamete);
                    return <circle cx={x} cy={y} r={g.gR * 0.55} className={s.hlNodeSmall} />;
                  })()}
              </>
            )}
          </g>

          {/* vybraná buňka */}
          <motion.circle
            key={refKey(selected) + g.orient}
            cx={sel.x}
            cy={sel.y}
            r={sel.r + 5}
            className={pending ? s.selRingPending : s.selRing}
            initial={false}
            animate={pending && !reduced ? { scale: [1, 1.22, 1], opacity: [1, 0.55, 1] } : { scale: 1, opacity: 1 }}
            transition={pending && !reduced ? { duration: 1.4, repeat: Infinity, ease: 'easeInOut' } : { duration: 0.2 }}
          />

          {/* místo vzniku mutace */}
          {origin && (
            <motion.g
              key={`bolt-${applied?.run}-${g.orient}`}
              initial={animate ? { opacity: 0, scale: 0.3 } : false}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: animate ? 0.35 : 0, ease: 'backOut' }}
              style={{ pointerEvents: 'none' }}
            >
              <g transform={`translate(${origin.x} ${origin.y - origin.r - 11})`}>
                <LightningGlyph r={8.5} />
              </g>
            </motion.g>
          )}

          {/* klikací místa */}
          <g>
            {hit({ kind: 'root' }, ...pt(g, g.t.R, g.lR), g.rRoot + 5, `Zygota: ${cellLabel({ kind: 'root' })}`)}
            {g.lC1.map((l, i) => hit({ kind: 'c1', i }, ...pt(g, g.t.C1, l), g.rC1 + 5, `Buňka ${i + 1} ze 2`))}
            {g.lC2.map((l, i) => hit({ kind: 'c2', i }, ...pt(g, g.t.C2, l), g.rC2 + 5, `Buňka ${i + 1} ze 4 v raném zárodku`))}
            {PLACES.map((p) =>
              g.orient === 'h'
                ? Array.from({ length: STRANDS }, (_, e) => {
                    const [x, y] = founderPos(g, p, e);
                    return hit({ kind: 'founder', place: p, strand: e }, x, y, 5.4, `Zakládající buňka: ${PLACE_LABEL[p]}, pruh ${e + 1}`);
                  })
                : (() => {
                    const [x, y] = pt(g, g.t.L0, g.lane[p]);
                    return hit({ kind: 'founder', place: p, strand: 1 }, x, y, g.w0 / 2, `Zakládající buňka: ${PLACE_LABEL[p]}`);
                  })(),
            )}
            {PLACES.map((p) => {
              const [x, y] = adultPos(g, p);
              return hit({ kind: 'adult', place: p }, x, y, 9, `Buňka dospělého: ${PLACE_LABEL[p]}`);
            })}
          </g>
        </svg>

        <div className={s.outcome} aria-live="polite">
          {pending || !shown ? (
            <div className={s.outcomePending}>
              <span className={s.outcomeKicker}>Odhadni předem</span>
              <span className={s.outcomeTitle}>{cellLabel(selected)}</span>
              <div className={s.outcomeGrid}>
                <OutcomeCell label="Kolik buněk ponese mutaci?">
                  <span className={s.outcomeQ}>?</span>
                </OutcomeCell>
                <OutcomeCell label="Předá se dětem?">
                  <span className={s.outcomeQ}>?</span>
                </OutcomeCell>
                <OutcomeCell label="Co dál">
                  Stiskni <strong>Vyvolej mutaci</strong> a sleduj, kam se mutace rozšíří.
                </OutcomeCell>
              </div>
            </div>
          ) : (
            <div key={`out-${applied?.run}`}>
              <div className={s.outcomeHead}>
                <span className={s.outcomeTitle}>{shown.title}</span>
                <span className={s.outcomeTag}>{shown.tag}</span>
              </div>
              <div className={s.outcomeGrid}>
                {[
                  { label: 'Kolik buněk ji nese', body: shown.cells },
                  { label: 'Předá se dětem?', body: shown.kidsText, answer: shown.kids },
                  { label: 'Příklad', body: shown.example },
                ].map((c, i) => (
                  <motion.div
                    key={c.label}
                    initial={animate ? { opacity: 0, y: 6 } : false}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.3, delay: animate ? Math.min(1.1, duration * 0.4) + i * 0.18 : 0 }}
                  >
                    <OutcomeCell label={c.label} answer={c.answer}>
                      {c.body}
                    </OutcomeCell>
                  </motion.div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </Figure>
  );
}

function OutcomeCell({ label, answer, children }: { label: string; answer?: KidsAnswer; children: ReactNode }) {
  return (
    <div className={s.outcomeCell}>
      <span className={s.outcomeLabel}>
        {label}
        {answer && (
          <span className={s.answer} data-answer={answer}>
            {KIDS_LABEL[answer]}
          </span>
        )}
      </span>
      <div className={s.outcomeText}>{children}</div>
    </div>
  );
}
