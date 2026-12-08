import { useRef, useState, type KeyboardEvent } from 'react';
import { Figure, Icon, Segmented } from '@/components';
import { TYPES, label, plasma, redCells, type BloodType } from './model';
import s from './krevni.module.css';

type Mode = 'cells' | 'plasma';

/** Tabulka dárce × příjemce: klikni na políčko a uvidíš, proč transfuze jde nebo nejde. */
export function DonorMatrix() {
  const [mode, setMode] = useState<Mode>('cells');
  const [sel, setSel] = useState<[number, number]>([3, 0]); // dárce A+, příjemce 0−
  const check = (d: BloodType, r: BloodType) => (mode === 'cells' ? redCells(d, r) : plasma(d, r));
  const donor = TYPES[sel[0]];
  const recipient = TYPES[sel[1]];
  const v = check(donor, recipient);
  const okCount = TYPES.filter((r) => check(donor, r).ok).length;
  // klávesnice: tabulka je jedna zastávka Tabu, mezi políčky se chodí šipkami (výběr jde s fokusem)
  const tableRef = useRef<HTMLTableElement>(null);
  const last = TYPES.length - 1;
  const onCellKey = (i: number, k: number) => (e: KeyboardEvent<HTMLButtonElement>) => {
    const next: [number, number] | null =
      e.key === 'ArrowDown'
        ? [Math.min(last, i + 1), k]
        : e.key === 'ArrowUp'
          ? [Math.max(0, i - 1), k]
          : e.key === 'ArrowRight'
            ? [i, Math.min(last, k + 1)]
            : e.key === 'ArrowLeft'
              ? [i, Math.max(0, k - 1)]
              : e.key === 'Home'
                ? [e.ctrlKey ? 0 : i, 0]
                : e.key === 'End'
                  ? [e.ctrlKey ? last : i, last]
                  : null;
    if (!next) return;
    e.preventDefault();
    setSel(next);
    tableRef.current?.querySelector<HTMLButtonElement>(`[data-cell="${next[0]}-${next[1]}"]`)?.focus();
  };

  return (
    <Figure
      title="Kdo může darovat komu"
      controlsPosition="top"
      controls={
        <Segmented
          label="Co se podává"
          value={mode}
          onChange={(m) => setMode(m as Mode)}
          options={[
            { value: 'cells', label: 'červené krvinky' },
            { value: 'plasma', label: 'plazma' },
          ]}
        />
      }
      caption="Zjednodušeno na skupiny AB0 a Rh(D). Před každou transfuzí se navíc dělá zkouška snášenlivosti krve dárce a příjemce."
    >
      <div className={s.matrixLayout}>
        <table ref={tableRef} className={s.matrix}>
          <caption className={s.matrixCaption}>
            Řádky: dárce · sloupce: příjemce<span className="visually-hidden">. Mezi políčky se pohybuješ šipkami.</span>
          </caption>
          <thead>
            <tr>
              <th scope="col" aria-label="Dárce / příjemce" />
              {TYPES.map((t) => (
                <th key={label(t)} scope="col">
                  {label(t)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {TYPES.map((d, i) => (
              <tr key={label(d)}>
                <th scope="row">{label(d)}</th>
                {TYPES.map((r, k) => {
                  const ok = check(d, r).ok;
                  const active = sel[0] === i && sel[1] === k;
                  return (
                    <td key={label(r)}>
                      <button
                        type="button"
                        className={s.cellBtn}
                        data-ok={ok || undefined}
                        aria-pressed={active}
                        aria-label={`Dárce ${label(d)}, příjemce ${label(r)}: ${ok ? 'lze' : 'nelze'}`}
                        data-cell={`${i}-${k}`}
                        tabIndex={active ? 0 : -1}
                        onClick={() => setSel([i, k])}
                        onKeyDown={onCellKey(i, k)}
                      >
                        <Icon name={ok ? 'check' : 'close'} size={14} />
                      </button>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
        <div className={s.verdict} data-ok={v.ok || undefined} aria-live="polite">
          <p className={s.verdictHead}>
            {mode === 'cells' ? 'Krvinky' : 'Plazma'} od dárce <strong>{label(donor)}</strong> pro příjemce <strong>{label(recipient)}</strong>:{' '}
            <strong>{v.ok ? 'lze' : 'nelze'}</strong>
          </p>
          <p>{v.reason}</p>
          <p className={s.verdictNote}>
            Dárce {label(donor)} může {mode === 'cells' ? 'krvinky' : 'plazmu'} dát {okCount === 8 ? 'všem osmi skupinám' : `${okCount} z 8 skupin`}.
          </p>
        </div>
      </div>
    </Figure>
  );
}
