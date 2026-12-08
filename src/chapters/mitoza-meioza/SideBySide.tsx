import { useMemo, useRef, useEffect, useState } from 'react';
import { Button, Figure, Icon, Legend, type StepInfo } from '@/components';
import { useElementSize, useReducedMotionPref, useStepper } from '@/lib/hooks';
import { randomSeed } from '@/lib/random';
import { nbsp } from '@/lib/format';
import { useAnimateNodes, useNodeStore } from '../meioza/scene/anim';
import { SceneLayers, sceneTargets, type ChromatidNode } from '../meioza/scene/SceneLayers';
import { StableStepPlayer } from '../meioza/scene/StableNarration';
import {
  INITIAL_SIDE_STATE,
  PANEL_COMPACT,
  PANEL_WIDE,
  SIDE_PAIRS,
  layoutSide,
  randomSideState,
  sideBivalents,
  sideTrace,
  type PanelGeom,
  type PanelKind,
  type SideScene,
  type SideState,
} from './sideLayout';
import { originAt, type Bivalent } from '@/lib/genetics/meiosis';
import s from './mitoza.module.css';

const NB = ' ';

const STEPS: StepInfo[] = [
  {
    title: `Výchozí buňka (2n${NB}=${NB}4)`,
    text: nbsp('Mitóza i meióza začínají ze stejné buňky se 2 páry chromozomů – dlouhým a krátkým. Z každého páru je jeden chromozom od mámy (růžový) a jeden od táty (modrý). Člověk má takových párů 23.'),
  },
  {
    title: 'Replikace DNA (S fáze)',
    text: nbsp('Než se buňka začne dělit, zkopíruje DNA – v mitóze i v meióze stejně. Z každého chromozomu jsou teď dvě shodné sesterské chromatidy spojené v centromeře.'),
  },
  {
    title: 'Seřazení na rovníku',
    text: nbsp('Mitóza: chromozomy se seřadí jeden po druhém, každý zvlášť. Meióza I: homologní chromozomy se nejdřív spárují, vymění si úseky (crossing-over, ×) a na rovník přijdou v párech.'),
  },
  {
    title: 'První dělení',
    text: nbsp(`Mitóza rozdělí sesterské chromatidy: 2 buňky se všemi 4 chromozomy. Meióza I rozdělí páry: 2 buňky jen se 2 chromozomy (n${NB}=${NB}2) – každý z nich má pořád 2 chromatidy.`),
  },
  {
    title: 'Výsledek: 2 stejné, nebo 4 různé',
    text: nbsp(`Mitóza je hotová: 2 buňky stejné jako výchozí. Meióza se dělí ještě jednou, teď se rozcházejí sesterské chromatidy – a vzniknou 4 buňky s n${NB}=${NB}2, každá geneticky jiná.`),
  },
];

interface Readout {
  cells: string;
  chrom: string;
  chromatids: string;
}

function readout(kind: PanelKind, step: number): Readout {
  const diploid = `4${NB}(2n)`;
  const haploid = `2${NB}(n)`;
  if (step === 0) return { cells: '1', chrom: diploid, chromatids: '1' };
  // spárování homologů v meióze je vidět ve scéně (bivalenty); údaj zůstává stejně dlouhý, ať se panel nepřeskupí
  if (step <= 2) return { cells: '1', chrom: diploid, chromatids: '2' };
  if (kind === 'mitosis') return { cells: '2', chrom: diploid, chromatids: '1' };
  if (step === 3) return { cells: '2', chrom: haploid, chromatids: '2' };
  return { cells: '4', chrom: haploid, chromatids: '1' };
}

