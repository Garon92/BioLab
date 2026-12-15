import { motion } from 'framer-motion';
import { useEffect, useMemo, useRef, useState } from 'react';
import { BarChart, Button, Figure, GenotypeLabel, Icon, Segmented, Switch, type BarDatum } from '@/components';
import { useInterval, useKeepInPlace, useReducedMotionPref } from '@/lib/hooks';
import { createRng, randomSeed, type Rng } from '@/lib/random';
import { countLabel, formatInt, formatPercent } from '@/lib/format';
import { cross, genotypeParts, randomChild, type CrossResult, type SimulatedChild, type TraitDef } from '@/lib/genetics/inheritance';
import { BADGE, STATUS_COLOR, cap, pctText, binom, exactRatioProbability, familyStats, keyPhenotype, makeFamily, phenoShort, traitOf, type TraitId } from './logic';
import { BabySymbol } from './glyphs';
import { TRAIT_LABEL, phenotypeList, type CrossState } from './PunnettBuilder';
import s from './krizeni.module.css';

const PRESETS: readonly { id: string; label: string; state: CrossState }[] = [
  { id: 'cf', label: 'Dva přenašeči CF', state: { traitId: 'cf', mother: ['N', 'c'], father: ['N', 'c'] } },
  { id: 'abo', label: 'Skupiny A0 × B0', state: { traitId: 'abo', mother: ['A', 'O'], father: ['B', 'O'] } },
  { id: 'hd', label: 'Huntingtonova choroba u otce', state: { traitId: 'hd', mother: ['h', 'h'], father: ['H', 'h'] } },
  { id: 'cb', label: 'Matka přenašečka barvosleposti', state: { traitId: 'colorblind', mother: ['N', 'd'], father: ['N'] } },
];

const TOTAL = 100;

/** Horní mez osy dělitelná čtyřmi, ať jsou dílky celá čísla. */
function countMax(v: number): number {
  for (const c of [4, 8, 12, 20, 40, 60, 80, 100, 120]) if (c >= v * 1.04) return c;
  return Math.ceil(v / 40) * 40;
}
const FAMILIES_SHOWN = 6;

interface Category {
  key: string;
  label: string;
  p: number;
  color: string;
}

/** Kategorie dětí pro graf: u genů na X zvlášť synové a dcery. */
function categories(traitId: TraitId, trait: TraitDef, res: CrossResult): Category[] {
  if (trait.mode === 'x-linked') {
    const out: Category[] = [];
    for (const sex of ['F', 'M'] as const) {
      for (const ph of phenotypeList(trait, sex)) {
        const p = res.grid.cells.flat().filter((c) => c.sex === sex && c.phenotype.id === ph.id).length / 4;
        out.push({ key: `${sex}:${ph.id}`, label: `${sex === 'F' ? 'dcera' : 'syn'} ${phenoShort(traitId, ph.id, sex)}`, p, color: STATUS_COLOR[ph.status] });
      }
    }
    return out;
  }
  return phenotypeList(trait, 'F').map((ph) => ({
    key: `:${ph.id}`,
    label: phenoShort(traitId, ph.id, null),
    p: res.phenotypes.find((x) => x.phenotype.id === ph.id)?.p ?? 0,
    color: STATUS_COLOR[ph.status],
  }));
}

const catKey = (trait: TraitDef, k: SimulatedChild) => (trait.mode === 'x-linked' ? `${k.sex}:${k.phenotype.id}` : `:${k.phenotype.id}`);

function Baby({ kid, traitId, size = 22 }: { kid: SimulatedChild; traitId: TraitId; size?: number }) {
  return <BabySymbol sex={kid.sex} status={kid.phenotype.status} badge={BADGE[traitId]?.[kid.phenotype.id]} size={size} />;
}

function generate(rng: Rng, trait: TraitDef, st: CrossState, n: number): SimulatedChild[] {
  return Array.from({ length: n }, () => randomChild(rng, trait, st.mother, st.father));
}

