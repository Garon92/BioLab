import { useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Button, Figure, GenotypeLabel, Segmented, Switch } from '@/components';
import { alleleSymbol, genotypeParts, possibleGenotypes, sortGenotype, type Genotype } from '@/lib/genetics/inheritance';
import { randomSeed } from '@/lib/random';
import { useElementSize, useReducedMotionPref } from '@/lib/hooks';
import { formatInt } from '@/lib/format';
import { parentToChildPath } from './layout';
import { PedLegend, type ChartLine } from './PedigreeChart';
import { DEFAULT_FOUNDERS, GENERATION_CAPS, MODE_TRAIT, affectedCount, simulatePedigree, type PedMode } from './pedigree';
import { PersonCard } from './PersonCard';
import { COMPACT_LAYOUT, NARROW_PANEL, PedCanvas, RespLabel, pedLines, pedPeople, usePedLayout, useSettledWidth } from './PedView';
import s from './rodokmen.module.css';

const MODE_OPTIONS = [
  { value: 'ar', label: <RespLabel long="Autozomálně recesivní" short="Recesivní" /> },
  { value: 'ad', label: <RespLabel long="Autozomálně dominantní" short="Dominantní" /> },
  { value: 'xr', label: <RespLabel long="Recesivní vázaná na X" short="Na X" /> },
] as const;

const MODE_NOTE: Record<PedMode, string> = {
  ar: 'Cystická fibróza · gen CFTR na chromozomu 7. Nemoc se projeví jen se dvěma alelami c; s jednou je člověk zdravý přenašeč.',
  ad: 'Huntingtonova choroba · gen HTT na chromozomu 4. Stačí jediná alela H a nemoc se projeví – zdravá druhá kopie to nevyrovná.',
  xr: 'Hemofilie A · gen F8 na chromozomu X. Muž má jen jeden X, takže jediná alela h se u něj projeví; žena s jednou h je přenašečka.',
};

const INITIAL_SEED = 295;

/**
 * Kolik dětí smí mít celá generace podle šířky panelu (index = generace od I.), ať se i čtvrtá
 * generace vejde bez posouvání do stran a symboly zůstanou aspoň ~0,7× velké. Úzký panel
 * (telefon) dostane menší rodinu a hustší rozvržení.
 */
const CAP_TIERS: readonly { minWidth: number; caps: readonly number[] }[] = [
  { minWidth: 708, caps: GENERATION_CAPS },
  { minWidth: 634, caps: [0, 4, 7, 10] },
  { minWidth: NARROW_PANEL, caps: [0, 4, 6, 8] },
  { minWidth: 0, caps: [0, 3, 4, 5] },
];
const capsFor = (width: number) => (CAP_TIERS.find((t) => width >= t.minWidth) ?? CAP_TIERS[CAP_TIERS.length - 1]).caps;

const gkey = (g: Genotype) => g.join(',');

