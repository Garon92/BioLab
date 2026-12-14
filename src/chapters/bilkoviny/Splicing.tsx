import { AnimatePresence, motion } from 'framer-motion';
import type { CSSProperties } from 'react';
import { Figure, Legend, StepPlayer } from '@/components';
import { useElementSize, useReducedMotionPref, useStepper } from '@/lib/hooks';
import { useSectionVisible } from '@/lib/sectionVisibility';
import { HBB_EXONS, HBB_INTRON_LENGTHS } from '@/lib/genetics/genes';
import { formatInt } from '@/lib/format';
import s from './bilkoviny.module.css';

interface Part {
  id: string;
  kind: 'exon' | 'intron';
  /** délka celého úseku včetně nepřekládaných okrajů */
  len: number;
  /** pořadí exonu / intronu od 1 */
  n: number;
  /** nepřekládaný okraj na začátku (5′ UTR) / na konci (3′ UTR) exonu */
  utrBefore?: number;
  utrAfter?: number;
}

/**
 * Nepřekládané okraje mRNA genu HBB podle referenční sekvence NM_000518.5 (628 nt, kódující část 51–494):
 * 5′ UTR 50 bází v exonu 1, 3′ UTR 134 bází v exonu 3.
 */
const UTR5 = 50;
const UTR3 = 134;

// gen HBB od místa, kde začíná přepis, po místo, kde se připojí ocas: exony (s UTR) a introny
const PARTS: Part[] = HBB_EXONS.flatMap((e, i) => {
  const first = i === 0;
  const last = i === HBB_EXONS.length - 1;
  const coding = e.to - e.from + 1;
  const exon: Part = {
    id: `e${e.exon}`,
    kind: 'exon',
    len: coding + (first ? UTR5 : 0) + (last ? UTR3 : 0),
    n: e.exon,
    utrBefore: first ? UTR5 : 0,
    utrAfter: last ? UTR3 : 0,
  };
  const intronLen = HBB_INTRON_LENGTHS[i];
  return intronLen ? [exon, { id: `i${i + 1}`, kind: 'intron' as const, len: intronLen, n: i + 1 }] : [exon];
});
const GENE_LEN = PARTS.reduce((a, p) => a + p.len, 0); // 1 608
const MRNA_LEN = PARTS.filter((p) => p.kind === 'exon').reduce((a, p) => a + p.len, 0); // 628
const CDS_LEN = HBB_EXONS.reduce((a, e) => a + e.to - e.from + 1, 0); // 444
const INTRON_LEN = GENE_LEN - MRNA_LEN; // 980
/** místa spojení exonů v hotové mRNA (počet bází od jejího začátku) */
const JUNCTIONS = PARTS.filter((p) => p.kind === 'exon')
  .slice(0, -1)
  .reduce<number[]>((acc, p) => [...acc, (acc[acc.length - 1] ?? 0) + p.len], []);

const STEPS = [
  {
    title: 'Gen HBB: exony a introny',
    text: `V hotové mRNA zůstanou jen tři úseky genu – exony. Mezi nimi jsou dva introny, dohromady ${formatInt(INTRON_LEN)} bází, víc než polovina genu. Návod na bílkovinu nese tmavá část exonů; užší okraje (UTR) se přepíšou, ale nepřekládají. Kreslíme ve skutečném měřítku.`,
  },
  {
    title: 'Přepis celého genu',
    text: `RNA polymeráza přepíše gen celý, i s introny. Vznikne nezralá pre-mRNA dlouhá ${formatInt(GENE_LEN)} bází.`,
  },
  {
    title: 'Sestřih: introny ven',
    text: `Sestřihový komplex (spliceozom) introny vystřihne a exony spojí. Zbude ${formatInt(MRNA_LEN)} bází. Návod na β-globin z nich nese ${formatInt(CDS_LEN)} – přesně ${CDS_LEN / 3} kodonů od AUG po stop kodon.`,
  },
  {
    title: 'Čepička, ocas a cesta z jádra',
    text: 'Na začátek (5′) přibude čepička, na konec (3′) ocas z asi 200 adeninů. Obojí mRNA chrání a pomáhá ribozomu. Ve skutečnosti dostane RNA čepičku hned na začátku přepisu a ocas na jeho konci, tady je kreslíme až po sestřihu. Hotová mRNA pak odplouvá jaderným pórem do cytoplazmy.',
  },
  {
    title: 'Alternativní sestřih',
    text: 'U většiny lidských genů jde exony poskládat víc způsoby. Když se jeden exon vynechá, vznikne jiná mRNA a z ní jiná bílkovina. Z jednoho genu tak může být několik bílkovin. (Obecné schéma, ne HBB.)',
  },
];

