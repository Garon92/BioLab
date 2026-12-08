import { useMemo, useState, type ReactNode } from 'react';
import { useElementSize } from '@/lib/hooks';
import { Button, Figure, Legend, Segmented, Switch } from '@/components';
import { formatPercent } from '@/lib/format';
import { parentToChildPath } from './layout';
import { PedLegend, type ChartLine } from './PedigreeChart';
import {
  GUIDE_PEDIGREES,
  affectedCount,
  affectedFatherFamilies,
  affectedOfUnaffected,
  childrenOf,
  fatherToSon,
  isAffected,
  knightsMoves,
  oneAffectedParentFamilies,
  skippedGenerations,
  unaffectedParentFamilies,
  type Pedigree,
  type PedMode,
} from './pedigree';
import { COMPACT_LAYOUT, NARROW_PANEL, PedCanvas, RespLabel, pedLines, pedPeople, usePedLayout } from './PedView';
import s from './rodokmen.module.css';

interface ClueResult {
  ids: string[];
  /** [rodič, dítě] – cesty ke zvýraznění */
  paths: [string, string][];
  text: ReactNode;
}

interface Clue {
  id: string;
  label: string;
  title: string;
  compute: (ped: Pedigree, L: (id: string) => string) => ClueResult;
}

const men = (n: number) => `${n} ${n === 1 ? 'muž' : n >= 2 && n <= 4 ? 'muži' : 'mužů'}`;
const women = (n: number) => `${n} ${n === 1 ? 'žena' : n >= 2 && n <= 4 ? 'ženy' : 'žen'}`;
const list = (xs: string[]) => (xs.length <= 1 ? xs.join('') : `${xs.slice(0, -1).join(', ')} a ${xs[xs.length - 1]}`);

