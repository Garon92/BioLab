import { motion } from 'framer-motion';
import { useState } from 'react';
import { Figure, Legend, Slider } from '@/components';
import { useElementSize, useReducedMotionPref } from '@/lib/hooks';
import { formatNumber } from '@/lib/format';
import { CZ_HEIGHT, HEIGHT_YEARS, heightAt, type HeightPoint } from './envModel';
import s from './env.module.css';

const [Y_FIRST, Y_LAST] = HEIGHT_YEARS;
const CM_LO = 148;
const CM_HI = 186;
const CM_TICKS = [150, 160, 170, 180];
const YEAR_TICKS = [1896, 1921, 1946, 1971, 1996];

const cm = (v: number) => `${formatNumber(v, 0)} cm`;

// ── postavy (piktogram) – chodidla na zemi `g`, výška postavy `h` v px ──

/** obdélník se zaoblenými rohy jako cesta (stejná stavba příkazů pro každou velikost → jde plynule přelít) */
function roundRect(x: number, y: number, w: number, h: number, r: number): string {
  const rr = Math.max(0, Math.min(r, w / 2, h / 2));
  return `M ${x + rr} ${y} H ${x + w - rr} A ${rr} ${rr} 0 0 1 ${x + w} ${y + rr} V ${y + h - rr} A ${rr} ${rr} 0 0 1 ${x + w - rr} ${y + h} H ${x + rr} A ${rr} ${rr} 0 0 1 ${x} ${y + h - rr} V ${y + rr} A ${rr} ${rr} 0 0 1 ${x + rr} ${y} Z`;
}

const HEAD_R = 0.064;

function manPath(cx: number, g: number, h: number): string {
  const sh = g - 0.8 * h;
  const hip = g - 0.45 * h;
  const half = 0.085 * h;
  const arm = 0.036 * h;
  const gap = 0.008 * h;
  const leg = 0.07 * h;
  const lg = 0.01 * h;
  return [
    roundRect(cx - half, sh, 2 * half, hip - sh + 0.02 * h, 0.03 * h),
    roundRect(cx - half - gap - arm, sh + 0.01 * h, arm, 0.31 * h, arm / 2),
    roundRect(cx + half + gap, sh + 0.01 * h, arm, 0.31 * h, arm / 2),
    roundRect(cx - lg / 2 - leg, hip, leg, g - hip, leg / 3),
    roundRect(cx + lg / 2, hip, leg, g - hip, leg / 3),
  ].join(' ');
}

function womanPath(cx: number, g: number, h: number): string {
  const sh = g - 0.8 * h;
  const waist = g - 0.6 * h;
  const hem = g - 0.3 * h;
  const half = 0.07 * h;
  const waistHalf = 0.05 * h;
  const hemHalf = 0.12 * h;
  const arm = 0.032 * h;
  const gap = 0.008 * h;
  const leg = 0.045 * h;
  const lg = 0.03 * h;
  const r = 0.025 * h;
  const dress = `M ${cx - half + r} ${sh} H ${cx + half - r} Q ${cx + half} ${sh} ${cx + half} ${sh + r} L ${cx + waistHalf} ${waist} L ${cx + hemHalf} ${hem} H ${cx - hemHalf} L ${cx - waistHalf} ${waist} L ${cx - half} ${sh + r} Q ${cx - half} ${sh} ${cx - half + r} ${sh} Z`;
  return [
    dress,
    roundRect(cx - half - gap - arm, sh + 0.01 * h, arm, 0.29 * h, arm / 2),
    roundRect(cx + half + gap, sh + 0.01 * h, arm, 0.29 * h, arm / 2),
    roundRect(cx - lg / 2 - leg, hem - 0.01 * h, leg, g - hem + 0.01 * h, leg / 3),
    roundRect(cx + lg / 2, hem - 0.01 * h, leg, g - hem + 0.01 * h, leg / 3),
  ].join(' ');
}

