import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type MutableRefObject } from 'react';
import { Button, ChapterLink, Figure, Legend, Slider, Stat, Switch, Term } from '@/components';
import { BASES, type DnaBase } from '@/lib/genetics/dna';
import { FACTS } from '@/content/facts';
import { formatNumber, formatPercent } from '@/lib/format';
import { useCssVars, useElementSize, useReducedMotionPref } from '@/lib/hooks';
import { HELIX_PARTNER, HELIX_SEQ } from '../logic';
import { HelixScene, type HelixPalette } from './helixScene';
import { HelixFallback } from './HelixFallback';
import s from '../dvousroubovice.module.css';

const VARS = [
  '--base-a',
  '--base-c',
  '--base-g',
  '--base-t',
  '--base-a-ink',
  '--base-c-ink',
  '--base-g-ink',
  '--base-t-ink',
  '--backbone',
  '--ink',
  '--ink-2',
  '--ink-3',
  '--surface',
  '--line-strong',
  '--hbond',
  '--accent',
  '--font-display',
] as const;

function usePalette(): HelixPalette {
  const v = useCssVars(VARS);
  return useMemo(
    () => ({
      A: v['--base-a'],
      C: v['--base-c'],
      G: v['--base-g'],
      T: v['--base-t'],
      inkA: v['--base-a-ink'],
      inkC: v['--base-c-ink'],
      inkG: v['--base-g-ink'],
      inkT: v['--base-t-ink'],
      backbone: v['--backbone'],
      ink: v['--ink'],
      ink2: v['--ink-2'],
      ink3: v['--ink-3'],
      surface: v['--surface'],
      line: v['--line-strong'],
      hbond: v['--hbond'],
      accent: v['--accent'],
      font: v['--font-display'],
    }),
    [v],
  );
}

interface SceneApi {
  rotateBy(rad: number): void;
  reset(): void;
}

function HelixCanvas({
  unzip,
  letters,
  backbone,
  rotate,
  selected,
  hovered,
  onHover,
  onSelect,
  onFail,
  apiRef,
}: {
  unzip: number;
  letters: boolean;
  backbone: boolean;
  rotate: boolean;
  selected: number;
  hovered: number | null;
  onHover: (i: number | null) => void;
  onSelect: (i: number) => void;
  onFail: () => void;
  apiRef: MutableRefObject<SceneApi | null>;
}) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<HelixScene | null>(null);
  const palette = usePalette();
  const paletteRef = useRef(palette);
  paletteRef.current = palette;
  const cb = useRef({ onHover, onSelect, onFail });
  cb.current = { onHover, onSelect, onFail };

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    let scene: HelixScene;
    try {
      scene = new HelixScene(el, HELIX_SEQ, HELIX_PARTNER, paletteRef.current, {
        onHover: (i) => cb.current.onHover(i),
        onSelect: (i) => cb.current.onSelect(i),
      });
    } catch {
      cb.current.onFail();
      return;
    }
    sceneRef.current = scene;
    apiRef.current = { rotateBy: (r) => scene.rotateBy(r), reset: () => scene.resetView() };
    return () => {
      apiRef.current = null;
      sceneRef.current = null;
      scene.dispose();
    };
  }, [apiRef]);

  useEffect(() => sceneRef.current?.setPalette(palette), [palette]);
  useEffect(() => sceneRef.current?.setUnzip(unzip), [unzip]);
  useEffect(() => sceneRef.current?.setShowLetters(letters), [letters]);
  useEffect(() => sceneRef.current?.setHighlightBackbone(backbone), [backbone]);
  useEffect(() => sceneRef.current?.setAutoRotate(rotate), [rotate]);
  useEffect(() => sceneRef.current?.setSelected(selected), [selected]);
  useEffect(() => sceneRef.current?.setHovered(hovered), [hovered]);

  return (
    <div
      ref={wrapRef}
      className={s.helixCanvas}
      tabIndex={0}
      role="img"
      aria-label="Trojrozměrný model dvoušroubovice DNA. Šipkami doleva a doprava ho otočíš, šipkami nahoru a dolů vybereš pár bází."
      onKeyDown={(e) => {
        if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
          e.preventDefault();
          apiRef.current?.rotateBy(e.key === 'ArrowLeft' ? -0.3 : 0.3);
        } else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
          e.preventDefault();
          onHover(null);
          onSelect(Math.max(0, Math.min(HELIX_SEQ.length - 1, selected + (e.key === 'ArrowUp' ? -1 : 1))));
        }
      }}
    />
  );
}

