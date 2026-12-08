import { useEffect, useMemo, useRef, useState } from 'react';
import { Button, Figure, ORIGIN_COLOR, Segmented } from '@/components';
import { createRng, randomSeed } from '@/lib/random';
import { formatInt, formatNumber, formatPercent, plural } from '@/lib/format';
import { FACTS } from '@/content/facts';
import { simulateFamily, summarize, type CrossoverFactor } from './sim';
import { NiceHistogram } from './NiceHistogram';
import s from './oplozeni.module.css';

const BATCH = 1000;
const MAX = 10000;

interface Data {
  mgm: number[];
  sib: number[];
}

const FACTOR_TEXT: Record<CrossoverFactor, string> = {
  0: 'Myšlenkový pokus: bez crossing-overů by každý chromozom šel do gamety celý – buď od babičky, nebo od dědy. (Ve skutečnosti by takové meiózy často selhaly: crossing-over drží páry chromozomů pohromadě, dokud se správně nerozejdou.)',
  1: `Skutečnost: vajíčko má v průměru asi ${FACTS.crossoversFemale.value} crossing-overů, spermie asi ${FACTS.crossoversMale.value}. Chromozomy se tak dědí ve velkých kusech.`,
  10: 'Myšlenkový pokus: desetkrát víc crossing-overů rozseká chromozomy na drobné kousky. Podíly pak vycházejí mnohem blíž průměru.',
};

/** Popisek přihrádky histogramu: „23–24 %“ (rozsah bez mezer kolem pomlčky). */
const binRange = (a: number, b: number) => `${formatNumber(a * 100, 0)}–${formatPercent(b)}`;

