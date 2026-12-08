import { motion } from 'framer-motion';
import { ChapterLink, ChromosomeGlyph, Pill, Term } from '@/components';
import type { ChapterId } from '@/content/chapters';
import { chromosome, type ChromosomeInfo } from '@/lib/genetics/chromosomes';
import { INHERITANCE_LABEL, type InheritancePattern, type NotableGene } from '@/lib/genetics/genes';
import { solid } from '@/lib/genetics/meiosis';
import { formatInt, formatMb, formatNumber, formatPercent } from '@/lib/format';
import { useElementSize, useReducedMotionPref } from '@/lib/hooks';
import { GENOME_MB, geneDensity, parseBand, shapeText, sortedGenes, stretchedCm } from './data';
import { rulerStep, spreadLabels, spreadSpans } from './karyoLayout';
import s from './chromozomy.module.css';

const PATTERN_CHAPTER: Partial<Record<InheritancePattern, ChapterId>> = {
  AR: 'dominance',
  AD: 'dominance',
  kodominance: 'dominance',
  'polygenní': 'dominance',
  XR: 'rodokmen',
  Y: 'zajimavosti',
};

type Origin = 'mom' | 'dad';

interface BigProps {
  c: ChromosomeInfo;
  homologs: Origin[];
  genes: NotableGene[];
  gene: string;
  onGene: (symbol: string) => void;
}

/** šířka štítku s názvem genu (písmo mono 11 px) */
const tagWidth = (symbol: string) => symbol.length * 7.1 + 10;

function rulerTicks(lengthMb: number): number[] {
  const step = rulerStep(lengthMb);
  const out: number[] = [];
  for (let v = 0; v <= lengthMb + 1e-6; v += step) out.push(v);
  return out;
}