/** Malé schéma jednoho páru: purin je delší než pyrimidin, mezi nimi 2 nebo 3 můstky. */
export function PairMini({ top, bottom }: { top: DnaBase; bottom: DnaBase }) {
  const topLen = BASES[top].kind === 'purin' ? 98 : 66;
  const gap = 18;
  const x0 = 14;
  const x1 = x0 + topLen;
  const x2 = x1 + gap;
  const bonds = BASES[top].hBonds;
  const ys = bonds === 3 ? [19, 29, 39] : [23, 35];
  return (
    <svg viewBox="0 0 210 58" width="100%" className={s.pairMini} role="img" aria-label={`Pár ${top}–${bottom} se ${bonds} vodíkovými můstky`}>
      <rect x={2} y={4} width={9} height={50} rx={4} style={{ fill: 'var(--backbone)' }} />
      <rect x={199} y={4} width={9} height={50} rx={4} style={{ fill: 'var(--backbone)' }} />
      <rect x={x0} y={13} width={topLen} height={32} rx={7} style={{ fill: BASES[top].color }} />
      <rect x={x2} y={13} width={196 - x2} height={32} rx={7} style={{ fill: BASES[bottom].color }} />
      <text x={x0 + 16} y={34.5} fontSize={17} fontWeight={700} textAnchor="middle" style={{ fill: BASES[top].ink }}>
        {top}
      </text>
      <text x={196 - 16} y={34.5} fontSize={17} fontWeight={700} textAnchor="middle" style={{ fill: BASES[bottom].ink }}>
        {bottom}
      </text>
      {ys.map((y) => (
        <line key={y} x1={x1 + 2} x2={x2 - 2} y1={y} y2={y} strokeWidth={2.2} strokeDasharray="3 2.5" style={{ stroke: 'var(--ink-2)' }} />
      ))}
    </svg>
  );
}

/** dvojice bází s pomlčkou, která se nezlomí na konci řádku (U+2060 = word joiner) */
const AT = 'A⁠–⁠T';
const GC = 'G⁠–⁠C';

const KIND_TEXT: Record<'purin' | 'pyrimidin', string> = {
  purin: 'purin – dva kruhy',
  pyrimidin: 'pyrimidin – jeden kruh',
};

function PairInfo({ index, onStep, hovering }: { index: number; onStep: (d: number) => void; hovering: boolean }) {
  const top = HELIX_SEQ[index] as DnaBase;
  const bottom = HELIX_PARTNER[index] as DnaBase;
  const bonds = BASES[top].hBonds;
  const codon = Math.floor(index / 3) + 1;
  const codonSeq = HELIX_SEQ.slice((codon - 1) * 3, codon * 3);
  return (
    // při pouhém najetí myší nic neohlašujeme, jen při výběru páru
    <div className={s.pairInfo} aria-live={hovering ? 'off' : 'polite'}>
      <div className={s.pairInfoHead}>
        <span className={s.kicker}>
          Pár bází {index + 1} z {HELIX_SEQ.length}
        </span>
        <span className={s.pairNav}>
          <Button size="sm" iconOnly icon="prev" aria-label="Předchozí pár" title="Předchozí pár" disabled={index === 0} onClick={() => onStep(-1)} />
          <Button size="sm" iconOnly icon="next" aria-label="Další pár" title="Další pár" disabled={index === HELIX_SEQ.length - 1} onClick={() => onStep(1)} />
        </span>
      </div>
      <PairMini top={top} bottom={bottom} />
      <p className={s.pairTitle}>
        {top}–{bottom}: {bonds} vodíkové můstky
      </p>
      <dl className={s.pairFacts}>
        <dt>horní vlákno</dt>
        <dd>
          {BASES[top].nameCs} ({KIND_TEXT[BASES[top].kind]})
        </dd>
        <dt>spodní vlákno</dt>
        <dd>
          {BASES[bottom].nameCs} ({KIND_TEXT[BASES[bottom].kind]})
        </dd>
        <dt>v genu HBB</dt>
        <dd>
          {index + 1}. báze, kodon {codon} <span className="mono">{codonSeq}</span>
        </dd>
      </dl>
      {/* všechny tři varianty textu v jedné buňce: panel má pořád stejnou výšku, takže řada párů pod ním
          po klepnutí (a na počítači při najetí myší) neposkočí */}
      <div className={s.pairTextBox}>
        <p className={s.pairNote} data-off={index !== 19 || undefined} aria-hidden={index !== 19 || undefined}>
          Právě tady záměna A→T způsobuje <Term id="srpkovita-anemie">srpkovitou anémii</Term>: z <Term id="kodon">kodonu</Term> GAG
          (kyselina glutamová) je GTG (valin). V hotové bílkovině je to 6. <Term id="aminokyselina">aminokyselina</Term>, protože úvodní
          methionin se odstraní. <ChapterLink to="bilkoviny" /> · <ChapterLink to="mutace" />
        </p>
        <p className={s.pairHint} data-off={index === 19 || bonds !== 3 || undefined} aria-hidden={index === 19 || bonds !== 3 || undefined}>
          {`${GC} drží pevněji než ${AT}. Pomáhá třetí můstek, ale ještě víc to, že se páry ${GC} silněji „lepí“ k sousedním párům nad sebou a pod sebou. Úseky bohaté na ${GC} se proto rozplétají hůř.`}
        </p>
        <p className={s.pairHint} data-off={index === 19 || bonds !== 2 || undefined} aria-hidden={index === 19 || bonds !== 2 || undefined}>
          {`${AT} drží slaběji než ${GC}: má jen dva můstky a slabší je i jeho „lepení“ k sousedním párům. Úseky bohaté na ${AT} se rozplétají snáz.`}
        </p>
      </div>
    </div>
  );
}

