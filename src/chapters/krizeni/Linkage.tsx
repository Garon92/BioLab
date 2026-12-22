import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { BarChart, Button, ChromosomeGlyph, ChapterLink, Figure, Segmented, Slider } from '@/components';
import { useElementSize, useKeepInPlace, useReducedMotionPref } from '@/lib/hooks';
import { createRng, randomSeed, type Rng } from '@/lib/random';
import { cmToRecombination } from '@/lib/genetics/inheritance';
import type { Chromatid } from '@/lib/genetics/meiosis';
import { solid } from '@/lib/genetics/meiosis';
import { formatInt, formatNumber, formatPercent } from '@/lib/format';
import { HAPS, pctText, childGenotype, dihybridClasses, drawGamete, gameteProbs, isRecombinant, phenoClass, type GameteDraw, type Hap, type PhenoClass } from './logic';
import s from './krizeni.module.css';

export type LinkMode = 'free' | 'linked';

export interface LinkState {
  mode: LinkMode;
  cM: number;
}

const POS_A = 0.2;
export const posBFor = (cM: number) => Math.min(0.9, POS_A + 0.1 + 0.55 * (cM / 100));

const HAP_COLOR: Record<Hap, string> = {
  AB: 'var(--origin-mom)',
  ab: 'var(--origin-dad)',
  Ab: 'var(--accent)',
  aB: 'var(--accent)',
};

/** Stejné barvy pro popisky (text): tmavší / světlejší odstín kvůli čitelnosti */
const HAP_TEXT: Record<Hap, string> = {
  AB: 'var(--origin-mom-text)',
  ab: 'var(--origin-dad-text)',
  Ab: 'var(--accent)',
  aB: 'var(--accent)',
};

export function rOf(st: LinkState): number {
  return st.mode === 'free' ? 0.5 : cmToRecombination(st.cM);
}

function LinkControls({ st, onChange, idPrefix }: { st: LinkState; onChange: (s: LinkState) => void; idPrefix: string }) {
  const r = rOf(st);
  // vzdálenost genů mění i obrázek nad druhým obrázkem – posuvník ale zůstane pod prstem
  const keep = useKeepInPlace();
  return (
    <>
      {/* volba je společná s druhým obrázkem: věta s výsledkem v tom horním se zkrátí, volba přesto zůstane pod prstem */}
      <div
        onClickCapture={(e) => (e.target as Element).closest('[role="radio"]') && keep(e.currentTarget)}
        onKeyDownCapture={(e) => (e.key === 'ArrowLeft' || e.key === 'ArrowRight') && keep(e.currentTarget)}
      >
        <Segmented
          label="Kde geny leží"
          value={st.mode}
          onChange={(m) => onChange({ ...st, mode: m })}
          options={[
            { value: 'free', label: 'Různé chromozomy' },
            { value: 'linked', label: 'Stejný chromozom' },
          ]}
        />
      </div>
      {/* posuvník i poznámka leží na stejném místě (skrytý je neviditelný): výška se při přepnutí nemění,
          takže volba ani obrázky pod ní neuskočí */}
      <div className={s.linkDetail} onInputCapture={(e) => keep(e.target as Element)}>
        <div data-off={st.mode !== 'linked' || undefined} aria-hidden={st.mode !== 'linked' || undefined}>
          <Slider
            id={`${idPrefix}-cm`}
            label="Vzdálenost genů"
            min={0}
            max={100}
            value={st.cM}
            onChange={(v) => onChange({ ...st, cM: v })}
            format={(v) => `${formatInt(v)} cM`}
            hint={`≈ ${pctText(r, r > 0 && r < 0.1 ? 1 : 0)} rekombinantních gamet`}
          />
        </div>
        <p className={s.freeNote} data-off={st.mode === 'linked' || undefined} aria-hidden={st.mode === 'linked' || undefined}>
          Geny na různých chromozomech se rozcházejí nezávisle: rekombinantních gamet je 50 %.
        </p>
      </div>
    </>
  );
}

