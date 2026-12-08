import { useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { motion } from 'framer-motion';
import { ChromosomeGlyph, Figure, Icon, Pill, Segmented } from '@/components';
import { AUTOSOMES, CHROMOSOMES, chromosome } from '@/lib/genetics/chromosomes';
import { solid, type Chromatid } from '@/lib/genetics/meiosis';
import { useElementSize, useReducedMotionPref } from '@/lib/hooks';
import { formatInt } from '@/lib/format';
import { VIABILITY_LABEL, VIABILITY_SHORT, bornCount, copiesZoom, outcome, type AneuMode, type Viability } from './aneuploidy';
import { NB } from './text';
import s from './ndj.module.css';

const MODES: readonly { value: AneuMode; label: string }[] = [
  { value: 'tri', label: 'chromozom navíc (trisomie)' },
  { value: 'mono', label: 'chromozom chybí (monosomie)' },
];

const ONE: readonly Chromatid[] = [solid('neutral')];
const LONGEST = Math.max(...CHROMOSOMES.map((c) => c.lengthMb));

const PILL_TONE: Record<Viability, 'accent' | 'warn' | 'bad'> = { born: 'accent', rare: 'warn', lost: 'bad' };

/** pořadí autozomů podle počtu genů (1 = nejméně) */
const GENE_RANK = new Map([...AUTOSOMES].sort((a, b) => a.genesApprox - b.genesApprox).map((c, i) => [c.id, i + 1]));
const RANK_TEXT: Record<number, string> = {
  1: 'nejméně ze všech autozomů',
  2: 'druhý nejmenší počet mezi autozomy',
  3: 'třetí nejmenší počet mezi autozomy',
};

/** Lupa ke štítku se zvětšením malých chromozomů. */
function Loupe() {
  return (
    <svg width={12} height={12} viewBox="0 0 12 12" aria-hidden="true" focusable="false" className={s.aeZoomIcon}>
      <circle cx={5} cy={5} r={3.7} fill="none" stroke="currentColor" strokeWidth={1.4} />
      <path d="M7.8 7.8 L11 11" fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" />
    </svg>
  );
}

function Marker({ v }: { v: Viability }) {
  return (
    <span className={s.aeMarker} data-v={v} aria-hidden="true">
      {v === 'lost' ? <Icon name="close" size={10} /> : v === 'rare' ? '!' : <Icon name="check" size={10} />}
    </span>
  );
}

export function AneuploidyExplorer() {
  const reduced = useReducedMotionPref();
  const [mode, setMode] = useState<AneuMode>('tri');
  const [sel, setSel] = useState('21');
  const [wrapRef, size] = useElementSize<HTMLDivElement>();
  const narrow = size.width > 0 && size.width < 560;
  const cols = narrow ? 12 : 24;
  // jedna zastávka Tabu pro celou sadu; šipky se pohybují mřížkou, Home/End na kraj
  const karyoRef = useRef<HTMLDivElement>(null);
  const onKaryoKey = (e: KeyboardEvent) => {
    const ids = CHROMOSOMES.map((c) => c.id);
    const i = ids.indexOf(sel);
    const step: Record<string, number> = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: cols, ArrowUp: -cols };
    let next: number;
    if (e.key in step) next = i + step[e.key];
    else if (e.key === 'Home') next = 0;
    else if (e.key === 'End') next = ids.length - 1;
    else return;
    e.preventDefault();
    next = Math.max(0, Math.min(ids.length - 1, next));
    setSel(ids[next]);
    karyoRef.current?.querySelectorAll<HTMLButtonElement>('button')[next]?.focus();
  };
  const tall = cols === 24 ? 84 : 66;

  const res = useMemo(() => outcome(mode, sel), [mode, sel]);
  const tally = bornCount(mode);
  const info = chromosome(sel);
  const rank = GENE_RANK.get(sel);

  // délky v přesném poměru skutečných délek: chromozom 1 = 96 px, nejkratší chromozom 21 jen 18 px
  const copyLen = (id: string) => 96 * (chromosome(id).lengthMb / LONGEST);
  const copies = res.copies;
  // Malé chromozomy (13–22) v kartě zvětšíme celým násobkem, ať je nejdelší kopie aspoň 48 px. Všechny kopie
  // mají stejné zvětšení (poměr X : Y zůstane) a štítek s lupou ho ukáže; skutečné poměry drží řada nahoře.
  const longest = Math.max(...copies.map((id) => copyLen(id ?? sel)));
  const zoom = copiesZoom(longest);
  const lenOf = (id: string) => copyLen(id) * zoom;
  const copyW = 36;
  const copiesW = copies.length * copyW + 8;
  // na úzkém displeji je obrázek nad textem: výška podle nejdelší kopie, ať nad malými chromozomy nezůstává prázdno
  const copiesH = narrow ? longest * zoom + 30 : 126;

  return (
    <Figure
      title="Který chromozom přebývá, nebo chybí?"
      legend={
        <ul className={s.aeLegend} aria-label="Legenda">
          {(['born', 'rare', 'lost'] as const).map((v) => (
            <li key={v}>
              <Marker v={v} />
              <span>{VIABILITY_LABEL[v]}</span>
            </li>
          ))}
        </ul>
      }
      caption={
        <>
          Platí pro úplnou trisomii nebo monosomii, kdy chromozom přebývá nebo chybí ve všech buňkách. Mozaiky a změny jen kusu chromozomu
          dopadají jinak. Chromozomy jsou kreslené v{NB}poměru skutečných délek; malé chromozomy v{NB}kartě dole zvětšujeme a lupa ukáže,
          kolikrát. Počty genů pro bílkoviny jsou přibližné. Četnosti jsou zaokrouhlené (GeneReviews, Hassold a Hunt 2001).
        </>
      }
    >
      <div className={s.aeWrap} ref={wrapRef}>
        <div className={s.aeTop}>
          <Segmented<AneuMode> label="Co je v zárodku jinak?" value={mode} onChange={setMode} options={MODES} />
          <p className={s.aeTally}>
            {mode === 'tri' ? (
              <>
                S trisomií se dá narodit prakticky jen u <strong>{`${tally.born + tally.rare}${NB}chromozomů z${NB}24`}</strong> – a dlouhý život
                čeká jen děti s{NB}chromozomem 21, X nebo Y navíc.
              </>
            ) : (
              <>
                Narodit se dá jen <strong>bez jednoho pohlavního chromozomu</strong> (45,X). Bez kteréhokoli autozomu zárodek zanikne.
              </>
            )}
          </p>
        </div>

        <div
          ref={karyoRef}
          className={s.karyo}
          role="group"
          aria-label="Vyber chromozom (šipkami)"
          onKeyDown={onKaryoKey}
          style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
        >
          {CHROMOSOMES.map((c) => {
            const v = outcome(mode, c.id).viability;
            const L = (tall - 6) * (c.lengthMb / LONGEST);
            const active = c.id === sel;
            return (
              <button
                key={c.id}
                type="button"
                className={s.karyoBtn}
                aria-pressed={active}
                tabIndex={active ? 0 : -1}
                aria-label={`Chromozom ${c.id}: ${VIABILITY_SHORT[v]}`}
                title={`${mode === 'tri' ? 'Trisomie' : 'Monosomie'} ${c.id}: ${VIABILITY_SHORT[v]}`}
                onClick={() => setSel(c.id)}
              >
                <svg viewBox={`0 0 20 ${tall}`} className={s.karyoSvg} aria-hidden="true">
                  <ChromosomeGlyph
                    chromatids={ONE}
                    centromere={c.centromere}
                    length={L}
                    width={7}
                    x={10}
                    y={tall - 4 - L}
                    anchor="top"
                    colors={{ neutral: v === 'lost' ? 'var(--surface-3)' : 'var(--origin-other)' }}
                  />
                </svg>
                <span className={s.karyoNum}>{c.id}</span>
                <Marker v={v} />
              </button>
            );
          })}
        </div>

        <div className={s.aeCard} aria-live="polite">
          <div className={s.aeCopiesCol}>
            <svg
              viewBox={`0 0 ${copiesW} ${copiesH}`}
              width={copiesW}
              height={copiesH}
              className={s.aeCopies}
              role="img"
              aria-label={zoom > 1 ? `${res.copiesLabel} (zvětšeno ${zoom}×)` : res.copiesLabel}
            >
              {copies.map((id, i) => {
                const shown = id ?? sel;
                const len = lenOf(shown);
                const cx = 4 + copyW * i + copyW / 2;
                const top = copiesH - 22 - len;
                return (
                  <motion.g
                    key={`${mode}-${sel}-${i}`}
                    initial={reduced ? false : { opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: reduced ? 0 : 0.3, delay: reduced ? 0 : i * 0.08 }}
                  >
                    {id === null ? (
                      <rect x={cx - 6} y={top} width={12} height={len} rx={6} className={s.missing} />
                    ) : (
                      <ChromosomeGlyph
                        chromatids={ONE}
                        centromere={chromosome(id).centromere}
                        length={len}
                        width={12}
                        x={cx}
                        y={top}
                        anchor="top"
                        colors={{ neutral: mode === 'tri' && i === copies.length - 1 && id === sel ? 'var(--accent)' : 'var(--origin-other)' }}
                      />
                    )}
                    <text x={cx} y={copiesH - 6} fontSize={12} textAnchor="middle" className={s.copyLabel}>
                      {id === null ? 'chybí' : id}
                    </text>
                  </motion.g>
                );
              })}
            </svg>
            {zoom > 1 && (
              <span className={s.aeZoom}>
                <Loupe />
                zvětšeno {zoom}×
              </span>
            )}
          </div>

          <div className={s.aeInfo}>
            <div className={s.aeHead}>
              <span className={s.aeTitle}>{res.title}</span>
              <Pill tone={PILL_TONE[res.viability]}>{VIABILITY_LABEL[res.viability]}</Pill>
            </div>
            <span className={s.aeKaryo}>{res.karyotype}</span>
            <p className={s.aeText}>{res.text}</p>
            <p className={s.aeGenes}>
              Chromozom {sel}: asi {formatInt(info.genesApprox)}
              {NB}genů pro bílkoviny
              {rank && RANK_TEXT[rank] ? ` – ${RANK_TEXT[rank]}` : ''}.
            </p>
          </div>
        </div>
      </div>
    </Figure>
  );
}