export function ChromosomeDetail({
  id,
  sex,
  gene,
  onGene,
}: {
  id: string;
  sex: 'F' | 'M';
  gene: string;
  onGene: (symbol: string) => void;
}) {
  const [ref, size] = useElementSize<HTMLDivElement>();
  const narrow = size.width > 0 && size.width < 440;
  const c = chromosome(id);
  const genes = sortedGenes(id);
  const homologs: Origin[] = id === 'Y' ? ['dad'] : id === 'X' && sex === 'M' ? ['mom'] : ['mom', 'dad'];
  const shape = shapeText(c);

  const sexNote =
    id === 'Y' ? (
      <>Chromozom Y má jen muž a vždy ho dostal od otce. Nese gen SRY, který spouští vývoj varlat.</>
    ) : id === 'X' && sex === 'M' ? (
      <>
        Muž má jen jeden X, a to od matky. Geny na X (kromě krátkých koncových úseků společných s Y) má tedy jen jednou, takže se u něj
        projeví i <Term id="recesivni">recesivní</Term> alela.
      </>
    ) : id === 'X' ? (
      <>
        Žena má dva X, od každého rodiče jeden. V každé buňce je ale jeden z nich většinou umlčený{' '}
        <span className={s.nowrap}>
          (<Term id="x-inaktivace">inaktivace X</Term>).
        </span>
      </>
    ) : null;

  const big = { c, homologs, genes, gene, onGene };

  return (
    <div className={s.detail} ref={ref}>
      <div className="visually-hidden" aria-live="polite">
        Vybrán chromozom {id}: {formatMb(c.lengthMb)}, asi {formatInt(c.genesApprox)} genů pro bílkoviny.
      </div>
      <div className={s.detailHead}>
        <h3 className={s.detailTitle}>Chromozom {id}</h3>
        <Pill tone="accent">{c.kind === 'autozom' ? 'autozom' : 'pohlavní chromozom'}</Pill>
      </div>
      <dl className={s.stats}>
        <div className={s.stat}>
          <dt>délka</dt>
          <dd>{formatMb(c.lengthMb)}</dd>
        </div>
        <div className={s.stat}>
          <dt>podíl genomu</dt>
          <dd>{formatPercent(c.lengthMb / GENOME_MB, 1)}</dd>
        </div>
        <div className={s.stat}>
          <dt>geny pro bílkoviny</dt>
          <dd>≈&nbsp;{formatInt(c.genesApprox)}</dd>
        </div>
        <div className={s.stat}>
          <dt>DNA natažená</dt>
          <dd>≈&nbsp;{formatNumber(stretchedCm(c), 1)}&nbsp;cm</dd>
        </div>
        <div className={s.stat}>
          <dt>kopií v buňce</dt>
          <dd>{homologs.length}</dd>
        </div>
        {/* hustota místo „akrocentrický ano/ne“: to říká řádek Tvar hned pod tabulkou */}
        <div className={s.stat}>
          <dt>geny na 1 Mb</dt>
          <dd>≈&nbsp;{formatNumber(geneDensity(c), 1)}</dd>
        </div>
      </dl>
      {/* základ procent musí být vidět i na dotykové obrazovce (title by tam nikdo neviděl) */}
      <p className={s.statsNote}>
        Podíl genomu počítáme z jedné sady chromozomů 1–22, X a Y (celkem {formatInt(GENOME_MB)}&nbsp;Mb).
      </p>
      <p className={s.shape}>
        <strong>
          Tvar: {c.acrocentric ? <Term id="akrocentricky">{shape.title}</Term> : shape.title}
          {shape.term && (
            <>
              {' '}
              (<Term id="metacentricky">{shape.term}</Term>)
            </>
          )}
          .
        </strong>{' '}
        {shape.text}
      </p>
      {sexNote && <p className={s.sexNote}>{sexNote}</p>}

      <div className={narrow ? s.detailBodyNarrow : s.detailBody}>
        {narrow ? <BigHorizontal {...big} /> : <BigVertical {...big} />}
        <ul className={s.geneList} aria-label={`Známé geny na chromozomu ${id}`}>
          {genes.map((g) => {
            const sel = g.symbol === gene;
            return (
              <li key={g.symbol} className={s.geneItem} data-selected={sel}>
                <button type="button" className={s.geneBtn} aria-pressed={sel} onClick={() => onGene(g.symbol)}>
                  <span className={s.geneSym}>{g.symbol}</span>
                  <span className={s.geneBand}>{g.band}</span>
                  <span className={s.geneTrait}>{g.traitCs}</span>
                </button>
                {sel && <GeneMore g={g} />}
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}

function useEnter() {
  const reduced = useReducedMotionPref();
  return {
    initial: { opacity: 0, y: reduced ? 0 : 8 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: reduced ? 0 : 0.35, ease: [0.2, 0.7, 0.2, 1] as const },
  };
}

/** Velký chromozom na výšku (široký panel): pravítko vlevo, geny vpravo. */
function BigVertical({ c, homologs, genes, gene, onGene }: BigProps) {
  const VB_W = 214;
  const VB_H = 330;
  const Y0 = 20;
  const L = 292;
  const W = 18;
  const LABEL_X = 128;
  const xs = homologs.length === 2 ? [72, 98] : [85];
  const right = xs[xs.length - 1] + W / 2 + 2;
  const yOf = (mb: number) => Y0 + (mb / c.lengthMb) * L;
  const labelYs = spreadLabels(
    genes.map((g) => yOf(g.positionMb)),
    18,
    Y0 + 4,
    Y0 + L - 4,
  );
  const cenY = Y0 + c.centromere * L;
  const enter = useEnter();

  return (
    <svg className={s.detailSvg} viewBox={`0 0 ${VB_W} ${VB_H}`} role="img" aria-label={bigLabel(c, genes)}>
      <motion.g key={`${c.id}-${homologs.join('')}`} {...enter}>
        <line x1={30} x2={30} y1={Y0} y2={Y0 + L} strokeWidth={1} style={{ stroke: 'var(--axis)' }} />
        {rulerTicks(c.lengthMb).map((v) => (
          <g key={v}>
            <line x1={26} x2={30} y1={yOf(v)} y2={yOf(v)} strokeWidth={1} style={{ stroke: 'var(--axis)' }} />
            <text x={23} y={yOf(v) + 3.5} fontSize={9.5} textAnchor="end" className={s.rulerText}>
              {formatInt(v)}
            </text>
          </g>
        ))}
        <text x={30} y={Y0 - 8} fontSize={9.5} textAnchor="middle" className={s.rulerText}>
          Mb
        </text>
        <text x={48} y={Y0 + (c.centromere * L) / 2 + 4} fontSize={12} textAnchor="middle" className={s.armText}>
          p
        </text>
        <text x={48} y={cenY + ((1 - c.centromere) * L) / 2 + 4} fontSize={12} textAnchor="middle" className={s.armText}>
          q
        </text>
        <line x1={41} x2={55} y1={cenY} y2={cenY} strokeWidth={1} strokeDasharray="2 2" style={{ stroke: 'var(--ink-3)' }} />

        {homologs.map((o, i) => (
          <ChromosomeGlyph
            key={o}
            chromatids={[solid(o)]}
            centromere={c.centromere}
            length={L}
            width={W}
            x={xs[i]}
            y={Y0}
            anchor="top"
            bands={`chr${c.id}`}
          />
        ))}

        {genes.map((g, i) => {
          const sel = g.symbol === gene;
          const yd = yOf(g.positionMb);
          const yl = labelYs[i];
          return (
            <g key={g.symbol} className={s.geneMark} onClick={() => onGene(g.symbol)} aria-hidden="true">
              {xs.map((x) => (
                <rect
                  key={x}
                  x={x - W / 2 - 2}
                  y={yd - (sel ? 2 : 1.25)}
                  width={W + 4}
                  height={sel ? 4 : 2.5}
                  rx={1}
                  style={{ fill: sel ? 'var(--accent)' : 'var(--ink)', opacity: sel ? 1 : 0.75 }}
                />
              ))}
              <path
                d={`M ${right} ${yd} H ${right + 6} L ${LABEL_X - 6} ${yl} H ${LABEL_X - 3}`}
                fill="none"
                strokeWidth={sel ? 1.6 : 1}
                style={{ stroke: sel ? 'var(--accent)' : 'var(--ink-3)' }}
              />
              <GeneTag x={LABEL_X - 3} y={yl - 9} symbol={g.symbol} sel={sel} />
            </g>
          );
        })}
      </motion.g>
    </svg>
  );
}

/** Velký chromozom naležato (úzký panel): pravítko nahoře, geny pod chromozomem. */
function BigHorizontal({ c, homologs, genes, gene, onGene }: BigProps) {
  const VB_W = 330;
  const X0 = 16;
  // vpravo zbývá místo na „Mb“ i u většího písma pravítka (na telefonu je obrázek zmenšený)
  const L = 294;
  const W = 16;
  const ys = homologs.length === 2 ? [46, 68] : [46];
  const bottom = ys[ys.length - 1] + W / 2 + 2;
  const tagY = bottom + 22;
  const VB_H = tagY + 22;
  const xOf = (mb: number) => X0 + (mb / c.lengthMb) * L;
  const centers = spreadSpans(
    genes.map((g) => ({ at: xOf(g.positionMb), width: tagWidth(g.symbol) })),
    6,
    4,
    VB_W - 4,
  );
  const cenX = X0 + c.centromere * L;
  const enter = useEnter();

  return (
    <svg className={s.detailSvgWide} viewBox={`0 0 ${VB_W} ${VB_H}`} role="img" aria-label={bigLabel(c, genes)}>
      <motion.g key={`${c.id}-${homologs.join('')}`} {...enter}>
        <line x1={X0} x2={X0 + L} y1={16} y2={16} strokeWidth={1} style={{ stroke: 'var(--axis)' }} />
        {rulerTicks(c.lengthMb).map((v) => (
          <g key={v}>
            <line x1={xOf(v)} x2={xOf(v)} y1={16} y2={20} strokeWidth={1} style={{ stroke: 'var(--axis)' }} />
            <text x={xOf(v)} y={11} fontSize={10.5} textAnchor="middle" className={s.rulerText}>
              {formatInt(v)}
            </text>
          </g>
        ))}
        <text x={X0 + L + 6} y={19.5} fontSize={10.5} className={s.rulerText}>
          Mb
        </text>
        <text x={X0 + (c.centromere * L) / 2} y={33} fontSize={11.5} textAnchor="middle" className={s.armText}>
          p
        </text>
        <text x={cenX + ((1 - c.centromere) * L) / 2} y={33} fontSize={11.5} textAnchor="middle" className={s.armText}>
          q
        </text>
        <line x1={cenX} x2={cenX} y1={24} y2={35} strokeWidth={1} strokeDasharray="2 2" style={{ stroke: 'var(--ink-3)' }} />

        {homologs.map((o, i) => (
          <ChromosomeGlyph
            key={o}
            chromatids={[solid(o)]}
            centromere={c.centromere}
            length={L}
            width={W}
            x={cenX}
            y={ys[i]}
            orientation="horizontal"
            bands={`chr${c.id}`}
          />
        ))}

        {genes.map((g, i) => {
          const sel = g.symbol === gene;
          const xd = xOf(g.positionMb);
          const xl = centers[i];
          const tw = tagWidth(g.symbol);
          return (
            <g key={g.symbol} className={s.geneMark} onClick={() => onGene(g.symbol)} aria-hidden="true">
              {ys.map((y) => (
                <rect
                  key={y}
                  x={xd - (sel ? 2 : 1.25)}
                  y={y - W / 2 - 2}
                  width={sel ? 4 : 2.5}
                  height={W + 4}
                  rx={1}
                  style={{ fill: sel ? 'var(--accent)' : 'var(--ink)', opacity: sel ? 1 : 0.75 }}
                />
              ))}
              <path
                d={`M ${xd} ${bottom} V ${bottom + 4} L ${xl} ${tagY - 12} V ${tagY - 9}`}
                fill="none"
                strokeWidth={sel ? 1.6 : 1}
                style={{ stroke: sel ? 'var(--accent)' : 'var(--ink-3)' }}
              />
              <GeneTag x={xl - tw / 2} y={tagY - 9} symbol={g.symbol} sel={sel} />
            </g>
          );
        })}
      </motion.g>
    </svg>
  );
}

function GeneTag({ x, y, symbol, sel }: { x: number; y: number; symbol: string; sel: boolean }) {
  return (
    <>
      <rect
        x={x}
        y={y}
        width={tagWidth(symbol)}
        height={18}
        rx={5}
        strokeWidth={1}
        style={{ fill: sel ? 'var(--accent)' : 'var(--surface)', stroke: sel ? 'var(--accent)' : 'var(--line-strong)' }}
      />
      <text x={x + 5} y={y + 13} fontSize={11} className={s.geneMarkText} data-selected={sel}>
        {symbol}
      </text>
    </>
  );
}

function bigLabel(c: ChromosomeInfo, genes: NotableGene[]): string {
  return `Chromozom ${c.id} zvětšený, vyznačené geny: ${genes.map((g) => `${g.symbol} (${g.band})`).join(', ')}`;
}

function GeneMore({ g }: { g: NotableGene }) {
  const band = parseBand(g.band);
  const chapter = g.pattern ? PATTERN_CHAPTER[g.pattern] : undefined;
  return (
    <div className={s.geneMore}>
      <p className={s.geneName}>{g.nameCs.charAt(0).toUpperCase() + g.nameCs.slice(1)}</p>
      <dl className={s.geneFacts}>
        {g.pattern && (
          <div>
            <dt>Dědičnost</dt>
            <dd>
              {INHERITANCE_LABEL[g.pattern]}
              {chapter && (
                <>
                  {' · '}
                  <ChapterLink to={chapter} />
                </>
              )}
            </dd>
          </div>
        )}
        <div>
          <dt>Poloha</dt>
          <dd>
            {band ? (
              <>
                <span className="mono">{g.band}</span> = chromozom {band.chr}, {band.arm === 'p' ? 'krátké' : 'dlouhé'} raménko {band.arm},
                proužek {band.rest}; asi {formatNumber(g.positionMb, 1)}&nbsp;Mb od konce raménka p
              </>
            ) : (
              <span className="mono">{g.band}</span>
            )}
          </dd>
        </div>
      </dl>
    </div>
  );
}
