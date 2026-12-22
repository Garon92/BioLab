import { motion } from 'framer-motion';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Button, Figure, Icon, Switch } from '@/components';
import { useElementSize, useRafLoop, useReducedMotionPref } from '@/lib/hooks';
import {
  GEOM_NARROW,
  GEOM_WIDE,
  POL_RATE,
  REG_PRESETS,
  dnaPath,
  enhStart,
  levelOf,
  polPose,
  presetOf,
  reasonOf,
  sameScene,
  stepToward,
  targetScene,
  transcribedFraction,
  txSnapshot,
  txStep,
  type PolMode,
  type RegGeom,
  type RegInputs,
  type RegScene,
  type TxState,
} from './regModel';
import { ActivatorGlyph, BlockedBadge, NucleosomeGlyph, PolymeraseGlyph, RepressorGlyph, wiggle } from './RegShapes';
import { useRegInView } from './regHooks';
import s from './reg.module.css';

/** odstup mezi kroky změny (ms) – každý krok má vlastní pohyb, ať je vidět, co následuje po čem */
const STEP_MS = 560;
const EASE = [0.3, 0.7, 0.3, 1] as const;

const LEVEL_LABEL: Readonly<Record<ReturnType<typeof levelOf>, string>> = {
  off: 'gen mlčí',
  trickle: 'jen slabě',
  full: 'naplno',
};

function story(i: RegInputs): { title: string; text: string } {
  switch (reasonOf(i)) {
    case 'closed':
      return {
        title: 'Gen je zabalený',
        text: i.activator
          ? 'DNA kolem zesilovače i promotoru je pevně namotaná na nukleozomech. Aktivátor v jádře je, ale nemá kam sednout, a polymeráza se k promotoru nedostane. Gen mlčí.'
          : 'DNA kolem zesilovače i promotoru je pevně namotaná na nukleozomech. Polymeráza se k promotoru nedostane a gen mlčí.',
      };
    case 'basal':
      return {
        title: 'Otevřeno, ale bez aktivátoru',
        text: 'Chromatin je otevřený, jenže na zesilovači nikdo nesedí. Polymeráza na promotor dosedne jen výjimečně, takže z genu vznikne sotva pár molekul mRNA.',
      };
    case 'active':
      return {
        title: 'Gen jede naplno',
        text: 'Aktivátor sedí na zesilovači. DNA se ohne do smyčky, aktivátor se dotkne polymerázy a pomůže jí nasednout na promotor. Polymerázy se střídají jedna za druhou a každá gen přepíše do mRNA.',
      };
    case 'repressed':
      return i.activator
        ? {
            title: 'Represor zastoupil cestu',
            text: 'Aktivátor sice sedí na zesilovači a DNA se ohnula, ale na promotoru sedí represor. Polymeráza nemá kam nasednout, a tak gen mlčí.',
          }
        : {
            title: 'Represor drží gen vypnutý',
            text: 'Na promotoru sedí represor a polymeráza nemá kam nasednout. Gen mlčí.',
          };
  }
}

/** všechny možné příběhy – neviditelné kopie drží výšku textu, aby přepínače pod ním neuskakovaly */
const ALL_STORIES = [
  ...new Map(
    [false, true]
      .flatMap((open) => [false, true].flatMap((activator) => [false, true].map((repressor) => story({ open, activator, repressor }))))
      .map((st) => [st.title + st.text, st]),
  ).values(),
];

// ───────────────────────── polymerázy a mRNA (smyčka animace) ─────────────────────────