function makeDraws(rng: Rng, n: number, st: LinkState, startId: number): GameteDraw[] {
  const r = rOf(st);
  return Array.from({ length: n }, (_, i) => drawGamete(rng, startId + i, st.mode === 'linked', r, POS_A, posBFor(st.cM)));
}

/** Chromatidy bivalentu po případném crossing-overu (0,1 = homolog od matky; 2,3 = od otce). */
function bivalentChromatids(co: number | null): Chromatid[] {
  if (co === null) return [solid('mom'), solid('mom'), solid('dad'), solid('dad')];
  return [
    solid('mom'),
    [
      { start: 0, end: co, origin: 'mom' },
      { start: co, end: 1, origin: 'dad' },
    ],
    [
      { start: 0, end: co, origin: 'dad' },
      { start: co, end: 1, origin: 'mom' },
    ],
    solid('dad'),
  ];
}

const alleleAt = (c: Chromatid, pos: number, gene: 'A' | 'B') => {
  const seg = c.find((x) => pos >= x.start && pos < x.end) ?? c[c.length - 1];
  return seg.origin === 'mom' ? gene : gene.toLowerCase();
};

function HapChip({ hap, small = false }: { hap: Hap; small?: boolean }) {
  const a = hap[0] === 'A' ? 'var(--origin-mom)' : 'var(--origin-dad)';
  const b = hap[1] === 'B' ? 'var(--origin-mom)' : 'var(--origin-dad)';
  return (
    <span className={small ? `${s.hapChip} ${s.hapChipSmall}` : s.hapChip} style={{ background: `linear-gradient(90deg, ${a} 50%, ${b} 50%)` }} data-rec={isRecombinant(hap)}>
      {hap}
    </span>
  );
}

