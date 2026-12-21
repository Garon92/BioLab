import { useId, useMemo, useState, type ReactNode } from 'react';
import { motion } from 'framer-motion';
import { Button, Figure, Icon, Legend, Segmented } from '@/components';
import { FACTS } from '@/content/facts';
import { baseColor, baseInk, type DnaBase } from '@/lib/genetics/dna';
import { useElementSize, useKeepInPlace, useReducedMotionPref } from '@/lib/hooks';
import { formatInt } from '@/lib/format';
import {
  CAPTURE_TARGETS,
  DELETION,
  DEPTH,
  EXONS,
  FEATURES,
  GENE,
  LUPA_CONTEXT,
  LUPA_HALF,
  MAX_LANES,
  PROBES,
  SPAN,
  VARIANTS,
  coverage,
  depthAt,
  detects,
  hasProbe,
  inCapture,
  simulateReads,
  variantById,
  type Detection,
  type Read,
  type SeqTest,
  type Variant,
  type VariantId,
} from './seqModel';
import s from './seq.module.css';

// ───────── texty ─────────

const TEST_LABEL: Record<SeqTest, string> = { cip: 'DNA čip', exom: 'Exom', genom: 'Celý genom' };

const TEST_INFO: Record<SeqTest, { lead: string; stats: readonly { label: string; value: string }[] }> = {
  cip: {
    lead:
      'Čip se ptá jen na předem vybraná místa – v celém genomu asi na 650 000. V tomhle úseku má pět sond. Každá zjistí jen dvojici písmen na svém místě, po jednom z každé kopie chromozomu.',
    stats: [
      { label: 'přečte', value: 'asi 650 000 vybraných míst' },
      { label: 'podíl genomu', value: 'asi 0,02 %' },
      { label: 'každé místo', value: 'změří sonda' },
    ],
  },
  exom: {
    lead:
      'Rozlámaná DNA se nejdřív „naloví“ na návnady z exonů a přečtou se jen chycené kousky, každé místo asi stokrát. Introny, zesilovače ani DNA mezi geny exom nečte.',
    stats: [
      { label: 'přečte', value: `exony ${FACTS.proteinCodingGenes.text}` },
      { label: 'podíl genomu', value: 'asi 1–2 %' },
      { label: 'každé místo', value: `asi ${DEPTH.exom}×` },
    ],
  },
  genom: {
    lead:
      'DNA se rozláme na kousky a z každého se přečte asi 150 písmen. Počítač pak čtení poskládá podle referenčního genomu. Každé místo pokryje v průměru asi 30 čtení, takže se náhodná chyba v jednom z nich přehlasuje.',
    stats: [
      { label: 'přečte', value: FACTS.genomeHaploidBp.text },
      { label: 'podíl genomu', value: 'skoro celý' },
      { label: 'každé místo', value: `asi ${DEPTH.genom}×` },
    ],
  },
};

const VARIANT_TEXT: Record<VariantId, { title: string; what: string; why: Record<SeqTest, string> }> = {
  snp: {
    title: 'Běžná varianta (SNP)',
    what: 'Jedno písmeno mimo gen. Má ji velká část lidí.',
    why: {
      cip: 'Čip má přesně tady sondu. Na takové běžné varianty se ptá – podle nich se počítá původ i příbuznost.',
      exom: 'Leží mimo exony, takže ji exom vůbec nečte.',
      genom: 'Celý genom přečte i místa mimo geny.',
    },
  },
  zes: {
    title: 'Změna v zesilovači',
    what: 'Mimo gen, v úseku, který řídí, kolik se z genu vyrábí.',
    why: {
      cip: 'Na tomhle místě čip sondu nemá.',
      exom: 'Zesilovač není exon, exom ho nečte.',
      genom: 'Celý genom ji přečte. Jestli ale opravdu mění činnost genu, často nikdo neumí říct.',
    },
  },
  exon: {
    title: 'Vzácná mutace v exonu',
    what: 'Změní bílkovinu a může způsobit dědičnou nemoc. Má ji jen tahle rodina.',
    why: {
      cip: 'Čip ji nenajde: tohle místo mezi jeho sondami není. Ptá se jen na varianty, které zná předem.',
      exom: 'Leží v exonu – přesně kvůli takovým nálezům se exom čte.',
      genom: 'Najde ji i celý genom.',
    },
  },
  del: {
    title: 'Chybějící kus DNA (delece)',
    what: 'V jedné kopii chybí celý úsek i s exonem 3.',
    why: {
      cip: 'V tak krátkém úseku čip sondu nemá. Chybějící kusy DNA hledá klinický čip s mnohem hustšími sondami, ale tak malý obvykle nenajde ani ten.',
      exom: 'Exon 3 má jen polovinu čtení. Z exomu se to dá poznat, ale ne vždy spolehlivě.',
      genom: 'V celém úseku je jen polovina čtení – jedna kopie chybí.',
    },
  },
};

