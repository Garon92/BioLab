import { useId, useState } from 'react';
import { motion } from 'framer-motion';
import { Figure, ORIGIN_COLOR, Segmented } from '@/components';
import { useElementSize, useReducedMotionPref } from '@/lib/hooks';
import { useSectionVisible } from '@/lib/sectionVisibility';
import { MITOCHONDRIAL_DNA, chromosome } from '@/lib/genetics/chromosomes';
import { formatInt, formatNumber, formatPercent } from '@/lib/format';
import { nuclearDnaFromParents, type Grandparent } from './sim';
import s from './oplozeni.module.css';

type Track = 'auto' | 'X' | 'Y' | 'mt';
type Sex = 'F' | 'M';
type EdgeId = 'mgm-mom' | 'mgf-mom' | 'pgm-dad' | 'pgf-dad' | 'mom-kid' | 'dad-kid';

interface EdgeSpec {
  state: 'on' | 'dim' | 'off';
  /** barvy pramenů (podle prarodičů, jejichž DNA hranou teče) */
  colors: readonly Grandparent[];
  label?: string;
}

interface Spec {
  shares: Record<Grandparent, string>;
  edges: Record<EdgeId, EdgeSpec>;
  /** proužky v symbolu dítěte */
  kid: readonly { origin: Grandparent; frac: number }[];
  text: string;
  sharesNote: string;
}

const off = (label?: string): EdgeSpec => ({ state: 'off', colors: [], label });