function Transcribers({ g, mode, run, small }: { g: RegGeom; mode: PolMode; run: boolean; small: boolean }) {
  const st = useRef<TxState>(txSnapshot(mode));
  const phase = useRef(0);
  const [, force] = useState(0);
  const still = useMemo(() => txSnapshot(mode), [mode]);

  useRafLoop((dt) => {
    st.current = txStep(st.current, mode, dt);
    phase.current += dt * 4;
    force((n) => (n + 1) % 1000000);
  }, run);

  const view = run ? st.current : still;
  const ph = run ? phase.current : 0;
  const rx = small ? 14 : 18;
  const ry = small ? 11 : 13;
  // hotová mRNA se odpojí na konci genu a odpluje k okraji jádra
  const fromX = g.geneX1 - 10;
  const fromY = g.y0 - 22 - g.tailMax * 0.5;
  const toX = g.W - 26;
  const toY = 26;

  return (
    <g>
      {view.rnas.map((r) => {
        const e = 1 - (1 - r.t) * (1 - r.t);
        const x = fromX + (toX - fromX) * e;
        const y = fromY + (toY - fromY) * e;
        const op = r.t < 0.65 ? 1 : Math.max(0, 1 - (r.t - 0.65) / 0.35);
        const len = g.tailMax * 0.9;
        return (
          <path
            key={r.id}
            d={wiggle(x - len * 0.3, y + len * 0.42, len, 0.55, -0.84, 2.6, 12, ph + r.id)}
            className={s.rna}
            opacity={op}
          />
        );
      })}
      {view.pols.map((p) => {
        const { x, y } = polPose(g, p.s);
        const len = transcribedFraction(g, p.s) * g.tailMax;
        return (
          <g key={p.id}>
            {len > 1.5 && <path d={wiggle(x - 5, y - ry + 3, len, -0.2, -1, 2.6, 12, ph)} className={s.rna} />}
            <g transform={`translate(${x.toFixed(1)} ${y.toFixed(1)})`}>
              <PolymeraseGlyph rx={rx} ry={ry} />
            </g>
          </g>
        );
      })}
    </g>
  );
}

// ───────────────────────── panel ─────────────────────────