const DETECTION_LABEL: Record<Detection, string> = { ano: 'najde', ne: 'nenajde', nekdy: 'jen někdy' };

/** Genotyp na sondách čipu: u běžné varianty obě písmena, jinde dvakrát totéž. */
const PROBE_GENOTYPE: Readonly<Record<number, readonly [DnaBase, DnaBase]>> = {
  48: ['A', 'G'],
  214: ['C', 'C'],
  410: ['T', 'T'],
  600: ['G', 'G'],
  930: ['A', 'A'],
};

/** výplň zesilovače (ve scéně i v legendě) – viditelná v obou motivech */
const ENHANCER_FILL = 'color-mix(in srgb, var(--ink-3) 30%, var(--surface))';

const FEATURE_LABEL: Record<string, { long: string; short: string }> = {
  zes: { long: 'zesilovač', short: 'zesilovač' },
  e1: { long: 'exon 1', short: 'E1' },
  e2: { long: 'exon 2', short: 'E2' },
  e3: { long: 'exon 3', short: 'E3' },
};

// ───────── geometrie scény (v pixelech, šířka podle kontejneru) ─────────

const PAD_X = 16;
const TOP = 10;
const LANE_H = 7;
const READ_H = 5;
const READS_H = MAX_LANES * LANE_H;
const COV_TOP = TOP + READS_H + 10;
const COV_H = 36;
/** horní mez osy pokrytí: exom ~100×, genom ~30× (ať je vidět i pokles na polovinu) */
const COV_MAX: Record<'exom' | 'genom', number> = { exom: 125, genom: 42 };
const LABEL_Y = COV_TOP + COV_H + 22;
const STRIP_Y = LABEL_Y + 24;
const EXON_H = 18;
const BADGE_Y = STRIP_Y + 36;
const HEIGHT = BADGE_Y + 16;