function People({ year, reduced }: { year: number; reduced: boolean }) {
  const men = heightAt(CZ_HEIGHT.men, year);
  const women = heightAt(CZ_HEIGHT.women, year);
  const men0 = CZ_HEIGHT.men[0];
  const women0 = CZ_HEIGHT.women[0];
  const VW = 262;
  const VH = 286;
  const ground = VH - 40;
  const pxPerCm = (ground - 38) / 190;
  const t = reduced ? { duration: 0 } : { duration: 0.55, ease: [0.3, 0.1, 0.3, 1] as const };

  const pair = (kind: 'men' | 'women', x0: number, now: HeightPoint, then: HeightPoint) => {
    const path = kind === 'men' ? manPath : womanPath;
    const xa = x0;
    const xb = x0 + 50;
    const h0 = then.mean * pxPerCm;
    const h = now.mean * pxPerCm;
    const top0 = ground - h0;
    const top = ground - h;
    const fillCls = kind === 'men' ? s.personMen : s.personWomen;
    return (
      <g key={kind}>
        {/* ročník 1896 */}
        <g className={s.personThen}>
          <path d={path(xa, ground, h0)} />
          <circle cx={xa} cy={top0 + HEAD_R * h0} r={HEAD_R * h0} />
        </g>
        <text x={xa} y={top0 - 7} fontSize={10.5} textAnchor="middle" className={`${s.rulerText} tabular`}>
          {formatNumber(then.mean, 0)}
        </text>
        {/* úroveň temene v roce 1896, přetažená k vybranému ročníku */}
        <line x1={xa - 18} x2={xb + 20} y1={top0} y2={top0} className={s.headGuide} />
        {/* vybraný ročník */}
        <g className={fillCls}>
          <motion.path initial={false} animate={{ d: path(xb, ground, h) }} transition={t} />
          <motion.circle cx={xb} initial={false} animate={{ cy: top + HEAD_R * h, r: HEAD_R * h }} transition={t} />
        </g>
        <motion.text x={xb} initial={false} animate={{ y: top - 7 }} transition={t} fontSize={12} textAnchor="middle" className={s.valueLabel}>
          {cm(now.mean)}
        </motion.text>
        {/* popisky pod postavami */}
        <text x={xa} y={ground + 14} fontSize={10.5} textAnchor="middle" className={`${s.rulerText} tabular`}>
          {Y_FIRST}
        </text>
        <text x={xb} y={ground + 14} fontSize={10.5} textAnchor="middle" className={`${s.yearText} tabular`}>
          {year}
        </text>
        <text x={(xa + xb) / 2} y={ground + 31} fontSize={12} textAnchor="middle" className={s.seriesLabel}>
          {kind === 'men' ? 'muži' : 'ženy'}
        </text>
      </g>
    );
  };

  return (
    <div className={s.people}>
      <svg
        className={`${s.peopleSvg} ${s.svgText}`}
        viewBox={`0 0 ${VW} ${VH}`}
        role="img"
        aria-label={`Průměrná výška lidí narozených v roce ${year}: muži ${cm(men.mean)}, ženy ${cm(women.mean)}. Pro srovnání ročník ${Y_FIRST}: muži ${cm(men0.mean)}, ženy ${cm(women0.mean)}.`}
      >
        {/* pravítko */}
        <line x1={28} x2={28} y1={ground} y2={ground - 190 * pxPerCm} className={s.ruler} />
        {Array.from({ length: 20 }, (_, i) => i * 10).map((v) => (
          <g key={v}>
            <line x1={v % 50 === 0 ? 21 : 24} x2={28} y1={ground - v * pxPerCm} y2={ground - v * pxPerCm} className={s.ruler} />
            {v % 50 === 0 && (
              <text x={17} y={ground - v * pxPerCm + 4} fontSize={10} textAnchor="end" className={`${s.rulerText} tabular`}>
                {v}
              </text>
            )}
          </g>
        ))}
        <text x={2} y={ground - 190 * pxPerCm - 10} fontSize={10} className={s.rulerText}>
          cm
        </text>
        <line x1={28} x2={VW - 4} y1={ground} y2={ground} className={s.ruler} />
        {pair('men', 64, men, men0)}
        {pair('women', 184, women, women0)}
      </svg>
      <p className={s.peopleNote}>
        {year === Y_FIRST ? (
          <>Ročník {Y_FIRST} je výchozí bod. Posuň rok narození dopředu.</>
        ) : (
          <>
            Narození v roce <strong>{year}</strong> jsou proti ročníku {Y_FIRST} vyšší: muži o <strong>{cm(men.mean - men0.mean)}</strong>, ženy
            o <strong>{cm(women.mean - women0.mean)}</strong>.
          </>
        )}
      </p>
    </div>
  );
}