function Panel({
  kind,
  title,
  sub,
  scene,
  g,
  step,
  bivalents,
  reduced,
  speed,
  note,
}: {
  kind: PanelKind;
  title: string;
  sub: string;
  scene: SideScene;
  g: PanelGeom;
  step: number;
  bivalents: Bivalent[];
  reduced: boolean;
  speed: number;
  /** krátké oznámení místo výsledku (např. po „Jiná meióza“ v krocích, kde změna ještě není vidět) */
  note?: string | null;
}) {
  const store = useNodeStore();
  const lastGeom = useRef(g.key);
  const geomChanged = lastGeom.current !== g.key;
  const targets = useMemo(() => sceneTargets(scene), [scene]);
  useAnimateNodes(store, targets, { instant: reduced || geomChanged, speed });
  useEffect(() => {
    lastGeom.current = g.key;
  }, [g.key]);
  const chiasmaPos = useMemo(() => bivalents.map((b) => b.chiasmata.map((c) => c.pos)), [bivalents]);
  const look = (c: ChromatidNode) => {
    const b = bivalents[c.pair];
    const segs = c.resolved ? b.chromatids[c.track] : b.original[c.track];
    const p = SIDE_PAIRS[c.pair];
    const allele = originAt(segs, p.locus.pos) === 'mom' ? p.locus.mom : p.locus.dad;
    return { segments: segs, length: g.L[c.pair], width: g.w, centromere: p.cen, tags: [{ pos: p.locus.pos, allele }], sweep: chiasmaPos[c.pair] };
  };
  const r = readout(kind, step);
  return (
    <div className={s.panel}>
      <div className={s.panelHead}>
        <span className={s.panelTitle}>{title}</span>
        <span className={s.panelSub}>{sub}</span>
      </div>
      <svg className={s.scene} viewBox={`0 0 ${g.W} ${g.H}`} role="img" aria-label={`${title}, krok ${step + 1}: ${STEPS[step].title}`}>
        <SceneLayers
          store={store}
          scene={scene}
          look={look}
          knob={{ span: g.sis, width: g.w }}
          tagR={g.tagR}
          tagFont={g.tagFont}
          instant={reduced}
          markerSize={g.marker}
        />
      </svg>
      <div className={s.readout}>
        <span>
          Buňky <strong>{r.cells}</strong>
        </span>
        <span>
          Chromozomy v buňce <strong>{r.chrom}</strong>
        </span>
        <span>
          Chromatidy v chromozomu <strong>{r.chromatids}</strong>
        </span>
      </div>
      <div className={s.footer} aria-live="polite">
        {note ? (
          <span className={s.note}>
            <Icon name="info" size={16} />
            {note}
          </span>
        ) : scene.footer && (
          <>
            <Icon name="check" size={16} />
            {scene.footer}
          </>
        )}
      </div>
    </div>
  );
}

export function SideBySide() {
  const reduced = useReducedMotionPref();
  const [ref, size] = useElementSize<HTMLDivElement>();
  const stacked = size.width > 0 && size.width < 700;
  const panelW = stacked ? size.width : (size.width - 16) / 2;
  // menší viewBox se vykreslí větší; širokou variantu bereme, až když se vejde zhruba v měřítku 1 : 1
  const g = panelW > 0 && panelW < 480 ? PANEL_COMPACT : PANEL_WIDE;
  const [state, setState] = useState<SideState>(INITIAL_SIDE_STATE);
  const [rolledAt, setRolledAt] = useState<number | null>(null);
  const stepper = useStepper({ count: STEPS.length, intervalMs: (i) => [4800, 4800, 6400, 6400, 7400][i] ?? 5000 });
  const step = stepper.index;
  // oznámení po „Jiná meióza“ platí jen pro krok, ve kterém se klepnulo
  useEffect(() => setRolledAt(null), [step]);
  const trace = useMemo(() => sideTrace(state), [state]);
  const bivalents = useMemo(() => sideBivalents(state), [state]);
  const mito = useMemo(() => layoutSide('mitosis', step, g, state, trace), [step, g, state, trace]);
  const meio = useMemo(() => layoutSide('meiosis', step, g, state, trace), [step, g, state, trace]);

  return (
    <Figure
      title="Mitóza a meióza vedle sebe"
      actions={
        <Button
          size="sm"
          icon="shuffle"
          onClick={() => {
            setState(randomSideState(randomSeed()));
            setRolledAt(step);
          }}
          title="Jiné místo crossing-overu a jiné natočení párů"
        >
          Jiná meióza
        </Button>
      }
      legend={
        <Legend
          items={[
            { label: 'DNA od mámy', color: 'var(--origin-mom)' },
            { label: 'DNA od táty', color: 'var(--origin-dad)' },
          ]}
        />
      }
      caption={nbsp(
        `Zjednodušení: 2 páry chromozomů (2n${NB}=${NB}4) místo 23 párů (2n${NB}=${NB}46). Chromozomy kreslíme stažené po celou dobu; ve skutečnosti jsou před dělením i během S fáze rozvolněné a do tvaru X se stáhnou až na začátku dělení. Písmena A/a a B/b jsou alely dvou genů, × je místo crossing-overu. Meióza je nakreslená jako ve varleti – ve vaječníku z ní vznikne jedno vajíčko a dvě, někdy tři pólová tělíska.`,
      )}
    >
      <div ref={ref} className={s.panels} data-stacked={stacked ? 'true' : undefined}>
        <Panel kind="mitosis" title="Mitóza" sub="tělní buňky: růst a obnova" scene={mito} g={g} step={step} bivalents={bivalents} reduced={reduced} speed={stepper.speed} />
        <Panel
          kind="meiosis"
          title="Meióza"
          sub="varlata a vaječníky: spermie a vajíčka"
          scene={meio}
          g={g}
          step={step}
          bivalents={bivalents}
          reduced={reduced}
          speed={stepper.speed}
          note={rolledAt === step && step < 2 ? nbsp(`Jiná meióza je připravená – nové místo crossing-overu uvidíš od 3.${NB}kroku.`) : null}
        />
      </div>
      <div className={s.player}>
        <StableStepPlayer stepper={stepper} steps={STEPS} />
      </div>
    </Figure>
  );
}
