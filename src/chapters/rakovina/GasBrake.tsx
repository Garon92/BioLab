import { useState } from 'react';
import { motion } from 'framer-motion';
import { Figure } from '@/components';
import { useReducedMotionPref } from '@/lib/hooks';
import s from './rakovina.module.css';

type Copy = 'ok' | 'bad';

/** Kolik buněk vyroste z jedné během stejné doby – jen pro názornost, ne měření. */
function grown(gas: boolean, brakeLost: boolean): number {
  if (gas && brakeLost) return 36;
  if (gas) return 8;
  if (brakeLost) return 5;
  return 2;
}

function verdict(gas: boolean, brakeCopiesLost: number): { title: string; text: string; tone: 'ok' | 'warn' | 'bad' } {
  const brakeLost = brakeCopiesLost === 2;
  if (gas && brakeLost)
    return {
      title: 'Buňka se dělí bez kontroly',
      text: 'Plyn je zaseknutý a brzda chybí. Z buňky roste klon, který se nezastaví – základ nádoru. Skutečný nádor obvykle potřebuje ještě víc takových změn.',
      tone: 'bad',
    };
  if (gas)
    return {
      title: 'Plyn je zaseknutý',
      text: 'Stačila jedna změněná kopie onkogenu: buňka dostává signál „děl se“ pořád. Brzdy ji ale zatím drží.',
      tone: 'warn',
    };
  if (brakeLost)
    return {
      title: 'Brzda chybí',
      text: 'Obě kopie nádorového supresoru jsou vyřazené. Buňka se nezastaví ani s poškozenou DNA, a tak snáz hromadí další mutace.',
      tone: 'warn',
    };
  if (brakeCopiesLost === 1)
    return {
      title: 'Jedna brzda stačí',
      text: 'Jedna kopie supresoru je vyřazená, druhá pořád funguje – buňka se chová normálně. Takhle začínají všechny buňky člověka, který poškozenou kopii zdědil.',
      tone: 'ok',
    };
  return { title: 'Zdravá buňka', text: 'Dělí se jen na signál zvenku a při poškození DNA se zastaví.', tone: 'ok' };
}

function CopyToggle({ label, value, onChange, badLabel }: { label: string; value: Copy; onChange: (v: Copy) => void; badLabel: string }) {
  return (
    <button type="button" className={s.copyBtn} data-bad={value === 'bad' || undefined} aria-pressed={value === 'bad'} onClick={() => onChange(value === 'ok' ? 'bad' : 'ok')}>
      <span className={s.copyLabel}>{label}</span>
      <span className={s.copyState}>{value === 'ok' ? 'funguje' : badLabel}</span>
    </button>
  );
}

/** Onkogen (plyn) a nádorový supresor (brzda): kolik kopií musí mutace zasáhnout, aby se buňka vymkla kontrole. */
export function GasBrake() {
  const [gas, setGas] = useState<[Copy, Copy]>(['ok', 'ok']);
  const [brake, setBrake] = useState<[Copy, Copy]>(['ok', 'ok']);
  const reduce = useReducedMotionPref();
  const gasStuck = gas.includes('bad');
  const brakeLost = brake.filter((c) => c === 'bad').length;
  const v = verdict(gasStuck, brakeLost);
  const n = grown(gasStuck, brakeLost === 2);

  return (
    <Figure
      title="Plyn a brzdy buněčného dělení"
      caption="Počet buněk je jen pro názornost. Onkogeny jsou třeba RAS nebo MYC, nádorové supresory TP53, RB1 nebo BRCA1 a BRCA2."
    >
      <div className={s.gbLayout}>
        <div className={s.genes}>
          <div className={s.gene}>
            <p className={s.geneTitle}>Onkogen – plyn</p>
            <p className={s.geneHint}>Změněná kopie pošle signál „děl se“, i když nemá.</p>
            <div className={s.copies}>
              <CopyToggle label="kopie od matky" value={gas[0]} badLabel="zaseknutá" onChange={(c) => setGas([c, gas[1]])} />
              <CopyToggle label="kopie od otce" value={gas[1]} badLabel="zaseknutá" onChange={(c) => setGas([gas[0], c])} />
            </div>
          </div>
          <div className={s.gene}>
            <p className={s.geneTitle}>Nádorový supresor – brzda</p>
            <p className={s.geneHint}>Funkční kopie dělení zastaví, třeba když je DNA poškozená.</p>
            <div className={s.copies}>
              <CopyToggle label="kopie od matky" value={brake[0]} badLabel="vyřazená" onChange={(c) => setBrake([c, brake[1]])} />
              <CopyToggle label="kopie od otce" value={brake[1]} badLabel="vyřazená" onChange={(c) => setBrake([brake[0], c])} />
            </div>
          </div>
        </div>
        <div className={s.result} data-tone={v.tone} aria-live="polite">
          <div className={s.clone} aria-hidden="true">
            {Array.from({ length: 36 }, (_, i) => (
              <motion.span
                key={i}
                className={s.cloneCell}
                data-tone={v.tone}
                initial={false}
                animate={{ opacity: i < n ? 1 : 0.12, scale: i < n ? 1 : 0.7 }}
                transition={{ duration: reduce ? 0 : 0.25, delay: reduce ? 0 : Math.min(i, n) * 0.02 }}
              />
            ))}
          </div>
          <p className={s.resultTitle}>{v.title}</p>
          <p className={s.resultText}>{v.text}</p>
        </div>
      </div>
    </Figure>
  );
}