export function ThousandChildren() {
  const [factor, setFactor] = useState<CrossoverFactor>(1);
  const [data, setData] = useState<Data>({ mgm: [], sib: [] });
  const [target, setTarget] = useState(BATCH);
  const [running, setRunning] = useState(false);
  const timer = useRef<number | undefined>(undefined);

  const run = (f: CrossoverFactor, total: number, base: Data, seed: number) => {
    window.clearTimeout(timer.current);
    const rng = createRng(seed);
    const mgm = [...base.mgm];
    const sib = [...base.sib];
    setTarget(total);
    setRunning(true);
    const tick = () => {
      const t0 = performance.now();
      while (mgm.length < total && performance.now() - t0 < 14) {
        const r = simulateFamily(rng, f);
        mgm.push(r.mgm);
        sib.push(r.sib);
      }
      setData({ mgm: [...mgm], sib: [...sib] });
      if (mgm.length < total) timer.current = window.setTimeout(tick, 16);
      else setRunning(false);
    };
    tick();
  };

  useEffect(() => {
    // úvodní ukázka: tisíc dětí se stálým semínkem, spočítá se v dávkách hned po načtení
    run(1, BATCH, { mgm: [], sib: [] }, 1000);
    return () => window.clearTimeout(timer.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const changeFactor = (f: CrossoverFactor) => {
    setFactor(f);
    run(f, BATCH, { mgm: [], sib: [] }, randomSeed());
  };
  const restart = () => run(factor, BATCH, { mgm: [], sib: [] }, randomSeed());
  const addMore = () => run(factor, Math.min(MAX, data.mgm.length + BATCH), data, randomSeed());

  const a = useMemo(() => summarize(data.mgm), [data]);
  const b = useMemo(() => summarize(data.sib), [data]);
  const n = data.mgm.length;
  const pct = (v: number) => formatPercent(v, 1);

  return (
    <Figure
      title="Tisíc dětí stejných rodičů"
      controlsPosition="top"
      controls={
        <div className={s.statControls}>
          <Segmented<'0' | '1' | '10'>
            label="Kolik crossing-overů má každá gameta"
            value={String(factor) as '0' | '1' | '10'}
            onChange={(v) => changeFactor(Number(v) as CrossoverFactor)}
            options={[
              { value: '0', label: 'žádné', title: 'Myšlenkový pokus' },
              { value: '1', label: 'skutečný počet' },
              { value: '10', label: '10× víc', title: 'Myšlenkový pokus' },
            ]}
          />
          <div className={s.statButtons}>
            <Button variant="primary" icon="dice" onClick={restart} disabled={running}>
              Znovu 1 000 dětí
            </Button>
            <Button icon="plus" onClick={addMore} disabled={running || n >= MAX}>
              Přidat 1 000
            </Button>
          </div>
        </div>
      }
      caption={
        <>
          Každé dítě vzniklo z jiného náhodného vajíčka a jiné spermie; pro sdílenou DNA dostalo i jednoho sourozence. Čárkovaná čára je
          průměr, který čekáme, žlutý pruh ukazuje, kam padlo 95 % dětí.
        </>
      }
    >
      <div className={s.statWrap}>
        {/* hlásí se až hotový výsledek – průběžné počítadlo by čtečku zahltilo */}
        <p className="visually-hidden" aria-live="polite">
          {running || n === 0
            ? ''
            : `Narozeno ${formatInt(n)} ${plural(n, 'dítě', 'děti', 'dětí')}. Od babičky z matčiny strany v průměru ${pct(a.mean)}, 95 % mezi ${pct(a.lo95)} a ${pct(a.hi95)}. Sourozenci sdílejí v průměru ${pct(b.mean)}.`}
        </p>
        <div className={s.progressRow}>
          <span className="tabular">
            {running ? 'Rodí se… ' : 'Narozeno: '}
            <strong>{formatInt(n)}</strong> {plural(n, 'dítě', 'děti', 'dětí')}
          </span>
          <div className={s.progress} aria-hidden="true">
            <span style={{ width: `${Math.min(1, n / Math.max(1, target)) * 100}%` }} />
          </div>
        </div>
        <p className={s.factorNote} data-pokus={factor !== 1 || undefined}>
          {FACTOR_TEXT[factor]}
        </p>
        <div className={s.histGrid}>
          <div className={s.histCol}>
            <h3 className={s.histTitle}>Kolik DNA má dítě od babičky z matčiny strany</h3>
            <NiceHistogram
              values={data.mgm}
              domain={[0.05, 0.45]}
              bins={40}
              ticks={[0.05, 0.1, 0.15, 0.2, 0.25, 0.3, 0.35, 0.4, 0.45]}
              narrowTicks={[0.1, 0.2, 0.3, 0.4]}
              formatTick={(v) => formatPercent(v)}
              formatBin={(v) => formatPercent(v)}
              formatRange={binRange}
              band={n >= 200 ? [a.lo95, a.hi95] : null}
              ariaLabel={`Histogram podílu DNA od babičky z matčiny strany u ${formatInt(n)} dětí`}
              markers={[{ value: 0.25, label: 'očekávání 25 %' }]}
              color={ORIGIN_COLOR.mgm}
            />
            <StatRow s={a} n={n} fmt={pct} who="dětí" />
          </div>
          <div className={s.histCol}>
            <h3 className={s.histTitle}>Kolik DNA sdílí dva sourozenci</h3>
            <NiceHistogram
              values={data.sib}
              domain={[0.2, 0.8]}
              bins={60}
              ticks={[0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8]}
              narrowTicks={[0.2, 0.4, 0.6, 0.8]}
              formatTick={(v) => formatPercent(v)}
              formatBin={(v) => formatPercent(v)}
              formatRange={binRange}
              band={n >= 200 ? [b.lo95, b.hi95] : null}
              ariaLabel={`Histogram sdílené DNA u ${formatInt(n)} dvojic sourozenců`}
              markers={[{ value: 0.5, label: 'očekávání 50 %' }]}
              color="var(--accent)"
            />
            <StatRow s={b} n={n} fmt={pct} who="dvojic" />
          </div>
        </div>
      </div>
    </Figure>
  );
}

function StatRow({ s: sum, n, fmt, who }: { s: ReturnType<typeof summarize>; n: number; fmt: (v: number) => string; who: string }) {
  if (n === 0) return <p className={s.cardNote}>Počítám…</p>;
  const range = (a: number, b: number) => `${formatNumber(a * 100, 1, 1)}–${formatPercent(b, 1)}`;
  return (
    <dl className={s.statRow}>
      <div>
        <dt>průměr</dt>
        <dd className="tabular">{fmt(sum.mean)}</dd>
      </div>
      <div>
        <dt>nejméně–nejvíc</dt>
        <dd className="tabular">{range(sum.min, sum.max)}</dd>
      </div>
      <div>
        <dt>95 % {who} mezi</dt>
        <dd className="tabular">{range(sum.lo95, sum.hi95)}</dd>
      </div>
    </dl>
  );
}
