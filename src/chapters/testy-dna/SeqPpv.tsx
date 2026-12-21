import { useState } from 'react';
import { Figure, Segmented, Slider } from '@/components';
import { DOWN_RISK_BY_MATERNAL_AGE } from '@/content/facts';
import { useReducedMotionPref } from '@/lib/hooks';
import { formatInt, formatNumber, formatOneIn, formatPercent, plural } from '@/lib/format';
import { NEXT_STUDY, SCREEN_PERF, TEST_WEEK, riskAtWeek, screenOutcome, type ScreenTest } from './seqModel';
import { Sources } from './Sources';
import s from './seq.module.css';

const AGES = DOWN_RISK_BY_MATERNAL_AGE.map((d) => d.age);
const TESTED = 100_000;
const NB = ' ';

const TEST_NAME: Record<ScreenTest, string> = { nipt: 'NIPT', kombinovany: 'kombinovaný test' };

export function SeqPpv() {
  const reduced = useReducedMotionPref();
  const [age, setAge] = useState(25);
  const [test, setTest] = useState<ScreenTest>('nipt');
  const row = DOWN_RISK_BY_MATERNAL_AGE.find((d) => d.age === age) ?? DOWN_RISK_BY_MATERNAL_AGE[0];
  const prior = riskAtWeek(row.oneIn);
  const o = screenOutcome(prior, SCREEN_PERF[test], TESTED);
  const other = screenOutcome(prior, SCREEN_PERF[test === 'nipt' ? 'kombinovany' : 'nipt'], TESTED);

  // zaokrouhlené počty, které spolu sedí
  const affected = Math.round(o.affected);
  const tp = Math.round(o.truePos);
  const fp = Math.round(o.falsePos);
  const positives = tp + fp;
  const filled = Math.round((tp / positives) * 100);
  const missOneIn = 1 / o.missAmongNegatives;
  const ageText = `${age}${NB}let`;

  return (
    <Figure
      title="Co znamená pozitivní výsledek"
      caption={
        <>
          Model sedí se skutečností: ve velké studii NEXT ({formatInt(NEXT_STUDY.women)} žen, průměrně {formatNumber(NEXT_STUDY.meanAge, 0)} let)
          bylo pravdivých {formatPercent(NEXT_STUDY.ppvNipt)} pozitivních výsledků NIPT a jen {formatPercent(NEXT_STUDY.ppvStandard, 1)}{' '}
          pozitivních výsledků běžného screeningu.
          <Sources>
            Riziko při porodu podle věku matky: Morris a kol. 2002 (stejná data jako v kapitole o vzniku mutací), přepočet na {TEST_WEEK}. týden
            podle Snijderse a kol. 1999. NIPT zachytí {formatPercent(SCREEN_PERF.nipt.detection, 1)} trisomií 21 a falešně pozitivní je u{' '}
            {formatPercent(SCREEN_PERF.nipt.falsePositive, 2)} zdravých těhotenství (metaanalýza Gil a kol. 2017). Kombinovaný test 1. trimestru
            (ultrazvuk a krev) zachytí asi {formatPercent(SCREEN_PERF.kombinovany.detection)} při{' '}
            {formatPercent(SCREEN_PERF.kombinovany.falsePositive)} falešně pozitivních (Kagan a kol. 2009); ve skutečnosti mu falešných
            poplachů s věkem přibývá, protože věk matky vstupuje do výpočtu rizika. Studie NEXT: Norton a kol. 2015. Starší, opatrnější odhad
            (kalkulačka Perinatal Quality Foundation) dává u 25leté ženy asi 51 %.
          </Sources>
        </>
      }
    >
      <div className={s.ppOuter}>
        <div className={s.figControls}>
          <Slider
            id="seq-ppv-age"
            label="Věk matky"
            min={AGES[0]}
            max={AGES[AGES.length - 1]}
            step={5}
            value={age}
            onChange={setAge}
            format={(v) => `${v}${NB}let`}
          />
          <Segmented<ScreenTest>
            label="Test"
            value={test}
            onChange={setTest}
            options={[
              { value: 'nipt', label: 'NIPT' },
              { value: 'kombinovany', label: 'kombinovaný test' },
            ]}
          />
        </div>

        <div className={s.ppWrap}>
          <div className={s.ppGridBox}>
            <span className={s.ppGridTitle}>
              100 žen s pozitivním výsledkem ({TEST_NAME[test]}, {ageText})
            </span>
            <svg
              viewBox="0 0 230 230"
              className={s.ppGrid}
              role="img"
              aria-label={`Ze 100 žen s pozitivním výsledkem má plod s trisomií 21 asi ${filled}, zbylých ${100 - filled} je falešný poplach.`}
              data-still={reduced || undefined}
            >
              {Array.from({ length: 100 }, (_, i) => {
                const on = i < filled;
                return (
                  <circle
                    key={i}
                    cx={14 + (i % 10) * 22.5}
                    cy={14 + Math.floor(i / 10) * 22.5}
                    r={8.6}
                    className={s.ppDot}
                    data-on={on || undefined}
                    style={reduced ? undefined : { transitionDelay: `${(on ? i : 99 - i) * 6}ms` }}
                  />
                );
              })}
            </svg>
            <ul className={s.ppKey}>
              <li>
                <span className={s.ppKeyDot} data-on /> plod má trisomii 21
              </li>
              <li>
                <span className={s.ppKeyDot} /> falešný poplach – plod trisomii nemá
              </li>
            </ul>
          </div>

          <p className="visually-hidden" aria-live="polite">
            {`${TEST_NAME[test]}, ${ageText}: pravdivých je asi ${filled} ze 100 pozitivních výsledků.`}
          </p>
          <div className={s.ppSide}>
            <div className={s.ppBig}>
              <span className={s.ppBigValue}>
                {filled}
                {NB}%
              </span>
              <span className={s.ppBigLabel}>pozitivních výsledků je pravdivých – plod trisomii 21 opravdu má</span>
            </div>

            <ol className={s.ppFlow}>
              <li>
                Test podstoupí <strong>{formatInt(TESTED)}</strong> žen ve věku {ageText}. Riziko trisomie 21 je u nich v {TEST_WEEK}. týdnu asi{' '}
                {formatOneIn(prior)}, víc než při porodu ({formatOneIn(1 / row.oneIn)}): asi třetina těhotenství s trisomií 21 skončí později
                potratem.
              </li>
              <li>
                Trisomii 21 má plod asi u <strong>{formatInt(affected)}</strong> z nich. Test jich zachytí{' '}
                <strong className={s.ppTrue}>{formatInt(tp)}</strong>.
              </li>
              <li>
                Ze zbylých {formatInt(TESTED - affected)} těhotenství se zdravým plodem dostane pozitivní výsledek{' '}
                <strong className={s.ppFalse}>{formatInt(fp)}</strong> {plural(fp, 'žena', 'ženy', 'žen')}.
              </li>
              <li>
                Pozitivních výsledků je {formatInt(positives)} a trisomii má plod {filled < 90 ? 'jen ' : ''}u {formatInt(tp)} – tedy asi u {filled}{' '}
                ze 100.
              </li>
            </ol>

            <p className={s.ppNote}>
              Negativní výsledek: trisomii 21 přesto má asi 1 z {formatInt(roundSig(missOneIn))} plodů. Pro srovnání: u{' '}
              {test === 'nipt' ? 'kombinovaného testu' : 'NIPT'} by pozitivních výsledků bylo pravdivých asi {Math.round(other.ppv * 100)}
              {NB}%.
            </p>
          </div>
        </div>
      </div>
    </Figure>
  );
}

/** Zaokrouhlí na dvě platné číslice (290 025 → 290 000), menší čísla nechá. */
function roundSig(n: number): number {
  if (n < 100) return Math.round(n);
  const p = Math.pow(10, Math.floor(Math.log10(n)) - 1);
  return Math.round(n / p) * p;
}
