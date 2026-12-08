import { useRef, useState } from 'react';
import { Button, Figure, Slider, Stat } from '@/components';
import { FACTS } from '@/content/facts';
import { formatBp, formatInt, formatNumber, formatPercent, plural } from '@/lib/format';
import { useElementSize, useRafLoop, useReducedMotionPref } from '@/lib/hooks';
import { CHR1_BP, CHR1_MIN_ORIGINS_FOR_S, CHR1_ORIGINS_SHARE, FORK_SPEED, S_PHASE_SECONDS, copiedFraction, formatDuration, replicationSeconds } from './logic';
import s from './replikace.module.css';

/** úměrný podíl ~40 000 počátků celého genomu, zaokrouhlený na stovky (≈ 1 600) */
const REAL_COUNT = Math.round(CHR1_ORIGINS_SHARE / 100) * 100;
const COUNTS = [1, 2, 5, 10, 20, 50, 100, 150, 300, 600, 1000, REAL_COUNT, 3000];
const REAL_INDEX = COUNTS.indexOf(REAL_COUNT);
const PLAY_SECONDS = 4.5;
const MAX_BUBBLES = 160;

export function Origins() {
  const reduced = useReducedMotionPref();
  const [idx, setIdx] = useState(0);
  const [simT, setSimT] = useState(S_PHASE_SECONDS);
  const tRef = useRef(S_PHASE_SECONDS);
  const [playing, setPlaying] = useState(false);
  const [barRef, bar] = useElementSize<HTMLDivElement>();
  const n = COUNTS[idx];

  useRafLoop((dt) => {
    let next = tRef.current + (dt * S_PHASE_SECONDS) / PLAY_SECONDS;
    if (next >= S_PHASE_SECONDS) {
      next = S_PHASE_SECONDS;
      setPlaying(false);
    }
    tRef.current = next;
    setSimT(next);
  }, playing);

  const start = () => {
    if (reduced) {
      tRef.current = S_PHASE_SECONDS;
      setSimT(S_PHASE_SECONDS);
      return;
    }
    tRef.current = 0;
    setSimT(0);
    setPlaying(true);
  };

  const total = replicationSeconds(CHR1_BP, n);
  const done8h = copiedFraction(CHR1_BP, n, S_PHASE_SECONDS);
  const nowFrac = copiedFraction(CHR1_BP, n, simT);
  const half = (FORK_SPEED * simT) / CHR1_BP; // polovina bubliny jako podíl délky chromozomu
  const finished = simT >= total;
  const W = bar.width || 800;

  const bubbles =
    n <= MAX_BUBBLES
      ? Array.from({ length: n }, (_, i) => {
          const c = (i + 0.5) / n;
          const a = Math.max(0, c - half);
          const b = Math.min(1, c + half);
          return { c, a, b };
        })
      : [];
  const merged = half * 2 * n >= 1;

  return (
    <Figure
      title="Závod s časem: chromozom 1 za jednu S fázi"
      controlsPosition="top"
      actions={
        <Button reserve={['Pauza', 'Spustit S\u00a0fázi (8\u00a0h)']} size="sm" variant="primary" icon={playing ? 'pause' : 'play'} onClick={() => (playing ? setPlaying(false) : start())}>
          {playing ? 'Pauza' : 'Spustit S\u00a0fázi (8\u00a0h)'}
        </Button>
      }
      controls={
        <Slider
          id="rep-origins"
          label="Počet počátků replikace na chromozomu 1"
          min={0}
          max={COUNTS.length - 1}
          value={idx}
          onChange={(v) => {
            setIdx(v);
            if (!playing) {
              tRef.current = S_PHASE_SECONDS;
              setSimT(S_PHASE_SECONDS);
            }
          }}
          format={(v) => formatInt(COUNTS[v])}
          hint={`Podle délky připadá na chromozom 1 asi ${formatInt(REAL_COUNT)} ze zhruba ${formatInt(FACTS.replicationOrigins.value)} počátků celého genomu.`}
        />
      }
      caption={`Model: počátky rozmístěné rovnoměrně, z každého vyjedou dvě vidličky rychlostí ${FORK_SPEED} nukleotidů za sekundu a všechny začnou naráz.`}
    >
      <div className={s.originsTop}>
        <div className={s.clock} aria-live="off">
          <span className={s.clockLabel}>uplynulo z S fáze</span>
          <span className={s.clockValue}>
            {formatNumber(simT / 3600, 1)}{'\u00a0'}h <span>/ {FACTS.sPhaseHours.value}{'\u00a0'}h</span>
          </span>
          <span className={s.clockTrack}>
            <span style={{ width: `${(simT / S_PHASE_SECONDS) * 100}%` }} />
          </span>
        </div>
        <div className={s.chrLabel}>
          <strong>chromozom 1</strong> · {formatBp(CHR1_BP)} · zkopírováno {formatPercent(nowFrac, nowFrac < 0.1 ? 1 : 0)}
        </div>
      </div>

      <div className={s.chrWrap}>
        <div ref={barRef} className={s.chrBar} role="img" aria-label={`Chromozom 1 s ${n} počátky replikace: za ${FACTS.sPhaseHours.value} hodin se zkopíruje ${formatPercent(done8h, 1)}.`}>
          {n <= MAX_BUBBLES ? (
            bubbles.map((bb, i) => (
              <span key={i} className={s.bubble} style={{ left: `${bb.a * 100}%`, width: `${Math.max(0, bb.b - bb.a) * 100}%` }} />
            ))
          ) : (
            <span className={s.bubble} style={{ left: 0, width: '100%', opacity: Math.max(0.08, nowFrac) }} />
          )}
          {n <= 12 &&
            !merged &&
            bubbles.map((bb, i) => (
              <span key={`f${i}`}>
                <span className={s.forkMark} data-dir="left" style={{ left: `${bb.a * 100}%` }} />
                <span className={s.forkMark} data-dir="right" style={{ left: `${bb.b * 100}%` }} />
              </span>
            ))}
        </div>
        {n <= MAX_BUBBLES && W / n >= 3 && (
          <div className={s.originTicks} aria-hidden="true">
            {bubbles.map((bb, i) => (
              <span key={i} style={{ left: `${bb.c * 100}%` }} />
            ))}
          </div>
        )}
        {n === 1 && !playing && (
          <p className={s.tinyNote}>
            ↑ Za celou S fázi stihnou dvě vidličky z jediného počátku zkopírovat jen {formatPercent(done8h, 1)} chromozomu.
          </p>
        )}
        {n > MAX_BUBBLES && <p className={s.tinyNote}>Počátků je tolik, že kopírované úseky splývají.</p>}
      </div>

      <div className={s.originStats}>
        <Stat value={formatDuration(total)} label="by trvalo zkopírovat celý chromozom" hint={total <= S_PHASE_SECONDS ? 'stihne se během S fáze' : 'mnohem déle než S fáze'} />
        <Stat value={formatPercent(done8h, done8h < 0.1 ? 1 : 0)} label="se zkopíruje za 8 hodin" />
        <Stat
          value={formatInt(2 * n)}
          label={plural(2 * n, 'replikační vidlička', 'replikační vidličky', 'replikačních vidliček')}
          hint={finished && playing ? 'hotovo' : undefined}
        />
      </div>
      <p className={s.originHint}>
        {n < CHR1_MIN_ORIGINS_FOR_S
          ? `Posuň jezdec doprava. Aby to chromozom 1 stihl za 8 hodin, potřeboval by – kdyby všechny počátky začaly naráz – aspoň ${formatInt(CHR1_MIN_ORIGINS_FOR_S)} počátků.`
          : idx < REAL_INDEX
            ? `Teď by to stihl. Skutečná buňka jich na chromozomu 1 zapálí ještě víc, zhruba ${formatInt(REAL_COUNT)}, protože počátky nezačínají všechny naráz. A další čekají v záloze pro případ, že se některá vidlička zasekne.`
            : idx === REAL_INDEX
              ? `Zhruba tolik počátků se v buňce na chromozomu 1 opravdu zapálí (odhad podle délky). Kdyby začaly všechny naráz, byl by hotový za ${formatDuration(total)}.`
              : `To už je víc, než kolik se jich na chromozomu 1 obvykle zapálí (zhruba ${formatInt(REAL_COUNT)}). Kdyby začaly všechny naráz, byl by hotový za ${formatDuration(total)}.`}
      </p>
    </Figure>
  );
}
