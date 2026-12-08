import { useMemo, useState } from 'react';
import { Figure, Segmented } from '@/components';
import { layoutPedigree, parentToChildPath } from '../rodokmen/layout';
import { PedLegend, type ChartLine, type ChartPerson } from '../rodokmen/PedigreeChart';
import { PedCanvas } from '../rodokmen/PedView';
import { plural } from '@/lib/format';
import s from './zajimavosti.module.css';

type Mode = 'mt' | 'y';

interface FamPerson {
  id: string;
  name: string;
  sex: 'F' | 'M';
  motherId?: string;
  fatherId?: string;
  /** příjmení u mužů (linie Y) */
  surname?: string;
}

/** Čtyřgenerační rodina: kdo se přiženil nebo přivdal, nemá v rodokmenu rodiče. */
const FAMILY: readonly FamPerson[] = [
  { id: 'josef', name: 'Josef', sex: 'M', surname: 'Novák' },
  { id: 'marie', name: 'Marie', sex: 'F' },
  { id: 'anna', name: 'Anna', sex: 'F', motherId: 'marie', fatherId: 'josef' },
  { id: 'jan', name: 'Jan', sex: 'M', motherId: 'marie', fatherId: 'josef' },
  { id: 'vera', name: 'Věra', sex: 'F', motherId: 'marie', fatherId: 'josef' },
  { id: 'karel', name: 'Karel', sex: 'M', surname: 'Svoboda' },
  { id: 'eva', name: 'Eva', sex: 'F' },
  { id: 'pavel', name: 'Pavel', sex: 'M', surname: 'Dvořák' },
  { id: 'lucie', name: 'Lucie', sex: 'F', motherId: 'anna', fatherId: 'karel' },
  { id: 'petr', name: 'Petr', sex: 'M', motherId: 'anna', fatherId: 'karel' },
  { id: 'tomas', name: 'Tomáš', sex: 'M', motherId: 'eva', fatherId: 'jan' },
  { id: 'jana', name: 'Jana', sex: 'F', motherId: 'eva', fatherId: 'jan' },
  { id: 'klara', name: 'Klára', sex: 'F', motherId: 'vera', fatherId: 'pavel' },
  { id: 'martin', name: 'Martin', sex: 'M', surname: 'Černý' },
  { id: 'tereza', name: 'Tereza', sex: 'F' },
  { id: 'kristyna', name: 'Kristýna', sex: 'F' },
  { id: 'david', name: 'David', sex: 'M', surname: 'Kučera' },
  { id: 'filip', name: 'Filip', sex: 'M', surname: 'Veselý' },
  { id: 'ema', name: 'Ema', sex: 'F', motherId: 'lucie', fatherId: 'martin' },
  { id: 'adam', name: 'Adam', sex: 'M', motherId: 'lucie', fatherId: 'martin' },
  { id: 'ondrej', name: 'Ondřej', sex: 'M', motherId: 'tereza', fatherId: 'petr' },
  { id: 'jakub', name: 'Jakub', sex: 'M', motherId: 'kristyna', fatherId: 'tomas' },
  { id: 'sara', name: 'Sára', sex: 'F', motherId: 'kristyna', fatherId: 'tomas' },
  { id: 'matyas', name: 'Matyáš', sex: 'M', motherId: 'jana', fatherId: 'david' },
  { id: 'eliska', name: 'Eliška', sex: 'F', motherId: 'klara', fatherId: 'filip' },
];

const BY_ID: Record<string, FamPerson> = Object.fromEntries(FAMILY.map((p) => [p.id, p]));

function families() {
  const map = new Map<string, { id: string; fatherId: string; motherId: string; childIds: string[] }>();
  for (const p of FAMILY) {
    if (!p.motherId || !p.fatherId) continue;
    const key = `${p.fatherId}+${p.motherId}`;
    const f = map.get(key) ?? { id: key, fatherId: p.fatherId, motherId: p.motherId, childIds: [] };
    f.childIds.push(p.id);
    map.set(key, f);
  }
  return [...map.values()];
}

/** Příjmení: muži z linie dědí otcovo; ženy ho nesou, ale v tradici ho sňatkem mění. */
function surnameOf(p: FamPerson): string | undefined {
  if (p.sex !== 'M') return undefined;
  let cur: FamPerson | undefined = p;
  while (cur && !cur.surname) cur = cur.fatherId ? BY_ID[cur.fatherId] : undefined;
  return cur?.surname;
}

/** Kořen linie: mtDNA po matkách nahoru, Y po otcích nahoru. */
function lineageRoot(id: string, mode: Mode): string {
  let cur = BY_ID[id];
  for (;;) {
    const up = mode === 'mt' ? cur.motherId : cur.fatherId;
    if (!up) return cur.id;
    cur = BY_ID[up];
  }
}

