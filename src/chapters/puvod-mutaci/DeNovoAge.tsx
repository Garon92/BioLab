import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Button, Figure, Legend, Slider } from '@/components';
import { FACTS, expectedDeNovo, germlineDivisions } from '@/content/facts';
import { useElementSize, useReducedMotionPref } from '@/lib/hooks';
import { createRng, randomSeed } from '@/lib/random';
import { formatInt, formatNumber, formatPercent, plural } from '@/lib/format';
import { NB, WJ } from './text';
import s from './puvod.module.css';

const COLS = 15;
const ROWS = 8;
const GAP = 24;
const DOT_R = 8.6;
const FIELD_W = COLS * GAP;
const FIELD_H = ROWS * GAP;

const MAX_DIV = germlineDivisions('M', 60);

const yearsLabel = (n: number) => `${n}${NB}${plural(n, 'rok', 'roky', 'let')}`;

/** Pozice políčka k v mřížce teček. */
const slot = (k: number) => ({ cx: (k % COLS) * GAP + GAP / 2, cy: Math.floor(k / COLS) * GAP + GAP / 2 });

export function DeNovoAge() {
  const reduced = useReducedMotionPref();
  const [father, setFather] = useState(30);
  const [mother, setMother] = useState(30);
  const [seed, setSeed] = useState(2017);
  const [barsRef, barsSize] = useElementSize<HTMLDivElement>();

  const est = expectedDeNovo(father, mother);
  const P = Math.round(est.paternal);
  const M = Math.round(est.maternal);
  const total = P + M;
  const share = est.paternal / est.total;
  const coding = est.total * FACTS.codingFraction.value;
  const divF = germlineDivisions('M', father);
  /** model počtu dělení je hrubý – ukazujeme ho zaokrouhlený na desítky (jako FACTS: asi 380 ve 30 letech) */
  const divFShown = Math.round(divF / 10) * 10;
  const divM = germlineDivisions('F', mother);
  /** kolikrát víc kopírování DNA má za sebou spermie než vajíčko – a kolikrát víc mutací otec předá */
  const divRatio = divF / divM;
  const mutRatio = est.paternal / est.maternal;

  const siblings = useMemo(() => {
    const rng = createRng(seed);
    return Array.from({ length: 5 }, () => rng.poisson(est.paternal) + rng.poisson(est.maternal));
  }, [seed, est.paternal, est.maternal]);

  const dots = [
    ...Array.from({ length: P }, (_, k) => ({ key: `p${k}`, who: 'dad' as const, ...slot(k) })),
    ...Array.from({ length: M }, (_, k) => ({ key: `m${k}`, who: 'mom' as const, ...slot(P + k) })),
  ];

  const t = reduced ? { duration: 0 } : { type: 'spring' as const, stiffness: 260, damping: 26 };

  // ── dělení zárodečné linie ──
  const svgW = Math.max(280, Math.round(barsSize.width || 640));
  const wide = svgW >= 560;
  const barX = 0;
  const barW = svgW - (wide ? 190 : 104);
  const perDiv = barW / MAX_DIV;
  const yearsAfterPuberty = Math.max(0, father - 15);

  return (
    <Figure
      title={
        <>
          Nové mutace u dítěte podle věku rodičů <span className={s.modelBadge}>model průměru</span>
        </>
      }
      legend={
        <div className={s.legendRow}>
          <Legend
            items={[
              { label: 'nová mutace ze spermie (od otce)', color: 'var(--origin-dad)', shape: 'circle' },
              { label: 'nová mutace z vajíčka (od matky)', color: 'var(--origin-mom)', shape: 'circle' },
            ]}
          />
        </div>
      }
      caption={
        <>
          Přímky podle Jónssona a kol. (Nature 2017), kteří přečetli genomy přes 1{NB}500 islandských rodin (otec, matka a dítě): za každý rok
          věku otce přibude dítěti v průměru asi 1,5{NB}nové mutace, za každý rok matky asi 0,4. Je to průměr – kolik mutací bude mít konkrétní
          dítě, model nepředpoví. Počty dělení podle Crowa (2000); proč samy nestačí, ukázala studie Gao a kol. (PNAS 2019).
        </>
      }
    >
      <div className={s.dnWrap}>
        <div className={s.dnSliders}>
          <Slider id="dn-father" label="Věk otce" min={18} max={60} value={father} onChange={setFather} format={yearsLabel} />
          <Slider id="dn-mother" label="Věk matky" min={18} max={45} value={mother} onChange={setMother} format={yearsLabel} />
        </div>

        <div className={s.dnMain}>
          <div className={s.dnField}>
            <svg
              viewBox={`0 0 ${FIELD_W} ${FIELD_H}`}
              className={s.dnFieldSvg}
              role="img"
              aria-label={`Dítě ${father}letého otce a ${mother}leté matky: asi ${total} nových mutací, ${P} od otce a ${M} od matky.`}
            >
              {Array.from({ length: COLS * ROWS }, (_, k) => {
                const p = slot(k);
                return <circle key={k} cx={p.cx} cy={p.cy} r={DOT_R * 0.42} className={s.dnSlot} />;
              })}
              <AnimatePresence initial={false}>
                {dots.map((d) => (
                  <motion.circle
                    key={d.key}
                    r={DOT_R}
                    initial={{ cx: d.cx, cy: d.cy, scale: 0, opacity: 0 }}
                    animate={{ cx: d.cx, cy: d.cy, scale: 1, opacity: 1 }}
                    exit={{ scale: 0, opacity: 0, transition: reduced ? { duration: 0 } : { duration: 0.18 } }}
                    transition={t}
                    style={{ fill: d.who === 'dad' ? 'var(--origin-dad)' : 'var(--origin-mom)' }}
                  />
                ))}
              </AnimatePresence>
            </svg>
          </div>

          <div className={s.dnStats}>
            <div className={s.dnTotal}>
              <span className={s.dnBig}>
                ≈{NB}
                {formatInt(total)}
              </span>
              <span className={s.dnBigLabel}>{plural(total, 'nová mutace', 'nové mutace', 'nových mutací')} u dítěte</span>
              <span className={s.dnHint}>každá tečka je jedna změna, kterou nemá ani jeden z rodičů</span>
            </div>
            <div className={s.shareBar} aria-hidden="true">
              <span style={{ width: `${share * 100}%`, background: 'var(--origin-dad)' }} />
              <span style={{ width: `${(1 - share) * 100}%`, background: 'var(--origin-mom)' }} />
            </div>
            <dl className={s.dnSplit}>
              <div>
                <dt>
                  <span className={s.swatch} style={{ background: 'var(--origin-dad)' }} />
                  od otce
                </dt>
                <dd>
                  ≈{NB}
                  {formatInt(P)} <span className={s.muted}>({formatPercent(share)})</span>
                </dd>
              </div>
              <div>
                <dt>
                  <span className={s.swatch} style={{ background: 'var(--origin-mom)' }} />
                  od matky
                </dt>
                <dd>
                  ≈{NB}
                  {formatInt(M)} <span className={s.muted}>({formatPercent(1 - share)})</span>
                </dd>
              </div>
              <div>
                <dt>
                  <span className={s.swatch} style={{ background: 'transparent', boxShadow: 'inset 0 0 0 1.5px var(--ink-3)' }} />
                  v kódujících úsecích genů
                </dt>
                <dd>
                  <span className={s.muted}>průměrně</span> {formatNumber(coding, 1)}
                  <span className={s.ddHint}>bílkoviny kóduje jen 1–2{NB}% genomu, ostatní mutace padnou mimo tyhle úseky</span>
                </dd>
              </div>
            </dl>
          </div>
        </div>

        <div className={s.dnSibs}>
          <span className={s.dnSibsLabel}>Pět dětí rodičů v tomhle věku – počet kolísá náhodou:</span>
          <span className={s.dnSibsList}>
            {siblings.map((n, i) => (
              <span key={i} className={s.sibPill}>
                {formatInt(n)}
              </span>
            ))}
          </span>
          <Button size="sm" icon="shuffle" onClick={() => setSeed(randomSeed())}>
            Zamíchat
          </Button>
        </div>

        <div className={s.dnWhy}>
          <span className={s.dnWhyTitle}>Proč víc od otce? Počet kopírování DNA to vysvětlí jen zčásti</span>
          <div ref={barsRef} className={s.dnBarsBox}>
            <svg viewBox={`0 0 ${svgW} 92`} width={svgW} height={92} className={s.dnBars} role="img" aria-label={`Spermie otce: asi ${divFShown} dělení. Vajíčko matky: asi ${divM} dělení.`}>
              {/* otec */}
              <text x={0} y={13} className={s.barLabel}>
                spermie {father}letého otce
              </text>
              <g transform="translate(0 20)">
                <rect x={barX} y={0} width={30 * perDiv} height={16} rx={3} className={s.barPre} style={{ fill: 'var(--origin-dad)' }} />
                {Array.from({ length: yearsAfterPuberty }, (_, y) => (
                  <motion.rect
                    key={y}
                    x={barX + (30 + 23 * y) * perDiv + 0.6}
                    y={0}
                    width={Math.max(0.5, 23 * perDiv - 1.2)}
                    height={16}
                    rx={1.5}
                    initial={reduced ? false : { opacity: 0 }}
                    animate={{ opacity: 1 }}
                    style={{ fill: 'var(--origin-dad)' }}
                  />
                ))}
                <text x={barX + divF * perDiv + 8} y={12.5} className={s.barValue}>
                  ≈{NB}
                  {formatInt(divFShown)} dělení
                </text>
              </g>
              {/* matka */}
              <text x={0} y={63} className={s.barLabel}>
                vajíčko {mother}leté matky
              </text>
              <g transform="translate(0 70)">
                <rect x={barX} y={0} width={divM * perDiv} height={16} rx={3} style={{ fill: 'var(--origin-mom)' }} />
                <text x={barX + divM * perDiv + 8} y={12.5} className={s.barValue}>
                  ≈{NB}
                  {formatInt(divM)} dělení{wide ? ' – DNA se kopírovala jen před jejím narozením' : ''}
                </text>
              </g>
            </svg>
          </div>
          <p className={s.dnWhyText}>
            Buňky, ze kterých vznikají spermie, se do puberty rozdělí asi 30krát (první dílek) a pak pořád dokola – asi 23krát za rok (každý
            další dílek je jeden rok). DNA vajíčka se zkopíruje asi 23krát, a to ještě předtím, než se jeho majitelka narodí.
          </p>
          <p className={s.dnRatio}>
            <span className={s.dnRatioItem}>
              <span className={s.dnRatioNum}>{formatNumber(divRatio, 0)}×</span> víc dělení má za sebou spermie než vajíčko
            </span>
            <span className={s.dnRatioItem}>
              <span className={s.dnRatioNum}>{formatNumber(mutRatio, 1)}×</span> víc nových mutací předá dítěti otec než matka
            </span>
          </p>
          <p className={s.dnWhyText}>
            Kdyby mutace vznikaly hlavně chybami při kopírování, rostl by poměr mutací s věkem stejně prudce jako poměr dělení. Nastav oběma
            rodičům stejný věk a zkus 20 a 40 let: dělení přibude mnohonásobně, ale otec předá pořád jen asi 3–{WJ}4× víc mutací než matka (asi 3×
            už v pubertě, kdy se počty dělení skoro neliší). Velkou část mutací proto zřejmě způsobuje poškození DNA, které přibývá s časem – i ve
            vajíčku, které léta čeká a nedělí se.
          </p>
        </div>

      </div>
    </Figure>
  );
}
