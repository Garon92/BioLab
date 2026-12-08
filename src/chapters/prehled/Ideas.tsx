import type { ReactNode } from 'react';
import { ChapterLink, ChromosomeGlyph, Term } from '@/components';
import type { ChapterId } from '@/content/chapters';
import { complement } from '@/lib/genetics/dna';
import { solid } from '@/lib/genetics/meiosis';
import s from './ideas.module.css';

const BASE_VAR: Record<string, string> = { A: 'var(--base-a)', C: 'var(--base-c)', G: 'var(--base-g)', T: 'var(--base-t)' };

/**
 * Krátký kus dvoušroubovice s barevnými příčkami a závorkou „gen“ → bílkovina.
 * 12 bází = 4 kodony = 4 aminokyseliny: ATG AGC GAG AAG → Met (nepolární), Ser (polární),
 * Glu (kyselá), Lys (zásaditá) – barvy kuliček sedí s barvami aminokyselin v celé aplikaci.
 */
function HelixArt() {
  const seq = 'ATGAGCGAGAAG';
  const x0 = 12;
  const dx = 12;
  const cy = 52;
  const amp = 19;
  const pitch = 60;
  const yTop = (x: number) => cy - amp * Math.cos(((x - x0) / pitch) * 2 * Math.PI);
  const yBot = (x: number) => cy + amp * Math.cos(((x - x0) / pitch) * 2 * Math.PI);
  const xEnd = x0 + dx * (seq.length - 1);
  const strand = (f: (x: number) => number) => {
    const pts: string[] = [];
    for (let x = x0 - 4; x <= xEnd + 4; x += 2) pts.push(`${x.toFixed(1)},${f(x).toFixed(1)}`);
    return `M ${pts.join(' L ')}`;
  };
  const aa = ['var(--aa-nonpolar)', 'var(--aa-polar)', 'var(--aa-acidic)', 'var(--aa-basic)'];
  return (
    <svg viewBox="0 0 230 100" width="100%" role="img" aria-label="Dvoušroubovice s páry bází A–T a G–C; úsek DNA tvoří gen, podle kterého vzniká bílkovina">
      {[...seq].map((b, i) => {
        const x = x0 + i * dx;
        const y1 = yTop(x);
        const y2 = yBot(x);
        const mid = (y1 + y2) / 2;
        return (
          <g key={i}>
            <line x1={x} y1={y1} x2={x} y2={mid} strokeWidth={4.2} strokeLinecap="round" style={{ stroke: BASE_VAR[b] }} />
            <line x1={x} y1={mid} x2={x} y2={y2} strokeWidth={4.2} strokeLinecap="round" style={{ stroke: BASE_VAR[complement(b)] }} />
          </g>
        );
      })}
      <path d={strand(yTop)} fill="none" strokeWidth={3} strokeLinecap="round" style={{ stroke: 'var(--backbone)' }} />
      <path d={strand(yBot)} fill="none" strokeWidth={3} strokeLinecap="round" style={{ stroke: 'var(--backbone)' }} />
      {/* závorka genu: 12 bází = 4 kodony */}
      <path d={`M ${x0 - 4} 22 V 16 H ${xEnd + 4} V 22`} fill="none" strokeWidth={1.4} style={{ stroke: 'var(--ink-2)' }} />
      {[1, 2, 3].map((c) => (
        <path key={c} d={`M ${x0 + (3 * c - 0.5) * dx} 16 V 20`} strokeWidth={1.2} style={{ stroke: 'var(--ink-3)' }} />
      ))}
      <text x={(x0 + xEnd) / 2} y={11} fontSize={11} textAnchor="middle" fontWeight={650} style={{ fill: 'var(--ink-2)' }}>
        gen
      </text>
      <path d={`M ${xEnd + 10} 52 H ${xEnd + 26}`} strokeWidth={1.6} style={{ stroke: 'var(--ink-3)' }} />
      <path d={`M ${xEnd + 22} 48 L ${xEnd + 27} 52 L ${xEnd + 22} 56`} fill="none" strokeWidth={1.6} style={{ stroke: 'var(--ink-3)' }} />
      <path d={`M ${xEnd + 38} 57 L ${xEnd + 48} 47 L ${xEnd + 58} 57 L ${xEnd + 68} 47`} fill="none" strokeWidth={1.4} style={{ stroke: 'var(--ink-3)' }} />
      {aa.map((c, i) => (
        <circle key={i} cx={xEnd + 38 + i * 10} cy={52 + (i % 2 ? -5 : 5)} r={5} style={{ fill: c }} />
      ))}
      <text x={xEnd + 53} y={80} fontSize={10.5} textAnchor="middle" style={{ fill: 'var(--ink-3)' }}>
        bílkovina
      </text>
      <text x={(x0 + xEnd) / 2} y={95} fontSize={10.5} textAnchor="middle" style={{ fill: 'var(--ink-3)' }}>
        A–T · G–C
      </text>
    </svg>
  );
}