function divisorAtMost(n: number, max: number): number {
  for (let d = Math.min(n, Math.max(1, max)); d >= 1; d--) if (n % d === 0) return d;
  return 1;
}

/** Proužek všech párů modelu: klik vybere pár ve 3D. */
export function PairStrip({
  selected,
  hovered,
  onSelect,
  onHover,
}: {
  selected: number;
  hovered: number | null;
  onSelect: (i: number) => void;
  onHover: (i: number | null) => void;
}) {
  const [ref, size] = useElementSize<HTMLDivElement>();
  const n = HELIX_SEQ.length;
  const per = size.width ? divisorAtMost(n, Math.floor((size.width - 48) / 25)) : n;
  const rows: number[][] = [];
  for (let i = 0; i < n; i += per) rows.push(Array.from({ length: Math.min(per, n - i) }, (_, k) => i + k));
  // klávesnice: proužek je jedna zastávka Tabu, mezi páry se chodí šipkami (výběr jde s fokusem)
  const onPairKey = (i: number) => (e: KeyboardEvent<HTMLButtonElement>) => {
    const next =
      e.key === 'ArrowRight'
        ? Math.min(n - 1, i + 1)
        : e.key === 'ArrowLeft'
          ? Math.max(0, i - 1)
          : e.key === 'ArrowDown' && i + per < n
            ? i + per
            : e.key === 'ArrowUp' && i - per >= 0
              ? i - per
              : e.key === 'Home'
                ? 0
                : e.key === 'End'
                  ? n - 1
                  : null;
    if (next === null) return;
    e.preventDefault();
    onSelect(next);
    e.currentTarget.closest('[role="group"]')?.querySelector<HTMLButtonElement>(`[data-pair="${next}"]`)?.focus();
  };
  return (
    <div ref={ref} className={s.strip} role="group" aria-label="Páry bází modelu – mezi páry se pohybuješ šipkami">
      {rows.map((row, r) => (
        <div className={s.stripRow} key={r}>
          <span className={s.stripEnd} aria-hidden="true">
            <span>{r === 0 ? '5′' : ''}</span>
            <span>{r === 0 ? '3′' : ''}</span>
          </span>
          {row.map((i) => {
            const top = HELIX_SEQ[i];
            const bottom = HELIX_PARTNER[i];
            const bonds = top === 'G' || top === 'C' ? 3 : 2;
            return (
              <button
                key={i}
                type="button"
                className={s.stripCell}
                data-active={i === selected || undefined}
                data-hover={i === hovered || undefined}
                aria-pressed={i === selected}
                aria-label={`Pár ${i + 1}: ${top}–${bottom}`}
                data-pair={i}
                tabIndex={i === selected ? 0 : -1}
                onClick={() => onSelect(i)}
                onKeyDown={onPairKey(i)}
                onMouseEnter={() => onHover(i)}
                onMouseLeave={() => onHover(null)}
              >
                <span className={s.stripNum} aria-hidden="true">
                  {(i + 1) % 5 === 0 || i === 0 ? i + 1 : ''}
                </span>
                <span className={s.chip} data-base={top}>
                  {top}
                </span>
                <span className={s.bondTicks} data-n={bonds} aria-hidden="true">
                  <i />
                  <i />
                  {bonds === 3 && <i />}
                </span>
                <span className={s.chip} data-base={bottom}>
                  {bottom}
                </span>
              </button>
            );
          })}
          <span className={s.stripEnd} aria-hidden="true">
            <span>{r === rows.length - 1 ? '3′' : ''}</span>
            <span>{r === rows.length - 1 ? '5′' : ''}</span>
          </span>
        </div>
      ))}
    </div>
  );
}