export function GameteLab({ st, onChange }: { st: LinkState; onChange: (s: LinkState) => void }) {
  const reduced = useReducedMotionPref();
  const rng = useRef<Rng>(createRng(8));
  // výchozích 100 gamet ze stejného generátoru – další gamety pak sérii nezopakují
  const [draws, setDraws] = useState<GameteDraw[]>(() => makeDraws(rng.current, 100, st, 0));
  const [anim, setAnim] = useState(false);
  const nextId = useRef(100);
  const sig = `${st.mode}|${st.cM}`;
  const lastSig = useRef(sig);
  useEffect(() => {
    if (sig === lastSig.current) return;
    lastSig.current = sig;
    setAnim(false);
    setDraws(makeDraws(rng.current, 100, st, nextId.current));
    nextId.current += 100;
  }, [sig, st]);

  const r = rOf(st);
  const probs = gameteProbs(r);
  const linked = st.mode === 'linked';
  const posB = posBFor(st.cM);
  // po přepnutí režimu může být jeden snímek ještě se starými gametami – ty vynecháme
  const valid = draws.filter((d) => Array.isArray(d.pick) === !linked);
  const last = valid[valid.length - 1] ?? null;
  const n = valid.length;
  const counts: Record<Hap, number> = { AB: 0, Ab: 0, aB: 0, ab: 0 };
  for (const d of valid) counts[d.hap]++;
  const rec = counts.Ab + counts.aB;

  const one = () => {
    const d = makeDraws(rng.current, 1, st, nextId.current);
    nextId.current += 1;
    setAnim(!reduced);
    setDraws((prev) => [...prev, ...d]);
  };
  const many = () => {
    const d = makeDraws(rng.current, 100, st, nextId.current);
    nextId.current += 100;
    setAnim(false);
    setDraws((prev) => [...prev, ...d]);
  };
  const reset = () => {
    rng.current = createRng(randomSeed());
    setDraws([]);
  };

  const [ref, size] = useElementSize<HTMLDivElement>();
  const w = Math.max(300, size.width || 560);
  const h = 260;
  const narrow = w < 470;
  const L = linked ? 196 : 150;
  const top = 34;
  const cw = narrow ? 10 : 12;
  const sep = linked ? (narrow ? 34 : 38) : narrow ? 22 : 30;
  const gx = w - (narrow ? 56 : 110);
  const gy = 120;
  const gr = narrow ? 48 : 62;

  // bivalent(y)
  const pairs = linked
    ? [{ x: narrow ? 96 : Math.min(200, w * 0.3), genes: ['A', 'B'] as const }]
    : [
        { x: narrow ? 44 : Math.min(130, w * 0.17), genes: ['A'] as const },
        { x: narrow ? 134 : Math.min(330, w * 0.47), genes: ['B'] as const },
      ];
  const chromatidX = (pairX: number, k: number) => {
    const off = cw / 2 + Math.max(1, cw * 0.14) / 2;
    const homX = k < 2 ? pairX - sep : pairX + sep;
    return homX + (k % 2 === 0 ? -off : off);
  };

  const chosen = last
    ? linked
      ? [{ pair: 0, k: last.pick as number }]
      : [
          { pair: 0, k: (last.pick as [number, number])[0] },
          { pair: 1, k: (last.pick as [number, number])[1] },
        ]
    : [];
  const chromsLinked = bivalentChromatids(last && linked ? last.crossover : null);

  return (
    <Figure
      title="Gamety rodiče AaBb"
      controlsPosition="top"
      controls={<LinkControls st={st} onChange={onChange} idPrefix="gl" />}
      // popisek pro oba režimy v jedné buňce: když se režim přepne (i v obrázku níž), nic pod ním neposkočí
      caption={
        <span className={s.capStack}>
          {[true, false].map((on) => (
            <span key={String(on)} data-off={on !== linked || undefined} aria-hidden={on !== linked || undefined}>
              {on
                ? 'Rodič zdědil alely A a B spolu na jednom chromozomu od své matky (růžově), alely a a b na homologním chromozomu od svého otce (modře). V meióze se homology spárují a dvě nesesterské chromatidy (tady ty vnitřní) si můžou vyměnit kus.'
                : 'Rodič zdědil alely A a B od své matky (růžově), alely a a b od svého otce (modře) – každý gen leží na jiném páru chromozomů. Každý pár se v meióze rozchází nezávisle na tom druhém.'}{' '}
              Víc v kapitole <ChapterLink to="meioza" />.
            </span>
          ))}
        </span>
      }
    >
      <div className={s.cq}>
      <div className={s.lab}>
        <div ref={ref} className={s.labScene}>
          <svg width="100%" height={h} viewBox={`0 0 ${w} ${h}`} role="img" aria-label={last ? `Poslední gameta: ${last.hap}${last.recombinant ? ', rekombinantní' : ', rodičovská'}` : 'Zatím žádná gameta'}>
            <text x={12} y={18} fontSize={10.5} letterSpacing="0.06em" style={{ fill: 'var(--ink-3)', fontFamily: 'var(--font-mono)', textTransform: 'uppercase' }}>
              {/* vazba: crossing-over v profázi I; nezávislé geny: rozhoduje, jak se páry seřadí v metafázi I */}
              {linked ? 'meióza (profáze I)' : 'meióza I (páry se řadí nezávisle)'}
            </text>
            {pairs.map((p, pi) => {
              const chroms = linked ? chromsLinked : [solid('mom'), solid('mom'), solid('dad'), solid('dad')];
              const loci = (cs: Chromatid[]) =>
                linked
                  ? [
                      { pos: POS_A, alleles: cs.map((c) => alleleAt(c, POS_A, 'A')) },
                      { pos: posB, alleles: cs.map((c) => alleleAt(c, posB, 'B')) },
                    ]
                  : // nezávislé geny: popisek vlevo od každého homologu – „a“ a „B“ sousedních párů se pak nesčítají do „aB“
                    [{ pos: 0.35, alleles: cs.map((c, k) => (k === 0 ? alleleAt(c, 0.35, p.genes[0]) : null)) }];
              const cen = linked ? 0.42 : 0.3;
              return (
                <g key={pi}>
                  <ChromosomeGlyph chromatids={[chroms[0], chroms[1]]} centromere={cen} length={L} width={cw} x={p.x - sep} y={top} anchor="top" loci={loci([chroms[0], chroms[1]])} />
                  <ChromosomeGlyph chromatids={[chroms[2], chroms[3]]} centromere={cen} length={L} width={cw} x={p.x + sep} y={top} anchor="top" loci={loci([chroms[2], chroms[3]])} />
                  <text
                    x={p.x}
                    y={top + L + 22}
                    fontSize={11}
                    textAnchor="middle"
                    style={{ fill: linked && last?.crossover != null ? 'var(--ink)' : 'var(--ink-3)', fontWeight: linked && last?.crossover != null ? 650 : 400 }}
                  >
                    {linked ? (last?.crossover != null ? '× crossing-over mezi geny' : 'geny A a B na jednom páru') : pi === 0 ? 'pár s genem A' : 'pár s genem B'}
                  </text>
                  {/* vybraná chromatida */}
                  {chosen
                    .filter((c) => c.pair === pi)
                    .map((c) => (
                      <motion.rect
                        key={`sel-${last?.id}`}
                        x={chromatidX(p.x, c.k) - cw / 2 - 3}
                        y={top - 3}
                        width={cw + 6}
                        height={L + 6}
                        rx={cw / 2 + 3}
                        fill="none"
                        strokeWidth={2.2}
                        initial={anim ? { opacity: 0 } : false}
                        animate={{ opacity: 1 }}
                        transition={{ duration: 0.3, delay: anim ? 0.45 : 0 }}
                        style={{ stroke: 'var(--accent)' }}
                      />
                    ))}
                </g>
              );
            })}
            {/* crossing-over mezi nesesterskými chromatidami */}
            <AnimatePresence>
              {linked && last?.crossover != null && (
                <motion.g key={`co-${last.id}`} initial={anim ? { opacity: 0, scale: 0.5 } : false} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.35 }} style={{ transformBox: 'fill-box', transformOrigin: 'center' }}>
                  {(() => {
                    const y = top + last.crossover * L;
                    const x1 = chromatidX(pairs[0].x, 1);
                    const x2 = chromatidX(pairs[0].x, 2);
                    return (
                      <g>
                        <path d={`M${x1} ${y - 9} L${x2} ${y + 9} M${x1} ${y + 9} L${x2} ${y - 9}`} strokeWidth={2.4} strokeLinecap="round" style={{ stroke: 'var(--ink)' }} />
                      </g>
                    );
                  })()}
                </motion.g>
              )}
            </AnimatePresence>

            {/* gameta */}
            <path d={`M${gx - gr - 26} ${gy} H${gx - gr - 8}`} strokeWidth={1.6} style={{ stroke: 'var(--ink-3)' }} />
            <path d={`M${gx - gr - 14} ${gy - 5} L${gx - gr - 8} ${gy} L${gx - gr - 14} ${gy + 5}`} fill="none" strokeWidth={1.6} style={{ stroke: 'var(--ink-3)' }} />
            <circle cx={gx} cy={gy} r={gr} strokeWidth={1.5} style={{ fill: 'var(--surface)', stroke: 'var(--line-strong)' }} />
            <AnimatePresence mode="wait" initial={false}>
              {last && (
                <motion.g key={last.id} initial={anim ? { opacity: 0, scale: 0.6 } : false} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.35, delay: anim ? 0.6 : 0 }} style={{ transformBox: 'fill-box', transformOrigin: 'center' }}>
                  {linked ? (
                    (() => {
                      const c = chromsLinked[last.pick as number];
                      const len = gr * 1.45;
                      return <ChromosomeGlyph chromatids={[c]} centromere={0.42} length={len} width={cw + 2} x={gx} y={gy - len / 2} anchor="top" loci={[{ pos: POS_A }, { pos: posB }]} />;
                    })()
                  ) : (
                    (() => {
                      const [p1, p2] = last.pick as [number, number];
                      const len = gr * 1.1;
                      return (
                        <g>
                          <ChromosomeGlyph chromatids={[p1 < 2 ? solid('mom') : solid('dad')]} centromere={0.3} length={len} width={cw + 2} x={gx - 14} y={gy - len / 2} anchor="top" loci={[{ pos: 0.35 }]} />
                          <ChromosomeGlyph chromatids={[p2 < 2 ? solid('mom') : solid('dad')]} centromere={0.3} length={len} width={cw + 2} x={gx + 14} y={gy - len / 2} anchor="top" loci={[{ pos: 0.35 }]} />
                        </g>
                      );
                    })()
                  )}
                </motion.g>
              )}
            </AnimatePresence>
            <text x={gx} y={gy + gr + 22} fontSize={13} textAnchor="middle" style={{ fill: 'var(--ink-2)', fontWeight: 650 }}>
              gameta{' '}
              {last &&
                last.hap.split('').map((ch, k) => (
                  <tspan key={k} style={{ fill: ch === ch.toUpperCase() ? 'var(--origin-mom-text)' : 'var(--origin-dad-text)', fontFamily: 'var(--font-mono)', fontWeight: 700 }}>
                    {ch}
                  </tspan>
                ))}
            </text>
            <text x={gx} y={gy + gr + 38} fontSize={11} textAnchor="middle" style={{ fill: last?.recombinant ? 'var(--accent)' : 'var(--ink-3)', fontWeight: 600 }}>
              {last ? (last.recombinant ? (narrow ? 'rekombinantní' : 'rekombinantní – nová kombinace') : 'rodičovská') : ''}
            </text>
          </svg>
        </div>
        <div className={s.labSide}>
          <div className={s.nurseryButtons}>
            <Button variant="primary" icon="play" onClick={one}>
              Vytvoř gametu
            </Button>
            <Button icon="plus" onClick={many}>
              100 gamet
            </Button>
            <Button variant="ghost" icon="restart" onClick={reset}>
              Vynulovat
            </Button>
          </div>
          <div className={s.hapStrip} aria-label="Posledních 16 gamet">
            {valid.slice(-16).map((d) => (
              <HapChip key={d.id} hap={d.hap} small />
            ))}
          </div>
          <BarChart
            ariaLabel="Podíl typů gamet: pozorovaný a očekávaný"
            height={180}
            max={0.6}
            format={(v) => formatPercent(v)}
            axisFormat={(v) => formatPercent(v)}
            data={HAPS.map((hp) => ({
              key: hp,
              label: hp,
              value: n ? counts[hp] / n : 0,
              expected: probs[hp],
              color: HAP_COLOR[hp],
              note: isRecombinant(hp) ? 'rekombinantní' : 'rodičovská',
            }))}
          />
          {/* delší podoba věty drží místo, ať se po vynulování nebo změně vazby neposune druhý obrázek pod ní */}
          <p className={`${s.resultSentence} ${s.resultStack}`}>
            <span>
              Rekombinantních gamet (Ab, aB): <strong>{formatInt(rec)}</strong> z&nbsp;{formatInt(n)}
              {n ? ` (${pctText(rec / n)})` : ''}. Čekali bychom {pctText(r, r < 0.1 && r > 0 ? 1 : 0)}.
            </span>
            <span aria-hidden="true">
              Rekombinantních gamet (Ab, aB): <strong>{formatInt(9999)}</strong> z&nbsp;{formatInt(9999)} ({pctText(0.5)}). Čekali bychom {pctText(0.095, 1)}.
            </span>
          </p>
        </div>
      </div>
      </div>
    </Figure>
  );
}

