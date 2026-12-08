import { motion, useInView } from 'framer-motion';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Figure, Segmented, Switch } from '@/components';
import { useInterval, useReducedMotionPref } from '@/lib/hooks';
import { baseColor, baseInk, complement } from '@/lib/genetics/dna';
import { formatInt } from '@/lib/format';
import s from './mutace.module.css';

type SourceId = 'kopie' | 'chemie' | 'uv' | 'kour' | 'zareni' | 'kyslik';
type Phase = 'damage' | 'repair' | 'fail';

interface BaseMark {
  strand: 0 | 1;
  i: number;
  kind: 'damage' | 'new' | 'mutation' | 'methyl' | 'oxo';
}

interface Frame {
  top: string;
  bottom: string;
  marks?: BaseMark[];
  /** dvojice bází, mezi kterými nejsou vodíkové můstky */
  unpaired?: number[];
  /** spojené sousední báze na horním vlákně (dimer) */
  dimer?: [number, number];
  /** objemný chemický přívěsek u báze horního vlákna */
  adduct?: number;
  /** zlom obou vláken za bází s tímto indexem; posun polovin od sebe */
  breakAfter?: { i: number; gap: number };
  /** vystřižený úsek (vlákno, od, do) – nejdřív se ukáže mezera, pak doplnění */
  excise?: { strand: 0 | 1; from: number; to: number };
  /** tady se ztratil pár bází (červená čárka před bází s tímto indexem) */
  lostAt?: number;
  /** popisky vláken jen pro tento krok (jinak platí popisky zdroje) */
  strands?: [string, string];
  label: string;
}

interface Source {
  id: SourceId;
  name: string;
  short: string;
  icon: ReactNode;
  damage: string;
  repairName: string;
  repair: string;
  fail: string;
  disease?: string;
  /** popisky vláken (horní, dolní) */
  strands?: [string, string];
  frames: Record<Phase, Frame>;
  /** varianta pro methylovaný cytosin (jen u samovolných změn) */
  alt?: { label: string; damage: string; repair: string; fail: string; frames: Record<Phase, Frame> };
}

