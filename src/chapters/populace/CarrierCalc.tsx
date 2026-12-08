import { useMemo, useState } from 'react';
import { Figure, Segmented, Slider, Stat } from '@/components';
import { formatInt, formatNumber, formatPercent } from '@/lib/format';
import { createRng } from '@/lib/random';
import { carriersFromIncidence } from './model';
import s from './populace.module.css';

/** Výskyt nemoci jako „1 z N“ – předvolby a vlastní hodnota. */
const PRESETS = {
  cf: { label: 'cystická fibróza', n: 2500, note: 'děti evropského původu, přibližně' },
  pku: { label: 'fenylketonurie', n: 4856, note: 'novorozenecký screening v Česku 2010–2023 (včetně mírných forem)' },
} as const;
type Preset = keyof typeof PRESETS | 'own';

const PEOPLE = 1000;
const COLS = 40;

/** „1 z 25“ – zaokrouhlí jmenovatel na rozumný počet platných číslic */
function oneIn(p: number): string {
  if (p <= 0) return '—';
  const n = 1 / p;
  const r = n < 20 ? Math.round(n * 10) / 10 : n < 1000 ? Math.round(n) : Math.round(n / 10) * 10;
  return `1 z ${formatNumber(r, r % 1 ? 1 : 0)}`;
}

/** Kolik lidí nese recesivní alelu, když víme, jak častá je nemoc (Hardyho–Weinbergova rovnováha). */
export function CarrierCalc() {
  const [preset, setPreset] = useState<Preset>('cf');
  const [ownLog, setOwnLog] = useState(3.4);
  const n = preset === 'own' ? Math.round(10 ** ownLog / 10) * 10 : PRESETS[preset].n;
  const incidence = 1 / n;
  const { q, carriers } = carriersFromIncidence(incidence);
  const carrierCount = Math.round(PEOPLE * carriers);
  const affectedExpected = PEOPLE * incidence;

  // náhodně rozmístění přenašeči v mřížce tisíce lidí (stejné rozmístění pro stejný počet)
  const marked = useMemo(() => {
    const rng = createRng(17);
    const order = rng.shuffle(Array.from({ length: PEOPLE }, (_, i) => i));
    return new Set(order.slice(0, carrierCount));
  }, [carrierCount]);

  const rows = PEOPLE / COLS;
  const cell = 12;

  return (
    <Figure
      title="Kolik lidí je přenašečem?"
      controlsPosition="top"
      controls={
        <>
          <Segmented
            label="Nemoc"
            value={preset}
            onChange={(v) => setPreset(v as Preset)}
            options={[
              { value: 'cf', label: PRESETS.cf.label },
              { value: 'pku', label: PRESETS.pku.label },
              { value: 'own', label: 'vlastní výskyt' },
            ]}
          />
          {preset === 'own' && (
            <Slider
              id="hw-n"
              label="Nemocných dětí"
              min={2}
              max={5}
              step={0.05}
              value={ownLog}
              onChange={setOwnLog}
              format={() => `1 z ${formatInt(n)}`}
            />
          )}
        </>
      }
      caption={`Výpočet předpokládá Hardyho–Weinbergovu rovnováhu: velkou populaci, náhodné páření a stálé četnosti alel. ${
        preset === 'own' ? '' : `Výskyt: ${PRESETS[preset].note}.`
      }`}
    >
      <div className={s.hwLayout}>
        <svg
          viewBox={`0 0 ${COLS * cell} ${rows * cell}`}
          width="100%"
          className={s.people}
          role="img"
          aria-label={`Z ${formatInt(PEOPLE)} lidí je přenašečem asi ${formatInt(carrierCount)}, nemocných je v průměru ${formatNumber(affectedExpected, 1)}`}
        >
          {Array.from({ length: PEOPLE }, (_, i) => (
            <circle
              key={i}
              cx={(i % COLS) * cell + cell / 2}
              cy={Math.floor(i / COLS) * cell + cell / 2}
              r={cell * 0.36}
              className={marked.has(i) ? s.personCarrier : s.person}
            />
          ))}
        </svg>
        <div className={s.hwStats}>
          <Stat value={formatPercent(q, q < 0.1 ? 1 : 0)} label="alel jsou recesivní" hint="četnost alely q = odmocnina z výskytu" />
          <Stat value={oneIn(carriers)} label="lidí je zdravým přenašečem" hint={`${formatInt(carrierCount)} z ${formatInt(PEOPLE)} teček`} />
          <Stat value={`1 z ${formatInt(n)}`} label="dětí má nemoc" hint={`v průměru ${formatNumber(affectedExpected, 1)} z ${formatInt(PEOPLE)}`} />
          <p className={s.hwRatio}>
            Přenašečů je asi <strong>{formatInt(Math.round(carriers / incidence))}×</strong> víc než nemocných. Skoro všechny kopie recesivní
            alely jsou ve zdravých lidech.
          </p>
        </div>
      </div>
    </Figure>
  );
}