// obecný gen pro alternativní sestřih (schéma)
const ALT_PARTS: { id: string; kind: 'exon' | 'intron'; len: number; label?: string }[] = [
  { id: 'a1', kind: 'exon', len: 70, label: '1' },
  { id: 'ai1', kind: 'intron', len: 60 },
  { id: 'a2', kind: 'exon', len: 60, label: '2' },
  { id: 'ai2', kind: 'intron', len: 70 },
  { id: 'a3', kind: 'exon', len: 50, label: '3' },
  { id: 'ai3', kind: 'intron', len: 60 },
  { id: 'a4', kind: 'exon', len: 70, label: '4' },
];

export function Splicing() {
  const reduce = useReducedMotionPref();
  const animateArrow = useSectionVisible() && !reduce;
  const [wrapRef, size] = useElementSize<HTMLDivElement>();
  const narrow = size.width > 0 && size.width < 600;
  const W = narrow ? 360 : 760;
  const H = 250;
  const x0 = narrow ? 14 : 24;
  const k = (W - 2 * x0) / GENE_LEN;
  // popisky mimo tvary (čepička, ocas, pór) se na telefonu zvětší jako v Translation
  const labelK = size.width > 0 ? Math.min(1.3, Math.max(1, (0.95 * W) / size.width)) : 1;
  const stepper = useStepper({ count: STEPS.length, intervalMs: 4200, initial: 2 });
  const step = stepper.index;
  const tr = (d = 0.7, delay = 0) => (reduce ? { duration: 0 } : { duration: d, delay, ease: [0.3, 0.7, 0.3, 1] as const });

  // polohy na DNA
  let acc = 0;
  const geneX = PARTS.map((p) => {
    const xx = x0 + acc * k;
    acc += p.len;
    return xx;
  });
  // polohy exonů po sestřihu
  let accM = 0;
  const matureX: Record<string, number> = {};
  for (const p of PARTS) {
    if (p.kind === 'exon') {
      matureX[p.id] = x0 + accM * k;
      accM += p.len;
    }
  }
  const capW = 20;
  const shift = step >= 3 ? capW : 0;
  const mrnaEnd = x0 + MRNA_LEN * k + shift;
  const tailW = narrow ? 62 : 92;
  const envX = mrnaEnd + tailW + (narrow ? 26 : 46);

  const DNA_Y = 64;
  const scaleBp = narrow ? 200 : 100;
  const RNA_Y = 160;

  /** exon: kódující část vysoká, nepřekládané okraje (UTR) užší */
  const exonShape = (p: Part, y: number, h: number, hUtr: number, cls: string) => {
    const before = (p.utrBefore ?? 0) * k;
    const after = (p.utrAfter ?? 0) * k;
    const w = p.len * k;
    return (
      <>
        {before > 0 && <rect x={0} y={y - hUtr / 2} width={before + 2} height={hUtr} rx={2} className={s.exonUtr} />}
        {after > 0 && <rect x={w - after - 2} y={y - hUtr / 2} width={after + 2} height={hUtr} rx={2} className={s.exonUtr} />}
        <rect x={before} y={y - h / 2} width={w - before - after} height={h} rx={4} className={cls} />
      </>
    );
  };

  const partLabel = (p: Part, w: number) => {
    if (p.kind === 'exon') return w >= 46 ? `exon ${p.n}` : `E${p.n}`;
    return w >= 56 ? `intron ${p.n}` : `I${p.n}`;
  };

  const hbbScene = (
    <motion.g key="hbb" initial={reduce ? false : { opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={tr(0.35)}>
      {/* DNA */}
      <text x={x0} y={24} className={s.rowLabelStrong}>
        DNA – gen HBB
      </text>
      <line x1={x0 - 6} x2={x0 + GENE_LEN * k + 6} y1={DNA_Y} y2={DNA_Y} className={s.geneAxis} />
      {PARTS.map((p, i) => {
        const w = p.len * k;
        return (
          <g key={p.id}>
            {p.kind === 'exon' ? (
              <g transform={`translate(${geneX[i]} 0)`}>{exonShape(p, DNA_Y, 28, 16, s.exon)}</g>
            ) : (
              <rect x={geneX[i]} y={DNA_Y - 5} width={w} height={10} rx={2} className={s.intron} />
            )}
            <text x={geneX[i] + w / 2} y={DNA_Y - 22} textAnchor="middle" className={p.kind === 'exon' ? s.partLabel : s.partLabelMuted}>
              {partLabel(p, w)}
            </text>
            <text x={geneX[i] + w / 2} y={DNA_Y + 30} textAnchor="middle" className={s.bpLabel}>
              {narrow ? formatInt(p.len) : `${formatInt(p.len)} bp`}
            </text>
          </g>
        );
      })}

      {/* pre-mRNA → mRNA */}
      <motion.g initial={false} animate={{ opacity: step >= 1 ? 1 : 0 }} transition={tr(0.3)}>
        <text x={x0} y={RNA_Y - 40} className={s.rowLabelStrong}>
          {step >= 2
            ? narrow
              ? `mRNA – ${formatInt(MRNA_LEN)} bází`
              : `mRNA – ${formatInt(MRNA_LEN)} bází, z toho ${formatInt(CDS_LEN)} kóduje β-globin`
            : `pre-mRNA – ${formatInt(GENE_LEN)} bází`}
        </text>
        <clipPath id="splice-reveal">
          <motion.rect
            x={x0 - 4}
            y={RNA_Y - 30}
            height={80}
            initial={false}
            animate={{ width: step >= 1 ? W : 0 }}
            transition={tr(step === 1 ? 1.4 : 0.01)}
          />
        </clipPath>
        <g clipPath="url(#splice-reveal)">
          <motion.g initial={false} animate={{ x: shift }} transition={tr(0.6)}>
            {PARTS.map((p, i) => {
              const w = p.len * k;
              if (p.kind === 'intron') {
                const cut = step >= 2;
                return (
                  <g key={p.id}>
                    <motion.rect
                      x={geneX[i]}
                      y={RNA_Y - 4}
                      width={w}
                      height={8}
                      rx={2}
                      className={s.intronRna}
                      initial={false}
                      animate={{ opacity: cut ? 0 : 1, y: cut ? -36 : 0 }}
                      transition={tr(0.8)}
                    />
                    {/* vystřižená smyčka intronu („laso“) */}
                    <motion.ellipse
                      cx={geneX[i] + w / 2}
                      cy={RNA_Y - 44}
                      rx={Math.min(w / 2, 40)}
                      ry={14}
                      className={s.lariat}
                      initial={false}
                      animate={{ opacity: step === 2 && !reduce ? [0, 1, 0] : 0, y: step === 2 ? [10, 0, -16] : 0 }}
                      transition={reduce ? { duration: 0 } : { duration: 1.6, times: [0, 0.35, 1] }}
                    />
                  </g>
                );
              }
              const xx = step >= 2 ? matureX[p.id] : geneX[i];
              const codingW = (p.len - (p.utrBefore ?? 0) - (p.utrAfter ?? 0)) * k;
              return (
                <motion.g key={p.id} initial={false} animate={{ x: xx }} transition={tr(0.8, step === 2 ? 0.35 : 0)}>
                  {exonShape(p, RNA_Y, 24, 13, s.exonRna)}
                  {codingW >= 18 && (
                    <text x={(p.utrBefore ?? 0) * k + codingW / 2} y={RNA_Y + 4} textAnchor="middle" className={s.exonText}>
                      {narrow || codingW < 46 ? p.n : `exon ${p.n}`}
                    </text>
                  )}
                </motion.g>
              );
            })}
            {/* čepička a ocas */}
            <motion.g initial={false} animate={{ opacity: step >= 3 ? 1 : 0, scale: step >= 3 ? 1 : 0.3 }} transition={tr(0.5, 0.2)}>
              <path d={`M ${x0 - 4} ${RNA_Y + 9} L ${x0 - 4} ${RNA_Y - 6} Q ${x0 - 12} ${RNA_Y - 18} ${x0 - 20} ${RNA_Y - 6} L ${x0 - 20} ${RNA_Y + 9} Z`} className={s.cap} />
            </motion.g>
            <motion.g initial={false} animate={{ opacity: step >= 3 ? 1 : 0 }} transition={tr(0.5, 0.35)}>
              {/* na úzké scéně kratší, jinak by do ocasu vjela šipka k póru */}
              <text x={x0 + MRNA_LEN * k + 6} y={RNA_Y + 5} className={s.polyA}>
                {narrow ? 'AAAAA…' : 'AAAAAAAA…'}
              </text>
            </motion.g>
          </motion.g>
        </g>
        {step >= 2 && (
          <motion.g initial={reduce ? false : { opacity: 0 }} animate={{ opacity: 1 }} transition={tr(0.4, 0.8)}>
            {JUNCTIONS.map((c) => (
              <g key={c}>
                <line x1={x0 + shift + c * k} x2={x0 + shift + c * k} y1={RNA_Y + 14} y2={RNA_Y + 22} className={s.junctionTick} />
              </g>
            ))}
            <text x={x0 + shift} y={RNA_Y + 36} className={s.bpLabel}>
              {narrow ? 'spoje exonů ▲' : 'spoje exonů ▲ (v kódující části za bází 92 a 315)'}
            </text>
          </motion.g>
        )}
        {step >= 3 && (
          <motion.g initial={reduce ? false : { opacity: 0 }} animate={{ opacity: 1 }} transition={tr(0.4, 0.5)}>
            <text x={x0 - 12} y={RNA_Y - 22} textAnchor="start" className={s.tinyLabel}>
              čepička
            </text>
            <text x={mrnaEnd + 4} y={RNA_Y - 20} className={s.tinyLabel}>
              poly-A ocas
            </text>
            {/* jaderný obal s pórem */}
            <line x1={envX} x2={envX} y1={RNA_Y - 46} y2={RNA_Y - 12} className={s.envLine} />
            <line x1={envX} x2={envX} y1={RNA_Y + 12} y2={RNA_Y + 46} className={s.envLine} />
            <line x1={envX + 5} x2={envX + 5} y1={RNA_Y - 46} y2={RNA_Y - 12} className={s.envLine} />
            <line x1={envX + 5} x2={envX + 5} y1={RNA_Y + 12} y2={RNA_Y + 46} className={s.envLine} />
            <text x={envX + 2} y={RNA_Y + 62} textAnchor="middle" className={s.tinyLabel}>
              jaderný pór
            </text>
            <motion.path
              d={`M ${envX - 30} ${RNA_Y} L ${Math.min(W - 6, envX + 46)} ${RNA_Y}`}
              className={s.exportArrow}
              markerEnd="url(#splice-arrow)"
              initial={false}
              animate={animateArrow ? { pathLength: [0, 1] } : { pathLength: 1 }}
              transition={animateArrow ? { duration: 1.2, delay: 0.6, repeat: Infinity, repeatDelay: 0.8 } : { duration: 0 }}
            />
          </motion.g>
        )}
      </motion.g>

      {/* měřítko */}
      <g transform={`translate(${W - x0 - scaleBp * k} ${H - 12})`}>
        <line x1={0} x2={scaleBp * k} y1={0} y2={0} className={s.scaleBar} />
        <text x={(scaleBp * k) / 2} y={-7} textAnchor="middle" className={s.bpLabel}>
          {`${scaleBp} bp`}
        </text>
      </g>
    </motion.g>
  );

  // alternativní sestřih – obecné schéma
  const altK = (W - 2 * x0) / ALT_PARTS.reduce((a, p) => a + p.len, 0);
  let altAcc = 0;
  const altX = ALT_PARTS.map((p) => {
    const xx = x0 + altAcc * altK;
    altAcc += p.len;
    return xx;
  });
  const variant = (ids: string[]) => {
    let a = 0;
    const out: Record<string, number> = {};
    for (const id of ids) {
      const p = ALT_PARTS.find((q) => q.id === id)!;
      out[id] = x0 + a * altK;
      a += p.len;
    }
    return out;
  };
  const v1 = variant(['a1', 'a2', 'a3', 'a4']);
  const v2 = variant(['a1', 'a2', 'a4']);
  const v1End = x0 + (70 + 60 + 50 + 70) * altK;
  const v2End = x0 + (70 + 60 + 70) * altK;

  const altScene = (
    <motion.g key="alt" initial={reduce ? false : { opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={tr(0.35)}>
      <text x={x0} y={24} className={s.rowLabelStrong}>
        DNA – obecný gen se 4 exony
      </text>
      <line x1={x0 - 6} x2={W - x0 + 6} y1={DNA_Y} y2={DNA_Y} className={s.geneAxis} />
      {ALT_PARTS.map((p, i) =>
        p.kind === 'exon' ? (
          <g key={p.id}>
            <rect x={altX[i]} y={DNA_Y - 14} width={p.len * altK} height={28} rx={4} className={p.id === 'a3' ? s.exonAlt : s.exon} />
            <text x={altX[i] + (p.len * altK) / 2} y={DNA_Y + 5} textAnchor="middle" className={p.id === 'a3' ? s.exonTextAlt : s.exonText}>
              {p.label}
            </text>
          </g>
        ) : (
          <rect key={p.id} x={altX[i]} y={DNA_Y - 5} width={p.len * altK} height={10} rx={2} className={s.intron} />
        ),
      )}
      {[
        { y: 138, map: v1, end: v1End, label: 'mRNA 1 → bílkovina 1' },
        { y: 204, map: v2, end: v2End, label: 'mRNA 2 → bílkovina 2' },
      ].map((row, r) => (
        <g key={r}>
          <text x={x0} y={row.y - 22} className={s.tinyLabel}>
            {row.label}
          </text>
          {ALT_PARTS.filter((p) => p.kind === 'exon' && row.map[p.id] !== undefined).map((p, j) => {
            const from = altX[ALT_PARTS.indexOf(p)];
            return (
              <motion.g
                key={p.id}
                initial={reduce ? false : { x: from, y: DNA_Y - row.y, opacity: 0.4 }}
                animate={{ x: row.map[p.id], y: 0, opacity: 1 }}
                transition={tr(0.9, 0.25 + r * 0.5 + j * 0.08)}
              >
                <rect x={0} y={row.y - 12} width={p.len * altK} height={24} rx={4} className={p.id === 'a3' ? s.exonAlt : s.exonRna} />
                <text x={(p.len * altK) / 2} y={row.y + 4} textAnchor="middle" className={p.id === 'a3' ? s.exonTextAlt : s.exonText}>
                  {p.label}
                </text>
              </motion.g>
            );
          })}
          <text x={row.end + 10} y={row.y + 4} className={s.bpLabel}>
            {r === 0 ? 'všechny exony' : 'exon 3 vynechán'}
          </text>
        </g>
      ))}
    </motion.g>
  );

  return (
    <Figure
      title="Sestřih: introny ven, exony k sobě"
      legend={
        <Legend
          items={[
            { label: 'exon – zůstane v mRNA', color: 'var(--ink-2)' },
            { label: 'okraj exonu, který se nepřekládá (UTR)', color: 'var(--ink-3)' },
            { label: 'intron – vystřihne se', color: 'var(--surface-3)', outline: 'var(--line-strong)' },
          ]}
        />
      }
      caption="Délky exonů, intronů i nepřekládaných okrajů (UTR) genu HBB jsou ve skutečném poměru (referenční sekvence NM_000518.5). Čepička a ocas nejsou v měřítku."
    >
      <div className="bl-stack">
        <div ref={wrapRef} className={s.wideScene}>
          <svg
            viewBox={`0 0 ${W} ${H}`}
            width="100%"
            className={s.clipSvg}
            style={{ '--label-k': labelK } as CSSProperties}
            role="img"
            aria-label={`${STEPS[step].title}. ${STEPS[step].text}`}
          >
            <defs>
              <marker id="splice-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
                <path d="M 0 0 L 10 5 L 0 10 z" className={s.arrowHeadAccent} />
              </marker>
            </defs>
            <AnimatePresence mode="wait" initial={false}>
              {step < 4 ? hbbScene : altScene}
            </AnimatePresence>
          </svg>
        </div>
        <StepPlayer stepper={stepper} steps={STEPS} />
      </div>
    </Figure>
  );
}
