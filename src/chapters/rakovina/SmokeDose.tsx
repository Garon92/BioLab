import { useState } from 'react';
import { Figure, Slider, Sources } from '@/components';
import { countLabel, formatInt } from '@/lib/format';
import { createRng } from '@/lib/random';
import { ORGANS, extraMutations } from './dose';
import s from './clones.module.css';

/** jedna tečka = tolik mutací */
const PER_DOT = 25;
const R = 46;
const DOT = 1.6;

/** Tečky mají v každé buňce pevná místa: s dalšími lety přibývají nové a staré zůstávají. */
const DOTS = ORGANS.map((_, k) => {
  const rng = createRng(40 + k);
  return Array.from({ length: 620 }, () => {
    const a = rng.next() * 2 * Math.PI;
    const r = Math.sqrt(rng.next()) * (R - 4);
    return `M${(50 + r * Math.cos(a) - DOT).toFixed(1)} ${(50 + r * Math.sin(a)).toFixed(1)}a${DOT} ${DOT} 0 1 0 ${2 * DOT} 0a${DOT} ${DOT} 0 1 0 ${-2 * DOT} 0`;
  });
});

/** Kolik mutací přidá kouření v jedné buňce různých orgánů. */
export function SmokeDose() {
  const [cigarettes, setCigarettes] = useState(20);
  const [years, setYears] = useState(20);

  return (
    <Figure
      title="Kolik mutací přidá kouření v jedné buňce"
      controlsPosition="top"
      controls={
        <>
          <Slider id="koureni-denne" label="Cigaret denně" min={0} max={40} step={5} value={cigarettes} onChange={setCigarettes} />
          <Slider id="koureni-let" label="Jak dlouho" min={0} max={50} value={years} onChange={setYears} format={(v) => countLabel(v, 'rok', 'roky', 'let')} />
        </>
      }
      caption={
        <>
          Jedna tečka je {PER_DOT} mutací navíc v každé buňce. Většina z nich trefí místo, na kterém nezáleží.
          <Sources>
            Průměry spočítané z genomů nádorů kuřáků (Alexandrov a kol., Science 2016). Rok s krabičkou denně přidá v buňce plic asi 150
            mutací, hrtanu 97, hltanu 39, úst 23, močového měchýře 18 a jater 6. U jednotlivých lidí se to liší.
          </Sources>
        </>
      }
    >
      <ul className={s.dose} aria-label="Mutace navíc v jedné buňce">
        {ORGANS.map((o, k) => {
          const n = extraMutations(o.perYear, cigarettes, years);
          return (
            <li key={o.name}>
              <svg viewBox="0 0 100 100" aria-hidden="true">
                <circle cx={50} cy={50} r={R} className={s.doseCell} />
                <path d={DOTS[k].slice(0, Math.round(n / PER_DOT)).join('')} className={s.doseDots} />
              </svg>
              <span>{o.name}</span>
              <strong>{n ? `asi ${formatInt(n)}` : '0'}</strong>
            </li>
          );
        })}
      </ul>
    </Figure>
  );
}