export function HelixFigure() {
  const reduced = useReducedMotionPref();
  const [unzip, setUnzip] = useState(0);
  const [letters, setLetters] = useState(true);
  const [backbone, setBackbone] = useState(false);
  const [rotate, setRotate] = useState(true);
  const [selected, setSelected] = useState(6);
  const [hovered, setHovered] = useState<number | null>(null);
  const [webgl, setWebgl] = useState(true);
  const apiRef = useRef<SceneApi | null>(null);

  // když uživatel nechce pohyb, model se sám neotáčí
  useEffect(() => {
    if (reduced) setRotate(false);
  }, [reduced]);

  const shown = hovered ?? selected;
  const step = (d: number) => setSelected((i) => Math.max(0, Math.min(HELIX_SEQ.length - 1, i + d)));

  return (
    <Figure
      title={webgl ? 'Dvoušroubovice ve 3D' : 'Dvoušroubovice rozvinutá do roviny'}
      actions={
        webgl && (
          <Button size="sm" variant="ghost" icon="restart" onClick={() => apiRef.current?.reset()}>
            Pohled zepředu
          </Button>
        )
      }
      legend={
        <Legend
          items={[
            { label: 'A adenin', color: 'var(--base-a)' },
            { label: 'T thymin', color: 'var(--base-t)' },
            { label: 'G guanin', color: 'var(--base-g)' },
            { label: 'C cytosin', color: 'var(--base-c)' },
            { label: 'kostra: cukr + fosfát', color: 'var(--backbone)' },
            { label: 'vodíkový můstek', color: 'var(--ink-3)', shape: 'line' },
          ]}
        />
      }
      caption={
        webgl ? (
          <>
            Prvních {HELIX_SEQ.length} párů bází kódující sekvence genu HBB (β-globin) ve skutečných proporcích běžné formy DNA (B‑DNA). Táhni myší nebo prstem
            do stran, model se otočí; klikni na příčku a uvidíš, co je zač.
          </>
        ) : (
          <>
            Prvních {HELIX_SEQ.length} párů bází kódující sekvence genu HBB (β-globin). Šroubovici tu vidíš rozvinutou do roviny jako
            žebřík; klikni na příčku a uvidíš, co je zač.
          </>
        )
      }
    >
      <div className={s.helixLayout} data-fallback={!webgl || undefined}>
        <div className={s.helixStage}>
          {webgl ? (
            <HelixCanvas
              unzip={unzip}
              letters={letters}
              backbone={backbone}
              rotate={rotate}
              selected={selected}
              hovered={hovered}
              onHover={setHovered}
              onSelect={setSelected}
              onFail={() => setWebgl(false)}
              apiRef={apiRef}
            />
          ) : (
            // na úzké obrazovce se žebřík posouvá do stran, ať jsou písmena čitelná
            <div className={s.fallbackScroll}>
              <HelixFallback unzip={unzip} letters={letters} backbone={backbone} selected={selected} onSelect={setSelected} />
            </div>
          )}
          {!webgl && <p className={s.fallbackNote}>Tvůj prohlížeč neumí 3D grafiku (WebGL), ukazujeme proto rozvinutý žebřík.</p>}
        </div>
        <aside className={s.helixSide}>
          {/* ovládání hned u modelu – na mobilu přímo pod ním, ať je vidět, co posuvník dělá */}
          <div className={s.helixControls}>
            <Slider
              id="dh-unzip"
              label="Rozplést"
              min={0}
              max={100}
              value={Math.round(unzip * 100)}
              onChange={(v) => setUnzip(v / 100)}
              format={(v) => (v === 0 ? 'spárovaná' : v === 100 ? 'rozpletená' : formatPercent(v / 100))}
              hint="Vlákna se oddělí jako při kopírování DNA."
            />
            <div className={s.switches}>
              <Switch id="dh-letters" label="Písmena bází" checked={letters} onChange={setLetters} />
              {webgl && <Switch id="dh-rotate" label="Otáčet" checked={rotate} onChange={setRotate} />}
              <Switch id="dh-backbone" label="Zvýraznit kostru a směr" checked={backbone} onChange={setBackbone} />
            </div>
          </div>
          <PairInfo index={shown} onStep={step} hovering={hovered !== null} />
          <div className={s.statGrid}>
            <Stat value={`${formatNumber(FACTS.helixDiameterNm.value)} nm`} label="průměr" />
            <Stat value={formatNumber(FACTS.bpPerTurn.value)} label="páru bází na otáčku" />
            <Stat value={'3,4–3,6 nm'} label="jedna otáčka" />
            <Stat value={`${formatNumber(FACTS.bpRiseNm.value, 2)} nm`} label="mezi sousedními páry" />
          </div>
        </aside>
      </div>
      <PairStrip selected={selected} hovered={hovered} onSelect={setSelected} onHover={setHovered} />
    </Figure>
  );
}