function PairArt() {
  return (
    <svg viewBox="0 0 230 100" width="100%" role="img" aria-label="Pár chromozomů: jeden od mámy s alelou A, druhý od táty s alelou a">
      <ChromosomeGlyph chromatids={[solid('mom')]} centromere={0.34} length={70} width={13} x={88} y={38} loci={[{ pos: 0.7, alleles: ['A'] }]} />
      <ChromosomeGlyph chromatids={[solid('dad')]} centromere={0.34} length={70} width={13} x={142} y={38} loci={[{ pos: 0.7, alleles: ['a'] }]} />
      <text x={88} y={96} fontSize={10.5} textAnchor="middle" style={{ fill: 'var(--ink-3)' }}>
        od mámy
      </text>
      <text x={142} y={96} fontSize={10.5} textAnchor="middle" style={{ fill: 'var(--ink-3)' }}>
        od táty
      </text>
    </svg>
  );
}

function GameteArt() {
  const mixed = [
    { start: 0, end: 0.58, origin: 'mom' },
    { start: 0.58, end: 1, origin: 'dad' },
  ];
  return (
    <svg viewBox="0 0 230 100" width="100%" role="img" aria-label="Z páru chromozomů jde do gamety jen jeden, po crossing-overu složený z kousků obou">
      <ChromosomeGlyph chromatids={[solid('mom')]} centromere={0.34} length={62} width={11} x={38} y={34} />
      <ChromosomeGlyph chromatids={[solid('dad')]} centromere={0.34} length={62} width={11} x={62} y={34} />
      <path d="M 88 50 H 130" strokeWidth={1.6} style={{ stroke: 'var(--ink-3)' }} />
      <path d="M 125 45 L 131 50 L 125 55" fill="none" strokeWidth={1.6} style={{ stroke: 'var(--ink-3)' }} />
      <text x={109} y={40} fontSize={10.5} textAnchor="middle" style={{ fill: 'var(--ink-3)' }}>
        meióza
      </text>
      <circle cx={178} cy={50} r={36} strokeWidth={1.4} style={{ fill: 'var(--surface-2)', stroke: 'var(--line-strong)' }} />
      <ChromosomeGlyph chromatids={[mixed]} centromere={0.34} length={56} width={11} x={178} y={36} />
      <text x={50} y={96} fontSize={10.5} textAnchor="middle" style={{ fill: 'var(--ink-3)' }}>
        pár
      </text>
      <text x={178} y={98} fontSize={10.5} textAnchor="middle" style={{ fill: 'var(--ink-3)' }}>
        gameta: jen jeden
      </text>
    </svg>
  );
}

