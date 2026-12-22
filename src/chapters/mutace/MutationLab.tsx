import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { Button, Figure, Icon, Legend, Pill, Switch } from '@/components';
import {
  AA_KIND_LABEL,
  AMINO_ACIDS,
  analyzeMutation,
  codonToAa,
  deleteRange,
  dnaToRna,
  insertAt,
  substitute,
  substitutionType,
  translate,
  type DnaBase,
  type MutationAnalysis,
  type MutationKind,
} from '@/lib/genetics/dna';
import { HBB_CDS, HBB_PRESETS, type HbbPreset } from '@/lib/genetics/genes';
import { countLabel, plural } from '@/lib/format';
import { AA_LEGEND_ITEMS, AaChip, aaLabel } from '../bilkoviny/aa';
import { describeDna, describeProtein, describeSilent, diffSeq, traditionalName } from './hgvs';
import s from './mutace.module.css';

const BASES4: readonly DnaBase[] = ['A', 'C', 'G', 'T'];
const REF_PROTEIN_LEN = translate(HBB_CDS).protein.length; // 147
const DEFAULT_CODONS = 45;

type LabPreset = HbbPreset & { badgeCs?: string };

/** Štítky navíc k HBB_PRESETS: c.9T>C je běžná varianta (rs713040), ne mutace s následky. */
const PRESET_OVERRIDES: Record<string, Partial<LabPreset>> = {
  silent: { badgeCs: 'běžná varianta' },
};

const PRESETS: readonly LabPreset[] = HBB_PRESETS.map((p) => ({ ...p, ...PRESET_OVERRIDES[p.id] }));

/** „smazána 1 báze“, „smazány 3 báze“ */
const deletedLabel = (n: number) => (n === 1 ? 'smazána 1 báze' : n < 5 ? `smazány ${n} báze` : `smazáno ${n} bází`);

type Mark = { kind: 'sub' | 'ins' | 'del'; index: number };

interface LabState {
  seq: string;
  marks: Mark[];
  presetId: string | null;
  /** popis poslední úpravy pro výsledek v bublině */
  lastEdit: string | null;
}

function marksFromDiff(ref: string, alt: string): Mark[] {
  if (ref === alt) return [];
  if (ref.length === alt.length) {
    const out: Mark[] = [];
    for (let i = 0; i < ref.length; i++) if (ref[i] !== alt[i]) out.push({ kind: 'sub', index: i });
    return out;
  }
  const d = diffSeq(ref, alt)!;
  if (d.altPart === '') return [{ kind: 'del', index: d.prefix }];
  return Array.from({ length: d.altPart.length }, (_, k) => ({ kind: d.refPart === '' ? ('ins' as const) : ('sub' as const), index: d.prefix + k }));
}

function fromPreset(p: HbbPreset): LabState {
  const seq = p.apply(HBB_CDS);
  return { seq, marks: marksFromDiff(HBB_CDS, seq), presetId: p.id, lastEdit: null };
}

const KIND_TONE: Record<MutationKind, 'good' | 'warn' | 'bad' | undefined> = {
  none: undefined,
  silent: 'good',
  missense: 'warn',
  'inframe-indel': 'warn',
  nonsense: 'bad',
  frameshift: 'bad',
  'start-loss': 'bad',
  'stop-loss': 'warn',
};

/** barevný „čárový kód“ bílkoviny: jedna čárka = jedna aminokyselina */
function ProteinBar({ protein, max, changed, label }: { protein: string; max: number; changed?: ReadonlySet<number>; label: string }) {
  const w = 600 / max;
  return (
    <div className={s.barRow}>
      <span className={s.barLabel}>
        {label} <strong className="tabular">{protein.length}</strong>
      </span>
      <svg viewBox="0 0 600 22" preserveAspectRatio="none" width="100%" height="22" className={s.barSvg} aria-hidden="true">
        <rect x={0} y={4} width={600} height={14} className={s.barTrack} />
        {protein.split('').map((c, i) => (
          <rect key={i} x={i * w} y={4} width={w + 0.4} height={14} style={{ fill: AMINO_ACIDS[c]?.color ?? 'var(--aa-stop)' }} />
        ))}
        {changed &&
          [...changed]
            .filter((pos) => pos <= protein.length + 1)
            .map((pos) => <rect key={`m${pos}`} x={(pos - 1) * w - 0.6} y={0} width={Math.max(w, 2.4) + 1.2} height={22} className={s.barMark} />)}
      </svg>
    </div>
  );
}