function spec(track: Track, sex: Sex): Spec {
  const daughter = sex === 'F';
  switch (track) {
    case 'auto':
      return {
        shares: { mgm: '≈ 25 %', mgf: '≈ 25 %', pgm: '≈ 25 %', pgf: '≈ 25 %' },
        edges: {
          'mgm-mom': { state: 'on', colors: ['mgm'] },
          'mgf-mom': { state: 'on', colors: ['mgf'] },
          'pgm-dad': { state: 'on', colors: ['pgm'] },
          'pgf-dad': { state: 'on', colors: ['pgf'] },
          'mom-kid': { state: 'on', colors: ['mgm', 'mgf'], label: '22 autozomů' },
          'dad-kid': { state: 'on', colors: ['pgm', 'pgf'], label: '22 autozomů' },
        },
        kid: [
          { origin: 'mgm', frac: 0.25 },
          { origin: 'mgf', frac: 0.25 },
          { origin: 'pgm', frac: 0.25 },
          { origin: 'pgf', frac: 0.25 },
        ],
        text: 'Autozomy (22 párů): od mámy i od táty dostaneš přesně jednu sadu. Většina chromozomů v ní je ale mozaika jejich rodičů, takže od jednotlivých prarodičů máš jen v průměru čtvrtinu – u konkrétního dítěte klidně 20 nebo 30 %.',
        sharesNote: 'Čísla u prarodičů: průměrný podíl autozomální DNA dítěte.',
      };
    case 'X':
      return daughter
        ? {
            shares: { mgm: '≈ 25 %', mgf: '≈ 25 %', pgm: '50 %', pgf: '0 %' },
            edges: {
              'mgm-mom': { state: 'on', colors: ['mgm'], label: 'X' },
              'mgf-mom': { state: 'on', colors: ['mgf'], label: 'X' },
              'pgm-dad': { state: 'on', colors: ['pgm'], label: 'X' },
              'pgf-dad': { state: 'dim', colors: ['pgf'], label: 'Y' },
              'mom-kid': { state: 'on', colors: ['mgm', 'mgf'], label: 'X (mozaika)' },
              'dad-kid': { state: 'on', colors: ['pgm'], label: 'X celý' },
            },
            kid: [
              { origin: 'mgm', frac: 0.25 },
              { origin: 'mgf', frac: 0.25 },
              { origin: 'pgm', frac: 0.5 },
            ],
            text: 'Dcera má dva X. Mámin X je mozaika babičky a dědy z matčiny strany. Tátův X dostane celý – a ten má táta od své mámy. Od dědy z otcovy strany nemá dcera na X nic: tátovi předal Y.',
            sharesNote: 'Čísla u prarodičů: podíl DNA na chromozomech X dítěte (u matčiny strany v průměru).',
          }
        : {
            shares: { mgm: '≈ 50 %', mgf: '≈ 50 %', pgm: '0 %', pgf: '0 %' },
            edges: {
              'mgm-mom': { state: 'on', colors: ['mgm'], label: 'X' },
              'mgf-mom': { state: 'on', colors: ['mgf'], label: 'X' },
              'pgm-dad': { state: 'dim', colors: ['pgm'], label: 'X' },
              'pgf-dad': { state: 'dim', colors: ['pgf'], label: 'Y' },
              'mom-kid': { state: 'on', colors: ['mgm', 'mgf'], label: 'X (mozaika)' },
              'dad-kid': off('Y, ne X'),
            },
            kid: [
              { origin: 'mgm', frac: 0.5 },
              { origin: 'mgf', frac: 0.5 },
            ],
            text: 'Syn má jediný X, a to od mámy – jako mozaiku jejích rodičů. Od táty dostal místo X chromozom Y, takže po prarodičích z otcovy strany nemá na X nic.',
            sharesNote: 'Čísla u prarodičů: podíl DNA na chromozomu X syna (v průměru).',
          };
    case 'Y':
      return daughter
        ? {
            shares: { mgm: '–', mgf: '0 %', pgm: '–', pgf: '0 %' },
            edges: {
              'mgm-mom': off(),
              'mgf-mom': off(),
              'pgm-dad': off(),
              'pgf-dad': { state: 'dim', colors: ['pgf'], label: 'Y' },
              'mom-kid': off(),
              'dad-kid': off('X, ne Y'),
            },
            kid: [],
            text: 'Dcera chromozom Y nemá – od táty dostala X. Y dědí jen synové.',
            sharesNote: 'Babičky chromozom Y nemají (–).',
          }
        : {
            shares: { mgm: '–', mgf: '0 %', pgm: '–', pgf: '100 %' },
            edges: {
              'mgm-mom': off(),
              'mgf-mom': off(),
              'pgm-dad': off(),
              'pgf-dad': { state: 'on', colors: ['pgf'], label: 'Y' },
              'mom-kid': off(),
              'dad-kid': { state: 'on', colors: ['pgf'], label: 'Y celý' },
            },
            kid: [{ origin: 'pgf', frac: 1 }],
            text: 'Chromozom Y jde jen z otce na syna, vcelku a skoro beze změny. Syn má stejný Y jako táta, děda z otcovy strany i jeho otec – až na vzácné nové mutace.',
            sharesNote: 'Babičky chromozom Y nemají (–); Y dědy z matčiny strany se k dítěti dostat nemůže.',
          };
    case 'mt':
    default:
      return {
        shares: { mgm: '100 %', mgf: '0 %', pgm: '0 %', pgf: '0 %' },
        edges: {
          'mgm-mom': { state: 'on', colors: ['mgm'], label: 'mtDNA' },
          'mgf-mom': off(),
          'pgm-dad': { state: 'dim', colors: ['pgm'], label: 'mtDNA' },
          'pgf-dad': off(),
          'mom-kid': { state: 'on', colors: ['mgm'], label: 'mtDNA' },
          'dad-kid': off('nepředá'),
        },
        kid: [{ origin: 'mgm', frac: 1 }],
        text: `Mitochondrie s vlastní malou DNA (${formatInt(MITOCHONDRIAL_DNA.lengthBp)} párů bází) dostaneš jen z vajíčka: od mámy, ta od své mámy… Táta má mtDNA od své mámy, ale dál ji nepředá – mitochondrie ze spermie se v zárodku rozloží.`,
        sharesNote: 'Čísla u prarodičů: odkud pochází mtDNA dítěte.',
      };
  }
}

const GP_LIST: readonly Grandparent[] = ['mgm', 'mgf', 'pgm', 'pgf'];
const GP_SEX: Record<Grandparent, Sex> = { mgm: 'F', mgf: 'M', pgm: 'F', pgf: 'M' };
const GP_NAME: Record<Grandparent, string> = { mgm: 'babička', mgf: 'děda', pgm: 'babička', pgf: 'děda' };