export function SeqReadout() {
  const keep = useKeepInPlace();
  const reduced = useReducedMotionPref();
  const [test, setTest] = useState<SeqTest>('cip');
  const [seed, setSeed] = useState(21);
  /** 0 = první vykreslení (hotové v klidu), každá akce čtenáře číslo zvýší a spustí animaci čtení */
  const [play, setPlay] = useState(0);
  const [picked, setPicked] = useState<VariantId>('exon');
  const [ref, size] = useElementSize<HTMLDivElement>();
  const clipId = `seq-cov-${useId().replace(/:/g, '')}`;

  const width = Math.max(300, size.width || 760);
  const narrow = width < 560;
  // úzký panel: lupa se otevře hned pod vybranou změnou (jinak by byla až pod všemi čtyřmi kartami, mimo dohled)
  const stacked = width < 600;
  const x = (u: number) => PAD_X + (u / SPAN) * (width - 2 * PAD_X);

  const readSet = useMemo(() => (test === 'cip' ? null : simulateReads(test, seed + (test === 'exom' ? 500 : 0))), [test, seed]);
  const cov = useMemo(() => (readSet ? coverage(readSet.reads, 4) : null), [readSet]);
  const animate = play > 0 && !reduced;

  const choose = (t: SeqTest) => {
    setTest(t);
    setPlay((p) => p + 1);
  };
  const reread = () => {
    setSeed((v) => v + 1);
    setPlay((p) => p + 1);
  };

  const covMax = COV_MAX[test === 'exom' ? 'exom' : 'genom'];
  const covY = (d: number) => COV_TOP + COV_H - (Math.min(d, covMax) / covMax) * COV_H;
  const covPath = cov
    ? `M ${x(0)} ${covY(0)} ` + cov.map((p) => `L ${x(p.x).toFixed(1)} ${covY(p.depth).toFixed(1)}`).join(' ') + ` L ${x(SPAN)} ${covY(0)} Z`
    : '';
  const refDepth = test === 'exom' ? DEPTH.exom : DEPTH.genom;

  // vybraná změna ve scéně: u jednobázové rámeček přes čtení a pokrytí (= řádky v lupě),
  // u delece čára poloviční hloubky nad chybějícím úsekem (u exomu jen tam, kde exom čte)
  const pickedV = variantById(picked);
  const pickCol = test !== 'cip' && pickedV.kind === 'snv' ? x(pickedV.pos) : null;
  const halfSpan =
    test === 'cip' || pickedV.kind !== 'del'
      ? null
      : test === 'exom'
        ? [Math.max(DELETION.start, CAPTURE_TARGETS[2].start), Math.min(DELETION.end, CAPTURE_TARGETS[2].end)]
        : [DELETION.start, DELETION.end];

  const found = VARIANTS.filter((v) => detects(test, v) === 'ano').length;
  const sceneLabel =
    `${TEST_LABEL[test]}: stylizovaný úsek genomu se zesilovačem, genem se třemi exony a čtyřmi změnami. ` +
    `Test najde ${found} ze 4 změn` +
    (test === 'cip' ? ', čte jen pět míst se sondami.' : test === 'exom' ? ', čtení leží jen na exonech.' : ', čtení pokrývají celý úsek a v deleci je jich polovina.');

  return (
    <Figure
      title="Čip, exom, nebo celý genom"
      actions={
        <Button size="sm" icon="restart" onClick={reread}>
          Přečíst znovu
        </Button>
      }
      legend={
        <Legend
          items={[
            { label: 'exon', color: 'var(--ink-2)' },
            { label: 'zesilovač', color: ENHANCER_FILL },
            test === 'cip'
              ? { label: 'sonda čipu (dvě písmena, která tam máš)', color: 'var(--ink-3)', shape: 'circle' as const }
              : { label: 'čtení (kousek DNA)', color: 'color-mix(in srgb, var(--ink-3) 55%, transparent)' },
            ...(test === 'exom' ? [{ label: 'oblast, kterou exom loví', color: 'color-mix(in srgb, var(--accent) 22%, transparent)' }] : []),
            ...(test !== 'cip' ? [{ label: 'změněné písmeno (barva podle báze)', color: 'var(--base-g)', shape: 'line' as const }] : []),
          ]}
        />
      }
      caption={
        <>
          Údaje o počtu míst, podílu genomu a pokrytí platí pro celý lidský genom, ne pro nakreslený úsek: čip Illumina GSA (verze 3) má
          654 027 míst, exom tvoří asi 1–2 % genomu a čte se obvykle asi 100×, celý genom asi 30×. Křivka pokrytí počítá všechna čtení, ne jen
          nakreslená.
        </>
      }
    >
      <div className={s.rdWrap}>
        <div className={s.rdTop}>
          <Segmented<SeqTest>
            label="Který test"
            value={test}
            onChange={choose}
            options={[
              { value: 'cip', label: 'DNA čip' },
              { value: 'exom', label: 'Exom' },
              { value: 'genom', label: 'Celý genom' },
            ]}
          />
          {/* texty všech testů v jedné buňce: výška podle nejdelšího, volba testu vedle ní neposkočí */}
          <div className={s.rdLeadBox}>
            {(Object.keys(TEST_INFO) as SeqTest[]).map((t) => (
              <p key={t} className={s.rdLead} data-ghost aria-hidden="true">
                <strong>{TEST_LABEL[t]}.</strong> {TEST_INFO[t].lead}
              </p>
            ))}
            <p className={s.rdLead} aria-live="polite">
              <strong>{TEST_LABEL[test]}.</strong> {TEST_INFO[test].lead}
            </p>
          </div>
        </div>

        <div ref={ref} className={s.rdScene}>
          <svg width="100%" height={HEIGHT} viewBox={`0 0 ${width} ${HEIGHT}`} role="img" aria-label={sceneLabel} className={s.rdSvg}>
            {/* exom: oblasti, které návnady chytí */}
            {test === 'exom' &&
              CAPTURE_TARGETS.map((t, i) => (
                <rect key={i} x={x(t.start)} y={TOP - 6} width={x(t.end) - x(t.start)} height={STRIP_Y - TOP + 6} rx={4} className={s.rdCapture} />
              ))}

            {/* čtení */}
            {readSet && (
              <g>
                {readSet.reads.map((r, i) =>
                  r.lane < 0 ? null : (
                    <ReadBar key={`${test}-${seed}-${play}-${i}`} r={r} x={x} animate={animate} />
                  ),
                )}
              </g>
            )}

            {/* pokrytí */}
            {cov && (
              <g>
                <defs>
                  <clipPath id={clipId}>
                    <motion.rect
                      key={`clip-${test}-${seed}-${play}`}
                      x={0}
                      y={COV_TOP - 4}
                      height={COV_H + 8}
                      initial={animate ? { width: 0 } : false}
                      animate={{ width }}
                      transition={animate ? { duration: 1.1, delay: 0.25, ease: 'easeOut' } : { duration: 0 }}
                    />
                  </clipPath>
                </defs>
                <line x1={x(0)} x2={x(SPAN)} y1={covY(0)} y2={covY(0)} className={s.rdAxis} />
                <g clipPath={`url(#${clipId})`}>
                  <path d={covPath} className={s.rdCov} />
                </g>
                {/* vybraná jednobázová změna: rámeček přes čtení a pokrytí (= řádky v lupě); jen obrys, ať se neplete
                    s oblastí exomu; kreslí se před popisky, aby je nepřeškrtl */}
                {pickCol !== null && (
                  <rect x={pickCol - 5} y={TOP - 4} width={10} height={COV_TOP + COV_H - TOP + 4} rx={3} className={s.rdPickCol} />
                )}
                {halfSpan && (
                  <g>
                    <line x1={x(halfSpan[0])} x2={x(halfSpan[1])} y1={covY(refDepth / 2)} y2={covY(refDepth / 2)} className={s.rdHalfLine} />
                    <text
                      x={(x(halfSpan[0]) + x(halfSpan[1])) / 2}
                      y={covY(refDepth / 2) - 3}
                      textAnchor="middle"
                      fontSize={10.5}
                      className={s.rdHalfLabel}
                    >
                      {x(halfSpan[1]) - x(halfSpan[0]) > 60 ? 'polovina' : '½'}
                    </text>
                  </g>
                )}
                <line x1={x(0)} x2={x(SPAN)} y1={covY(refDepth)} y2={covY(refDepth)} className={s.rdRefLine} />
                <text x={x(SPAN)} y={covY(refDepth) - 4} textAnchor="end" fontSize={11} className={s.rdCovLabel}>
                  {refDepth}×
                </text>
                <text x={x(0)} y={COV_TOP + 2} fontSize={11} className={s.rdCovLabel}>
                  pokrytí
                </text>
              </g>
            )}

            {/* čip: sondy jako „lízátka“ nad svými místy */}
            {test === 'cip' &&
              PROBES.map((p, i) => {
                const g = PROBE_GENOTYPE[p];
                const cy = TOP + READS_H / 2 + 6;
                return (
                  <g key={p}>
                    <line x1={x(p)} x2={x(p)} y1={cy + 9} y2={STRIP_Y - 2} className={s.rdProbeStem} />
                    <motion.g
                      key={`probe-${play}`}
                      initial={animate ? { opacity: 0, scale: 0.3 } : false}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ delay: 0.15 + i * 0.16, duration: 0.35 }}
                    >
                      <ProbeSpot cx={x(p)} cy={cy} bases={g} />
                      <text x={x(p)} y={cy - 14} textAnchor="middle" fontSize={11.5} className={s.rdProbeText}>
                        {g[0]}/{g[1]}
                      </text>
                    </motion.g>
                  </g>
                );
              })}

            {/* popisky úseků */}
            {FEATURES.map((f) => (
              <text key={f.id} x={(x(f.start) + x(f.end)) / 2} y={LABEL_Y} textAnchor="middle" fontSize={11.5} className={s.rdFeatureLabel}>
                {narrow ? FEATURE_LABEL[f.id].short : FEATURE_LABEL[f.id].long}
              </text>
            ))}

            {/* DNA: čára mezi geny, gen (introny) a promotor se šipkou */}
            <line x1={x(0)} x2={x(SPAN)} y1={STRIP_Y} y2={STRIP_Y} className={s.rdDna} />
            <line x1={x(GENE.start)} x2={x(GENE.end)} y1={STRIP_Y} y2={STRIP_Y} className={s.rdGene} />
            <path
              d={`M ${x(GENE.start)} ${STRIP_Y - 2} V ${STRIP_Y - 15} H ${x(GENE.start) + 11}`}
              className={s.rdPromoter}
            />
            <path d={`M ${x(GENE.start) + 8} ${STRIP_Y - 18.5} L ${x(GENE.start) + 13} ${STRIP_Y - 15} L ${x(GENE.start) + 8} ${STRIP_Y - 11.5} Z`} className={s.rdPromoterHead} />
            {FEATURES.map((f) =>
              f.kind === 'exon' ? (
                <rect key={f.id} x={x(f.start)} y={STRIP_Y - EXON_H / 2} width={x(f.end) - x(f.start)} height={EXON_H} rx={3} className={s.rdExon} />
              ) : (
                <rect
                  key={f.id}
                  x={x(f.start)}
                  y={STRIP_Y - 7}
                  width={x(f.end) - x(f.start)}
                  height={14}
                  rx={7}
                  className={s.rdEnhancer}
                  style={{ fill: ENHANCER_FILL }}
                />
              ),
            )}

            {/* delece: závorka pod úsekem */}
            <path
              d={`M ${x(DELETION.start)} ${STRIP_Y + 14} V ${STRIP_Y + 20} H ${x(DELETION.end)} V ${STRIP_Y + 14}`}
              className={s.rdDelBracket}
            />

            {/* čísla změn; barva podle toho, jestli je test najde */}
            {VARIANTS.map((v) => (
              <VariantBadge
                key={v.id}
                v={v}
                x={x}
                status={detects(test, v)}
                picked={picked === v.id}
                onPick={() => setPicked(v.id)}
              />
            ))}
          </svg>
        </div>

        <dl className={s.rdStats}>
          {TEST_INFO[test].stats.map((st) => (
            <div key={st.label}>
              <dt>{st.label}</dt>
              <dd>{st.value}</dd>
            </div>
          ))}
        </dl>

        <div className={stacked ? `${s.rdBottom} ${s.rdBottomStacked}` : s.rdBottom}>
          <ul className={s.rdList} aria-label="Čtyři změny v úseku a jestli je test najde">
            {VARIANTS.map((v) => {
              const st = detects(test, v);
              const t = VARIANT_TEXT[v.id];
              return (
                <li key={v.id}>
                  <button type="button" className={s.rdRow} aria-pressed={picked === v.id} onClick={(e) => {
                    keep(e.currentTarget);
                    setPicked(v.id);
                  }}>
                    <span className={s.rdNum} data-status={st} aria-hidden="true">
                      {v.num}
                    </span>
                    <span className={s.rdRowText}>
                      <span className={s.rdRowHead}>
                        <span className={s.rdRowTitle}>{t.title}</span>
                        <span className={s.rdStatus} data-status={st}>
                          <Icon name={st === 'ano' ? 'check' : st === 'ne' ? 'close' : 'warning'} size={13} />
                          {DETECTION_LABEL[st]}
                        </span>
                      </span>
                      <span className={s.rdRowWhat}>{t.what}</span>
                      <span className={s.rdRowWhy}>{t.why[test]}</span>
                    </span>
                  </button>
                  {stacked && picked === v.id && (
                    <div className={s.rdInlineLupa}>
                      <Lupa test={test} v={pickedV} reads={readSet?.reads ?? null} />
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
          {!stacked && <Lupa test={test} v={pickedV} reads={readSet?.reads ?? null} />}
        </div>
      </div>
    </Figure>
  );
}

// ───────── části scény ─────────

function ReadBar({ r, x, animate }: { r: Read; x: (u: number) => number; animate: boolean }) {
  const x1 = x(Math.max(0, r.start));
  const x2 = x(Math.min(SPAN, r.end));
  if (x2 - x1 < 1) return null;
  const y = TOP + r.lane * LANE_H;
  // čtení přiletí shora z náhodného místa a zapadne na své místo podle reference
  const seedish = (r.start * 7.31 + r.lane * 13.7) % 1;
  const delay = 0.05 + (r.start / SPAN) * 0.7 + r.lane * 0.025;
  return (
    <motion.g
      initial={animate ? { opacity: 0, x: (seedish - 0.5) * 120, y: -26 - seedish * 20 } : false}
      animate={{ opacity: 1, x: 0, y: 0 }}
      transition={{ delay, duration: 0.55, ease: [0.2, 0.7, 0.2, 1] }}
    >
      <rect x={x1} y={y} width={x2 - x1} height={READ_H} rx={1.5} className={s.rdRead} />
      {r.alts.map((a) => (
        <rect key={a.pos} x={x(a.pos) - 1.75} y={y - 0.5} width={3.5} height={READ_H + 1} rx={0.8} style={{ fill: baseColor(a.base) }} />
      ))}
    </motion.g>
  );
}

function ProbeSpot({ cx, cy, bases, r = 7.5 }: { cx: number; cy: number; bases: readonly [DnaBase, DnaBase]; r?: number }) {
  return (
    <g>
      <path d={`M ${cx} ${cy - r} A ${r} ${r} 0 0 0 ${cx} ${cy + r} Z`} style={{ fill: baseColor(bases[0]) }} />
      <path d={`M ${cx} ${cy - r} A ${r} ${r} 0 0 1 ${cx} ${cy + r} Z`} style={{ fill: baseColor(bases[1]) }} />
      <circle cx={cx} cy={cy} r={r} className={s.rdProbeRing} />
    </g>
  );
}

function VariantBadge({
  v,
  x,
  status,
  picked,
  onPick,
}: {
  v: Variant;
  x: (u: number) => number;
  status: Detection;
  picked: boolean;
  onPick: () => void;
}) {
  const cx = v.kind === 'snv' ? x(v.pos) : (x(v.start) + x(v.end)) / 2;
  const stemTop = v.kind === 'snv' ? STRIP_Y + (inExonOrEnhancer(v.pos) ? 10 : 3) : STRIP_Y + 20;
  return (
    <g className={s.rdBadge} data-status={status} data-picked={picked || undefined} onClick={onPick} aria-hidden="true">
      <line x1={cx} x2={cx} y1={stemTop} y2={BADGE_Y - 10} className={s.rdBadgeStem} />
      {v.kind === 'snv' && <circle cx={cx} cy={STRIP_Y} r={3.2} className={s.rdBadgeDot} />}
      {picked && <circle cx={cx} cy={BADGE_Y} r={13.5} className={s.rdBadgeHalo} />}
      <circle cx={cx} cy={BADGE_Y} r={10} className={s.rdBadgeCircle} />
      <text x={cx} y={BADGE_Y + 4} textAnchor="middle" fontSize={12} className={s.rdBadgeText}>
        {v.num}
      </text>
    </g>
  );
}

function inExonOrEnhancer(pos: number): boolean {
  return FEATURES.some((f) => pos >= f.start && pos <= f.end);
}

// ───────── lupa: změna zblízka ─────────

function Lupa({ test, v, reads }: { test: SeqTest; v: Variant; reads: readonly Read[] | null }) {
  const title = `Lupa: změna ${v.num}`;

  if (v.kind === 'del') {
    if (test === 'cip' || !reads) {
      return (
        <LupaBox title={title}>
          <p className={s.lpNote}>Čip v chybějícím úseku žádnou sondu nemá, takže o deleci nic neví.</p>
        </LupaBox>
      );
    }
    const inside = test === 'exom' ? sampleDepth(reads, EXONS[2].start + 8, EXONS[2].end - 8) : sampleDepth(reads, DELETION.start + 30, DELETION.end - 30);
    const outside =
      test === 'exom'
        ? (sampleDepth(reads, EXONS[0].start + 8, EXONS[0].end - 8) + sampleDepth(reads, EXONS[1].start + 8, EXONS[1].end - 8)) / 2
        : (sampleDepth(reads, 330, 640) + sampleDepth(reads, 900, 990)) / 2;
    return (
      <LupaBox title={title}>
        <div className={s.lpBars}>
          <DepthBar label={test === 'exom' ? 'exony 1 a 2' : 'okolí'} value={outside} max={Math.max(outside, inside) * 1.1} />
          <DepthBar label={test === 'exom' ? 'exon 3' : 'chybějící úsek'} value={inside} max={Math.max(outside, inside) * 1.1} accent />
        </div>
        <p className={s.lpNote}>
          Jedno písmeno se tu ukázat nedá – chybí celý kus. Prozradí ho počet čtení: z chybějící kopie žádné nepřijde, takže jich je jen asi
          polovina.
        </p>
      </LupaBox>
    );
  }

  const ctx = LUPA_CONTEXT[v.id as keyof typeof LUPA_CONTEXT];

  if (test === 'cip') {
    const probe = hasProbe(v.pos);
    return (
      <LupaBox title={title}>
        {probe ? (
          <>
            <div className={s.lpChip}>
              <svg width={40} height={40} viewBox="0 0 40 40" aria-hidden="true">
                <ProbeSpot cx={20} cy={20} r={16} bases={PROBE_GENOTYPE[v.pos]} />
              </svg>
              <span className={s.lpChipText}>
                sonda přečte <strong className="mono">{PROBE_GENOTYPE[v.pos].join('/')}</strong>
              </span>
            </div>
            <p className={s.lpNote}>
              Máš tu od jednoho rodiče <span className="mono">{v.ref}</span> a od druhého <span className="mono">{v.alt}</span>. Víc čip o okolí
              neví – zbytek úseku nečte.
            </p>
          </>
        ) : (
          <p className={s.lpNote}>Tady čip sondu nemá. Změnu nevidí, ať je jakkoli důležitá.</p>
        )}
      </LupaBox>
    );
  }

  if (test === 'exom' && !inCapture(v.pos)) {
    return (
      <LupaBox title={title}>
        <RefRow ctx={ctx} />
        <p className={s.lpNote}>Sem exom žádná čtení nepřinese – tohle místo se nečte.</p>
      </LupaBox>
    );
  }

  const rows = (reads ?? []).filter((r) => r.lane >= 0 && r.start <= v.pos && v.pos < r.end).sort((a, b) => a.lane - b.lane);
  const withAlt = rows.filter((r) => r.alts.some((a) => a.pos === v.pos)).length;
  return (
    <LupaBox title={title}>
      <div className={s.lpGrid} role="img" aria-label={`Reference a ${rows.length} čtení přes změnu ${v.num}; změněné písmeno ${v.alt} nese ${withAlt} z nich.`}>
        <RefRow ctx={ctx} />
        {rows.map((r, i) => {
          const alt = r.alts.some((a) => a.pos === v.pos);
          return (
            <div key={i} className={s.lpRow} aria-hidden="true">
              {Array.from(ctx).map((ch, k) => {
                const p = v.pos - LUPA_HALF + k;
                const on = r.start <= p && p < r.end;
                if (!on) return <span key={k} className={s.lpEmpty} />;
                const letter = k === LUPA_HALF && alt ? v.alt : ch;
                const isAlt = k === LUPA_HALF && alt;
                return (
                  <span
                    key={k}
                    className={k === LUPA_HALF ? s.lpCenter : s.lpCell}
                    data-alt={isAlt || undefined}
                    style={isAlt ? { background: baseColor(letter), color: baseInk(letter) } : undefined}
                  >
                    {letter}
                  </span>
                );
              })}
            </div>
          );
        })}
      </div>
      <p className={s.lpNote}>
        Změněné písmeno <span className="mono">{v.alt}</span> místo <span className="mono">{v.ref}</span> nese {formatInt(withAlt)} z{' '}
        {formatInt(rows.length)} ukázaných čtení – zhruba polovina, protože změna je jen v jedné ze dvou kopií.
      </p>
    </LupaBox>
  );
}

function LupaBox({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className={s.lpBox}>
      <span className={s.lpTitle}>
        <Icon name="eye" size={15} /> {title}
      </span>
      {children}
    </div>
  );
}

function RefRow({ ctx }: { ctx: string }) {
  return (
    <div className={s.lpRow} data-ref aria-hidden="true">
      {Array.from(ctx).map((ch, k) => (
        <span key={k} className={k === LUPA_HALF ? s.lpCenter : s.lpCell}>
          {ch}
        </span>
      ))}
      <span className={s.lpRefLabel}>reference</span>
    </div>
  );
}

function DepthBar({ label, value, max, accent }: { label: string; value: number; max: number; accent?: boolean }) {
  return (
    <div className={s.lpBar}>
      <span className={s.lpBarLabel}>{label}</span>
      <span className={s.lpBarTrack}>
        <span className={s.lpBarFill} data-accent={accent || undefined} style={{ width: `${(value / max) * 100}%` }} />
      </span>
      <span className={s.lpBarValue}>asi {formatInt(value)}×</span>
    </div>
  );
}

function sampleDepth(reads: readonly Read[], from: number, to: number): number {
  let sum = 0;
  let n = 0;
  for (let p = from; p <= to; p += 4) {
    sum += depthAt(reads, p);
    n++;
  }
  return n ? sum / n : 0;
}
