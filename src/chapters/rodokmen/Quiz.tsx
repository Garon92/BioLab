import { useLayoutEffect, useMemo, useState, type ReactNode } from 'react';
import { Button, Figure, Icon, Legend, Term } from '@/components';
import { useElementSize } from '@/lib/hooks';
import { randomSeed } from '@/lib/random';
import { parentToChildPath } from './layout';
import { PedLegend, type ChartLine } from './PedigreeChart';
import { QUIZ_START_SEED, makeQuizCase, type Evidence, type Pedigree, type PedMode } from './pedigree';
import { COMPACT_LAYOUT, NARROW_PANEL, PedCanvas, pedLines, pedPeople, usePedLayout } from './PedView';
import s from './rodokmen.module.css';

const CHOICES: { mode: PedMode; title: string; hint: string }[] = [
  { mode: 'ar', title: 'Autozomálně recesivní', hint: 'přeskakuje generace, muži i ženy' },
  { mode: 'ad', title: 'Autozomálně dominantní', hint: 'v každé generaci, muži i ženy' },
  { mode: 'xr', title: 'Recesivní vázaná na X', hint: 'hlavně muži, přes matky' },
];

/** název typu dědičnosti doprostřed věty (pozor: „X“ zůstává velké) */
const IN_SENTENCE: Record<PedMode, string> = {
  ar: 'autozomálně recesivní dědičnost',
  ad: 'autozomálně dominantní dědičnost',
  xr: 'recesivní dědičnost vázaná na X',
};

const SUMMARY: Record<PedMode, string> = {
  ar: 'Autozomálně recesivní: nemocné děti mají zdravé rodiče-přenašeče, vlastnost přeskakuje generace a postihuje muže i ženy.',
  ad: 'Autozomálně dominantní: vlastnost je v každé generaci, každý postižený má postiženého rodiče a předává se i z otce na syna.',
  xr: 'Recesivní vázaná na X: skoro jen muži, přenáší se přes zdravé matky-přenašečky a nikdy z otce na syna.',
};


function evidenceText(e: Evidence, L: (id: string) => string, ped: Pedigree): ReactNode {
  const b = (id: string) => <b className="mono">{L(id)}</b>;
  const g = e.groups;
  switch (e.kind) {
    case 'aff-of-unaff': {
      // děti seskupené podle rodičů
      const fams: { parents: [string, string]; kids: string[] }[] = [];
      for (const [c, m, f] of g) {
        const parents = [m, f].sort((x, y) => L(x).localeCompare(L(y), 'cs', { numeric: true })) as [string, string];
        const fam = fams.find((x) => x.parents[0] === parents[0] && x.parents[1] === parents[1]);
        if (fam) fam.kids.push(c);
        else fams.push({ parents, kids: [c] });
      }
      const verb = (kids: string[]) =>
        kids.length > 1
          ? kids.every((id) => ped.inds[id].sex === 'F')
            ? 'jsou postižené'
            : 'jsou postižení'
          : ped.inds[kids[0]].sex === 'F'
            ? 'je postižená'
            : 'je postižený';
      const names = (kids: string[]) =>
        kids.map((id, i) => (
          <span key={id}>
            {i > 0 && ' a '}
            {b(id)}
          </span>
        ));
      const [first, second] = fams;
      return (
        <>
          {names(first.kids)} {verb(first.kids)}, ale {first.kids.length > 1 ? 'jejich ' : ''}rodiče {b(first.parents[0])} a {b(first.parents[1])} jsou
          zdraví
          {second && (
            <>
              ; stejně tak {names(second.kids)} (rodiče {b(second.parents[0])} a {b(second.parents[1])})
            </>
          )}
          . Alelu tedy skrytě nesl aspoň jeden z rodičů. <strong>Dominantní dědičnost to vylučuje.</strong>
        </>
      );
    }
    case 'daughter-unaff-father': {
      const [c, , f] = g[0];
      return (
        <>
          {b(c)} je postižená dcera zdravého otce {b(f)}. U dědičnosti vázané na X by dcera potřebovala alelu i od otce, a ten by byl sám
          postižený. <strong>Vazba na X je vyloučená.</strong>
        </>
      );
    }
    case 'outsider': {
      const healthy = g
        .map(([, m, f]) => (ped.inds[m].status === 'affected' ? f : m))
        .filter((x, i, a) => a.indexOf(x) === i);
      return (
        <>
          Postižení jsou v každé generaci a vždy mají postiženého rodiče. U recesivní nemoci by musel být přenašečem každý zdravý partner zvenčí,
          který má s postiženým postižené dítě (
          {healthy.map((id, i) => (
            <span key={id}>
              {i > 0 && ', '}
              {b(id)}
            </span>
          ))}
          ) – u vzácné nemoci krajně nepravděpodobné. <strong>Recesivní dědičnost je velmi nepravděpodobná.</strong>
        </>
      );
    }
    case 'father-son': {
      const [c, , f] = g[0];
      return (
        <>
          Otec {b(f)} předal vlastnost synovi {b(c)}. Syn ale dostává od otce chromozom Y, ne X – u vazby na X by alelu musel mít od zdravé
          matky, která by náhodou byla přenašečka. <strong>Vazba na X tím prakticky padá.</strong>
        </>
      );
    }
    case 'knight': {
      const [gf, m, son] = g[0];
      return (
        <>
          Postižený děda {b(gf)} → zdravá dcera {b(m)} (přenašečka) → postižený vnuk {b(son)}. U recesivní nemoci na autozomu by musel být přenašečem i
          vnukův otec zvenčí. <strong>Typický „skok přes ženu“ vazby na X.</strong>
        </>
      );
    }
    case 'outsider-fathers': {
      return (
        <>
          Postižení jsou jen muži a jejich otcové (
          {g.map(([, , f], i) => (
            <span key={f}>
              {i > 0 && ', '}
              {b(f)}
            </span>
          ))}
          ) jsou zdraví a v rodokmenu nemají žádné nemocné předky. Recesivní nemoc na autozomu by potřebovala, aby byli přenašeči všichni.{' '}
          <strong>Jednodušší vysvětlení: alela na X od matky.</strong>
        </>
      );
    }
  }
}