export function MutationLab() {
  const [state, setState] = useState<LabState>(() => fromPreset(PRESETS[0]));
  const [showAll, setShowAll] = useState(false);
  const [sel, setSel] = useState<number | null>(null);
  /** báze, na kterou vede Tab (ostatní se dosáhnou šipkami) */
  const [rove, setRove] = useState(0);
  const [pop, setPop] = useState<{ left: number; top: number; width: number } | null>(null);
  const seqRef = useRef<HTMLDivElement>(null);
  const popRef = useRef<HTMLDivElement>(null);
  const baseRefs = useRef(new Map<number, HTMLButtonElement>());

  const { seq, marks, presetId } = state;
  const preset = PRESETS.find((p) => p.id === presetId) ?? null;
  const analysis = useMemo(() => analyzeMutation(HBB_CDS, seq), [seq]);
  const full = useMemo(() => translate(seq, { untilStop: false }), [seq]);
  const stopIdx = analysis.alt.stopIndex;

  const markAt = useMemo(() => {
    const m = new Map<number, Mark['kind']>();
    for (const mk of marks) if (mk.kind !== 'del') m.set(mk.index, mk.kind);
    return m;
  }, [marks]);
  const delAt = useMemo(() => new Set(marks.filter((m) => m.kind === 'del').map((m) => m.index)), [marks]);

  const changed = useMemo(() => {
    const set = new Set<number>(analysis.changedPositions);
    // nový STOP (zkrácení) nebo prodloužení
    if (analysis.alt.stopIndex !== null && analysis.alt.stopIndex !== analysis.ref.stopIndex) set.add(analysis.alt.stopIndex + 1);
    return set;
  }, [analysis]);

  // ── úpravy ──
  const apply = useCallback((next: LabState) => {
    setState(next.seq === HBB_CDS ? { ...next, marks: [], presetId: null } : next);
  }, []);

  const doSub = (i: number, b: DnaBase) => {
    if (seq[i] === b) return;
    const ns = substitute(seq, i, b);
    const mk = marks.filter((m) => !(m.kind === 'sub' && m.index === i));
    if (markAt.get(i) !== 'ins') mk.push({ kind: 'sub', index: i });
    const a = analyzeMutation(HBB_CDS, ns);
    apply({ seq: ns, marks: mk, presetId: null, lastEdit: `${seq[i]} → ${b}: ${a.labelCs}` });
  };
  const doIns = (i: number, b: DnaBase) => {
    const ns = insertAt(seq, i, b);
    const mk: Mark[] = marks.map((m) => (m.index > i || (m.index === i && m.kind !== 'del') ? { ...m, index: m.index + 1 } : m));
    mk.push({ kind: 'ins', index: i });
    const a = analyzeMutation(HBB_CDS, ns);
    apply({ seq: ns, marks: mk, presetId: null, lastEdit: `vloženo ${b}: ${a.labelCs}` });
    setSel(i + 1);
  };
  const doDel = (i: number, count: number) => {
    const n = Math.min(count, seq.length - i);
    if (n <= 0) return;
    const ns = deleteRange(seq, i, n);
    const mk: Mark[] = [];
    for (const m of marks) {
      if (m.kind !== 'del' && m.index >= i && m.index < i + n) continue;
      if (m.index >= i + n) mk.push({ ...m, index: m.index - n });
      else if (m.kind === 'del' && m.index > i) mk.push({ ...m, index: i });
      else mk.push(m);
    }
    if (!mk.some((m) => m.kind === 'del' && m.index === i)) mk.push({ kind: 'del', index: i });
    const a = analyzeMutation(HBB_CDS, ns);
    apply({ seq: ns, marks: mk, presetId: null, lastEdit: `${deletedLabel(n)}: ${a.labelCs}` });
    setSel(ns.length === 0 ? null : Math.min(i, ns.length - 1));
  };

  const presetsRef = useRef<HTMLDivElement>(null);
  const reset = () => {
    setState({ seq: HBB_CDS, marks: [], presetId: null, lastEdit: null });
    setSel(null);
    // tlačítko po vrácení zešedne – fokus přejde na první skutečnou mutaci, ať se klávesnici neztratí
    requestAnimationFrame(() => presetsRef.current?.querySelector<HTMLButtonElement>('button')?.focus({ preventScroll: true }));
  };

  // ── bublina u vybrané báze ──
  const place = useCallback(() => {
    if (sel === null) return setPop(null);
    const btn = baseRefs.current.get(sel);
    const box = seqRef.current;
    if (!btn || !box) return setPop(null);
    const b = btn.getBoundingClientRect();
    const c = box.getBoundingClientRect();
    const width = Math.min(330, c.width);
    const left = Math.max(0, Math.min(c.width - width, b.left - c.left + b.width / 2 - width / 2));
    setPop({ left, top: b.bottom - c.top + 8, width });
  }, [sel]);

  useLayoutEffect(() => {
    place();
  }, [place, seq, showAll]);

  useEffect(() => {
    if (sel === null) return;
    const onResize = () => place();
    const onDown = (e: PointerEvent) => {
      const t = e.target as Node;
      if (popRef.current?.contains(t)) return;
      if ((t as HTMLElement).closest?.('[data-lab-base]')) return;
      setSel(null);
    };
    window.addEventListener('resize', onResize);
    window.addEventListener('pointerdown', onDown);
    return () => {
      window.removeEventListener('resize', onResize);
      window.removeEventListener('pointerdown', onDown);
    };
  }, [sel, place]);

  // fokus do bubliny po otevření – na první záměnu báze (šipky a zavírání jsou v hlavičce před ní)
  const openedFor = useRef<number | null>(null);
  useEffect(() => {
    if (sel !== null && openedFor.current !== sel && pop) {
      openedFor.current = sel;
      const box = popRef.current;
      (box?.querySelector<HTMLButtonElement>('[data-pop-start] button:not([disabled])') ?? box?.querySelector<HTMLButtonElement>('button:not([disabled])'))?.focus({
        preventScroll: true,
      });
    }
    if (sel === null) openedFor.current = null;
  }, [sel, pop]);

  const closePop = () => {
    const i = sel;
    setSel(null);
    if (i !== null) baseRefs.current.get(i)?.focus({ preventScroll: true });
  };

  const onPopKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      closePop();
    }
  };

  // ── data pro zobrazení ──
  const limit = showAll ? full.codons.length : Math.min(DEFAULT_CODONS, full.codons.length);
  const cols = full.codons.slice(0, limit);
  const showRemainder = showAll && full.remainder.length > 0;

  // klávesnice: Tabem se dostaneš na jednu bázi, po sekvenci se posouváš šipkami (jinak by to bylo stovky zastávek)
  const visibleBases = limit * 3 + (showRemainder ? full.remainder.length : 0);
  const roveIdx = Math.max(0, Math.min(rove, visibleBases - 1));
  const onBaseKey = (i: number) => (e: KeyboardEvent<HTMLButtonElement>) => {
    const target =
      e.key === 'ArrowRight' || e.key === 'ArrowDown'
        ? i + 1
        : e.key === 'ArrowLeft' || e.key === 'ArrowUp'
          ? i - 1
          : e.key === 'Home'
            ? 0
            : e.key === 'End'
              ? visibleBases - 1
              : null;
    if (target === null) return;
    e.preventDefault();
    const t = Math.max(0, Math.min(visibleBases - 1, target));
    setRove(t);
    baseRefs.current.get(t)?.focus();
  };
  const baseNav = (i: number) => ({
    tabIndex: i === roveIdx ? 0 : -1,
    onFocus: () => setRove(i),
    onKeyDown: onBaseKey(i),
  });

  // posun bubliny na sousední bázi (na dotykovém displeji se malá báze snadno mine)
  const stepSel = (d: -1 | 1) => {
    if (sel === null) return;
    const t = Math.max(0, Math.min(visibleBases - 1, sel + d));
    if (t === sel) return;
    openedFor.current = t; // fokus zůstane na šipce, nepřeskočí do bubliny
    setSel(t);
    setRove(t);
  };

  const selCodon = sel !== null ? Math.floor(sel / 3) : null;
  const selCodonStr = selCodon !== null ? seq.slice(selCodon * 3, selCodon * 3 + 3) : '';
  const selAa = selCodonStr.length === 3 ? codonToAa(selCodonStr) : null;

  return (
    <Figure
      title="Mutační laboratoř: gen HBB (β-globin)"
      actions={
        <Button size="sm" icon="restart" onClick={reset} disabled={seq === HBB_CDS}>
          Vrátit původní gen
        </Button>
      }
      legend={
        <div className="bl-stack" style={{ gap: 'var(--sp-2)' }}>
          <Legend items={AA_LEGEND_ITEMS} label="Barva aminokyseliny podle vlastnosti" />
          <ul className={s.markLegend}>
            <li>
              <span className={s.lgMut} /> změněná nebo vložená báze
            </li>
            <li>
              <span className={s.lgDel} /> tady báze chybí
            </li>
            <li>
              <span className={s.lgChanged} /> jiná aminokyselina než v normálním genu
            </li>
            <li>
              <span className={s.lgDim} /> za STOP už ribozom nečte
            </li>
          </ul>
        </div>
      }
      caption="Kódující sekvence genu HBB: exony spojené za sebou, od startovního ATG po stop kodon TAA (444 bází, 148 kodonů)."
    >
      <div className={s.lab}>
        <div className={s.presets} role="group" aria-label="Skutečné mutace genu HBB" ref={presetsRef}>
          {PRESETS.map((p) => (
            <button
              key={p.id}
              type="button"
              className={s.preset}
              aria-pressed={presetId === p.id}
              onClick={() => {
                setState(fromPreset(p));
                setSel(null);
              }}
            >
              <span className={s.presetTitle}>{p.labelCs}</span>
              <span className={s.presetCode}>{p.hgvs}</span>
              <span className={s.presetBadge} data-real={p.real || undefined}>
                {p.real ? (
                  <>
                    <Icon name="check" size={12} /> {p.badgeCs ?? 'skutečná mutace'}
                  </>
                ) : (
                  'ukázka'
                )}
              </span>
            </button>
          ))}
        </div>

        <Result analysis={analysis} seq={seq} preset={preset} changed={changed} marks={marks} />

        <div className={s.seqHead}>
          <span className={s.seqHint}>
            <Icon name="info" size={16} />
            <span>
              Klikni na libovolnou bázi a změň ji, vlož novou nebo ji smaž.
              <span className={s.kbdHint}> Z klávesnice: šipkami po bázích, Enter otevře úpravy.</span>
            </span>
          </span>
          <Switch id="lab-all" label={`Celý gen (${full.codons.length} kodonů)`} checked={showAll} onChange={setShowAll} />
        </div>

        <div className={`${s.seq} bl-seq--chips`} ref={seqRef}>
          {cols.map((c) => {
            const read = stopIdx === null || c.index <= stopIdx;
            const aa = c.aa;
            const pos = c.index + 1;
            const isChanged = read && changed.has(pos);
            const refAa = analysis.refProtein[c.index];
            const showWas = isChanged && analysis.lengthDelta === 0 && analysis.changedPositions.length <= 3 && refAa && refAa !== aa.code1;
            return (
              <div key={c.index} className={s.col} data-read={read || undefined}>
                <span className={s.colNum}>{pos}</span>
                <span className={s.colBases}>
                  {[0, 1, 2].map((j) => {
                    const i = c.start + j;
                    const b = seq[i];
                    return (
                      <button
                        key={j}
                        type="button"
                        ref={(el) => {
                          if (el) baseRefs.current.set(i, el);
                          else baseRefs.current.delete(i);
                        }}
                        data-lab-base
                        className={`bl-seq__base ${s.base}`}
                        data-base={b}
                        data-mark={markAt.has(i) ? 'mutation' : !read ? 'dim' : undefined}
                        data-delbefore={delAt.has(i) || undefined}
                        data-delafter={(i === seq.length - 1 && delAt.has(seq.length)) || undefined}
                        data-selected={sel === i || undefined}
                        aria-label={`Báze ${i + 1}: ${b}, kodon ${pos}`}
                        aria-expanded={sel === i}
                        {...baseNav(i)}
                        onClick={() => setSel(sel === i ? null : i)}
                      >
                        {b}
                      </button>
                    );
                  })}
                </span>
                <span className={s.colRna} aria-hidden="true">
                  {c.codon}
                </span>
                <span className={s.colAa}>
                  {read ? <AaChip aa={aa} size="sm" mark={isChanged ? 'changed' : undefined} /> : <span className={s.colDash}>·</span>}
                </span>
                {showWas && <span className={s.colWas}>bylo {aaLabel(codonToAa(analysis.ref.codons[c.index].codon)!)}</span>}
              </div>
            );
          })}
          {showRemainder && (
            <div className={s.col}>
              <span className={s.colNum}>&nbsp;</span>
              <span className={s.colBases}>
                {full.remainder.split('').map((_, j) => {
                  const i = full.codons.length * 3 + j;
                  const b = seq[i];
                  return (
                    <button
                      key={j}
                      type="button"
                      ref={(el) => {
                        if (el) baseRefs.current.set(i, el);
                        else baseRefs.current.delete(i);
                      }}
                      data-lab-base
                      className={`bl-seq__base ${s.base}`}
                      data-base={b}
                      data-mark={markAt.has(i) ? 'mutation' : 'dim'}
                      data-selected={sel === i || undefined}
                      aria-label={`Báze ${i + 1}: ${b}`}
                      aria-expanded={sel === i}
                      {...baseNav(i)}
                      onClick={() => setSel(sel === i ? null : i)}
                    >
                      {b}
                    </button>
                  );
                })}
              </span>
              <span className={`${s.colRna} ${s.colRest}`}>neúplný kodon</span>
            </div>
          )}
          {!showAll && full.codons.length > limit && (
            <button type="button" className={s.more} onClick={() => setShowAll(true)}>
              + dalších {full.codons.length - limit} kodonů
            </button>
          )}

          {sel !== null && pop && sel < seq.length && (
            <div
              ref={popRef}
              className={s.pop}
              style={{ left: pop.left, top: pop.top, width: pop.width }}
              role="dialog"
              aria-label={`Úprava báze ${sel + 1}`}
              onKeyDown={onPopKey}
            >
              <div className={s.popHead}>
                <span>
                  <strong>Báze {sel + 1}</strong> · kodon {(selCodon ?? 0) + 1}{' '}
                  <span className="mono">{dnaToRna(selCodonStr)}</span>
                  {selAa ? ` = ${aaLabel(selAa)}` : ''}
                </span>
                <span className={s.popNav}>
                  <Button size="sm" variant="ghost" iconOnly icon="arrowLeft" aria-label="Předchozí báze" disabled={sel <= 0} onClick={() => stepSel(-1)} />
                  <Button size="sm" variant="ghost" iconOnly icon="arrowRight" aria-label="Další báze" disabled={sel >= visibleBases - 1} onClick={() => stepSel(1)} />
                  <Button size="sm" variant="ghost" iconOnly icon="close" aria-label="Zavřít" onClick={closePop} />
                </span>
              </div>
              <span className={s.popLabel}>Zaměň za</span>
              <div className={s.popSubs} data-pop-start>
                {BASES4.map((b) => {
                  const same = seq[sel] === b;
                  const ns = same ? seq : substitute(seq, sel, b);
                  const cod = selCodon !== null ? ns.slice(selCodon * 3, selCodon * 3 + 3) : '';
                  const na = cod.length === 3 ? codonToAa(cod) : null;
                  const silent = !same && na && selAa && na.code1 === selAa.code1;
                  return (
                    <button key={b} type="button" className={s.subBtn} disabled={same} onClick={() => doSub(sel, b)} aria-label={`Zaměnit za ${b}`}>
                      <span className="bl-seq__base" data-base={b}>
                        {b}
                      </span>
                      <span className={s.subPreview}>
                        {same ? 'teď' : na ? (na.code1 === '*' ? 'STOP' : `${na.code3}${silent ? ' =' : ''}`) : '—'}
                      </span>
                      {!same && <span className={s.subType}>{substitutionType(seq[sel] as DnaBase, b)}</span>}
                    </button>
                  );
                })}
              </div>
              <span className={s.popLabel}>Vlož před ni</span>
              {sel === 0 ? (
                // před start kodonem začíná nepřekládaný začátek mRNA – vložená báze by bílkovinu nezměnila
                <p className={s.popNote}>Před start kodonem je nepřekládaný začátek mRNA. Báze vložená tam by bílkovinu nezměnila.</p>
              ) : (
                <div className={s.popRow}>
                  {BASES4.map((b) => (
                    <Button key={b} size="sm" onClick={() => doIns(sel, b)} aria-label={`Vložit ${b} před bázi ${sel + 1}`}>
                      + {b}
                    </Button>
                  ))}
                </div>
              )}
              <span className={s.popLabel}>Smaž</span>
              <div className={s.popRow}>
                <Button size="sm" icon="minus" onClick={() => doDel(sel, 1)}>
                  tuto bázi
                </Button>
                <Button size="sm" icon="minus" onClick={() => doDel(sel, 3)}>
                  3 báze od ní
                </Button>
              </div>
              {state.lastEdit && (
                <p className={s.popResult} aria-live="polite">
                  {state.lastEdit}
                </p>
              )}
            </div>
          )}
        </div>
      </div>
    </Figure>
  );
}