const ICON = {
  copy: (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
      <rect x="4" y="7" width="11" height="13" rx="2" fill="none" stroke="currentColor" strokeWidth="1.8" />
      <path d="M9 4h9a2 2 0 0 1 2 2v11" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  ),
  flask: (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
      <path d="M9.5 3.5h5M10.5 3.5v6L5 18.5a1.5 1.5 0 0 0 1.3 2.2h11.4a1.5 1.5 0 0 0 1.3-2.2l-5.5-9v-6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
    </svg>
  ),
  sun: (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
      <circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" strokeWidth="1.8" />
      <path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  ),
  smoke: (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
      <rect x="3" y="15" width="15" height="4" rx="1" fill="none" stroke="currentColor" strokeWidth="1.8" />
      <path d="M18 15v4M8 11c0-2 2-2 2-4s-2-2-2-4M13 11c0-2 2-2 2-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  ),
  ray: (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
      <circle cx="12" cy="12" r="2" fill="currentColor" />
      <path d="M12 4.5a7.5 7.5 0 0 1 6.5 3.75L14 11M5.5 8.25A7.5 7.5 0 0 1 12 4.5M5.5 8.25 10 11M12 19.5a7.5 7.5 0 0 0 6.5-3.75L14 13M12 19.5a7.5 7.5 0 0 1-6.5-3.75L10 13" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
    </svg>
  ),
  oxygen: (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
      <circle cx="10" cy="13" r="5.5" fill="none" stroke="currentColor" strokeWidth="1.8" />
      <circle cx="17.5" cy="6.5" r="2" fill="currentColor" />
    </svg>
  ),
};

const t8 = (top: string) => ({ top, bottom: complement(top) });

const SOURCES: Source[] = [
  {
    id: 'kopie',
    name: 'Chyba při kopírování',
    short: 'kopírování',
    icon: ICON.copy,
    damage: 'DNA polymeráza se při stavbě nového vlákna splete zhruba jednou na 100 000 bází. Tady dala G naproti T.',
    repairName: 'kontrolní čtení a oprava chybného párování',
    repair: 'Většinu chyb polymeráza hned sama vrátí. Co jí uteče, najde oprava chybného párování: vystřihne kus nového vlákna a postaví ho znovu. Nakonec zbude asi 1 chyba na miliardu bází.',
    fail: 'Když chyba unikne, při dalším kopírování se G spáruje s C. Z páru T–A je natrvalo C–G.',
    disease: 'Lynchův syndrom: dědičná porucha opravy chybného párování (např. gen MLH1) zvyšuje riziko rakoviny tlustého střeva.',
    strands: ['předloha (staré vlákno)', 'nově postavené vlákno'],
    frames: {
      damage: { ...t8('ACGTTAGC'), bottom: 'TGCGATCG', marks: [{ strand: 1, i: 3, kind: 'damage' }], unpaired: [3], label: 'G naproti T: chybné párování' },
      repair: { ...t8('ACGTTAGC'), excise: { strand: 1, from: 1, to: 5 }, marks: [1, 2, 3, 4, 5].map((i) => ({ strand: 1 as const, i, kind: 'new' as const })), label: 'nové vlákno opravené' },
      // po dalším kopírování: vlákno s G slouží jako předloha a proti G vznikne nové vlákno s C (původní předloha se nemění)
      fail: {
        ...t8('ACGCTAGC'),
        marks: [{ strand: 0, i: 3, kind: 'mutation' }, { strand: 1, i: 3, kind: 'mutation' }],
        strands: ['nové vlákno z dalšího kopírování', 'vlákno s chybou jako předloha'],
        label: 'po dalším kopírování: C–G místo T–A',
      },
    },
  },
  {
    id: 'chemie',
    name: 'Samovolná chemická změna',
    short: 'samovolně',
    icon: ICON.flask,
    damage: 'Cytosin občas sám od sebe ztratí aminoskupinu (deaminace) a změní se na uracil – bázi, která do DNA nepatří.',
    repairName: 'vystřižení báze (BER)',
    repair: 'Enzym pozná, že uracil v DNA nemá co dělat, vystřihne ho a polymeráza doplní správný cytosin podle druhého vlákna.',
    fail: 'Když se U nestihne opravit, při kopírování se k němu přiloží A. Z páru C–G je natrvalo T–A.',
    frames: {
      damage: { ...t8('TACGATCA'), top: 'TAUGATCA', marks: [{ strand: 0, i: 2, kind: 'damage' }], unpaired: [2], label: 'C → U (deaminace)' },
      repair: { ...t8('TACGATCA'), excise: { strand: 0, from: 2, to: 2 }, marks: [{ strand: 0, i: 2, kind: 'new' }], label: 'U vystřižen, doplněn C' },
      fail: { ...t8('TATGATCA'), marks: [{ strand: 0, i: 2, kind: 'mutation' }, { strand: 1, i: 2, kind: 'mutation' }], label: 'po kopírování: T–A místo C–G' },
    },
    alt: {
      label: 'Methylovaný cytosin (místo CpG)',
      damage: 'V místech CpG (C následované G) buňka cytosiny často označuje methylovou skupinou. Když takový cytosin ztratí aminoskupinu, nevznikne uracil, ale rovnou thymin.',
      repair: 'Thymin je normální báze DNA, takže chybu pozná jen podle špatného páru T–G. Opravují ji specializované enzymy, ale méně spolehlivě.',
      fail: 'Po kopírování je z C–G natrvalo T–A. Proto jsou místa CpG nejčastěji mutovaná místa v genomu a záměna C→T je nejčastější bodová mutace.',
      frames: {
        damage: { ...t8('TACGATCA'), top: 'TATGATCA', marks: [{ strand: 0, i: 2, kind: 'damage' }], unpaired: [2], label: 'methyl-C → T (páruje se špatně s G)' },
        repair: { ...t8('TACGATCA'), excise: { strand: 0, from: 2, to: 2 }, marks: [{ strand: 0, i: 2, kind: 'new' }, { strand: 0, i: 2, kind: 'methyl' }], label: 'T vyměněn za C' },
        fail: { ...t8('TATGATCA'), marks: [{ strand: 0, i: 2, kind: 'mutation' }, { strand: 1, i: 2, kind: 'mutation' }], label: 'po kopírování: T–A místo C–G' },
      },
    },
  },
  {
    id: 'uv',
    name: 'UV záření',
    short: 'UV',
    icon: ICON.sun,
    damage: 'Ultrafialové světlo spojí dvě sousední báze T nebo C na stejném vlákně – vznikne dimer, nejčastěji ze dvou thyminů. Tady je to dvojice T a C. Vlákno se zkroutí a polymeráza přes něj špatně čte. Týká se hlavně kůže.',
    repairName: 'vystřižení nukleotidů (NER)',
    repair: 'Oprava vystřihne celý kousek vlákna kolem dimeru (u člověka asi 30 bází) a polymeráza ho postaví znovu.',
    fail: 'Cytosin v dimeru se snadno změní na uracil a polymeráza k němu při kopírování přiloží A. Z C–G je natrvalo T–A. Právě záměna C→T v místě dimeru je typická stopa slunce v DNA kožních nádorů.',
    disease: 'Xeroderma pigmentosum: lidé s nefunkční opravou NER se na slunci velmi snadno spálí a mají mnohonásobně vyšší riziko rakoviny kůže.',
    frames: {
      damage: { ...t8('CATCGACA'), dimer: [2, 3], unpaired: [2, 3], marks: [{ strand: 0, i: 2, kind: 'damage' }, { strand: 0, i: 3, kind: 'damage' }], label: 'dimer T–C' },
      repair: { ...t8('CATCGACA'), excise: { strand: 0, from: 0, to: 6 }, marks: [0, 1, 2, 3, 4, 5, 6].map((i) => ({ strand: 0 as const, i, kind: 'new' as const })), label: 'úsek vystřižen a postaven znovu' },
      fail: { ...t8('CATTGACA'), marks: [{ strand: 0, i: 3, kind: 'mutation' }, { strand: 1, i: 3, kind: 'mutation' }], label: 'po kopírování: T–A místo C–G' },
    },
  },
  {
    id: 'kour',
    name: 'Chemické látky z kouře',
    short: 'kouř',
    icon: ICON.smoke,
    damage: 'Z látek v tabákovém kouři (třeba benzo[a]pyrenu) vznikají v těle molekuly, které se pevně přichytí na bázi G. Taková objemná „boule“ deformuje dvoušroubovici.',
    repairName: 'vystřižení nukleotidů (NER)',
    repair: 'Stejně jako u UV: oprava vystřihne kus vlákna s přichycenou látkou a polymeráza ho doplní.',
    fail: 'Naproti poškozenému G vloží polymeráza často A. Po dalším kopírování je z G–C pár T–A – záměna G→T je typická stopa kouření v DNA nádorů plic.',
    frames: {
      damage: { ...t8('CAGGTCAA'), adduct: 2, unpaired: [2], marks: [{ strand: 0, i: 2, kind: 'damage' }], label: 'látka z kouře přichycená na G' },
      repair: { ...t8('CAGGTCAA'), excise: { strand: 0, from: 0, to: 6 }, marks: [0, 1, 2, 3, 4, 5, 6].map((i) => ({ strand: 0 as const, i, kind: 'new' as const })), label: 'úsek vystřižen a postaven znovu' },
      fail: { ...t8('CATGTCAA'), marks: [{ strand: 0, i: 2, kind: 'mutation' }, { strand: 1, i: 2, kind: 'mutation' }], label: 'G–C → T–A' },
    },
  },
  {
    id: 'zareni',
    name: 'Ionizující záření',
    short: 'záření',
    icon: ICON.ray,
    damage: 'Rentgenové a gama záření nebo radon dokážou přerazit obě vlákna DNA naráz. Dvouvláknový zlom je pro buňku nejnebezpečnější poškození.',
    repairName: 'spojení konců (NHEJ) nebo homologní rekombinace',
    repair: 'Buňka konce rychle slepí (NHEJ), nebo – po zkopírování DNA – zlom přesně opraví podle sesterské kopie (homologní rekombinace).',
    fail: 'Při rychlém slepení se občas pár bází ztratí. Horší je, když se slepí konce dvou různých chromozomů – vznikne translokace.',
    disease: 'Geny BRCA1 a BRCA2 pomáhají opravovat zlomy homologní rekombinací. Jejich vadné alely zvyšují riziko rakoviny prsu a vaječníků.',
    frames: {
      damage: { ...t8('GCATGCAT'), breakAfter: { i: 3, gap: 22 }, label: 'zlom obou vláken' },
      repair: { ...t8('GCATGCAT'), marks: [3, 4].flatMap((i) => [0, 1].map((st) => ({ strand: st as 0 | 1, i, kind: 'new' as const }))), label: 'konce znovu spojené' },
      fail: { ...t8('GCAGCAT-'), lostAt: 3, marks: [{ strand: 0, i: 3, kind: 'mutation' }, { strand: 1, i: 3, kind: 'mutation' }], label: 'při spojení se ztratil jeden pár bází' },
    },
  },
  {
    id: 'kyslik',
    name: 'Reaktivní formy kyslíku',
    short: 'kyslík',
    icon: ICON.oxygen,
    damage: 'Při dýchání buněk v mitochondriích vznikají reaktivní formy kyslíku. Ty umí oxidovat bázi G na 8-oxoguanin, který se rád páruje s A.',
    repairName: 'vystřižení báze (BER)',
    repair: 'Specializovaný enzym 8-oxoguanin pozná, vystřihne ho a polymeráza doplní obyčejný G.',
    fail: 'Když se oxidovaný G nestihne opravit, přiloží se k němu při kopírování A. Z G–C je natrvalo T–A.',
    frames: {
      damage: { ...t8('TCAGCGTA'), marks: [{ strand: 0, i: 3, kind: 'oxo' }, { strand: 0, i: 3, kind: 'damage' }], label: 'G → 8-oxoguanin' },
      repair: { ...t8('TCAGCGTA'), excise: { strand: 0, from: 3, to: 3 }, marks: [{ strand: 0, i: 3, kind: 'new' }], label: 'oxidovaný G vyměněn' },
      fail: { ...t8('TCATCGTA'), marks: [{ strand: 0, i: 3, kind: 'mutation' }, { strand: 1, i: 3, kind: 'mutation' }], label: 'G–C → T–A' },
    },
  },
];

const PHASES: { value: Phase; label: string }[] = [
  { value: 'damage', label: '1 Poškození' },
  { value: 'repair', label: '2 Oprava' },
  { value: 'fail', label: '3 Kdyby oprava selhala' },
];

const N = 8;
const PITCH = 40;
const X0 = 34;
const TOP_Y = 52;
const BOT_Y = 112;
const CW = 28;
const CH = 30;

function Duplex({ frame, stage, reduce, strands }: { frame: Frame; stage: 'cut' | 'fill'; reduce: boolean; strands?: [string, string] }) {
  const xOf = (i: number) => {
    const b = frame.breakAfter;
    const base = X0 + i * PITCH;
    if (!b) return base;
    return base + (i > b.i ? b.gap / 2 : -b.gap / 2);
  };
  const markOf = (strand: 0 | 1, i: number) => frame.marks?.filter((m) => m.strand === strand && m.i === i).map((m) => m.kind) ?? [];
  const hidden = (strand: 0 | 1, i: number) =>
    stage === 'cut' && frame.excise && frame.excise.strand === strand && i >= frame.excise.from && i <= frame.excise.to;
  const t = reduce ? { duration: 0 } : { duration: 0.45, ease: [0.3, 0.7, 0.3, 1] as const };
  const W = X0 * 2 + (N - 1) * PITCH;

  return (
    <svg viewBox={`0 0 ${W} 186`} width="100%" className={s.duplexSvg} role="img" aria-label={frame.label}>
      {/* páteře vláken */}
      {[TOP_Y, BOT_Y].map((y, k) => (
        <motion.line
          key={k}
          x1={X0 - 18}
          x2={W - X0 + 18}
          y1={y + (k === 0 ? -CH / 2 - 6 : CH / 2 + 6)}
          y2={y + (k === 0 ? -CH / 2 - 6 : CH / 2 + 6)}
          className={s.duplexBackbone}
          initial={false}
          animate={{ opacity: frame.breakAfter ? 0 : 1 }}
          transition={t}
        />
      ))}
      {frame.breakAfter &&
        [TOP_Y, BOT_Y].map((y, k) => {
          const yy = y + (k === 0 ? -CH / 2 - 6 : CH / 2 + 6);
          const b = frame.breakAfter!;
          return (
            <g key={`br${k}`}>
              <line x1={X0 - 18 - b.gap / 2} x2={xOf(b.i) + CW / 2 + 4} y1={yy} y2={yy} className={s.duplexBackbone} />
              <line x1={xOf(b.i + 1) - CW / 2 - 4} x2={W - X0 + 18 + b.gap / 2} y1={yy} y2={yy} className={s.duplexBackbone} />
            </g>
          );
        })}
      {!frame.breakAfter && (
        <>
          <text x={4} y={TOP_Y + 4} className={s.svgEnd}>
            5′
          </text>
          <text x={4} y={BOT_Y + 4} className={s.svgEnd}>
            3′
          </text>
        </>
      )}
      {strands && (
        <>
          <text x={X0 - 14} y={TOP_Y - CH / 2 - 14} className={s.svgSmall}>
            {strands[0]}
          </text>
          <text x={X0 - 14} y={BOT_Y + CH / 2 + 22} className={s.svgSmall}>
            {strands[1]}
          </text>
        </>
      )}
      {frame.lostAt !== undefined && (
        <line
          x1={xOf(frame.lostAt) - PITCH / 2}
          x2={xOf(frame.lostAt) - PITCH / 2}
          y1={TOP_Y - CH / 2 - 10}
          y2={BOT_Y + CH / 2 + 10}
          className={s.lostLine}
        />
      )}
      {Array.from({ length: N }, (_, i) => {
        const top = frame.top[i];
        const bot = frame.bottom[i];
        const exists = top !== '-' && bot !== '-';
        const unpaired = frame.unpaired?.includes(i);
        const x = xOf(i);
        const inDimer = frame.dimer && (i === frame.dimer[0] || i === frame.dimer[1]);
        const tilt = inDimer ? (i === frame.dimer![0] ? 10 : -10) : 0;
        return (
          <g key={i}>
            {/* vodíkové můstky */}
            <motion.line
              x1={x}
              x2={x}
              y1={TOP_Y + CH / 2}
              y2={BOT_Y - CH / 2}
              className={unpaired ? s.duplexBad : s.duplexBond}
              initial={false}
              animate={{ opacity: !exists || hidden(0, i) || hidden(1, i) ? 0 : 1, x: 0 }}
              transition={t}
              strokeDasharray={unpaired ? '3 4' : undefined}
            />
            {(['top', 'bottom'] as const).map((side, st) => {
              const letter = side === 'top' ? top : bot;
              if (letter === '-') return null;
              const y = st === 0 ? TOP_Y : BOT_Y;
              const marks = markOf(st as 0 | 1, i);
              const isHidden = hidden(st as 0 | 1, i);
              // dimer se na horním vlákně vyboulí, špatně spárovaná báze dole „nesedí“
              const dy = st === 0 && inDimer ? -6 : st === 1 && unpaired && !inDimer ? 7 : 0;
              return (
                <motion.g
                  key={side}
                  initial={false}
                  animate={{ x, y: y + dy, opacity: isHidden ? 0 : 1, rotate: st === 0 ? tilt : 0, scale: isHidden ? 0.6 : 1 }}
                  transition={t}
                  style={{ transformBox: 'fill-box', transformOrigin: 'center' }}
                >
                  {/* nově doplněná báze: prstenec s mezerou, aby byl vidět i kolem zeleného A */}
                  {!marks.includes('mutation') && !marks.includes('damage') && marks.includes('new') && stage === 'fill' && (
                    <rect x={-CW / 2 - 4} y={-CH / 2 - 4} width={CW + 8} height={CH + 8} rx={9} className={s.markNew} />
                  )}
                  <rect
                    x={-CW / 2}
                    y={-CH / 2}
                    width={CW}
                    height={CH}
                    rx={6}
                    style={{ fill: baseColor(letter) }}
                    className={marks.includes('mutation') ? s.markMut : marks.includes('damage') ? s.markDamage : undefined}
                  />
                  <text y={5.5} textAnchor="middle" className={s.duplexText} style={{ fill: baseInk(letter) }}>
                    {letter}
                  </text>
                  {marks.includes('methyl') && <circle cx={CW / 2 - 2} cy={-CH / 2 + 2} r={4.5} className={s.methyl} />}
                  {marks.includes('oxo') && (
                    <g>
                      <circle cx={CW / 2 - 1} cy={-CH / 2 + 1} r={6.5} className={s.oxo} />
                      <text x={CW / 2 - 1} y={-CH / 2 + 4.2} textAnchor="middle" className={s.oxoText}>
                        O
                      </text>
                    </g>
                  )}
                </motion.g>
              );
            })}
          </g>
        );
      })}
      {frame.dimer && (
        <motion.path
          d={`M ${xOf(frame.dimer[0])} ${TOP_Y - CH / 2 - 8} Q ${(xOf(frame.dimer[0]) + xOf(frame.dimer[1])) / 2} ${TOP_Y - CH / 2 - 22} ${xOf(frame.dimer[1])} ${TOP_Y - CH / 2 - 8}`}
          className={s.dimerBond}
          initial={reduce ? false : { pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={t}
        />
      )}
      {frame.adduct !== undefined && (
        <motion.g initial={reduce ? false : { scale: 0, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={t} style={{ transformBox: 'fill-box', transformOrigin: 'center' }}>
          <line x1={xOf(frame.adduct)} x2={xOf(frame.adduct)} y1={TOP_Y - 32} y2={TOP_Y - CH / 2} className={s.adductLink} />
          {[
            [0, -38],
            [-11, -46],
            [11, -46],
            [0, -54],
          ].map(([dx, dy], k) => (
            <polygon
              key={k}
              points={hexagon(xOf(frame.adduct!) + dx, TOP_Y + dy, 8)}
              className={s.adduct}
            />
          ))}
        </motion.g>
      )}
      {frame.excise && stage === 'cut' && (
        <rect
          x={xOf(frame.excise.from) - CW / 2 - 5}
          y={(frame.excise.strand === 0 ? TOP_Y : BOT_Y) - CH / 2 - 5}
          width={xOf(frame.excise.to) - xOf(frame.excise.from) + CW + 10}
          height={CH + 10}
          rx={9}
          className={s.exciseBox}
        />
      )}
      <text x={W / 2} y={180} textAnchor="middle" className={s.svgLabel}>
        {stage === 'cut' && frame.excise ? 'vystřiženo – čeká na doplnění' : frame.label}
      </text>
    </svg>
  );
}

function hexagon(cx: number, cy: number, r: number): string {
  return Array.from({ length: 6 }, (_, k) => {
    const a = (Math.PI / 3) * k + Math.PI / 6;
    return `${(cx + r * Math.cos(a)).toFixed(1)},${(cy + r * Math.sin(a)).toFixed(1)}`;
  }).join(' ');
}

/** Odhad: 10 000 až 100 000 poškození DNA na buňku a den (Lindahl, přibližně). */
function DamageCounter() {
  const start = useRef(Date.now());
  const [now, setNow] = useState(Date.now());
  // počítadlo tiká jen na obrazovce; čas se bere z hodin, takže po návratu hned ukáže správnou hodnotu
  const ref = useRef<HTMLParagraphElement>(null);
  const inView = useInView(ref);
  useInterval(() => setNow(Date.now()), inView ? 1000 : null);
  // po návratu na obrazovku ukaž čas hned, ne až po prvním tiknutí
  useEffect(() => {
    if (inView) setNow(Date.now());
  }, [inView]);
  const sec = (now - start.current) / 1000;
  const lo = Math.floor((sec * 10000) / 86400);
  const hi = Math.floor((sec * 100000) / 86400);
  const m = Math.floor(sec / 60);
  const ss = Math.floor(sec % 60);
  const time = m > 0 ? `${m}\u00a0min ${ss}\u00a0s` : `${ss}\u00a0s`;
  return (
    <p ref={ref} className={s.counter} aria-live="off">
      <span className={s.counterDot} aria-hidden="true" />
      <span>
        V DNA každé tvé buňky vzniká zhruba <strong>7–70 poškození za minutu</strong>. Od otevření kapitoly ({time}) je to asi{' '}
        <strong className="tabular">
          {formatInt(lo)}–{formatInt(hi)}
        </strong>
        . Skoro všechna už jsou opravená.
      </span>
    </p>
  );
}

export function DamageRepair() {
  const reduce = useReducedMotionPref();
  const [src, setSrc] = useState<SourceId>('uv');
  const [phase, setPhase] = useState<Phase>('damage');
  const [methyl, setMethyl] = useState(false);
  const [stage, setStage] = useState<'cut' | 'fill'>('fill');
  const S = SOURCES.find((x) => x.id === src)!;
  const useAlt = S.alt && methyl;
  const frames = useAlt ? S.alt!.frames : S.frames;
  const frame = frames[phase];

  // oprava ve dvou krocích: nejdřív mezera, pak doplnění
  useEffect(() => {
    if (phase !== 'repair' || !frame.excise || reduce) {
      setStage('fill');
      return;
    }
    setStage('cut');
    const id = window.setTimeout(() => setStage('fill'), 1100);
    return () => window.clearTimeout(id);
  }, [phase, src, methyl, frame.excise, reduce]);

  const texts = {
    damage: useAlt ? S.alt!.damage : S.damage,
    repair: useAlt ? S.alt!.repair : S.repair,
    fail: useAlt ? S.alt!.fail : S.fail,
  };

  return (
    <Figure title="Co DNA poškozuje a jak se opravuje" caption="Osm párů bází místo tisíců, poškození i opravy jsou schematické. Údaj o počtu poškození je hrubý odhad (Lindahl), skutečnost se liší podle typu buňky.">
      <div className="bl-stack">
        <DamageCounter />
        <div className={s.sources} role="group" aria-label="Zdroj poškození">
          {SOURCES.map((x) => (
            <button
              key={x.id}
              type="button"
              aria-pressed={x.id === src}
              className={s.source}
              onClick={() => {
                setSrc(x.id);
                setPhase('damage');
              }}
            >
              <span className={s.sourceIcon}>{x.icon}</span>
              <span>{x.name}</span>
            </button>
          ))}
        </div>
        <div className={s.repairLayout}>
          <div className={s.repairScene}>
            <div className={s.phaseBar}>
              <Segmented<Phase> label="Co se stane" hideLabel value={phase} onChange={setPhase} options={PHASES} />
              {S.alt && <Switch id="dmg-methyl" label="methylovaný C" checked={methyl} onChange={setMethyl} />}
            </div>
            <Duplex key={`${src}-${methyl}`} frame={frame} stage={stage} reduce={reduce} strands={frame.strands ?? S.strands} />
          </div>
          <div className={s.repairText}>
            <h3 className={s.repairTitle}>{S.name}</h3>
            <dl className={s.repairDl}>
              <div data-on={phase === 'damage' || undefined}>
                <dt>Co se stane</dt>
                <dd>{texts.damage}</dd>
              </div>
              <div data-on={phase === 'repair' || undefined}>
                <dt>Oprava: {S.repairName}</dt>
                <dd>{texts.repair}</dd>
              </div>
              <div data-on={phase === 'fail' || undefined}>
                <dt>Když oprava selže</dt>
                <dd>{texts.fail}</dd>
              </div>
            </dl>
            {S.disease && <p className={s.repairDisease}>{S.disease}</p>}
          </div>
        </div>
      </div>
    </Figure>
  );
}