export function EnvHeight() {
  const reduced = useReducedMotionPref();
  const [year, setYear] = useState<number>(Y_LAST);
  const [ref, size] = useElementSize<HTMLDivElement>();
  const W = Math.max(280, Math.round(size.width || 560));
  const H = W < 460 ? 220 : 250;
  const m = { l: 40, r: 16, t: 14, b: 28 };
  const pw = W - m.l - m.r;
  const ph = H - m.t - m.b;
  const xOf = (y: number) => m.l + ((y - Y_FIRST) / (Y_LAST - Y_FIRST)) * pw;
  const yOf = (v: number) => m.t + (1 - (v - CM_LO) / (CM_HI - CM_LO)) * ph;
  const line = (pts: readonly HeightPoint[]) => pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${xOf(p.year).toFixed(1)} ${yOf(p.mean).toFixed(1)}`).join(' ');
  const band = (pts: readonly HeightPoint[]) =>
    `${pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${xOf(p.year).toFixed(1)} ${yOf(p.hi).toFixed(1)}`).join(' ')} ${[...pts]
      .reverse()
      .map((p) => `L${xOf(p.year).toFixed(1)} ${yOf(p.lo).toFixed(1)}`)
      .join(' ')} Z`;
  const men = heightAt(CZ_HEIGHT.men, year);
  const women = heightAt(CZ_HEIGHT.women, year);
  const cx = xOf(year);
  const t = reduced ? { duration: 0 } : { duration: 0.45, ease: [0.3, 0.1, 0.3, 1] as const };
  // popisky hodnot u kurzoru: vlevo od něj, když je blízko pravého okraje
  const leftSide = cx > m.l + pw * 0.72;
  const lx = leftSide ? cx - 9 : cx + 9;
  const anchor = leftSide ? 'end' : 'start';

  return (
    <Figure
      title="Výška Čechů za sto let"
      controls={
        <Slider
          id="height-year"
          label="Rok narození"
          min={Y_FIRST}
          max={Y_LAST}
          step={5}
          value={year}
          onChange={setYear}
          format={(v) => String(v)}
          hint="Průměrná výška v 18 letech."
        />
      }
      legend={
        <div className={s.legendRow}>
          <Legend
            items={[
              { label: 'muži', color: 'var(--ink-2)', shape: 'line' },
              { label: 'ženy', color: 'var(--accent)', shape: 'line' },
              { label: 'světlé pásmo = 95% interval nejistoty odhadu', color: 'color-mix(in srgb, var(--ink-2) 22%, transparent)' },
            ]}
          />
        </div>
      }
      caption={`Data: NCD Risk Factor Collaboration, eLife 2016 – odhad průměrné výšky v 18 letech pro Českou republiku podle roku narození. U nejstarších ročníků je nejistota velká (asi\u00a0±\u00a04 cm), protože měření z té doby je málo.`}
    >
      <div className={s.height}>
        <div ref={ref} className={s.heightChart}>
          <svg
            className={`${s.pkuSvg} ${s.svgText}`}
            viewBox={`0 0 ${W} ${H}`}
            role="img"
            aria-label={`Průměrná výška v Česku podle roku narození, ${Y_FIRST}–${Y_LAST}: muži z ${cm(CZ_HEIGHT.men[0].mean)} na ${cm(heightAt(CZ_HEIGHT.men, Y_LAST).mean)}, ženy z ${cm(CZ_HEIGHT.women[0].mean)} na ${cm(heightAt(CZ_HEIGHT.women, Y_LAST).mean)}. Vybraný rok ${year}.`}
          >
            {CM_TICKS.map((v) => (
              <g key={v}>
                <line x1={m.l} x2={W - m.r} y1={yOf(v)} y2={yOf(v)} className={s.grid} />
                <text x={m.l - 6} y={yOf(v) + 4} fontSize={10.5} textAnchor="end" className={`${s.tick} tabular`}>
                  {v}
                </text>
              </g>
            ))}
            <text x={m.l - 34} y={10} fontSize={10.5} className={s.tick}>
              cm
            </text>
            <line x1={m.l} x2={W - m.r} y1={H - m.b} y2={H - m.b} className={s.axis} />
            {YEAR_TICKS.map((y, i) => (
              <g key={y}>
                <line x1={xOf(y)} x2={xOf(y)} y1={H - m.b} y2={H - m.b + 5} className={s.axis} />
                <text
                  x={xOf(y)}
                  y={H - m.b + 18}
                  fontSize={10.5}
                  textAnchor={i === 0 ? 'start' : i === YEAR_TICKS.length - 1 ? 'end' : 'middle'}
                  className={`${s.tick} tabular`}
                >
                  {y}
                </text>
              </g>
            ))}

            <path d={band(CZ_HEIGHT.men)} className={`${s.band} ${s.fillMen}`} />
            <path d={band(CZ_HEIGHT.women)} className={`${s.band} ${s.fillWomen}`} />
            <path d={line(CZ_HEIGHT.men)} className={s.lineMen} />
            <path d={line(CZ_HEIGHT.women)} className={s.lineWomen} />
            <text x={xOf(Y_FIRST) + 4} y={yOf(CZ_HEIGHT.men[0].mean) - 12} fontSize={12} className={s.seriesLabel}>
              muži
            </text>
            <text x={xOf(Y_FIRST) + 4} y={yOf(CZ_HEIGHT.women[0].mean) + 22} fontSize={12} className={s.seriesLabel}>
              ženy
            </text>

            {/* vybraný rok */}
            <motion.g initial={false} animate={{ x: cx }} transition={t}>
              <line x1={0} x2={0} y1={m.t} y2={H - m.b} className={s.cursorLine} />
            </motion.g>
            <g className={s.fillMen}>
              <motion.circle initial={false} animate={{ cx, cy: yOf(men.mean) }} transition={t} r={5} className={s.cursorDot} />
            </g>
            <g className={s.fillWomen}>
              <motion.circle initial={false} animate={{ cx, cy: yOf(women.mean) }} transition={t} r={5} className={s.cursorDot} />
            </g>
            <motion.text initial={false} animate={{ x: lx, y: yOf(men.mean) - 8 }} transition={t} fontSize={12} textAnchor={anchor} className={s.valueLabel}>
              {cm(men.mean)}
            </motion.text>
            <motion.text initial={false} animate={{ x: lx, y: yOf(women.mean) + 18 }} transition={t} fontSize={12} textAnchor={anchor} className={s.valueLabel}>
              {cm(women.mean)}
            </motion.text>
          </svg>
        </div>
        <People year={year} reduced={reduced} />
      </div>
    </Figure>
  );
}