export function Births({ state, onPreset }: { state: CrossState; onPreset: (s: CrossState) => void }) {
  const keep = useKeepInPlace();
  const reduced = useReducedMotionPref();
  const trait = traitOf(state.traitId);
  const res = useMemo(() => cross(trait, state.mother, state.father), [trait, state.mother, state.father]);
  const cats = useMemo(() => categories(state.traitId, trait, res), [state.traitId, trait, res]);
  const key = useMemo(
    () =>
      keyPhenotype(
        res,
        [trait.phenotype(state.mother, 'F').id, trait.phenotype(state.father, 'M').id],
        phenotypeList(trait, 'F').map((p) => p.id),
      ),
    [res, trait, state.mother, state.father],
  );
  // u genů na X tvar podle pohlaví; když se klíčový fenotyp může objevit u synů i dcer, neutrální tvar („barvoslepé“)
  const keySex = trait.mode !== 'x-linked' || !key.bySex ? null : key.bySex.M > 0 && key.bySex.F > 0 ? null : key.bySex.M > 0 ? 'M' : 'F';
  const keyLabel = phenoShort(state.traitId, key.phenotype.id, keySex);
  const [mode, setMode] = useState<'hundred' | 'families'>('hundred');
  const rng = useRef<Rng>(createRng(31));
  // výchozí vzorek bere ze stejného generátoru, takže první „Narodí se 100 dětí“ ho nezopakuje
  const [kids, setKids] = useState<SimulatedChild[]>(() => generate(rng.current, trait, state, TOTAL));
  const [running, setRunning] = useState(false);
  const [animKids, setAnimKids] = useState(false);
  const [fast, setFast] = useState(false);
  const [families, setFamilies] = useState<SimulatedChild[][]>(() => {
    const r = createRng(77);
    return Array.from({ length: FAMILIES_SHOWN }, () => makeFamily(r, trait, state.mother, state.father));
  });
  const [famHist, setFamHist] = useState<number[]>(() => {
    const h = [0, 0, 0, 0, 0];
    return h;
  });
  const [famTotal, setFamTotal] = useState(0);
  const [famMatch, setFamMatch] = useState(0);

  const sig = `${state.traitId}|${state.mother.join('')}|${state.father.join('')}`;
  const lastSig = useRef(sig);

  const tally = (list: SimulatedChild[][], reset: boolean) => {
    const h = reset ? [0, 0, 0, 0, 0] : [...famHist];
    let m = reset ? 0 : famMatch;
    for (const f of list) {
      const st = familyStats(f, res, key.phenotype.id);
      h[st.hits]++;
      if (st.matches) m++;
    }
    setFamHist(h);
    setFamMatch(m);
    setFamTotal((reset ? 0 : famTotal) + list.length);
  };

  // první stav: spočítané rodiny už v grafu
  useEffect(() => {
    tally(families, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // jiní rodiče → nový hotový vzorek
  useEffect(() => {
    if (sig === lastSig.current) return;
    lastSig.current = sig;
    setRunning(false);
    setAnimKids(false);
    setKids(generate(rng.current, trait, state, TOTAL));
    const fams = Array.from({ length: FAMILIES_SHOWN }, () => makeFamily(rng.current, trait, state.mother, state.father));
    setFamilies(fams);
    tally(fams, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sig]);

  useInterval(
    () => {
      if (kids.length >= TOTAL) {
        setRunning(false);
        return;
      }
      const add = Math.min(fast ? 4 : 1, TOTAL - kids.length);
      const next = [...kids, ...generate(rng.current, trait, state, add)];
      setKids(next);
      if (next.length >= TOTAL) setRunning(false);
    },
    running ? (fast ? 30 : 60) : null,
  );

  const startHundred = () => {
    setAnimKids(!reduced);
    if (reduced) {
      setKids(generate(rng.current, trait, state, TOTAL));
      return;
    }
    setKids([]);
    setRunning(true);
  };
  const addOne = () => {
    const kid = generate(rng.current, trait, state, 1);
    setAnimKids(!reduced);
    setKids(kids.length >= TOTAL ? kid : [...kids, ...kid]);
  };
  const clearKids = () => {
    setRunning(false);
    setKids([]);
  };

  const n = kids.length;
  const counts = new Map<string, number>();
  for (const k of kids) counts.set(catKey(trait, k), (counts.get(catKey(trait, k)) ?? 0) + 1);
  const chart: BarDatum[] = cats.map((c) => ({ key: c.key, label: c.label, value: counts.get(c.key) ?? 0, expected: c.p * n, color: c.color }));
  const keyCount = kids.filter((k) => k.phenotype.id === key.phenotype.id).length;
  const xl = trait.mode === 'x-linked';
  // u genů na X zvlášť dcery a synové (pravděpodobnost v rámci pohlaví = podíl políček × 2)
  const bySex = (sex: 'F' | 'M') => {
    const ns = kids.filter((k) => k.sex === sex).length;
    const data: BarDatum[] = cats
      .filter((c) => c.key.startsWith(`${sex}:`))
      .map((c) => {
        const id = c.key.slice(2);
        return { key: c.key, label: phenoShort(state.traitId, id, sex), value: counts.get(c.key) ?? 0, expected: c.p * 2 * ns, color: c.color };
      });
    const hits = kids.filter((k) => k.sex === sex && k.phenotype.id === key.phenotype.id).length;
    const p = (cats.find((c) => c.key === `${sex}:${key.phenotype.id}`)?.p ?? 0) * 2;
    return { ns, data, hits, p };
  };
  const girls = bySex('F');
  const boys = bySex('M');
  const chartMax = (d: BarDatum[]) => countMax(Math.max(1, ...d.map((x) => Math.max(x.value, x.expected ?? 0))));

  const newFamilies = (count: number) => {
    const list = Array.from({ length: count }, () => makeFamily(rng.current, trait, state.mother, state.father));
    setFamilies(list.slice(-FAMILIES_SHOWN));
    tally(list, false);
  };
  const resetFamilies = () => {
    rng.current = createRng(randomSeed());
    const fams = Array.from({ length: FAMILIES_SHOWN }, () => makeFamily(rng.current, trait, state.mother, state.father));
    setFamilies(fams);
    tally(fams, true);
  };
  const famChart: BarDatum[] = famHist.map((c, k) => ({
    key: String(k),
    label: `${k} z 4`,
    value: famTotal ? c / famTotal : 0,
    expected: binom(4, k, key.p),
    color: STATUS_COLOR[key.phenotype.status],
  }));
  const exact = exactRatioProbability(res, 4);
  const pct = (v: number) => formatPercent(v);

  return (
    <Figure
      title="Porodnice"
      caption={
        <>
          Symboly jako v rodokmenu: <strong>čtverec</strong> = chlapec, <strong>kruh</strong> = dívka; plná výplň = vlastnost se
          projevuje, tečka = přenašeč. Čárkovaná značka v grafu = očekávání podle čtverce.
        </>
      }
    >
      <div className={s.births}>
        <div className={s.birthsTop}>
          <div className={s.parentsLine}>
            <span className={s.parentsLabel}>Rodiče:</span>
            <span className={s.momText}>
              <GenotypeLabel parts={genotypeParts(trait, state.mother, 'F')} />
            </span>
            <span aria-hidden="true">×</span>
            <span className={s.dadText}>
              <GenotypeLabel parts={genotypeParts(trait, state.father, 'M')} />
            </span>
            <span className={s.parentsTrait}>· {TRAIT_LABEL[state.traitId]}</span>
          </div>
          <div className={s.presets} role="group" aria-label="Předvolby rodičů">
            {PRESETS.map((p) => (
              <Button
                key={p.id}
                size="sm"
                pressed={p.state.traitId === state.traitId && p.state.mother.join('') === state.mother.join('') && p.state.father.join('') === state.father.join('')}
                onClick={(e) => {
                  // předvolba mění i čtverec v obrázku nad Porodnicí – tlačítko ale zůstane pod prstem
                  keep(e.currentTarget);
                  onPreset(p.state);
                }}
              >
                {p.label}
              </Button>
            ))}
          </div>
          <Segmented
            label="Režim"
            value={mode}
            onChange={setMode}
            options={[
              { value: 'hundred', label: '100 dětí' },
              { value: 'families', label: 'Rodiny se 4 dětmi' },
            ]}
          />
        </div>

        {mode === 'hundred' ? (
          <div className={`${s.birthsGrid} ${s.birthsGridHundred}`}>
            <div className={s.nursery}>
              <div className={s.babyGrid} role="img" aria-label={`${countLabel(n, 'narozené dítě', 'narozené děti', 'narozených dětí')}, z toho ${formatInt(keyCount)} ${keyLabel}`}>
                {Array.from({ length: TOTAL }, (_, i) => {
                  const kid = kids[i];
                  return (
                    <div key={i} className={s.babySlot}>
                      {kid ? (
                        animKids ? (
                          <motion.div initial={{ scale: 0.2, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ duration: 0.25 }}>
                            <Baby kid={kid} traitId={state.traitId} />
                          </motion.div>
                        ) : (
                          <Baby kid={kid} traitId={state.traitId} />
                        )
                      ) : (
                        <span className={s.babyEmpty} />
                      )}
                    </div>
                  );
                })}
              </div>
              <div className={s.nurseryButtons}>
                <Button variant="primary" icon="play" onClick={startHundred} disabled={running}>
                  Narodí se 100 dětí
                </Button>
                <Button icon="plus" onClick={addOne} disabled={running}>
                  Jedno dítě
                </Button>
                <Button variant="ghost" icon="restart" onClick={clearKids}>
                  Vynulovat
                </Button>
                <Switch id="kr-fast" label="Rychle" checked={fast} onChange={setFast} />
              </div>
            </div>
            <div className={s.nurseryStats}>
              <div className={s.bigCount} aria-live="polite">
                <span className={s.bigCountNum}>{formatInt(n)}</span>
                <span className={s.bigCountLabel}>{n === 1 ? 'narozené dítě' : n >= 2 && n <= 4 ? 'narozené děti' : 'narozených dětí'}</span>
              </div>
              {xl ? (
                <div className={s.sexCharts}>
                  {([
                    ['Dcery', girls],
                    ['Synové', boys],
                  ] as const).map(([title, g]) => (
                    <div key={title} className={s.chartBlock}>
                      <span className={s.chartTitle}>
                        {title} ({formatInt(g.ns)})
                      </span>
                      <BarChart data={g.data} ariaLabel={`${title}: počty podle fenotypu a očekávání`} height={150} max={chartMax(g.data)} format={(v) => formatInt(v)} axisFormat={(v) => formatInt(v)} />
                    </div>
                  ))}
                </div>
              ) : (
                <BarChart data={chart} ariaLabel="Počty narozených dětí podle fenotypu a očekávání" height={200} max={chartMax(chart)} format={(v) => formatInt(v)} axisFormat={(v) => formatInt(v)} />
              )}
              <p className={s.resultSentence}>
                {n === 0 ? (
                  <>Zatím se nenarodilo žádné dítě. Spusť porodnici.</>
                ) : xl ? (
                  <>
                    <strong>
                      Synové – {phenoShort(state.traitId, key.phenotype.id, 'M')}: {formatInt(boys.hits)} z {formatInt(boys.ns)}
                      {boys.ns ? ` (${pctText(boys.hits / boys.ns)})` : ''}
                    </strong>
                    , čekali bychom {pctText(boys.p)}. Dcery – {phenoShort(state.traitId, key.phenotype.id, 'F')}: {formatInt(girls.hits)} z{' '}
                    {formatInt(girls.ns)}. Každý syn dostal svůj jediný X od matky.
                  </>
                ) : (
                  <>
                    <strong>
                      {cap(keyLabel)}: {formatInt(keyCount)} z {formatInt(n)} ({pctText(keyCount / n)})
                    </strong>
                    . Podle čtverce bychom čekali {pctText(key.p)}. {n < 30 ? 'U pár dětí může být odchylka velká.' : 'Čím víc dětí, tím blíž očekávání.'}
                  </>
                )}
              </p>
            </div>
          </div>
        ) : (
          <div className={s.birthsGrid}>
            <div className={s.familiesCol}>
              <ul className={s.familyList}>
                  {families.map((f, i) => {
                    const st = familyStats(f, res, key.phenotype.id);
                    return (
                      <motion.li
                        key={`${famTotal}-${i}`}
                        className={s.family}
                        initial={reduced ? false : { opacity: 0, x: -12 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ duration: reduced ? 0 : 0.3, delay: reduced ? 0 : i * 0.06 }}
                      >
                        <span className={s.familyName}>Rodina {formatInt(famTotal - families.length + i + 1)}</span>
                        <span className={s.familyKids}>
                          {f.map((k, j) => (
                            <Baby key={j} kid={k} traitId={state.traitId} size={24} />
                          ))}
                        </span>
                        <span className={s.familyHits}>
                          {formatInt(st.hits)}× {keyLabel}
                        </span>
                        {/* odznak drží místo v každém řádku (kde rodina poměru neodpovídá, je neviditelný): řádky mají
                            stejnou výšku, takže tlačítka pod seznamem se po nových rodinách neposunou */}
                        <span className={s.familyMatch} data-off={!st.matches || undefined} aria-hidden={!st.matches || undefined}
                          title={st.matches ? 'Složení přesně podle poměru ze čtverce' : undefined}>
                          <Icon name="check" size={14} />
                          <span className={s.familyMatchText}>přesně podle čtverce</span>
                        </span>
                      </motion.li>
                    );
                  })}
              </ul>
              <div className={s.nurseryButtons}>
                <Button variant="primary" icon="shuffle" onClick={() => newFamilies(FAMILIES_SHOWN)}>
                  Dalších 6 rodin
                </Button>
                <Button icon="plus" onClick={() => newFamilies(1000)}>
                  1 000 rodin najednou
                </Button>
                <Button variant="ghost" icon="restart" onClick={resetFamilies}>
                  Vynulovat
                </Button>
              </div>
            </div>
            <div className={s.nurseryStats}>
              <div className={s.bigCount}>
                <span className={s.bigCountNum}>{formatInt(famTotal)}</span>
                <span className={s.bigCountLabel}>{famTotal === 1 ? 'rodina' : famTotal >= 2 && famTotal <= 4 ? 'rodiny' : 'rodin'} se 4 dětmi</span>
              </div>
              <span className={s.chartTitle}>Podíl rodin podle počtu dětí s fenotypem „{keyLabel}“</span>
              <BarChart data={famChart} ariaLabel="Podíl rodin podle počtu dětí s klíčovým fenotypem" height={190} max={1} format={pct} axisFormat={pct} />
              <p className={s.resultSentence}>
                <span className={s.matchKey} aria-hidden="true">
                  <Icon name="check" size={12} />
                </span>{' '}
                Přesně podle poměru ze čtverce dopadlo <strong>{formatInt(famMatch)}</strong> z {formatInt(famTotal)} rodin
                {famTotal ? ` (${pctText(famMatch / famTotal)})` : ''}. Teoreticky jen {pctText(exact)} – malé rodiny se od
                poměru odchylují běžně.
              </p>
            </div>
          </div>
        )}
      </div>
    </Figure>
  );
}