const CLUES: Record<PedMode, Clue[]> = {
  ar: [
    {
      id: 'aff-unaff',
      label: 'Nemocné dítě zdravých rodičů',
      title: 'Nemoc se objeví u dítěte zdravých rodičů',
      compute: (ped, L) => {
        const t = affectedOfUnaffected(ped);
        return {
          ids: t.flatMap((x) => [x.child, x.mother, x.father]),
          paths: t.flatMap((x) => [[x.mother, x.child] as [string, string], [x.father, x.child] as [string, string]]),
          text: (
            <>
              <span className={s.count}>{list(t.map((x) => L(x.child)))}</span> {t.length === 1 ? 'má' : 'mají'} zdravé rodiče. Oba rodiče
              jsou přenašeči a každý předal jednu alelu c – dítě má cc. Dominantní nemoc by se takhle „z ničeho“ objevit nemohla (leda novou
              mutací).
            </>
          ),
        };
      },
    },
    {
      id: 'skip',
      label: 'Přeskakuje generace',
      title: 'Nemoc přeskočí generaci',
      compute: (ped, L) => {
        const sk = skippedGenerations(ped);
        const best = sk.sort((a, b) => b.chain.length - a.chain.length)[0];
        if (!best) return { ids: [], paths: [], text: 'V tomto rodokmenu nemoc generaci nepřeskočila.' };
        const chain = best.chain;
        const paths: [string, string][] = [];
        for (let i = 0; i < chain.length - 1; i++) paths.push([chain[i], chain[i + 1]]);
        const middle = chain.slice(1, -1);
        const first = ped.inds[chain[0]];
        const allWomen = middle.every((id) => ped.inds[id].sex === 'F');
        const carriers =
          middle.length === 1
            ? ped.inds[middle[0]].sex === 'F'
              ? 'je zdravá přenašečka'
              : 'je zdravý přenašeč'
            : allWomen
              ? 'jsou zdravé přenašečky'
              : 'jsou zdraví přenašeči';
        return {
          ids: chain,
          paths,
          text: (
            <>
              <span className={s.count}>{L(chain[0])}</span> {first.sex === 'F' ? 'je nemocná' : 'je nemocný'}, {list(middle.map(L))} {carriers} a nemoc se
              znovu objeví až u <span className={s.count}>{L(chain[chain.length - 1])}</span>. Alela c celou dobu putovala rodem, jen byla schovaná.
            </>
          ),
        };
      },
    },
    {
      id: 'sexes',
      label: 'Muži i ženy stejně',
      title: 'Postihuje muže i ženy',
      compute: (ped) => {
        const a = affectedCount(ped);
        return {
          ids: Object.values(ped.inds).filter(isAffected).map((p) => p.id),
          paths: [],
          text: (
            <>
              Nemocní: <span className={s.count}>{men(a.M)}, {women(a.F)}</span>. Gen CFTR leží na autozomu (chromozom 7), který mají muži i ženy
              dvakrát – na pohlaví proto nezáleží.
            </>
          ),
        };
      },
    },
  ],
  ad: [
    {
      id: 'parent',
      label: 'Každý nemocný má nemocného rodiče',
      title: 'Každý nemocný má nemocného rodiče',
      compute: (ped, L) => {
        const kids = Object.values(ped.inds).filter((p) => isAffected(p) && p.motherId && p.fatherId);
        const paths: [string, string][] = [];
        const ids = new Set<string>();
        for (const k of kids) {
          const par = isAffected(ped.inds[k.motherId!]) ? k.motherId! : k.fatherId!;
          paths.push([par, k.id]);
          ids.add(par);
          ids.add(k.id);
        }
        return {
          ids: [...ids],
          paths,
          text: (
            <>
              Nemoc jde v řadě <span className={s.count}>generace za generací</span>: každý nemocný ({list(kids.map((k) => L(k.id)))}) má nemocného
              rodiče. Stačí jediná alela H, takže se nemá kde schovat.
            </>
          ),
        };
      },
    },
    {
      id: 'half',
      label: 'Asi polovina dětí',
      title: 'Dítě nemocného rodiče má šanci 1 : 1',
      compute: (ped) => {
        const fams = oneAffectedParentFamilies(ped);
        const a = fams.reduce((acc, f) => acc + f.affected, 0);
        const t = fams.reduce((acc, f) => acc + f.total, 0);
        const ids = fams.flatMap((f) => [isAffected(ped.inds[f.fam.fatherId]) ? f.fam.fatherId : f.fam.motherId, ...f.fam.childIds]);
        const paths = fams.flatMap((f) => {
          const par = isAffected(ped.inds[f.fam.fatherId]) ? f.fam.fatherId : f.fam.motherId;
          return f.fam.childIds.map((c) => [par, c] as [string, string]);
        });
        return {
          ids,
          paths,
          text: (
            <>
              Rodič Hh předá alelu H každému dítěti s pravděpodobností ½. Tady je nemocných{' '}
              <span className={s.count}>
                {a} z {t} dětí ({formatPercent(a / t)})
              </span>{' '}
              – v malé rodině to kolísá, v průměru vychází polovina.
            </>
          ),
        };
      },
    },
    {
      id: 'father-son',
      label: 'I z otce na syna',
      title: 'Muži i ženy, a klidně z otce na syna',
      compute: (ped, L) => {
        const fs = fatherToSon(ped);
        const a = affectedCount(ped);
        return {
          ids: fs.flatMap((t) => [t.father, t.child]),
          paths: fs.map((t) => [t.father, t.child] as [string, string]),
          text: (
            <>
              Nemocní: {men(a.M)} a {women(a.F)}. Přenos <span className={s.count}>z otce na syna</span> ({list(fs.map((t) => `${L(t.father)} → ${L(t.child)}`))})
              ukazuje, že gen neleží na X – syn od otce dostává Y.
            </>
          ),
        };
      },
    },
    {
      id: 'no-skip',
      label: 'Zdraví rodiče, zdravé děti',
      title: 'Nepřeskakuje generace',
      compute: (ped) => {
        const fams = unaffectedParentFamilies(ped);
        return {
          ids: fams.flatMap((f) => [f.fatherId, f.motherId, ...f.childIds]),
          paths: fams.flatMap((f) => f.childIds.map((c) => [f.fatherId, c] as [string, string])),
          text: (
            <>
              Když jsou oba rodiče zdraví, alelu H nemají – a <span className={s.count}>jejich děti jsou zdravé</span>. Větev rodu bez nemoci už ji
              (bez nové mutace) nedostane.
            </>
          ),
        };
      },
    },
  ],
  xr: [
    {
      id: 'men',
      label: 'Hlavně muži',
      title: 'Postihuje hlavně muže',
      compute: (ped) => {
        const a = affectedCount(ped);
        return {
          ids: Object.values(ped.inds).filter(isAffected).map((p) => p.id),
          paths: [],
          text: (
            <>
              Nemocní: <span className={s.count}>{men(a.M)}, {women(a.F)}</span>. Muž má jen jeden X, takže mu jediná alela h stačí. Žena by
              potřebovala h na obou X – to je vzácné.
            </>
          ),
        };
      },
    },
    {
      id: 'mothers',
      label: 'Přes matky přenašečky',
      title: 'Přenáší se přes zdravé matky',
      compute: (ped, L) => {
        const sons = Object.values(ped.inds).filter((p) => p.sex === 'M' && isAffected(p) && p.motherId && !isAffected(ped.inds[p.motherId]));
        const ids = new Set<string>();
        const paths: [string, string][] = [];
        for (const son of sons) {
          ids.add(son.id);
          ids.add(son.motherId!);
          paths.push([son.motherId!, son.id]);
        }
        const km = knightsMoves(ped);
        for (const k of km) {
          ids.add(k.grandfather);
          paths.push([k.grandfather, k.mother]);
        }
        const moms = [...new Set(sons.map((x) => x.motherId!))];
        return {
          ids: [...ids],
          paths,
          text: (
            <>
              Nemocní synové mají zdravé matky ({list(moms.map(L))}) – ty jsou přenašečky{' '}
              <span className="mono">
                X<sup>H</sup>X<sup>h</sup>
              </span>
              . Typický je{' '}
              <span className={s.count}>skok přes ženu</span>: nemocný děda → zdravá dcera → nemocný vnuk.
            </>
          ),
        };
      },
    },
    {
      id: 'father-son',
      label: 'Nikdy z otce na syna',
      title: 'Nikdy z otce na syna',
      compute: (ped, L) => {
        const fams = affectedFatherFamilies(ped);
        const ids = fams.flatMap((f) => [f.fatherId, ...f.childIds]);
        const paths = fams.flatMap((f) => f.childIds.map((c) => [f.fatherId, c] as [string, string]));
        const kids = fams.flatMap((f) => childrenOf(ped, f.fatherId));
        const sons = kids.filter((k) => k.sex === 'M');
        const daughters = kids.filter((k) => k.sex === 'F');
        const many = fams.length > 1;
        return {
          ids,
          paths,
          text: (
            <>
              {many ? `Nemocní otcové (${list(fams.map((f) => L(f.fatherId)))}) dávají synům` : `Nemocný otec ${L(fams[0]?.fatherId ?? '')} dává synům`} chromozom Y, ne
              svůj X: <span className={s.count}>synové ({list(sons.map((k) => L(k.id)))}) jsou zdraví</span>. Dcery ({list(daughters.map((k) => L(k.id)))}) dostaly
              otcův X s alelou h, a jsou proto všechny přenašečky.
            </>
          ),
        };
      },
    },
  ],
};