export function InheritancePaths() {
  const visible = useSectionVisible();
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const reduced = useReducedMotionPref();
  const [track, setTrack] = useState<Track>('X');
  const [sex, setSex] = useState<Sex>('F');
  const [ref, size] = useElementSize<HTMLDivElement>();
  const W = Math.max(280, size.width || 640);
  const narrow = W < 520;
  const r = narrow ? 16 : 19;
  const H = 318;
  const sp = spec(track, sex);

  const pos = {
    mgm: { x: W * 0.1 + 6, y: 62 },
    mgf: { x: W * 0.34, y: 62 },
    pgm: { x: W * 0.66, y: 62 },
    pgf: { x: W * 0.9 - 6, y: 62 },
    mom: { x: W * 0.22, y: 172 },
    dad: { x: W * 0.78, y: 172 },
    kid: { x: W * 0.5, y: 274 },
  } as const;

  const edgeEnds: Record<EdgeId, [keyof typeof pos, keyof typeof pos]> = {
    'mgm-mom': ['mgm', 'mom'],
    'mgf-mom': ['mgf', 'mom'],
    'pgm-dad': ['pgm', 'dad'],
    'pgf-dad': ['pgf', 'dad'],
    'mom-kid': ['mom', 'kid'],
    'dad-kid': ['dad', 'kid'],
  };

  const contributes = (g: Grandparent) => sp.shares[g] !== '0 %' && sp.shares[g] !== '–';
  const nuclear = nuclearDnaFromParents(sex);
  const t = reduced ? { duration: 0 } : { duration: 0.45 };

  const nodeShape = (x: number, y: number, nodeSex: Sex, fill: React.ReactNode, clip: string, dim = false) => (
    <motion.g initial={false} animate={{ opacity: dim ? 0.35 : 1 }} transition={t}>
      <clipPath id={clip}>
        {nodeSex === 'F' ? <circle cx={x} cy={y} r={r} /> : <rect x={x - r} y={y - r} width={2 * r} height={2 * r} rx={5} />}
      </clipPath>
      <g clipPath={`url(#${clip})`}>{fill}</g>
      {nodeSex === 'F' ? (
        <circle cx={x} cy={y} r={r} fill="none" strokeWidth={1.5} style={{ stroke: 'var(--ink)', strokeOpacity: 0.55 }} />
      ) : (
        <rect x={x - r} y={y - r} width={2 * r} height={2 * r} rx={5} fill="none" strokeWidth={1.5} style={{ stroke: 'var(--ink)', strokeOpacity: 0.55 }} />
      )}
    </motion.g>
  );

  const stripes = (x: number, y: number, parts: readonly { origin: Grandparent; frac: number }[]) => {
    let acc = 0;
    return parts.map((p) => {
      const x0 = x - r + acc * 2 * r;
      acc += p.frac;
      return (
        <motion.rect
          key={p.origin}
          initial={false}
          animate={{ x: x0, width: p.frac * 2 * r + 0.5 }}
          transition={t}
          y={y - r}
          height={2 * r}
          style={{ fill: ORIGIN_COLOR[p.origin] }}
        />
      );
    });
  };

  return (
    <Figure
      title="Kudy která DNA teče"
      controlsPosition="top"
      controls={
        <div className={s.pathControls}>
          <Segmented<Track>
            label="Sleduj"
            value={track}
            onChange={setTrack}
            options={[
              { value: 'auto', label: 'Autozomy' },
              { value: 'X', label: 'Chromozom X' },
              { value: 'Y', label: 'Chromozom Y' },
              { value: 'mt', label: 'mtDNA' },
            ]}
          />
          <Segmented<Sex>
            label="Dítě"
            value={sex}
            onChange={setSex}
            options={[
              { value: 'F', label: 'Dcera' },
              { value: 'M', label: 'Syn' },
            ]}
          />
        </div>
      }
    >
      <div className={s.pathWrap}>
        <div ref={ref} className={s.svgWrap}>
          <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Rodokmen: ${sp.text}`} style={{ display: 'block', overflow: 'visible' }}>
            {/* hrany */}
            {(Object.keys(edgeEnds) as EdgeId[]).map((id) => {
              const e = sp.edges[id];
              const [a, b] = edgeEnds[id];
              const p1 = pos[a];
              const p2 = pos[b];
              const y1 = p1.y + r + 3;
              const y2 = p2.y - r - 3;
              const my = (y1 + y2) / 2;
              const path = (dx: number) => `M ${p1.x + dx} ${y1} C ${p1.x + dx} ${my}, ${p2.x + dx} ${my}, ${p2.x + dx} ${y2}`;
              const n = Math.max(1, e.colors.length);
              // poloha štítku na Bézierově křivce; u hran k dítěti blíž k rodiči, ať se štítky na úzké obrazovce nepřekrývají
              const tt = b === 'kid' && narrow ? 0.36 : 0.5;
              const bz = (a0: number, a1: number, a2: number, a3: number) =>
                (1 - tt) ** 3 * a0 + 3 * (1 - tt) ** 2 * tt * a1 + 3 * (1 - tt) * tt ** 2 * a2 + tt ** 3 * a3;
              const mid = { x: bz(p1.x, p1.x, p2.x, p2.x), y: bz(y1, my, my, y2) };
              return (
                <g key={id}>
                  {e.state === 'off' ? (
                    <path d={path(0)} fill="none" strokeWidth={1} strokeDasharray="2 4" style={{ stroke: 'var(--line-strong)' }} />
                  ) : (
                    e.colors.map((c, i) => {
                      const dx = (i - (n - 1) / 2) * 4;
                      const on = e.state === 'on';
                      const flowing = visible && on && !reduced;
                      return (
                        <g key={`${id}-${c}`}>
                          <path d={path(dx)} fill="none" strokeWidth={on ? 3.4 : 2} style={{ stroke: ORIGIN_COLOR[c], opacity: on ? 0.28 : 0.2 }} />
                          <motion.path
                            d={path(dx)}
                            fill="none"
                            strokeWidth={on ? 3.4 : 2}
                            strokeDasharray={on ? '7 6' : '3 5'}
                            strokeLinecap="round"
                            initial={false}
                            animate={flowing ? { strokeDashoffset: [13, 0] } : { strokeDashoffset: 0 }}
                            transition={flowing ? { duration: 0.9, repeat: Infinity, ease: 'linear' } : { duration: 0 }}
                            style={{ stroke: ORIGIN_COLOR[c], opacity: on ? 1 : 0.5 }}
                          />
                        </g>
                      );
                    })
                  )}
                  {e.label && (
                    <g transform={`translate(${mid.x} ${mid.y})`}>
                      <rect
                        x={-(e.label.length * 3.4 + 8)}
                        y={-9.5}
                        width={e.label.length * 6.8 + 16}
                        height={19}
                        rx={9.5}
                        strokeWidth={1}
                        style={{ fill: 'var(--surface)', stroke: e.state === 'on' ? 'var(--line-strong)' : 'var(--line)' }}
                      />
                      <text y={4} fontSize={11} textAnchor="middle" style={{ fill: e.state === 'on' ? 'var(--ink)' : 'var(--ink-3)', fontWeight: 600 }}>
                        {e.label}
                      </text>
                    </g>
                  )}
                </g>
              );
            })}

            {/* prarodiče */}
            {GP_LIST.map((g) => {
              const p = pos[g];
              return (
                <g key={g}>
                  {nodeShape(p.x, p.y, GP_SEX[g], <rect x={p.x - r} y={p.y - r} width={2 * r} height={2 * r} style={{ fill: ORIGIN_COLOR[g] }} />, `${uid}-${g}`, !contributes(g))}
                  <text x={p.x} y={p.y - r - 24} fontSize={11.5} textAnchor="middle" style={{ fill: 'var(--ink-2)', fontWeight: 600 }}>
                    {GP_NAME[g]}
                  </text>
                  <motion.text
                    key={`${track}-${sex}-${g}`}
                    x={p.x}
                    y={p.y - r - 8}
                    fontSize={narrow ? 12 : 13}
                    textAnchor="middle"
                    initial={reduced ? false : { opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.3 }}
                    style={{ fill: contributes(g) ? 'var(--ink)' : 'var(--ink-3)', fontWeight: 750 }}
                    className="tabular"
                  >
                    {sp.shares[g]}
                  </motion.text>
                </g>
              );
            })}

            {/* rodiče */}
            {nodeShape(
              pos.mom.x,
              pos.mom.y,
              'F',
              <>
                <rect x={pos.mom.x - r} y={pos.mom.y - r} width={r} height={2 * r} style={{ fill: ORIGIN_COLOR.mgm }} />
                <rect x={pos.mom.x} y={pos.mom.y - r} width={r} height={2 * r} style={{ fill: ORIGIN_COLOR.mgf }} />
              </>,
              `${uid}-mom`,
            )}
            <text x={pos.mom.x - r - 8} y={pos.mom.y + 4} fontSize={12.5} textAnchor="end" style={{ fill: 'var(--ink)', fontWeight: 700 }}>
              máma
            </text>
            {nodeShape(
              pos.dad.x,
              pos.dad.y,
              'M',
              <>
                <rect x={pos.dad.x - r} y={pos.dad.y - r} width={r} height={2 * r} style={{ fill: ORIGIN_COLOR.pgm }} />
                <rect x={pos.dad.x} y={pos.dad.y - r} width={r} height={2 * r} style={{ fill: ORIGIN_COLOR.pgf }} />
              </>,
              `${uid}-dad`,
            )}
            <text x={pos.dad.x + r + 8} y={pos.dad.y + 4} fontSize={12.5} style={{ fill: 'var(--ink)', fontWeight: 700 }}>
              táta
            </text>

            {/* dítě */}
            {nodeShape(
              pos.kid.x,
              pos.kid.y,
              sex,
              sp.kid.length ? (
                <>{stripes(pos.kid.x, pos.kid.y, sp.kid)}</>
              ) : (
                <rect x={pos.kid.x - r} y={pos.kid.y - r} width={2 * r} height={2 * r} style={{ fill: 'var(--surface-3)' }} />
              ),
              `${uid}-kid-${sex}`,
            )}
            {!sp.kid.length && (
              <text x={pos.kid.x} y={pos.kid.y + 5} fontSize={13} textAnchor="middle" style={{ fill: 'var(--ink-3)', fontWeight: 700 }}>
                –
              </text>
            )}
            <text x={pos.kid.x + r + 8} y={pos.kid.y + 4} fontSize={12.5} style={{ fill: 'var(--ink)', fontWeight: 700 }}>
              {sex === 'F' ? 'dcera' : 'syn'}
            </text>
          </svg>
        </div>
        <div className={s.pathText} aria-live="polite">
          <p>{sp.text}</p>
          <p className={s.cardNote}>{sp.sharesNote}</p>
        </div>
        <div className={s.nuclear}>
          <div className={s.tallyHead}>
            <span>
              Celá jaderná DNA {sex === 'F' ? 'dcery' : 'syna'}
              <span className={s.muted}> (autozomy + X/Y)</span>
            </span>
            <span className="tabular">
              od mámy {formatPercent(nuclear.momShare, 1)} · od táty {formatPercent(1 - nuclear.momShare, 1)}
            </span>
          </div>
          <div className={s.nuclearBar} role="img" aria-label={`Od mámy ${formatPercent(nuclear.momShare, 1)}, od táty ${formatPercent(1 - nuclear.momShare, 1)}`}>
            <span style={{ width: `${nuclear.momShare * 100}%`, background: 'var(--origin-mom)' }} />
            <span style={{ width: `${(1 - nuclear.momShare) * 100}%`, background: 'var(--origin-dad)' }} />
            <span className={s.halfMark} aria-hidden="true" />
          </div>
          <p className={s.cardNote}>
            {sex === 'F'
              ? 'Dcera dostane od každého rodiče jeden X, takže má od obou přesně stejně.'
              : `X od mámy má asi ${formatNumber(chromosome('X').lengthMb, 0)} milionů párů bází, Y od táty jen asi ${formatNumber(chromosome('Y').lengthMb, 0)} milionů – syn má proto od mámy o kousek víc.`}
          </p>
        </div>
      </div>
    </Figure>
  );
}