function FusionArt() {
  return (
    <svg viewBox="0 0 230 100" width="100%" role="img" aria-label="Vajíčko s alelou A a spermie s alelou a se spojí; vznikne pár A a, projeví se dominantní A">
      <circle cx={34} cy={46} r={27} strokeWidth={1.4} style={{ fill: 'var(--surface-2)', stroke: 'var(--line-strong)' }} />
      <ChromosomeGlyph chromatids={[solid('mom')]} centromere={0.34} length={36} width={8} x={34} y={38} loci={[{ pos: 0.7, alleles: ['A'] }]} />
      <path d="M 66 70 C 72 64, 76 76, 82 70 S 90 64, 94 68" fill="none" strokeWidth={1.3} style={{ stroke: 'var(--ink-3)' }} />
      <ellipse cx={70} cy={72} rx={6.5} ry={4.6} transform="rotate(-25 70 72)" style={{ fill: 'var(--origin-dad)' }} />
      <text x={34} y={92} fontSize={10.5} textAnchor="middle" style={{ fill: 'var(--ink-3)' }}>
        A + a
      </text>
      <path d="M 104 46 H 132" strokeWidth={1.6} style={{ stroke: 'var(--ink-3)' }} />
      <path d="M 127 41 L 133 46 L 127 51" fill="none" strokeWidth={1.6} style={{ stroke: 'var(--ink-3)' }} />
      <ChromosomeGlyph chromatids={[solid('mom')]} centromere={0.34} length={58} width={11} x={152} y={30} loci={[{ pos: 0.7, alleles: ['A'] }]} />
      <ChromosomeGlyph chromatids={[solid('dad')]} centromere={0.34} length={58} width={11} x={190} y={30} loci={[{ pos: 0.7, alleles: ['a'] }]} />
      <rect x={136} y={80} width={82} height={18} rx={9} style={{ fill: 'var(--accent-soft)' }} />
      <text x={177} y={93} fontSize={10.5} textAnchor="middle" fontWeight={650} style={{ fill: 'var(--accent)' }}>
        projeví se A
      </text>
    </svg>
  );
}

interface Idea {
  art: ReactNode;
  title: string;
  text: ReactNode;
  links: readonly ChapterId[];
}

const IDEAS: readonly Idea[] = [
  {
    art: <HelixArt />,
    title: 'DNA je text ze čtyř písmen',
    text: (
      <>
        Pořadí <Term id="baze">bází</Term> A, T, G a C je zápis dědičné informace. <Term id="gen">Gen</Term> je úsek DNA
        s receptem – nejčastěji na jednu bílkovinu.
      </>
    ),
    links: ['dvousroubovice', 'bilkoviny'],
  },
  {
    art: <PairArt />,
    title: 'Každý chromozom máš dvakrát',
    text: (
      <>
        Jednu kopii od mámy, druhou od táty (výjimkou je dvojice X a Y u mužů). Obě nesou stejné geny, často ale v jiné
        verzi – <Term id="alela">alele</Term>.
      </>
    ),
    links: ['chromozomy'],
  },
  {
    art: <GameteArt />,
    title: 'Do spermie i vajíčka jde z páru jen jeden',
    text: (
      <>
        A většinou už zamíchaný: při <Term id="meioza">meióze</Term> si chromozomy z páru vymění kusy – tomu se říká{' '}
        <Term id="crossing-over">crossing-over</Term>. Proto je každá spermie i každé vajíčko jiné.
      </>
    ),
    links: ['meioza', 'gamety'],
  },
  {
    art: <FusionArt />,
    title: 'Oplození spojí dvě poloviny',
    text: (
      <>
        Vznikne nová kombinace alel, jakou nemá nikdo jiný (kromě jednovaječného dvojčete). Když se alely v páru liší,
        o projevu často rozhoduje, která je <Term id="dominantni">dominantní</Term> a která{' '}
        <Term id="recesivni">recesivní</Term>.
      </>
    ),
    links: ['oplozeni', 'dominance'],
  },
];

export function Ideas() {
  return (
    <div className={s.wrap}>
      <ol className={s.grid}>
        {IDEAS.map((idea, i) => (
          <li key={i} className={s.card}>
            <span className={s.num} aria-hidden="true">
              {i + 1}
            </span>
            <div className={s.art}>{idea.art}</div>
            <h3 className={s.title}>{idea.title}</h3>
            <p className={s.text}>{idea.text}</p>
            <p className={s.links}>
              {idea.links.map((id) => (
                <ChapterLink key={id} to={id} />
              ))}
            </p>
          </li>
        ))}
      </ol>
    </div>
  );
}