export function RegSwitch() {
  const reduced = useReducedMotionPref();
  const [wrapRef, size] = useElementSize<HTMLDivElement>();
  const inView = useRegInView(wrapRef);
  const narrow = size.width > 0 && size.width < 620;
  const g = narrow ? GEOM_NARROW : GEOM_WIDE;

  const [inputs, setInputs] = useState<RegInputs>(REG_PRESETS[2].inputs);
  const target = useMemo(() => targetScene(inputs), [inputs]);
  const [shown, setShown] = useState<RegScene>(target);
  const lastStep = useRef(0);

  // zobrazený stav dojde k cílovému po krocích (bez animací hned)
  useEffect(() => {
    if (sameScene(shown, target)) return;
    if (reduced) {
      setShown(target);
      return;
    }
    const wait = Math.max(0, lastStep.current + STEP_MS - performance.now());
    const id = window.setTimeout(() => {
      lastStep.current = performance.now();
      setShown((cur) => stepToward(cur, target));
    }, wait);
    return () => window.clearTimeout(id);
  }, [shown, target, reduced]);

  const preset = presetOf(inputs);
  const tell = story(inputs);
  const level = levelOf(shown.pol);
  const t = reduced ? { duration: 0 } : { duration: 0.5, ease: EASE };

  // ── polohy ──
  const y0 = g.y0;
  const e0 = enhStart(g, shown.looped);
  const enhCenterStraight = g.enhStraight + g.enhLen / 2;
  // široká scéna je na tabletu zmenšená – písmo zvětšíme, ať popisky nemají pod 12 px
  const fs = narrow || size.width <= 0 ? g.fs : Math.min(16, Math.max(g.fs, (12.5 * g.W) / size.width));

  const actVisible = shown.activatorPresent || shown.activatorBound;
  const actX = shown.activatorBound ? e0 + g.enhLen - 9 : enhCenterStraight;
  const actY = shown.activatorBound ? y0 - 6 : g.hoverY;
  const actHover = actVisible && !shown.activatorBound;

  const repVisible = shown.repressorPresent || shown.repressorBound;
  const repX = shown.repressorBound ? g.dockX : g.repHoverX;
  const repY = shown.repressorBound ? y0 - 6 : g.hoverY + 8;
  const repHover = repVisible && !shown.repressorBound;

  const nucLeft = shown.closed ? (g.nucClosed[0] + g.nucClosed[narrow ? 1 : 2]) / 2 : narrow ? 4 : (g.nucOpen[0] + g.nucOpen[2]) / 2;
  // ve smyčce popisky uhnou, ať nepřekrývají ohnutou DNA
  const enhLabelX = shown.looped ? (narrow ? e0 - 30 : e0 + g.enhLen / 2 - 16) : enhCenterStraight;
  // ve smyčce začíná popisek promotoru až za pravým ramenem smyčky (i s tahem čáry sahá do x ≈ 440, resp. 165);
  // „promotor“ je široký asi 4,7 × velikost písma, text je zarovnaný na střed
  const promLabelX = shown.looped ? (narrow ? 168 : 444) + 2.35 * fs : (g.promX0 + g.promX1) / 2;
  const glyphScale = narrow ? 0.85 : 1;
  const spacerMid = (g.enhStraight + g.enhLen + g.promX0) / 2;
  const labelY = y0 + 28;

  const ariaLabel = `Schéma genu se zesilovačem a promotorem. ${tell.title}. Přepis: ${LEVEL_LABEL[level]}.`;

  return (
    <Figure
      title="Genový vypínač"
      controls={
        <div className={s.controls}>
          <div className={s.ctrlGroup} role="group" aria-label="Situace">
            <span className={s.ctrlLabel}>Vyber situaci</span>
            <div className={s.presetBtns}>
              {REG_PRESETS.map((p) => (
                <Button key={p.id} size="sm" pressed={preset === p.id} onClick={() => setInputs(p.inputs)}>
                  {p.label}
                </Button>
              ))}
            </div>
          </div>
          <div className={s.ctrlGroup} role="group" aria-label="Nastav sám">
            <span className={s.ctrlLabel}>Nebo přepínej sám</span>
            <div className={s.switches}>
              <Switch id="reg-open" label="Otevřený chromatin" checked={inputs.open} onChange={(v) => setInputs({ ...inputs, open: v })} />
              <Switch id="reg-act" label="Aktivátor v jádře" checked={inputs.activator} onChange={(v) => setInputs({ ...inputs, activator: v })} />
              <Switch id="reg-rep" label="Represor v jádře" checked={inputs.repressor} onChange={(v) => setInputs({ ...inputs, repressor: v })} />
            </div>
          </div>
        </div>
      }
      caption={
        <>
          Schéma, ne měřítko: zesilovač bývá od genu tisíce až statisíce bází daleko, mezikus je tu zkrácený. Polymerázy ve skutečnosti
          jezdí mnohem pomaleji a na genu se mezi exony nacházejí i introny, které polymeráza přepíše také.
        </>
      }
    >
      <div className="bl-stack">
        <div ref={wrapRef} className={s.sceneWrap}>
          <svg key={narrow ? 'n' : 'w'} viewBox={`0 0 ${g.W} ${g.H}`} width="100%" className={s.svg} role="img" aria-label={ariaLabel}>
            {/* popisky pod DNA */}
            <g className={s.regionLabels} fontSize={fs}>
              <motion.text y={labelY} textAnchor="middle" initial={false} animate={{ x: enhLabelX }} transition={t}>
                zesilovač
              </motion.text>
              <motion.text y={labelY} textAnchor="middle" initial={false} animate={{ x: promLabelX }} transition={t}>
                promotor
              </motion.text>
              <text x={narrow ? (g.geneX0 + g.geneX1) / 2 + 18 : g.geneX1} y={labelY} textAnchor={narrow ? 'middle' : 'end'}>
                {narrow ? 'gen' : 'gen (exony a introny)'}
              </text>
              <motion.text
                x={spacerMid}
                y={narrow ? labelY + 19 : labelY}
                textAnchor="middle"
                className={s.spacerLabel}
                initial={false}
                animate={{ opacity: shown.looped ? 0 : 1 }}
                transition={reduced || shown.looped ? t : { ...t, delay: 0.35 }}
              >
                ← desítky tisíc bází →
              </motion.text>
            </g>

            {/* DNA: natažená, nebo ohnutá do smyčky */}
            <motion.path initial={false} animate={{ d: dnaPath(g, shown.looped) }} transition={t} className={s.dnaOuter} />
            <motion.path initial={false} animate={{ d: dnaPath(g, shown.looped) }} transition={t} className={s.dnaInner} />

            {/* zlom: mezikus je zkrácený */}
            <motion.g initial={false} animate={{ opacity: shown.looped ? 0 : 1 }} transition={reduced || shown.looped ? t : { ...t, delay: 0.35 }}>
              <path
                d={`M ${spacerMid - 7} ${y0 + 9} L ${spacerMid - 2} ${y0 - 9} M ${spacerMid + 2} ${y0 + 9} L ${spacerMid + 7} ${y0 - 9}`}
                className={s.breakMark}
              />
            </motion.g>

            {/* promotor a exony genu */}
            <rect x={g.promX0} y={y0 - 7} width={g.promX1 - g.promX0} height={14} rx={4} className={s.promoter} />
            {g.exons.map(([a, b]) => (
              <rect key={a} x={a} y={y0 - 8} width={b - a} height={16} rx={3} className={s.exon} />
            ))}

            {/* zesilovač (při smyčce se posune k promotoru) */}
            <motion.g initial={false} animate={{ x: e0 - g.enhStraight }} transition={t}>
              <rect x={g.enhStraight} y={y0 - 7} width={g.enhLen} height={14} rx={4} className={s.enhancer} />
            </motion.g>

            {/* nukleozomy: po stranách jsou vždycky, při zavření chromatinu nasednou i na zesilovač a promotor */}
            {g.nucOpen.map((x) => (
              <g key={`o${x}`} transform={`translate(${x} ${y0})`}>
                <NucleosomeGlyph r={g.nucR} />
              </g>
            ))}
            {g.nucClosed.map((x, i) => (
              <motion.g
                key={`c${x}`}
                initial={false}
                animate={{ opacity: shown.closed ? 1 : 0, scale: shown.closed ? 1 : 0.4 }}
                transition={reduced ? t : { duration: 0.42, ease: EASE, delay: shown.closed ? i * 0.05 : 0 }}
              >
                <g transform={`translate(${x} ${y0})`}>
                  <NucleosomeGlyph r={g.nucR} />
                </g>
              </motion.g>
            ))}
            <motion.text
              y={y0 - g.nucR - 8}
              textAnchor={!shown.closed && narrow ? 'start' : 'middle'}
              fontSize={fs - 1}
              className={s.nucLabel}
              initial={false}
              animate={{ x: nucLeft, opacity: narrow && !shown.closed && actVisible ? 0 : 1 }}
              transition={t}
            >
              nukleozomy
            </motion.text>

            {/* volné RNA polymerázy v jádře */}
            <g transform={`translate(${g.polHome.x} ${g.polHome.y})`}>
              <PolymeraseGlyph rx={narrow ? 14 : 18} ry={narrow ? 11 : 13} />
              <text y={-20} textAnchor="middle" fontSize={fs} className={s.protLabel}>
                RNA polymeráza
              </text>
            </g>

            {/* polymerázy na genu a mRNA */}
            <Transcribers g={g} mode={shown.pol} run={!reduced && inView} small={narrow} />

            {/* represor */}
            <motion.g
              initial={false}
              animate={{ x: repX, y: repVisible ? repY : g.hoverY - 50, opacity: repVisible ? 1 : 0 }}
              transition={t}
            >
              <motion.g
                initial={false}
                animate={repHover && !reduced ? { y: [0, -4, 0] } : { y: 0 }}
                transition={repHover && !reduced ? { duration: 2.8, repeat: Infinity, ease: 'easeInOut' } : t}
              >
                <RepressorGlyph scale={glyphScale} />
                {shown.closed && shown.repressorPresent && (
                  <g transform="translate(19 4)">
                    <BlockedBadge />
                  </g>
                )}
                <text x={shown.repressorBound ? -6 : 0} y={-19} textAnchor={shown.repressorBound ? 'start' : 'middle'} fontSize={fs} className={s.protLabel}>
                  represor
                </text>
              </motion.g>
            </motion.g>

            {/* aktivátor */}
            <motion.g
              initial={false}
              animate={{ x: actX, y: actVisible ? actY : g.hoverY - 50, opacity: actVisible ? 1 : 0 }}
              transition={t}
            >
              <motion.g
                initial={false}
                animate={actHover && !reduced ? { y: [0, -4, 0] } : { y: 0 }}
                transition={actHover && !reduced ? { duration: 2.4, repeat: Infinity, ease: 'easeInOut' } : t}
              >
                <ActivatorGlyph scale={glyphScale} />
                {shown.closed && shown.activatorPresent && (
                  <g transform="translate(21 4)">
                    <BlockedBadge />
                  </g>
                )}
                <text x={shown.activatorBound ? 14 : 0} y={-19} textAnchor={shown.activatorBound ? 'end' : 'middle'} fontSize={fs} className={s.protLabel}>
                  aktivátor
                </text>
              </motion.g>
            </motion.g>

            {/* dotyk aktivátoru a polymerázy na promotoru */}
            <motion.g initial={false} animate={{ opacity: shown.looped && shown.pol === 'busy' ? 1 : 0 }} transition={t}>
              <g transform={`translate(${(e0 + g.enhLen + 8 + g.dockX - 17) / 2} ${y0 - 14})`}>
                <circle r={3.2} className={s.contact} />
                {!reduced && (
                  <motion.circle
                    r={3.2}
                    className={s.contactRing}
                    animate={{ scale: [1, 2.6], opacity: [0.9, 0] }}
                    transition={{ duration: 1.1, repeat: Infinity, ease: 'easeOut' }}
                  />
                )}
              </g>
            </motion.g>

            {/* kam míří hotová mRNA */}
            <motion.text
              x={narrow ? g.W - 54 : g.W - 70}
              y={narrow ? 14 : 22}
              textAnchor="end"
              fontSize={fs - 1}
              className={s.mrnaLabel}
              initial={false}
              animate={{ opacity: shown.pol === 'none' ? 0.45 : 1 }}
              transition={t}
            >
              {narrow ? 'mRNA → z jádra' : 'hotová mRNA → z jádra k ribozomům'}
            </motion.text>
          </svg>
        </div>

        <div className={s.readout}>
          <div className={s.meterBox}>
            <div className={s.meterHead}>
              <span>Kolik mRNA z genu vzniká</span>
              <strong>{LEVEL_LABEL[level]}</strong>
            </div>
            <div className={s.meterTrack} aria-hidden="true">
              <motion.div className={s.meterFill} initial={false} animate={{ width: `${Math.max(1.5, POL_RATE[shown.pol] * 100)}%` }} transition={t} />
            </div>
            <span className={s.sameSeq}>
              <Icon name="check" size={14} />
              Pořadí bází v genu: pořád stejné
            </span>
          </div>
          <div className={s.storyBox}>
            {ALL_STORIES.map((g) => (
              <div key={g.title + g.text} className={s.story} data-ghost aria-hidden="true">
                <span className={s.storyTitle}>{g.title}</span>
                <p className={s.storyText}>{g.text}</p>
              </div>
            ))}
            <div className={s.story} aria-live="polite">
              <span className={s.storyTitle}>{tell.title}</span>
              <p className={s.storyText}>{tell.text}</p>
            </div>
          </div>
        </div>
      </div>
    </Figure>
  );
}