/** Úzký displej (telefon): odhad, než se změří panel. */
function isNarrowScreen(): boolean {
  return typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia('(max-width: 640px)').matches;
}

/**
 * Do užšího panelu dává kvíz menší rodiny (3 generace), aby byl celý rodokmen vidět bez posouvání:
 * velká rodina se 4 generacemi je široká až ~980 bodů a vejde se až do panelu širokého ~570 px.
 */
const COMPACT_QUIZ_BELOW = 600;

export function InheritanceQuiz() {
  const [seed, setSeed] = useState(QUIZ_START_SEED);
  const [answer, setAnswer] = useState<PedMode | null>(null);
  const [score, setScore] = useState({ right: 0, total: 0 });
  // nápovědy pod odpověďmi skoro prozrazují řešení – ukážou se na požádání, po odpovědi vždy
  const [hints, setHints] = useState(false);
  const [stageRef, stage] = useElementSize<HTMLDivElement>();
  // velikost rodiny se volí podle šířky panelu, ale jen pro nový rodokmen – rozehraný se při otočení telefonu nemění pod rukama
  const [compactSet, setCompactSet] = useState<boolean | null>(null);
  useLayoutEffect(() => {
    if (compactSet === null && stage.width > 0) setCompactSet(stage.width < COMPACT_QUIZ_BELOW);
  }, [stage.width, compactSet]);
  const compact = compactSet ?? isNarrowScreen();
  const quiz = useMemo(() => makeQuizCase(seed, undefined, { compact }), [seed, compact]);
  const { ped } = quiz;
  const narrow = stage.width > 0 && stage.width < NARROW_PANEL;
  const { layout, labels } = usePedLayout(ped, narrow ? COMPACT_LAYOUT : undefined);
  const L = (id: string) => labels[id] ?? id;
  const revealed = answer !== null;

  const evidenceIds = new Set(revealed ? quiz.evidence.flatMap((e) => e.ids) : []);
  const rings: Record<string, string> = {};
  for (const id of evidenceIds) rings[id] = 'var(--accent)';
  const people = pedPeople(ped, layout, labels, { showCarriers: revealed, rings }).map((p) => ({
    ...p,
    // v kvízu prozradí jen to, co je vidět: přenašeči až po odpovědi
    ariaLabel: p.ariaLabel.replace(/cystickou fibrózu|Huntingtonovu chorobu|hemofilii/, 'vlastnost'),
  }));
  const highlights: ChartLine[] = [];
  const DISEASE: Record<PedMode, string> = { ar: 'c', ad: 'H', xr: 'h' };
  const pathLine = (parent: string, child: string, delay = 0): ChartLine | null => {
    const d = parentToChildPath(layout, parent, child);
    if (!d) return null;
    const c = ped.inds[child];
    const got = c.motherId === parent ? c.fromMother : c.fromFather;
    const disease = got === DISEASE[quiz.mode];
    return { id: `q-${parent}-${child}`, d, color: disease ? 'var(--accent)' : 'var(--ink-3)', width: disease ? 3.2 : 2.2, delay };
  };
  if (revealed) {
    for (const e of quiz.evidence) {
      for (const grp of e.groups) {
        const pairs: [string, string, number][] =
          e.kind === 'knight'
            ? [
                [grp[0], grp[1], 0],
                [grp[1], grp[2], 0.25],
              ]
            : [
                [grp[1], grp[0], 0],
                [grp[2], grp[0], 0],
              ];
        for (const [par, child, delay] of pairs) {
          const line = pathLine(par, child, delay);
          if (line && !highlights.some((h) => h.id === line.id)) highlights.push(line);
        }
      }
    }
    highlights.sort((a, b) => (a.color === b.color ? 0 : a.color === 'var(--ink-3)' ? -1 : 1));
  }

  const choose = (m: PedMode) => {
    if (revealed) return;
    setAnswer(m);
    setScore((sc) => ({ right: sc.right + (m === quiz.mode ? 1 : 0), total: sc.total + 1 }));
  };

  const next = () => {
    setSeed(randomSeed());
    setAnswer(null);
    setHints(false);
    if (stage.width > 0) setCompactSet(stage.width < COMPACT_QUIZ_BELOW);
  };

  const ok = answer === quiz.mode;

  return (
    <Figure
      title="Kvíz: urči typ dědičnosti"
      actions={
        <>
          <span className={s.score} aria-live="polite">
            Skóre <b>{score.right}</b> z <b>{score.total}</b>
          </span>
          <Button size="sm" icon="shuffle" onClick={next}>
            {revealed ? 'Další rodokmen' : 'Jiný rodokmen'}
          </Button>
        </>
      }
      legend={
        <div className="bl-stack" style={{ gap: 6 }}>
          <PedLegend
            items={[
              { sex: 'M', label: 'muž' },
              { sex: 'F', label: 'žena' },
              { sex: 'M', fill: 'var(--bad)', label: 'vlastnost se projevuje' },
              ...(revealed ? [{ sex: 'F' as const, dot: 'var(--warn)', label: 'přenašeč(ka) – odhaleno po odpovědi' }] : []),
            ]}
          />
          {revealed && (
            <Legend
              items={[
                { label: 'rodič předal alelu vlastnosti', color: 'var(--accent)', shape: 'line' },
                { label: 'rodič předal běžnou alelu', color: 'var(--ink-3)', shape: 'line' },
              ]}
            />
          )}
        </div>
      }
      caption={
        <>
          Předpoklady jako v učebnici: vlastnost je vzácná, projeví se u každého, kdo má příslušný genotyp (úplná{' '}
          <Term id="penetrance">penetrance</Term>), a nevznikají nové mutace. Partneři, kteří se do rodiny přiženili nebo přivdali, ji tedy
          obvykle nenesou – u recesivní vlastnosti je přenašečem asi 1&nbsp;z&nbsp;25.
        </>
      }
    >
      <div className={s.stageStack} ref={stageRef}>
        <p className={s.quizPrompt}>Prohlédni si, kdo je postižený, a vyber, jak se vlastnost dědí.</p>
        {/* strom se vykreslí, až je známá šířka panelu (ještě před prvním vykreslením na obrazovku) –
            jinak by se při načtení na telefonu viditelně přeskládal do hustšího rozvržení */}
        {stage.width > 0 && (
          <PedCanvas
            layout={layout}
            people={people}
            lines={pedLines(layout)}
            highlights={highlights}
            ariaLabel="Kvízový rodokmen"
            minScaleNarrow={0.62}
            minTextPx={10}
          />
        )}
        <div className={s.quizChoices} role="group" aria-label="Typ dědičnosti">
          {CHOICES.map((c) => {
            const state = !revealed ? undefined : c.mode === quiz.mode ? 'right' : c.mode === answer ? 'wrong' : 'dim';
            return (
              // po odpovědi zůstanou tlačítka v pořadí Tabu (aria-disabled místo disabled), ať klávesnice neztratí místo
              <button key={c.mode} type="button" className={s.choice} data-state={state} aria-disabled={revealed || undefined} onClick={() => choose(c.mode)}>
                <span className={s.choiceTitle}>{c.title}</span>
                {(hints || revealed) && <span className={s.choiceHint}>{c.hint}</span>}
              </button>
            );
          })}
        </div>
        {!revealed && (
          <Button reserve={['Skrýt nápovědu', 'Nápověda: čím se typy liší']} size="sm" variant="ghost" icon="bulb" pressed={hints} onClick={() => setHints((h) => !h)}>
            {hints ? 'Skrýt nápovědu' : 'Nápověda: čím se typy liší'}
          </Button>
        )}
        {revealed && (
          <div className={s.verdict} data-ok={ok} aria-live="polite">
            <div className={s.verdictHead}>
              <Icon name={ok ? 'check' : 'close'} size={20} />
              {ok ? 'Správně!' : `Tentokrát ne – je to ${IN_SENTENCE[quiz.mode]}.`}
            </div>
            <ul>
              {quiz.evidence.map((e, i) => (
                <li key={i}>{evidenceText(e, L, ped)}</li>
              ))}
            </ul>
            <span>{SUMMARY[quiz.mode]}</span>
          </div>
        )}
      </div>
    </Figure>
  );
}