// ───────────────────────── 4 × 4 čtverec ─────────────────────────

const CLASS_LABEL: Record<PhenoClass, string> = {
  AB: 'A i B',
  Ab: 'jen A',
  aB: 'jen B',
  ab: 'ani A, ani B',
};

export function DihybridSquare({ st, onChange }: { st: LinkState; onChange: (s: LinkState) => void }) {
  const reduced = useReducedMotionPref();
  const hatchId = `hatch-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const r = rOf(st);
  const p = gameteProbs(r);
  const classes = useMemo(() => dihybridClasses(r), [r]);
  const [ref, size] = useElementSize<HTMLDivElement>();
  const W = Math.min(440, Math.max(290, Math.floor(size.width || 400)));
  const HD = 44;
  const S = W - HD - 2;
  const order: Hap[] = ['AB', 'Ab', 'aB', 'ab'];
  const starts: number[] = [];
  let acc = 0;
  for (const g of order) {
    starts.push(acc);
    acc += p[g];
  }
  const t = { duration: reduced ? 0 : 0.5, ease: [0.2, 0.7, 0.2, 1] as const };
  const sixteenths = (v: number) => formatNumber(v * 16, 1);
  const NB = '\u00a0';
  const ratio = (
    st.mode === 'free' || Math.abs(r - 0.5) < 0.005
      ? ['9', '3', '3', '1']
      : [sixteenths(classes.AB), sixteenths(classes.Ab), sixteenths(classes.aB), sixteenths(classes.ab)]
  ).join(`${NB}:${NB}`);

  return (
    <Figure
      title="Děti dvou rodičů AaBb"
      controlsPosition="top"
      controls={<LinkControls st={st} onChange={onChange} idPrefix="ds" />}
      caption="Oba rodiče jsou AaBb jako v panelu výše: A a B zdědili spolu od jednoho svého rodiče. Řádky jsou vajíčka matky, sloupce spermie otce. Každý řádek a sloupec je tak široký, jak častá je daná gameta – plocha políčka je pravděpodobnost dítěte. Šrafování = projeví se B, barevná výplň = projeví se A. Nastavení nahoře je společné s panelem výše."
    >
      <div className={s.cq}>
      <div className={s.dihybrid}>
        <div ref={ref} className={s.dihybridSquare}>
          <svg width={W} height={W} viewBox={`0 0 ${W} ${W}`} role="img" aria-label={`Čtverec 4 × 4. Poměr fenotypů A i B : jen A : jen B : ani jedno = ${ratio} (v šestnáctinách).`}>
            <defs>
              <pattern id={hatchId} width={7} height={7} patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
                <rect width={2.4} height={7} style={{ fill: 'var(--accent)' }} opacity={0.5} />
              </pattern>
            </defs>
            {order.map((g, i) => {
              const size = p[g] * S;
              const visible = size >= 12;
              const fs = size < 26 ? 10 : 12;
              return (
                <g key={g}>
                  <motion.g initial={false} animate={{ opacity: visible ? 1 : 0 }} transition={t}>
                    <motion.g initial={false} animate={{ x: HD + (starts[i] + p[g] / 2) * S, y: HD / 2 }} transition={t}>
                      <text y={-2} fontSize={fs} textAnchor="middle" fontWeight={700} style={{ fill: HAP_TEXT[g], fontFamily: 'var(--font-mono)' }}>
                        {g}
                      </text>
                      <text y={12} fontSize={9.5} textAnchor="middle" style={{ fill: 'var(--ink-3)' }}>
                        {size > 30 ? formatPercent(p[g]) : ''}
                      </text>
                    </motion.g>
                    <motion.g initial={false} animate={{ x: HD / 2, y: HD + (starts[i] + p[g] / 2) * S }} transition={t}>
                      <text y={size < 26 ? 4 : 2} fontSize={fs} textAnchor="middle" fontWeight={700} style={{ fill: HAP_TEXT[g], fontFamily: 'var(--font-mono)' }}>
                        {g}
                      </text>
                      <text y={15} fontSize={9.5} textAnchor="middle" style={{ fill: 'var(--ink-3)' }}>
                        {size > 30 ? formatPercent(p[g]) : ''}
                      </text>
                    </motion.g>
                  </motion.g>
                </g>
              );
            })}
            {order.map((g1, i) =>
              order.map((g2, j) => {
                const x = HD + starts[j] * S;
                const y = HD + starts[i] * S;
                const cw = p[g2] * S;
                const chh = p[g1] * S;
                const cls = phenoClass(g1, g2);
                return (
                  <motion.g key={`${g1}${g2}`} initial={false} animate={{ x, y }} transition={t}>
                    <motion.rect
                      initial={false}
                      animate={{ width: Math.max(0, cw), height: Math.max(0, chh) }}
                      transition={t}
                      style={{ fill: cls[0] === 'A' ? 'color-mix(in oklab, var(--accent) 38%, var(--surface))' : 'var(--surface-2)' }}
                    />
                    {cls[1] === 'B' && <motion.rect initial={false} animate={{ width: Math.max(0, cw), height: Math.max(0, chh) }} transition={t} fill={`url(#${hatchId})`} />}
                    <motion.rect initial={false} animate={{ width: Math.max(0, cw), height: Math.max(0, chh) }} transition={t} fill="none" strokeWidth={1.5} style={{ stroke: 'var(--surface)' }} />
                    {cw > 40 && chh > 22 && (
                      <text x={cw / 2} y={chh / 2 + 4} fontSize={cw > 64 ? 12 : 10.5} textAnchor="middle" fontWeight={650} paintOrder="stroke" strokeWidth={3.5} style={{ fill: 'var(--ink)', stroke: 'var(--surface)', fontFamily: 'var(--font-mono)' }}>
                        {childGenotype(g1, g2)}
                      </text>
                    )}
                  </motion.g>
                );
              }),
            )}
          </svg>
        </div>
        <div className={s.dihybridSide}>
          <span className={s.chartTitle}>Fenotypy dětí</span>
          <div className={s.ratioBar} role="img" aria-label={`A i B ${formatPercent(classes.AB)}, jen A ${formatPercent(classes.Ab)}, jen B ${formatPercent(classes.aB)}, ani jedno ${formatPercent(classes.ab)}`}>
            {(['AB', 'Ab', 'aB', 'ab'] as PhenoClass[]).map((c) => (
              <motion.span key={c} className={s.ratioSeg} data-a={c[0] === 'A'} data-b={c[1] === 'B'} initial={false} animate={{ width: `${classes[c] * 100}%` }} transition={t} />
            ))}
          </div>
          <ul className={s.classList}>
            {(['AB', 'Ab', 'aB', 'ab'] as PhenoClass[]).map((c) => (
              <li key={c}>
                <span className={s.classSwatch} data-a={c[0] === 'A'} data-b={c[1] === 'B'} />
                <span className={s.className}>{CLASS_LABEL[c]}</span>
                <span className={s.classGeno}>{c === 'AB' ? 'A_B_' : c === 'Ab' ? 'A_bb' : c === 'aB' ? 'aaB_' : 'aabb'}</span>
                <span className={s.classPct}>{pctText(classes[c])}</span>
              </li>
            ))}
          </ul>
          <p className={s.ratioText}>
            Poměr v šestnáctinách: <strong className="tabular">{ratio}</strong>
          </p>
          <p className={s.resultSentence}>
            {st.mode === 'free'
              ? 'Nezávislé geny: každá ze 16 kombinací gamet je stejně pravděpodobná a vychází Mendelův poměr 9 : 3 : 3 : 1.'
              : r < 0.02
                ? 'Geny těsně vedle sebe se dědí skoro jako jeden: vychází poměr blízký 3 : 1 a kombinace „jen A“ nebo „jen B“ skoro nevzniká.'
                : 'Vazba poměr deformuje: rodičovské kombinace (A i B, ani jedno) jsou častější a nové kombinace vzácnější než 3/16.'}
          </p>
        </div>
      </div>
      </div>
    </Figure>
  );
}