/** alela nemoci: fialová cesta = rodič ji předal, šedá = předal zdravou alelu */
const DISEASE_ALLELE: Record<PedMode, string> = { ar: 'c', ad: 'H', xr: 'h' };

const MODE_OPTIONS = [
  { value: 'ar', label: <RespLabel long="Recesivní (CF)" short="Recesivní" /> },
  { value: 'ad', label: <RespLabel long="Dominantní (HD)" short="Dominantní" /> },
  { value: 'xr', label: <RespLabel long="Vázaná na X (hemofilie)" short="Na X" /> },
] as const;

export function PatternGuide() {
  const [mode, setMode] = useState<PedMode>('ar');
  const [clueIdx, setClueIdx] = useState<Record<PedMode, number>>({ ar: 0, ad: 0, xr: 0 });
  const [showCarriers, setShowCarriers] = useState(true);
  const [stageRef, stage] = useElementSize<HTMLDivElement>();
  const ped = useMemo(() => GUIDE_PEDIGREES[mode](), [mode]);
  // na telefonu hustší rozvržení: celý ukázkový rodokmen se vejde bez posouvání do stran
  const narrow = stage.width > 0 && stage.width < NARROW_PANEL;
  const { layout, labels } = usePedLayout(ped, narrow ? COMPACT_LAYOUT : undefined);
  const clues = CLUES[mode];
  const clue = clues[clueIdx[mode]] ?? clues[0];
  const result = useMemo(() => clue.compute(ped, (id) => labels[id] ?? id), [clue, ped, labels]);

  const focus = new Set(result.ids);
  const rings: Record<string, string> = {};
  for (const id of result.ids) rings[id] = 'var(--accent)';
  const people = pedPeople(ped, layout, labels, { showCarriers, rings, focus: result.ids.length ? focus : null });
  const lines = pedLines(layout, result.ids.length > 0);
  const highlights: ChartLine[] = [];
  result.paths.forEach(([par, child], i) => {
    const d = parentToChildPath(layout, par, child);
    const c = ped.inds[child];
    const got = c.motherId === par ? c.fromMother : c.fromFather;
    const disease = got === DISEASE_ALLELE[mode];
    if (d)
      highlights.push({
        id: `g-${par}-${child}`,
        d,
        color: disease ? 'var(--accent)' : 'var(--ink-3)',
        width: disease ? 3.2 : 2.2,
        delay: Math.min(1.2, i * 0.08 + (c.gen - 1) * 0.15),
      });
  });
  // šedé cesty pod fialové
  highlights.sort((a, b) => (a.color === b.color ? 0 : a.color === 'var(--ink-3)' ? -1 : 1));
  const hasDisease = highlights.some((h) => h.color === 'var(--accent)');
  const hasHealthy = highlights.some((h) => h.color === 'var(--ink-3)');

  return (
    <Figure
      title="Průvodce: podle čeho poznáš typ dědičnosti"
      controls={
        mode !== 'ad' ? <Switch id="guide-carriers" label="Ukázat skryté přenašeče" checked={showCarriers} onChange={setShowCarriers} /> : undefined
      }
      legend={
        <div className="bl-stack" style={{ gap: 6 }}>
          <PedLegend
            items={[
              { sex: 'M', fill: 'var(--bad)', label: 'nemoc se projevuje' },
              ...(mode !== 'ad' ? [{ sex: 'F' as const, dot: 'var(--warn)', label: 'přenašeč(ka)' }] : []),
              { sex: 'M', ring: 'var(--accent)', label: 'týká se vybraného vodítka' },
            ]}
          />
          {(hasDisease || hasHealthy) && (
            <Legend
              items={[
                ...(hasDisease ? [{ label: 'rodič předal alelu nemoci', color: 'var(--accent)', shape: 'line' as const }] : []),
                ...(hasHealthy
                  ? [{ label: mode === 'xr' ? 'předal zdravou alelu (otec synovi chromozom Y)' : 'rodič předal zdravou alelu', color: 'var(--ink-3)', shape: 'line' as const }]
                  : []),
              ]}
            />
          )}
        </div>
      }
    >
      <div className={s.stageStack} ref={stageRef}>
        <Segmented label="Ukázková rodina" value={mode} onChange={setMode} options={MODE_OPTIONS} />
        <div className={s.clues} role="group" aria-label="Vodítka">
          {clues.map((c, i) => (
            <Button key={c.id} size="sm" pressed={c.id === clue.id} onClick={() => setClueIdx((prev) => ({ ...prev, [mode]: i }))}>
              {c.label}
            </Button>
          ))}
        </div>
        {/* strom se vykreslí, až je známá šířka panelu (ještě před prvním vykreslením na obrazovku) –
            jinak by se při načtení na telefonu viditelně přeskládal do hustšího rozvržení */}
        {stage.width > 0 && (
          <PedCanvas
            layout={layout}
            people={people}
            lines={lines}
            highlights={highlights}
            ariaLabel={`Ukázkový rodokmen: ${clue.title}`}
            maxScale={1.25}
            minScaleNarrow={0.58}
            focusIds={result.ids}
            minTextPx={10}
          />
        )}
        <div className={s.narration} aria-live="polite">
          <span className={s.narrationTitle}>{clue.title}</span>
          <p>{result.text}</p>
        </div>
      </div>
    </Figure>
  );
}