/** Všichni, kdo linii zdědili (mtDNA: všechny děti žen linie; Y: synové mužů linie). */
function lineageMembers(root: string, mode: Mode): string[] {
  const out = [root];
  const queue = [root];
  while (queue.length) {
    const cur = BY_ID[queue.shift()!];
    const passes = mode === 'mt' ? cur.sex === 'F' : cur.sex === 'M';
    if (!passes) continue;
    for (const k of FAMILY) {
      const fromParent = mode === 'mt' ? k.motherId === cur.id : k.fatherId === cur.id;
      if (!fromParent) continue;
      if (mode === 'y' && k.sex !== 'M') continue;
      out.push(k.id);
      queue.push(k.id);
    }
  }
  return out;
}

function chainTo(id: string, mode: Mode): string[] {
  const chain = [id];
  let cur = BY_ID[id];
  for (;;) {
    const up = mode === 'mt' ? cur.motherId : cur.fatherId;
    if (!up) break;
    chain.unshift(up);
    cur = BY_ID[up];
  }
  return chain;
}

const DEFAULT_SELECTION: Record<Mode, string> = { mt: 'marie', y: 'josef' };

export function LineageFamily() {
  const [mode, setMode] = useState<Mode>('mt');
  const [selected, setSelected] = useState<Record<Mode, string>>(DEFAULT_SELECTION);
  const sel = selected[mode];
  const layout = useMemo(
    () => layoutPedigree(FAMILY.map((p) => ({ id: p.id, sex: p.sex })), families(), 'josef', { slot: 58, size: 30, rowH: 100, left: 34 }),
    [],
  );

  const selPerson = BY_ID[sel];
  const womanInY = mode === 'y' && selPerson.sex === 'F';
  const root = womanInY ? null : lineageRoot(sel, mode);
  const members = root ? lineageMembers(root, mode) : [];
  const memberSet = new Set(members);
  const color = mode === 'mt' ? 'var(--origin-mom)' : 'var(--origin-dad)';

  const people: ChartPerson[] = FAMILY.map((p) => {
    const pos = layout.pos[p.id];
    const inLine = memberSet.has(p.id);
    const deadEnd = inLine && mode === 'mt' && p.sex === 'M';
    const sn = surnameOf(p);
    return {
      id: p.id,
      x: pos.x,
      y: pos.y,
      sex: p.sex,
      fill: inLine ? color : null,
      fillOpacity: inLine ? (p.id === root && !deadEnd ? 1 : 0.78) : 1,
      ring: p.id === sel ? 'var(--accent)' : null,
      dim: members.length > 0 && !inLine && p.id !== sel,
      label: mode === 'y' && sn ? [p.name, sn] : p.name,
      ariaLabel: `${p.name}${sn && mode === 'y' ? ` ${sn}` : ''}, ${p.sex === 'F' ? 'žena' : 'muž'}${inLine ? (mode === 'mt' ? ', má tuto mtDNA' : ', má tento chromozom Y') : ''}`,
      overlay: deadEnd ? (
        <g transform={`translate(${layout.size / 2 + 2} ${-layout.size / 2 - 2})`} aria-hidden="true">
          <circle r={7} style={{ fill: 'var(--surface)', stroke: 'var(--ink-2)' }} strokeWidth={1.4} />
          <path d="M -3.6 0 H 3.6" strokeWidth={2} strokeLinecap="round" style={{ stroke: 'var(--ink-2)' }} />
        </g>
      ) : undefined,
    };
  });

  const lines = layout.lines.map((l) => ({ id: l.id, d: l.d, dim: members.length > 0 }));
  const highlights: ChartLine[] = [];
  for (const id of members) {
    const p = BY_ID[id];
    const parent = mode === 'mt' ? p.motherId : p.fatherId;
    if (!parent || !memberSet.has(parent)) continue;
    const d = parentToChildPath(layout, parent, id);
    const gen = layout.pos[id].gen;
    const rootGen = root ? layout.pos[root].gen : 0;
    if (d) highlights.push({ id: `${mode}-${parent}-${id}`, d, color, width: 3.2, delay: (gen - rootGen - 1) * 0.35 });
  }

  // text pod rodokmenem
  const men = members.filter((id) => BY_ID[id].sex === 'M');
  const chain = chainTo(sel, mode).map((id) => BY_ID[id].name);
  let info;
  if (womanInY) {
    info = (
      <>
        <strong>{selPerson.name}</strong> chromozom Y nemá – ženy mají dva X. Od otce dostala X. Klikni na některého muže.
      </>
    );
  } else if (mode === 'mt') {
    const rootP = BY_ID[root!];
    const stop = (
      <>
        (značka <span className={s.inlineStop} aria-hidden="true" />
        <span className="visually-hidden">kolečko s vodorovnou čárou</span>)
      </>
    );
    if (rootP.sex === 'M') {
      // muž, jehož matka v rodokmenu není (přiženil se): mtDNA má, ale nikomu ji nepředá
      info = (
        <>
          <strong>{rootP.name}</strong> má mtDNA po své matce, která v rodokmenu není. Svým dětem ji nepředá {stop} – každé dítě má mtDNA po
          své matce. Klikni na ženu, ať vidíš celou linii.
        </>
      );
    } else {
      info = (
        <>
          {sel === root ? (
            <>
              <strong>{rootP.name}</strong> předala svou mtDNA všem svým dětem. Dál ji ale předávají jen dcery.
            </>
          ) : (
            <>
              <span className={s.trail}>{chain.join(' → ')}</span>: po téhle linii matek zdědil{selPerson.sex === 'F' ? 'a' : ''} {selPerson.name}{' '}
              mitochondrie.
            </>
          )}{' '}
          V rodině ji {plural(members.length, 'má', 'mají', 'má')}{' '}
          <strong>
            {members.length}&nbsp;{plural(members.length, 'člověk', 'lidé', 'lidí')}
          </strong>
          {men.length === 0 ? (
            '.'
          ) : (
            <>
              , z toho {men.length}&nbsp;{plural(men.length, 'muž', 'muži', 'mužů')} –{' '}
              {men.length === 1 ? 'ten ji má, ale svým dětem nepředá' : 'ti ji mají, ale svým dětem nepředají'} {stop}.
            </>
          )}
        </>
      );
    }
  } else {
    const rootP = BY_ID[root!];
    const surname = surnameOf(rootP);
    if (members.length === 1) {
      // muž bez syna: jeho linie Y v rodině končí
      info = (
        <>
          <strong>{rootP.name}</strong> by chromozom Y předal jen synům – stejně, jako se tradičně dědí příjmení {surname}. Syna ale nemá, takže
          tahle linie Y v rodině končí.
        </>
      );
    } else {
      info = (
        <>
          {chain.length > 1 ? (
            <>
              <span className={s.trail}>{chain.join(' → ')}</span>: chromozom Y jde jen z otce na syna – stejně, jako se tradičně dědí příjmení{' '}
              {surname}.
            </>
          ) : (
            <>
              <strong>{rootP.name}</strong> předává chromozom Y jen synům – stejně, jako se tradičně dědí příjmení {surname}.
            </>
          )}{' '}
          V rodině ho {plural(members.length, 'má', 'mají', 'má')}{' '}
          <strong>
            {members.length}&nbsp;{plural(members.length, 'muž', 'muži', 'mužů')}
          </strong>
          .
        </>
      );
    }
  }

  return (
    <Figure
      title="Dvě linie, které se nemíchají"
      legend={
        <PedLegend
          items={
            mode === 'mt'
              ? [
                  { sex: 'F', fill: 'var(--origin-mom)', label: 'má mtDNA vybrané linie' },
                  { sex: 'M', fill: 'var(--origin-mom)', fillOpacity: 0.78, label: 'muž: má ji, ale nepředá (⊖)' },
                  { sex: 'F', ring: 'var(--accent)', label: 'vybraný člověk' },
                ]
              : [
                  { sex: 'M', fill: 'var(--origin-dad)', label: 'má chromozom Y vybrané linie' },
                  { sex: 'F', label: 'ženy chromozom Y nemají' },
                  { sex: 'M', ring: 'var(--accent)', label: 'vybraný člověk' },
                ]
          }
        />
      }
    >
      <div className="bl-stack">
        <div className={s.rowBetween}>
          <Segmented
            label="Sleduj"
            value={mode}
            onChange={setMode}
            options={[
              { value: 'mt', label: 'mtDNA – po matce' },
              { value: 'y', label: 'Chromozom Y – po otci' },
            ]}
          />
          <p className={s.hint}>Klikni na kohokoli v rodině – zvýrazní se, čí linii nese a kdo další ji má.</p>
        </div>
        <PedCanvas
          layout={layout}
          people={people}
          lines={lines}
          highlights={highlights}
          ariaLabel={mode === 'mt' ? 'Rodina: dědičnost mitochondriální DNA' : 'Rodina: dědičnost chromozomu Y'}
          onSelect={(id) => setSelected((prev) => ({ ...prev, [mode]: id }))}
          selectedId={sel}
          maxScale={1.25}
          minScaleNarrow={0.76}
          minTextPx={9.5}
          focusIds={members.length ? members : [sel]}
        />
        <p className={s.lineageInfo} aria-live="polite">
          {info}
        </p>
      </div>
    </Figure>
  );
}