export function PedigreeSimulator() {
  const reduced = useReducedMotionPref();
  const [mode, setMode] = useState<PedMode>('ar');
  const [founders, setFounders] = useState(DEFAULT_FOUNDERS);
  const [seed, setSeed] = useState(INITIAL_SEED);
  const [generations, setGenerations] = useState(3);
  const [showCarriers, setShowCarriers] = useState(true);
  const [showGenotypes, setShowGenotypes] = useState(false);
  const [hover, setHover] = useState<string | null>(null);
  const genButtonsRef = useRef<HTMLDivElement>(null);
  const [selected, setSelected] = useState<string | null>(null);

  const [stageRef, stage] = useElementSize<HTMLDivElement>();
  const panelWidth = useSettledWidth(stage.width);
  const caps = capsFor(panelWidth);
  const narrow = panelWidth > 0 && panelWidth < NARROW_PANEL;

  const trait = MODE_TRAIT[mode];
  const ped = useMemo(
    () => simulatePedigree({ mode, father: founders[mode].father, mother: founders[mode].mother, seed, generations, caps }),
    [mode, founders, seed, generations, caps],
  );
  const { layout, labels } = usePedLayout(ped, narrow ? COMPACT_LAYOUT : undefined);

  const activeId = hover && ped.inds[hover] ? hover : selected && ped.inds[selected] ? selected : null;
  const active = activeId ? ped.inds[activeId] : null;

  const setFounder = (who: 'father' | 'mother', g: Genotype) =>
    setFounders((prev) => ({ ...prev, [mode]: { ...prev[mode], [who]: sortGenotype(trait, g) } }));

  const cycleFounder = (who: 'father' | 'mother') => {
    const opts = possibleGenotypes(trait, who === 'father' ? 'M' : 'F');
    const cur = gkey(founders[mode][who]);
    const i = opts.findIndex((g) => gkey(sortGenotype(trait, g)) === cur);
    setFounder(who, opts[(i + 1) % opts.length]);
  };

  const onSelect = (id: string) => {
    if (id === 'f') cycleFounder('father');
    if (id === 'm') cycleFounder('mother');
    setSelected(id);
  };

  // zvýraznění: vybraný člověk + jeho rodiče a cesty, kudy alely přišly
  const rings: Record<string, string> = {};
  const highlights: ChartLine[] = [];
  if (active) {
    rings[active.id] = 'var(--accent)';
    if (active.motherId && active.fatherId) {
      rings[active.motherId] = 'var(--origin-mom)';
      rings[active.fatherId] = 'var(--origin-dad)';
      const pm = parentToChildPath(layout, active.motherId, active.id);
      const pf = parentToChildPath(layout, active.fatherId, active.id);
      if (pf) highlights.push({ id: `hf-${active.id}`, d: pf, color: 'var(--origin-dad)', width: 3 });
      if (pm) highlights.push({ id: `hm-${active.id}`, d: pm, color: 'var(--origin-mom)', width: 3 });
    }
  }

  const people = pedPeople(ped, layout, labels, { showCarriers, showGenotypes, rings, founderHint: true });
  const lines = pedLines(layout);

  // štítky alel nad vybraným dítětem: vlevo od matky, vpravo od otce
  let chips = null;
  if (active && active.fromMother && active.fromFather) {
    const p = layout.pos[active.id];
    const xl = trait.mode === 'x-linked';
    const chip = (allele: string, dx: number, kind: 'mom' | 'dad') => {
      const label = allele === 'Y' ? 'Y' : xl ? `X${alleleSymbol(trait, allele)}` : alleleSymbol(trait, allele);
      const w = Math.max(18, label.length * 8 + 8);
      return (
        <g transform={`translate(${p.x + dx} ${p.y - layout.size / 2 - 8})`}>
          <rect x={-w / 2} y={-9} width={w} height={18} rx={5} style={{ fill: kind === 'mom' ? 'var(--origin-mom)' : 'var(--origin-dad)' }} />
          <text y={4.5} fontSize={12} textAnchor="middle" style={{ fill: kind === 'mom' ? 'var(--origin-mom-ink)' : 'var(--origin-dad-ink)', fontFamily: 'var(--font-mono)', fontWeight: 700 }}>
            {allele === 'Y' || !xl ? label : (
              <>
                X<tspan fontSize={9} dy={-3}>{alleleSymbol(trait, allele)}</tspan>
              </>
            )}
          </text>
        </g>
      );
    };
    chips = (
      <motion.g key={active.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: reduced ? 0 : 0.25 }} style={{ pointerEvents: 'none' }}>
        {chip(active.fromMother, -13, 'mom')}
        {chip(active.fromFather, 13, 'dad')}
      </motion.g>
    );
  }

  const aff = affectedCount(ped);
  const carriers = Object.values(ped.inds).filter((p) => p.status === 'carrier');
  const total = Object.keys(ped.inds).length;

  const founderOptions = (who: 'father' | 'mother') =>
    possibleGenotypes(trait, who === 'father' ? 'M' : 'F').map((g) => ({
      value: gkey(sortGenotype(trait, g)),
      label: <GenotypeLabel parts={genotypeParts(trait, g, who === 'father' ? 'M' : 'F')} />,
    }));

  return (
    <Figure
      title="Simulátor rodokmenu"
      controlsPosition="top"
      actions={
        <div className={s.genButtons} ref={genButtonsRef}>
          <Button
            variant="primary"
            size="sm"
            icon="plus"
            onClick={() => {
              setGenerations((g) => Math.min(4, g + 1));
              // u poslední generace tlačítko zešedne – fokus přejde na „Zamíchat“, ať se klávesnici neztratí
              if (generations + 1 >= 4) requestAnimationFrame(() => genButtonsRef.current?.querySelector<HTMLButtonElement>('button:not([disabled])')?.focus());
            }}
            disabled={generations >= 4}
          >
            Další generace
          </Button>
          <Button size="sm" icon="shuffle" onClick={() => setSeed(randomSeed())} disabled={generations < 2}>
            Zamíchat
          </Button>
          <Button
            size="sm"
            variant="ghost"
            icon="restart"
            onClick={() => {
              setGenerations(1);
              setSeed(randomSeed());
              setFounders(DEFAULT_FOUNDERS);
              setSelected(null);
            }}
            aria-label="Znovu od I. generace"
          >
            Znovu
          </Button>
        </div>
      }
      controls={
        <>
          {/* typ dědičnosti nahoře: mění volby rodičů a přepínače pod sebou, sám ale zůstane na místě */}
          <div className={s.modeRow}>
            <Segmented
              label="Typ dědičnosti"
              value={mode}
              onChange={(v) => {
                setMode(v);
                setSelected(null);
              }}
              options={MODE_OPTIONS}
            />
            <p className={s.traitNote}>{MODE_NOTE[mode]}</p>
          </div>
          <div className={s.founderRow}>
            <Segmented label="Otec (I-1)" value={gkey(founders[mode].father)} onChange={(v) => setFounder('father', v.split(','))} options={founderOptions('father')} />
            <Segmented label="Matka (I-2)" value={gkey(founders[mode].mother)} onChange={(v) => setFounder('mother', v.split(','))} options={founderOptions('mother')} />
          </div>
          <div className={s.founderRow}>
            {mode !== 'ad' && <Switch id="ped-carriers" label="Ukázat skryté přenašeče" checked={showCarriers} onChange={setShowCarriers} />}
            <Switch id="ped-genotypes" label="Genotypy pod symboly" checked={showGenotypes} onChange={setShowGenotypes} />
          </div>
        </>
      }
      legend={
        <PedLegend
          items={[
            { sex: 'M', label: 'muž' },
            { sex: 'F', label: 'žena' },
            { sex: 'M', fill: 'var(--bad)', label: 'nemoc se projevuje' },
            ...(mode !== 'ad' ? [{ sex: 'F' as const, dot: 'var(--warn)', label: 'přenašeč(ka) – zdravý, ale nese alelu' }] : []),
            { sex: 'M', ring: 'var(--origin-mom)', label: 'matka vybraného' },
            { sex: 'M', ring: 'var(--origin-dad)', label: 'otec vybraného' },
          ]}
        />
      }
    >
      <div className={s.stageStack} ref={stageRef}>
        {/* strom se vykreslí, až je známá šířka panelu (ještě před prvním vykreslením na obrazovku) –
            jinak by se při načtení na telefonu viditelně přeskládal do hustšího rozvržení */}
        {panelWidth > 0 && (
          <PedCanvas
            layout={layout}
            people={people}
            lines={lines}
            highlights={highlights}
            ariaLabel={`Rodokmen, ${generations} ${generations === 1 ? 'generace' : generations < 5 ? 'generace' : 'generací'}. Klikni na člověka pro podrobnosti.`}
            onHover={setHover}
            onSelect={onSelect}
            selectedId={selected}
            minScaleNarrow={0.62}
            minTextPx={10}
          >
            {chips}
          </PedCanvas>
        )}
        <div className={s.stats} aria-live="polite">
          <span>
            Lidí v rodokmenu: <b>{formatInt(total)}</b>
          </span>
          <span>
            Nemoc se projevuje: <b>{aff.M + aff.F}</b> ({aff.M} {aff.M === 1 ? 'muž' : aff.M >= 2 && aff.M <= 4 ? 'muži' : 'mužů'}, {aff.F}{' '}
            {aff.F === 1 ? 'žena' : aff.F >= 2 && aff.F <= 4 ? 'ženy' : 'žen'})
          </span>
          {mode !== 'ad' && (
            <span>
              Přenašeči: <b>{carriers.length}</b>
              {!showCarriers && ' (teď skrytí)'}
            </span>
          )}
          {generations >= 4 && <span>Víc než 4 generace se na obrazovku nevejdou.</span>}
        </div>
        <PersonCard
          ped={ped}
          person={active}
          labels={labels}
          hint="Najeď myší nebo klepni na člověka v rodokmenu: uvidíš jeho genotyp a od koho kterou alelu dostal. Zakladatele (čárkovaný obrys) měníš kliknutím."
        />
      </div>
    </Figure>
  );
}
