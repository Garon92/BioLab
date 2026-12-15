import { useCallback, useEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from 'react';
import { animate } from 'framer-motion';
import { Button, Figure, Icon } from '@/components';
import { useElementSize, useReducedMotionPref } from '@/lib/hooks';
import { useSectionVisible } from '@/lib/sectionVisibility';
import { FRAME_H, FRAME_W, TISSUE_WALL_MATCH, ZoomGradients, isCompact } from './zoomArt';
import { LAST_LEVEL, LEVELS } from './zoomLevels';
import { formatLength, formatZoom, scaleBar } from './scale';
import s from './meritko.module.css';

const CX = FRAME_W / 2;
const CY = FRAME_H / 2;

function smoothstep(a: number, b: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

interface Camera {
  /** úroveň, ze které se přibližuje */
  i: number;
  t: number;
  outer: string;
  inner: string;
  innerOpacity: number;
  outerLabels: number;
  innerLabels: number;
  boxOpacity: number;
  /** skutečná výška záběru (podle převažující vrstvy) */
  frameM: number;
  /** přechod přes rámeček, který není ve skutečném poměru */
  symbolic: boolean;
}

function camera(z: number): Camera {
  const i = Math.min(LAST_LEVEL - 1, Math.max(0, Math.floor(z)));
  const t = Math.max(0, Math.min(1, z - i));
  const L = LEVELS[i];
  const N = LEVELS[i + 1];
  const f = L.focus!;
  const zMax = FRAME_H / f.h;
  const Z = Math.pow(zMax, t);
  const w = zMax > 1 ? (1 - 1 / Z) / (1 - 1 / zMax) : 0;
  const cx = CX + (f.x - CX) * w;
  const cy = CY + (f.y - CY) * w;
  const sb = f.h / FRAME_H;
  const innerOpacity = smoothstep(0.04, 0.42, t);
  // u symbolického skoku drž údaje vnější vrstvy, dokud se přechod nedokončí
  const dominantInner = L.focusSymbolic ? t > 0.9 : innerOpacity > 0.5;
  return {
    i,
    t,
    outer: `translate(${CX} ${CY}) scale(${Z}) translate(${-cx} ${-cy})`,
    inner: `translate(${f.x - CX * sb} ${f.y - CY * sb}) scale(${sb})`,
    innerOpacity,
    outerLabels: 1 - smoothstep(0, 0.14, t),
    innerLabels: smoothstep(0.86, 1, t),
    boxOpacity: 1 - smoothstep(0.78, 0.98, t),
    frameM: dominantInner ? N.frameM / (Z * sb) : L.frameM / Z,
    symbolic: !!L.focusSymbolic,
  };
}

const labelVar = (v: number) => ({ ['--zoom-labels' as string]: v.toFixed(3) }) as CSSProperties;

/**
 * Rozostřený okraj vnořeného záběru (v jednotkách jeho kresby). Během přibližování se tak nový
 * záběr rozplyne do předchozího místo ostrého obdélníku; ke konci přechodu okraj zmizí.
 */
const FEATHER = FRAME_H * 0.16;
const featherAt = (t: number) => FEATHER * (1 - smoothstep(0.55, 0.97, t));
const RAMP: readonly (readonly [number, number])[] = [
  [0, 0],
  [0.35, 0.25],
  [0.65, 0.75],
  [1, 1],
];

/** stálé přechody pro okraje a rohy masky (v souřadnicích obdélníku, který vyplňují) */
function FeatherGradients() {
  const ramp = (reverse: boolean) =>
    RAMP.map(([o, a]) => <stop key={o} offset={o} stopColor="white" stopOpacity={reverse ? 1 - a : a} />);
  const edges: [string, number, number, number, number][] = [
    ['t', 0, 0, 0, 1],
    ['b', 0, 1, 0, 0],
    ['l', 0, 0, 1, 0],
    ['r', 1, 0, 0, 0],
  ];
  const corners: [string, number, number][] = [
    ['tl', 1, 1],
    ['tr', 0, 1],
    ['bl', 1, 0],
    ['br', 0, 0],
  ];
  return (
    <>
      {edges.map(([id, x1, y1, x2, y2]) => (
        <linearGradient key={id} id={`meritko-feather-${id}`} x1={x1} y1={y1} x2={x2} y2={y2}>
          {ramp(false)}
        </linearGradient>
      ))}
      {corners.map(([id, cx, cy]) => (
        <radialGradient key={id} id={`meritko-feather-${id}`} cx={cx} cy={cy} r={1} fx={cx} fy={cy}>
          {ramp(true)}
        </radialGradient>
      ))}
    </>
  );
}

/** maska vnořeného záběru: uprostřed plná, k okrajům plynule průhledná (šířka okraje e) */
function FeatherMask({ e }: { e: number }) {
  const W = FRAME_W;
  const H = FRAME_H;
  const u = (id: string) => `url(#meritko-feather-${id})`;
  // bílá tu není barva kresby, jen „plně viditelné“ v masce
  return (
    <mask id="meritko-feather" maskUnits="userSpaceOnUse" x={0} y={0} width={W} height={H}>
      <rect x={e} y={e} width={W - 2 * e} height={H - 2 * e} fill="white" />
      <rect x={e} y={0} width={W - 2 * e} height={e} fill={u('t')} />
      <rect x={e} y={H - e} width={W - 2 * e} height={e} fill={u('b')} />
      <rect x={0} y={e} width={e} height={H - 2 * e} fill={u('l')} />
      <rect x={W - e} y={e} width={e} height={H - 2 * e} fill={u('r')} />
      <rect x={0} y={0} width={e} height={e} fill={u('tl')} />
      <rect x={W - e} y={0} width={e} height={e} fill={u('tr')} />
      <rect x={0} y={H - e} width={e} height={e} fill={u('bl')} />
      <rect x={W - e} y={H - e} width={e} height={e} fill={u('br')} />
    </mask>
  );
}

/** popisky tlačítka prohlídky – všechny leží v jedné buňce, aby tlačítko mělo stálou šířku */
const TOUR_LABELS = ['Projet celou cestu', 'Projet znovu', 'Zastavit'] as const;

export function ZoomJourney() {
  const visible = useSectionVisible();
  const reduced = useReducedMotionPref();
  const [wrapRef, wrap] = useElementSize<HTMLDivElement>();
  const [stageRef, stage] = useElementSize<HTMLDivElement>();
  const [z, setZ] = useState(0);
  const [touring, setTouring] = useState(false);
  const zRef = useRef(0);
  zRef.current = z;
  const anim = useRef<{ stop: () => void } | null>(null);
  const targetRef = useRef(0);

  const k = stage.width > 0 ? FRAME_W / stage.width : 1;
  const compact = isCompact(k);
  const side = wrap.width >= 760;

  const stopAnim = () => {
    anim.current?.stop();
    anim.current = null;
  };

  const animateTo = useCallback(
    (target: number, onDone?: () => void) => {
      stopAnim();
      const to = Math.max(0, Math.min(LAST_LEVEL, target));
      targetRef.current = to;
      const from = zRef.current;
      if (reduced || Math.abs(to - from) < 1e-4) {
        setZ(to);
        onDone?.();
        return;
      }
      const dist = Math.abs(to - from);
      anim.current = animate(from, to, {
        duration: Math.min(2.4, 0.5 + 0.4 * dist),
        ease: [0.45, 0, 0.3, 1],
        onUpdate: (v) => setZ(v),
        onComplete: () => {
          anim.current = null;
          onDone?.();
        },
      });
    },
    [reduced],
  );

  useEffect(() => () => stopAnim(), []);

  // prohlídka: přibližuje úroveň po úrovni s krátkou zastávkou
  useEffect(() => {
    if (!visible) {
      // Po návratu ukážeme zvolený záběr včetně popisků i při přerušení přechodu.
      stopAnim();
      setZ(targetRef.current);
      setTouring(false);
      return;
    }
    if (!touring) return;
    let timer = 0;
    let cancelled = false;
    const stepTour = () => {
      if (cancelled) return;
      const cur = Math.round(zRef.current);
      if (cur >= LAST_LEVEL) {
        setTouring(false);
        return;
      }
      animateTo(cur + 1, () => {
        if (!cancelled) timer = window.setTimeout(stepTour, 2300);
      });
    };
    if (Math.round(zRef.current) >= LAST_LEVEL) {
      animateTo(0, () => {
        if (!cancelled) timer = window.setTimeout(stepTour, 1200);
      });
    } else stepTour();
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [visible, touring, animateTo]);

  const level = Math.max(0, Math.min(LAST_LEVEL, Math.round(z)));
  const chipsRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const row = chipsRef.current;
    const chip = row?.children[level] as HTMLElement | undefined;
    if (!row || !chip || row.scrollWidth <= row.clientWidth) return;
    const left = chip.offsetLeft - row.clientWidth / 2 + chip.offsetWidth / 2;
    row.scrollTo({ left, behavior: reduced ? 'auto' : 'smooth' });
  }, [level, reduced, wrap.width]);
  const go = (target: number) => {
    setTouring(false);
    animateTo(target);
  };
  // Rychlé opakované stisky počítáme od cíle, i když ještě dobíhá animace.
  const next = () => go(targetRef.current + 1);
  const prev = () => go(targetRef.current - 1);

  const onKey = (e: KeyboardEvent<HTMLElement>) => {
    const keys: Record<string, () => void> = {
      ArrowRight: next,
      ArrowUp: next,
      PageUp: next,
      '+': next,
      ArrowLeft: prev,
      ArrowDown: prev,
      PageDown: prev,
      '-': prev,
      Home: () => go(0),
      End: () => go(LAST_LEVEL),
    };
    const fn = keys[e.key];
    if (fn) {
      e.preventDefault();
      fn();
    }
  };

  const cam = camera(z);
  const atRest = cam.t < 1e-4 || cam.t > 1 - 1e-4;
  // symbolický skok (člověk → buňky) zůstává jako ostře ohraničený výřez; jinak měkký okraj
  const feather = cam.symbolic ? 0 : featherAt(cam.t);
  // tkáň → jádro: stěny buněk se ztenčí na tloušťku, jakou mají v kresbě jádra
  const outerStyle =
    cam.i === 1
      ? ({ ...labelVar(cam.outerLabels), ['--tissue-wall' as string]: `${(2.2 + (TISSUE_WALL_MATCH - 2.2) * cam.innerOpacity).toFixed(3)}px` } as CSSProperties)
      : labelVar(cam.outerLabels);
  const restLevel = cam.t > 1 - 1e-4 ? cam.i + 1 : cam.i;
  const bar = scaleBar(cam.frameM, FRAME_H, 110);
  const during = atRest ? 0 : smoothstep(0.0, 0.1, cam.t) * (1 - smoothstep(0.9, 0.995, cam.t));
  // u symbolického skoku měřítko na chvíli schováme – obrázky tu nejsou ve stejném poměru
  const jump = cam.symbolic ? during : 0;
  // …a údaje pod obrázkem nepočítáme: mezihodnoty (třeba 67 cm, 3,3×) by nebyly skutečné
  const offScale = cam.symbolic && !atRest;
  // skok v čase (jádro → chromozom při dělení): měřítko platí dál, jen to přiznáme štítkem
  const timeNote = LEVELS[cam.i].focusNote;
  const timeJump = timeNote ? during : 0;
  const zoom = LEVELS[0].frameM / cam.frameM;
  const L = LEVELS[level];
  const Outer = LEVELS[cam.i].Art;
  const Inner = LEVELS[cam.i + 1].Art;
  const RestArt = LEVELS[restLevel].Art;
  const restFocus = LEVELS[restLevel].focus;

  return (
    <Figure
      title="Cesta k DNA"
      actions={
        <Button reserve={TOUR_LABELS}
          size="sm"
          variant={touring ? 'secondary' : 'primary'}
          icon={touring ? 'pause' : 'play'}
          onClick={() => {
            if (touring) {
              setTouring(false);
              stopAnim();
              animateTo(Math.round(zRef.current));
            } else setTouring(true);
          }}
        >
          {touring ? 'Zastavit' : level >= LAST_LEVEL ? 'Projet znovu' : 'Projet celou cestu'}
        </Button>
      }
    >
      <div ref={wrapRef} className={s.zoomWrap} data-side={side}>
        <div className={s.stageCol}>
          <div
            ref={stageRef}
            className={s.zoomStage}
            tabIndex={0}
            onKeyDown={onKey}
            role="group"
            aria-label={`Obrázek: ${L.name}. Šipkami přibližuješ a oddaluješ.`}
          >
            <svg viewBox={`0 0 ${FRAME_W} ${FRAME_H}`} width="100%" className={s.zoomSvg} aria-hidden="true">
              <defs>
                <clipPath id="meritko-frame" clipPathUnits="userSpaceOnUse">
                  <rect x={0} y={0} width={FRAME_W} height={FRAME_H} />
                </clipPath>
                <ZoomGradients />
                <FeatherGradients />
                {!atRest && feather > 0.5 && <FeatherMask e={feather} />}
              </defs>
              <g clipPath="url(#meritko-frame)">
                {atRest ? (
                  <g style={labelVar(1)}>
                    <RestArt k={k} />
                    {restFocus && (
                      <FocusBox
                        f={restFocus}
                        k={k}
                        opacity={1}
                        symbolic={!!LEVELS[restLevel].focusSymbolic}
                        onClick={() => go(restLevel + 1)}
                      />
                    )}
                  </g>
                ) : (
                  <g transform={cam.outer}>
                    <g style={outerStyle}>
                      <Outer k={k} />
                    </g>
                    <g transform={cam.inner} opacity={cam.innerOpacity} style={labelVar(cam.innerLabels)}>
                      <g clipPath="url(#meritko-frame)" mask={feather > 0.5 ? 'url(#meritko-feather)' : undefined}>
                        <Inner k={k} />
                      </g>
                    </g>
                    {/* rámeček až nad vnořeným záběrem, ať ho nezakrývá */}
                    <FocusBox f={LEVELS[cam.i].focus!} k={k} opacity={cam.boxOpacity} symbolic={!!LEVELS[cam.i].focusSymbolic} />
                  </g>
                )}
              </g>
              {/* skok mimo měřítko (člověk → buňky) */}
              {jump > 0.01 && (
                <g opacity={jump} transform={`translate(${CX} ${FRAME_H - 26 * k})`}>
                  <rect x={-118 * k} y={-15 * k} width={236 * k} height={30 * k} rx={15 * k} strokeWidth={1.2 * k} className={s.jumpBadge} />
                  <text y={4.5 * k} fontSize={12.5 * k} fontWeight={700} textAnchor="middle" className={s.jumpText}>
                    skok mimo měřítko: asi {formatZoom(LEVELS[cam.i].frameM / LEVELS[cam.i + 1].frameM)}
                  </text>
                </g>
              )}
              {/* skok v čase (jádro → chromozom při dělení) – vpravo dole, měřítko vlevo zůstává */}
              {timeNote && timeJump > 0.01 && (
                <TimeBadge text={timeNote} k={k} compact={compact} opacity={timeJump} />
              )}
              {/* měřítko – platí pro to, co je právě vidět */}
              <g opacity={1 - jump} transform={`translate(${(compact ? 10 : 16) * k} ${FRAME_H - (compact ? 10 : 16) * k})`}>
                <rect x={-6 * k} y={-27 * k} width={Math.max(bar.units, 39 * k) + 12 * k} height={35 * k} rx={7 * k} className={s.scaleBg} />
                <rect x={0} y={-1 * k} width={bar.units} height={2 * k} className={s.scaleBar} />
                <line x1={0} y1={-6 * k} x2={0} y2={6 * k} strokeWidth={1.6 * k} className={s.scaleTick} />
                <line x1={bar.units} y1={-6 * k} x2={bar.units} y2={6 * k} strokeWidth={1.6 * k} className={s.scaleTick} />
                <text x={0} y={-11 * k} fontSize={(compact ? 11.5 : 12.5) * k} fontWeight={700} className={s.scaleText}>
                  {bar.label}
                </text>
              </g>
            </svg>
          </div>
          <div className={s.sliderRow}>
            <Button iconOnly icon="minus" aria-label="Oddálit o úroveň" title="Oddálit" onClick={prev} disabled={z <= 1e-4} />
            <div className={s.sliderTrack}>
              <input
                id="meritko-zoom"
                className={`bl-slider ${s.zoomSlider}`}
                style={{ '--progress': (z / LAST_LEVEL * 100) + '%' } as CSSProperties}
                type="range"
                min={0}
                max={LAST_LEVEL}
                step={0.001}
                value={z}
                aria-label="Přiblížení"
                aria-valuetext={`${L.name} (úroveň ${level + 1} z ${LEVELS.length})`}
                onPointerDown={(e) => {
                  e.currentTarget.setPointerCapture(e.pointerId);
                  setTouring(false);
                  stopAnim();
                }}
                onChange={(e) => {
                  stopAnim();
                  targetRef.current = Math.round(e.currentTarget.valueAsNumber);
                  setZ(e.currentTarget.valueAsNumber);
                }}
                onLostPointerCapture={(e) => animateTo(Math.round(e.currentTarget.valueAsNumber))}
                onKeyDown={onKey}
              />
              <div className={s.ticks} aria-hidden="true">
                {LEVELS.map((_, i) => (
                  <span key={i} className={s.tickMark} style={{ left: `calc(var(--thumb) / 2 + (100% - var(--thumb)) * ${i / LAST_LEVEL})` }} data-active={i === level} />
                ))}
              </div>
            </div>
            <Button iconOnly icon="plus" aria-label="Přiblížit o úroveň" title="Přiblížit" onClick={next} disabled={z >= LAST_LEVEL - 1e-4} />
          </div>
        </div>

        <div className={s.zoomPanel}>
          <div aria-live="polite" className={s.zoomText}>
            {/* popisy všech úrovní leží v jedné buňce mřížky: blok má výšku nejdelšího z nich,
                takže tlačítka a řádek úrovní pod ním při přepnutí úrovně neposkočí */}
            {LEVELS.map((_, i) => (i === level ? null : <LevelText key={i} i={i} ghost />))}
            <LevelText key={`on-${level}`} i={level} />
          </div>
          <dl className={s.zoomStats}>
            <div>
              <dt>Výška záběru</dt>
              <dd>{offScale ? <JumpValue /> : formatLength(Number(cam.frameM.toPrecision(2)))}</dd>
            </div>
            <div>
              <dt>Zvětšení <span>oproti člověku</span></dt>
              <dd>{offScale ? <JumpValue /> : formatZoom(zoom)}</dd>
            </div>
          </dl>
          <div className={s.zoomButtons}>
            <Button icon="arrowLeft" onClick={prev} disabled={z <= 1e-4}>
              Oddálit
            </Button>
            <Button variant="primary" onClick={next} disabled={z >= LAST_LEVEL - 1e-4}>
              Přiblížit <Icon name="arrowRight" size={16} />
            </Button>
          </div>
        </div>

        <div ref={chipsRef} className={s.levelChips} role="group" aria-label="Úrovně zoomu">
          {LEVELS.map((lv, i) => (
            <button key={lv.name} type="button" className={s.levelChip} aria-pressed={i === level} aria-label={`Úroveň ${i + 1}: ${lv.name}`} onClick={() => go(i)}>
              <svg width="25" height="25" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d={lv.symbol} />
              </svg>
              <span>{lv.tick}</span>
            </button>
          ))}
        </div>
      </div>
    </Figure>
  );
}

/** Místo čísla během skoku mimo měřítko – stejně jako štítek „skok mimo měřítko“ v obrázku. */
/** Popis jedné úrovně; `ghost` = neviditelná kopie, která jen drží výšku bloku. */
function LevelText({ i, ghost }: { i: number; ghost?: boolean }) {
  const L = LEVELS[i];
  return (
    <div className={s.zoomTextInner} data-ghost={ghost || undefined} aria-hidden={ghost || undefined}>
      <p className={s.zoomKicker}>
        Úroveň {i + 1} z {LEVELS.length}
        <span className={s.progress} aria-hidden="true">
          {LEVELS.map((lv, k) => <span key={lv.name} data-reached={k <= i} />)}
        </span>
      </p>
      <h3 className={s.zoomTitle}>{L.name}</h3>
      <p className={s.zoomSize}>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M2 16.5 16.5 2 22 7.5 7.5 22zM6 12.5l2 2m1.5-5.5 3 3m.5-6.5 2 2" />
        </svg>
        {L.size}
      </p>
      <p className={s.zoomFact}>{L.fact}</p>
      {L.hint && (
        <p className={s.zoomHint}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <circle cx="10.5" cy="10.5" r="7.5" />
            <path d="M16 16l5 5M7.5 10.5h6M10.5 7.5v6" />
          </svg>
          {L.hint}
        </p>
      )}
    </div>
  );
}

function JumpValue() {
  return <span className={s.jumpValue}>skok</span>;
}

function TimeBadge({ text, k, compact, opacity }: { text: string; k: number; compact: boolean; opacity: number }) {
  const fs = (compact ? 11.5 : 12.5) * k;
  const w = text.length * fs * 0.56 + 22 * k;
  const pad = (compact ? 10 : 16) * k;
  return (
    <g opacity={opacity} transform={`translate(${FRAME_W - pad} ${FRAME_H - pad})`}>
      <rect x={-w} y={-27 * k} width={w} height={35 * k} rx={9 * k} strokeWidth={1.2 * k} className={s.jumpBadge} />
      <text x={-w / 2} y={-5 * k} fontSize={fs} fontWeight={700} textAnchor="middle" className={s.jumpText}>
        {text}
      </text>
    </g>
  );
}

function FocusBox({ f, k, opacity, symbolic, onClick }: { f: { x: number; y: number; h: number }; k: number; opacity: number; symbolic: boolean; onClick?: () => void }) {
  if (opacity <= 0.001) return null;
  const w = f.h * 1.5;
  const x = f.x - w / 2;
  const y = f.y - f.h / 2;
  const r = 12 * k;
  return (
    <g opacity={opacity} className={onClick ? s.focusClickable : undefined} onClick={onClick}>
      {/* neviditelný okraj kolem rámečku: na telefonu je rámeček u ruky jen asi 28 × 19 px, prst ho takhle trefí snáz */}
      {onClick && <rect x={x - 14 * k} y={y - 14 * k} width={w + 28 * k} height={f.h + 28 * k} fill="none" pointerEvents="all" />}
      {/* pointer-events: all – klikat jde i dovnitř rámečku, ne jen na jeho tenký okraj */}
      <rect
        x={x}
        y={y}
        width={w}
        height={f.h}
        rx={Math.min(6, f.h * 0.12)}
        className={s.focusBox}
        strokeDasharray={symbolic ? '5 4' : undefined}
        vectorEffect="non-scaling-stroke"
        pointerEvents={onClick ? 'all' : 'none'}
      />
      {onClick && (
        <g transform={`translate(${x + w + (symbolic && isCompact(k) ? 6 * k : 0)} ${y})`}>
          <circle r={22 * k} fill="none" pointerEvents="all" />
          <circle r={r + 4 * k} className={s.focusHalo} />
          <circle r={r} className={s.focusBtn} vectorEffect="non-scaling-stroke" />
          <path d={`M ${-r * 0.45} 0 H ${r * 0.45} M 0 ${-r * 0.45} V ${r * 0.45}`} className={s.focusPlus} strokeWidth={2 * k} />
        </g>
      )}
    </g>
  );
}