function Result({
  analysis,
  seq,
  preset,
  changed,
  marks,
}: {
  analysis: MutationAnalysis;
  seq: string;
  preset: LabPreset | null;
  changed: ReadonlySet<number>;
  marks: readonly Mark[];
}) {
  const a = analysis;
  const dna = describeDna(HBB_CDS, seq);
  // zápis bílkoviny dává smysl jen u jediné souvislé změny
  const singleChange = dna !== null && !dna.startsWith('c.[');
  const prot = !singleChange ? null : a.kind === 'silent' ? describeSilent(HBB_CDS, seq, a.refProtein) : describeProtein(a);
  // u posunu rámce: od které aminokyseliny (podle místa vložení/smazání)
  const indelCodon = marks.filter((m) => m.kind !== 'sub').reduce((min, m) => Math.min(min, Math.floor(m.index / 3) + 1), Infinity);
  const shiftFrom = a.changedPositions.find((pos) => pos >= indelCodon) ?? a.firstDifference;
  const trad = traditionalName(a);
  const single = seq.length === HBB_CDS.length && marks.length === 1 && marks[0].kind === 'sub' ? marks[0].index : null;
  const singleOk = single !== null && seq[single] !== HBB_CDS[single];
  const altLen = a.altProtein.length;

  let detail: ReactNode = null;
  if (singleOk && single !== null) {
    const ci = Math.floor(single / 3);
    const from = HBB_CDS.slice(ci * 3, ci * 3 + 3);
    const to = seq.slice(ci * 3, ci * 3 + 3);
    const ra = codonToAa(from)!;
    const na = codonToAa(to)!;
    detail = (
      <>
        <div className={s.fact}>
          <dt>Kodon {ci + 1}</dt>
          <dd>
            <span className="mono">
              {from} → {to}
            </span>{' '}
            <span className={s.muted}>
              (v mRNA {dnaToRna(from)} → {dnaToRna(to)}) · {substitutionType(HBB_CDS[single] as DnaBase, seq[single] as DnaBase)}
            </span>
          </dd>
        </div>
        <div className={s.fact}>
          <dt>Aminokyselina</dt>
          <dd className={s.aaChange}>
            <AaChip aa={ra} size="sm" /> {ra.code1 === '*' ? 'konec bílkoviny' : `${ra.nameCs} (${AA_KIND_LABEL[ra.kind].split(' ')[0]})`}
            {ra.code1 === na.code1 ? (
              <span className={s.muted}> – beze změny</span>
            ) : (
              <>
                <span aria-hidden="true">→</span>
                <AaChip aa={na} size="sm" mark="changed" /> {na.code1 === '*' ? 'konec bílkoviny' : `${na.nameCs} (${AA_KIND_LABEL[na.kind].split(' ')[0]})`}
              </>
            )}
          </dd>
        </div>
      </>
    );
  }

  let lengthNote: string | null = null;
  if (a.kind === 'frameshift' && shiftFrom !== null) {
    lengthNote =
      a.alt.stopIndex === null
        ? `Od aminokyseliny ${shiftFrom} se čte jiný text a STOP v zobrazeném úseku nepřijde.`
        : shiftFrom > altLen
          ? `Hned na pozici ${altLen + 1} přijde STOP.`
          : `Od aminokyseliny ${shiftFrom} se čte úplně jiný text a na pozici ${altLen + 1} přijde STOP.`;
  } else if (a.kind === 'nonsense') {
    lengthNote = `STOP na pozici ${altLen + 1}: z bílkoviny zbude ${countLabel(altLen, 'aminokyselina', 'aminokyseliny', 'aminokyselin')} ze ${REF_PROTEIN_LEN}.`;
  } else if (a.kind === 'inframe-indel') {
    const d = altLen - REF_PROTEIN_LEN;
    lengthNote = `Bílkovina má o ${countLabel(Math.abs(d), 'aminokyselinu', 'aminokyseliny', 'aminokyselin')} ${d < 0 ? 'méně' : 'víc'}, zbytek se čte správně.`;
  } else if (a.kind === 'stop-loss') {
    lengthNote = 'Stop kodon zmizel: ribozom čte dál do části mRNA za genem, kterou tu nevidíme.';
  }

  return (
    <div className={s.result} aria-live="polite">
      <div className={s.resultHead}>
        <Pill tone={KIND_TONE[a.kind]}>{a.labelCs}</Pill>
        {preset && (
          <span className={s.realBadge} data-real={preset.real || undefined}>
            {preset.real ? (
              <>
                <Icon name="check" size={13} /> {preset.badgeCs ?? 'skutečná mutace'}
              </>
            ) : (
              'ilustrační příklad'
            )}
          </span>
        )}
      </div>
      <p className={s.resultText}>{preset && a.kind !== 'none' ? preset.descriptionCs : a.descriptionCs}</p>
      {a.kind !== 'none' && (
        <dl className={s.facts}>
          <div className={s.fact}>
            <dt>Změna v DNA</dt>
            <dd>{dna ? <span className="mono">{dna}</span> : <span className={s.muted}>víc změn najednou</span>}</dd>
          </div>
          {detail}
          <div className={s.fact}>
            <dt>Bílkovina</dt>
            <dd>
              <span className="tabular">
                {REF_PROTEIN_LEN} → {altLen}
              </span>{' '}
              {plural(altLen, 'aminokyselina', 'aminokyseliny', 'aminokyselin')}
              {lengthNote && <span className={s.muted}> · {lengthNote}</span>}
            </dd>
          </div>
          {(prot || trad || preset) && (
            <div className={s.fact}>
              <dt>Zápis</dt>
              <dd>
                {preset ? (
                  <>
                    <span className="mono">{preset.hgvs}</span>
                    {!preset.hgvs.includes('p.') && prot && <span className="mono"> ({prot})</span>}
                    {preset.traditional !== '—' && <span className={s.muted}> · tradičně {preset.traditional}</span>}
                  </>
                ) : (
                  <>
                    {prot && <span className="mono">{prot}</span>}
                    {trad && <span className={s.muted}> · tradičně {trad}</span>}
                  </>
                )}
              </dd>
            </div>
          )}
        </dl>
      )}
      <div className={s.bars}>
        <ProteinBar protein={a.refProtein} max={Math.max(REF_PROTEIN_LEN, altLen)} label="normální β-globin" />
        <ProteinBar protein={a.altProtein} max={Math.max(REF_PROTEIN_LEN, altLen)} changed={changed} label="tvoje verze" />
      </div>
    </div>
  );
}
