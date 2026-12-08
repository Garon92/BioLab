import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { Button, Figure, Icon, Pill, Segmented, StepPlayer, Term, type StepInfo } from '@/components';
import { useElementSize, useReducedMotionPref, useStepper } from '@/lib/hooks';
import { createRng, randomSeed } from '@/lib/random';
import { FACTS } from '@/content/facts';
import { formatInt, nbsp, plural } from '@/lib/format';
import { useAnimateNodes, useNodeStore } from './scene/anim';
import { SceneLayers, sceneTargets, type ChromatidNode } from './scene/SceneLayers';
import { StableStepPlayer } from './scene/StableNarration';
import { clientToSvg } from './scene/geometry';
import {
  FLIP_BUMP,
  GEOM_MID,
  GEOM_TALL,
  GEOM_WIDE,
  bivalentPoint,
  flipRoles,
  layoutLab,
  posOnBivalent,
  type FlipRole,
  type GameteLabelOut,
  type HitOut,
  type LabGeom,
  type LabMode,
} from './labLayout';
import {
  INITIAL_LAB_STATE,
  LAB_PAIRS,
  allelesOn,
  gameteInfos,
  labBivalents,
  labTrace,
  nearbyChiasma,
  placeChiasma,
  randomChiasmataAll,
  randomLabState,
  randomOrientations,
  strandsFor,
  suggestChiasmaPos,
  type GameteInfo,
  type LabState,
  type StrandChoice,
} from './labModel';
import { AlleleChips } from './AlleleChips';
import { TapIcon } from './TapIcon';
import s from './meioza.module.css';

const STEP_MS = [4600, 4400, 5000, 6800, 6200, 5000, 5800, 5800, 5000, 7200];
const NB = ' ';

const NOTICE: Record<'centromere' | 'end' | 'full' | 'crowded', string> = {
  centromere: nbsp('U centromery k crossing-overu skoro nedochází – zkus jiné místo.'),
  end: nbsp('Úplně na konci by výměna nebyla vidět – zkus místo kousek dál od konce.'),
  full: nbsp('Na tenhle pár se další chiasma nevejde.'),
  crowded: nbsp('Moc blízko jinému chiasmatu – chiasmata se navzájem „odpuzují“.'),
};

const STRAND_OPTIONS: { value: StrandChoice; label: string; title: string }[] = [
  { value: 'auto', label: 'střídat', title: 'Každé další chiasma zapojí jinou dvojici chromatid' },
  { value: '1-2', label: '2 × 3', title: 'Chromatidy 2 a 3 (vnitřní)' },
  { value: '0-3', label: '1 × 4', title: 'Chromatidy 1 a 4 (vnější)' },
  { value: '0-2', label: '1 × 3', title: 'Chromatidy 1 a 3' },
  { value: '1-3', label: '2 × 4', title: 'Chromatidy 2 a 4' },
];

function allelesText(info: GameteInfo): string {
  return info.alleles.map((a) => a.join(NB)).join(NB);
}

export function MeiosisLab() {
  const reduced = useReducedMotionPref();
  const [wrapRef, size] = useElementSize<HTMLDivElement>();
  const g: LabGeom = size.width > 0 && size.width < 560 ? GEOM_TALL : size.width > 0 && size.width < 880 ? GEOM_MID : GEOM_WIDE;
  /** úzká obrazovka: pod scénou hned přehrávač a ovládání kroku (tlačítka, nápověda), vyprávění až pod nimi */
  const narrow = g.id === 'tall';
  const [mode, setMode] = useState<LabMode>('sperm');
  const [state, setState] = useState<LabState>(INITIAL_LAB_STATE);
  const [strand, setStrand] = useState<StrandChoice>('auto');
  const [toggled, setToggled] = useState<{ pair: number; pos: number } | null>(null);
  const [hover, setHover] = useState<{ pair: number; pos: number } | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  /** právě otočené páry/chromozomy: přechod do nové orientace vede „do hloubky“ (viz FLIP_BUMP) */
  const [flipFx, setFlipFx] = useState<{ step: number; id: number; roles: Record<string, FlipRole> } | null>(null);
  const flipSeq = useRef(0);
  const stepper = useStepper({ count: 10, intervalMs: (i) => STEP_MS[i] ?? 5000 });
  const step = stepper.index;
  const svgRef = useRef<SVGSVGElement>(null);
  const store = useNodeStore();

  const bivalents = useMemo(() => labBivalents(state), [state]);
  const trace = useMemo(() => labTrace(state), [state]);
  const scene = useMemo(() => layoutLab(step, mode, g, state, trace), [step, mode, g, state, trace]);
  const gametes = useMemo(() => gameteInfos(trace), [trace]);
  const allDistinct = new Set(gametes.map((x) => x.key)).size === 4;
  const alleleDistinct = new Set(gametes.map((x) => x.alleleKey)).size;
  const chiasmaCount = state.chiasmata.reduce((a, c) => a + c.length, 0);
  const missingPairs = state.chiasmata.filter((c) => c.length === 0).length;
  const sistersDiffer = chiasmaCount > 0;

  // změna rozvržení (šířka) = skok bez animace
  const lastGeom = useRef(g.id);
  const geomChanged = lastGeom.current !== g.id;
  const targets = useMemo(() => {
    const base = sceneTargets(scene);
    if (!flipFx || flipFx.step !== step) return base;
    return base.map((t) => {
      const role = flipFx.roles[t.id];
      if (!role) return t;
      const fx = FLIP_BUMP[role];
      return { ...t, bump: { id: flipFx.id, ch: fx.ch }, duration: fx.duration ?? t.duration };
    });
  }, [scene, flipFx, step]);
  useAnimateNodes(store, targets, { instant: reduced || geomChanged, speed: stepper.speed });
  useEffect(() => {
    lastGeom.current = g.id;
  }, [g.id]);

  // při změně kroku zrušit „přelévání“ od posledního kliknutí a nápovědy
  useEffect(() => {
    setToggled(null);
    setHover(null);
    setNotice(null);
    setFlipFx(null);
  }, [step]);

  useEffect(() => {
    if (!notice) return;
    const id = window.setTimeout(() => setNotice(null), 3600);
    return () => window.clearTimeout(id);
  }, [notice]);

  // ── úpravy stavu ──
  const toggleAt = (pair: number, pos: number) => {
    stepper.pause();
    const chs = state.chiasmata[pair];
    const near = nearbyChiasma(chs, pos);
    if (near >= 0) {
      const removed = chs[near];
      setState((st) => ({ ...st, chiasmata: st.chiasmata.map((c, i) => (i === pair ? c.filter((_, k) => k !== near) : c)) }));
      setToggled({ pair, pos: removed.pos });
      setNotice(chs.length === 1 ? 'Pár je teď bez chiasmatu – v lidské meióze má skoro každý pár aspoň jedno.' : null);
      return;
    }
    const res = placeChiasma(pair, chs, pos);
    if (!res.ok) {
      setNotice(NOTICE[res.reason]);
      return;
    }
    const { a, b } = strandsFor(strand, chs.length);
    setState((st) => ({
      ...st,
      chiasmata: st.chiasmata.map((c, i) => (i === pair ? [...c, { pos: res.pos, a, b }].sort((x, y) => x.pos - y.pos) : c)),
    }));
    setToggled({ pair, pos: res.pos });
    setNotice(null);
  };

  /** volné místo pro chiasma (ovládání klávesnicí) */
  const suggestPos = (pair: number): number | null => suggestChiasmaPos(pair, state.chiasmata[pair]);

  /** nová orientace párů/chromozomů – s otočkou „do hloubky“ místo průchodu chromozomů skrz sebe */
  const reorient = (next: LabState) => {
    stepper.pause();
    flipSeq.current += 1;
    setFlipFx({ step, id: flipSeq.current, roles: flipRoles(step, state, next, trace) });
    setState(next);
  };
  const flipI = (pair: number) => reorient({ ...state, orientI: state.orientI.map((o, i) => (i === pair ? !o : o)) });
  const flipII = (cell: 0 | 1, pair: number) => {
    const next: [boolean[], boolean[]] = [[...state.orientII[0]], [...state.orientII[1]]];
    next[cell][pair] = !next[cell][pair];
    reorient({ ...state, orientII: next });
  };
  const shuffleChiasmata = () => {
    stepper.pause();
    setToggled(null);
    setState((st) => ({ ...st, chiasmata: randomChiasmataAll(createRng(randomSeed())) }));
  };
  const clearChiasmata = () => {
    stepper.pause();
    setToggled(null);
    setState((st) => ({ ...st, chiasmata: st.chiasmata.map(() => []) }));
    setNotice('Bez chiasmat se homology drží u sebe hůř – v lidské meióze má skoro každý pár aspoň jedno.');
  };
  const shuffleOrientation = (which: 'I' | 'II') => {
    const r = randomOrientations(createRng(randomSeed()));
    reorient(which === 'I' ? { ...state, orientI: r.orientI } : { ...state, orientII: r.orientII });
  };
  const newMeiosis = () => {
    setToggled(null);
    setState(randomLabState(randomSeed()));
    // v prvních krocích ještě chiasmata ani natočení párů vidět nejsou – ať klik nevypadá, že nic neudělal
    if (step < 3) setNotice(nbsp(`Nová meióza je připravená: jiná chiasmata a natočení párů uvidíš od 4.${NB}kroku.`));
  };
  /** v krocích bez ovládání: krátké oznámení místo nápovědy „sleduj…“ */
  const fresh = (hint: ReactNode) =>
    notice ? (
      <span className={s.notice} role="status" data-tone="info">
        <Icon name="info" size={16} />
        {notice}
      </span>
    ) : (
      hint
    );

  // ── vyprávění kroků ──
  const egg = mode === 'egg';
  const steps: StepInfo[] = useMemo(() => {
    const eggInfo = gametes[0];
    const telophaseSisters = !sistersDiffer
      ? 'Bez crossing-overu jsou sesterské chromatidy pořád stejné.'
      : missingPairs === 0
        ? 'Pořád mají po dvou chromatidách, ale díky crossing-overu už sesterské chromatidy nejsou stejné.'
        : 'Pořád mají po dvou chromatidách; na párech s crossing-overem už sesterské chromatidy nejsou stejné.';
    return [
      {
        title: `Diploidní buňka (2n${NB}=${NB}6)`,
        text: (
          <>
            {egg
              ? 'Buňka ve vaječníku plodu – u žen meióza začíná ještě před narozením.'
              : 'Buňka ve varleti – u mužů meióza probíhá od puberty po celý život.'}{' '}
            Každý pár tvoří chromozom od mámy (růžový) a chromozom od táty (modrý) – se stejnými geny, ale klidně jinými alelami.
            Ukazujeme 3 páry, člověk jich má 23.
          </>
        ),
      },
      {
        title: 'Replikace DNA (S fáze)',
        text: (
          <>
            Každý chromozom se zkopíruje: vzniknou dvě shodné <Term id="chromatida">sesterské chromatidy</Term> spojené v{NB}
            <Term id="centromera">centromeře</Term>. DNA se zdvojí jen tentokrát – a teď přijdou dvě dělení.
          </>
        ),
      },
      {
        title: 'Profáze I: homology se párují',
        text: (
          <>
            <Term id="homologni-chromozomy">Homologní chromozomy</Term> se k sobě přiloží gen vedle genu – A k a, B k b. Vznikne bivalent:
            čtyři chromatidy pohromadě. V mitóze se nic takového neděje.
          </>
        ),
      },
      {
        title: 'Profáze I: crossing-over',
        text: (
          <>
            Nesesterské chromatidy se v chiasmatech (×) překříží a vymění si úseky – barvy i alely se promíchají. Kde přesně k výměně dojde,
            je z velké části náhoda.
            {egg && (
              <>
                {' '}
                Pak se <Term id="oocyt">oocyt</Term> zastaví – ještě před narozením – a v profázi I čeká 12 až zhruba 50{NB}let, až do
                ovulace.
              </>
            )}
          </>
        ),
      },
      {
        title: 'Metafáze I: páry na rovníku',
        text: (
          <>
            {egg ? (
              <>
                Těsně před ovulací se meióza rozběhne znovu. Bivalenty se seřadí na <Term id="faze-deleni">rovníku</Term> vřeténka u{NB}okraje
                buňky.
              </>
            ) : (
              <>
                Bivalenty se seřadí na <Term id="faze-deleni">rovníku</Term> buňky.
              </>
            )}{' '}
            Ke kterému pólu míří chromozom od mámy a ke kterému od táty, je u každého páru náhoda – tomu se říká{' '}
            <Term id="nezavisla-segregace">nezávislá segregace</Term>.
          </>
        ),
      },
      {
        title: 'Anafáze I: rozcházejí se homology',
        text: (
          <>
            <Term id="delici-vretenko">Vlákna vřeténka</Term> táhnou homologní chromozomy k opačným pólům. Sesterské chromatidy zůstávají
            spojené – v mitóze by se rozešly právě ony.
          </>
        ),
      },
      egg
        ? {
            title: 'Telofáze I: oocyt a pólové tělísko',
            text: (
              <>
                Dělení je nerovné: skoro všechna cytoplazma zůstane v sekundárním oocytu, druhá sada chromozomů odejde do malého{' '}
                <Term id="polove-telisko">pólového tělíska</Term>. DNA se mezi děleními znovu nekopíruje.
              </>
            ),
          }
        : {
            title: `Telofáze I: dvě buňky (n${NB}=${NB}3)`,
            text: nbsp(`Vznikly dvě buňky, každá jen se třemi chromozomy – jedním z každého páru. ${telophaseSisters}`),
          },
      {
        title: 'Metafáze II: chromozomy jednotlivě',
        text: nbsp(
          egg
            ? 'Chromozomy se seřadí jednotlivě, jako v mitóze. Tady se buňka zastaví podruhé: v tomhle stavu se uvolní při ovulaci a čeká na spermii. Která chromatida zůstane ve vajíčku, je zase náhoda.'
            : 'Chromozomy se v obou buňkách seřadí jednotlivě, jako v mitóze. Která chromatida půjde do které buňky, je zase náhoda.',
        ),
      },
      egg
        ? {
            title: 'Anafáze II – až po oplození',
            text: nbsp(
              'Druhé dělení se dokončí, až když do vajíčka pronikne spermie (tu pro přehlednost nekreslíme). Sesterské chromatidy se rozejdou: jedna sada zůstane ve vajíčku, druhá odejde do druhého pólového tělíska.',
            ),
          }
        : {
            title: 'Anafáze II: rozcházejí se sesterské chromatidy',
            text: nbsp('Sesterské chromatidy se konečně oddělí a míří k opačným pólům – stejně jako v mitóze. Z každé chromatidy je teď samostatný chromozom.'),
          },
      egg
        ? {
            title: 'Výsledek: jedno vajíčko',
            text: (
              <>
                Z jedné buňky vzniklo jediné vajíčko ({allelesText(eggInfo)}) a 2 pólová tělíska, která zaniknou (někdy se první z nich ještě
                rozdělí, pak jsou 3). Ze čtyř sad chromozomů, které meióza vytvořila, si vajíčko nechá jen jednu.
              </>
            ),
          }
        : {
            title: 'Výsledek: 4 haploidní buňky',
            text: (
              <>
                Z jedné buňky vznikly čtyři <Term id="spermatida">spermatidy</Term> s jednou sadou chromozomů (n{NB}={NB}3); dozrají z nich
                spermie.{' '}
                {allDistinct
                  ? 'Žádné dvě nejsou úplně stejné: každá nese jinou mozaiku DNA od mámy a od táty.'
                  : 'Bez crossing-overu jsou vždy dvě a dvě stejné: sesterské chromatidy se nelišily.'}
              </>
            ),
          },
    ];
  }, [egg, missingPairs, sistersDiffer, allDistinct, gametes]);

  // ── klikací oblasti ──
  const hitLabel = (h: HitOut) => {
    const id = LAB_PAIRS[h.pair].id;
    if (h.kind === 'chiasma') return `Pár ${id}: Enter přidá chiasma, Delete jedno odebere`;
    if (h.kind === 'flipI') return `Otočit pár ${id} (který homolog jde ke kterému pólu)`;
    return `Otočit chromozom ${id} v ${h.cell === 0 ? 'první' : 'druhé'} buňce`;
  };
  const onHitClick = (h: HitOut, clientX: number, clientY: number) => {
    if (h.kind === 'chiasma') {
      const svg = svgRef.current;
      const b = scene.bivalents.find((x) => x.pair === h.pair);
      if (!svg || !b) return;
      const pt = clientToSvg(svg, clientX, clientY);
      if (!pt) return;
      toggleAt(h.pair, posOnBivalent(g, b, pt[0], pt[1]));
    } else if (h.kind === 'flipI') flipI(h.pair);
    else flipII(h.cell, h.pair);
  };
  const onHitKey = (h: HitOut, e: KeyboardEvent<SVGGElement>) => {
    if (h.kind === 'chiasma') {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        const p = suggestPos(h.pair);
        if (p === null) setNotice(NOTICE.full);
        else toggleAt(h.pair, p);
      } else if (e.key === 'Delete' || e.key === 'Backspace') {
        e.preventDefault();
        const chs = state.chiasmata[h.pair];
        if (chs.length) toggleAt(h.pair, chs[chs.length - 1].pos);
      }
      return;
    }
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      if (h.kind === 'flipI') flipI(h.pair);
      else flipII(h.cell, h.pair);
    }
  };
  const onHitMove = (h: HitOut, clientX: number, clientY: number) => {
    if (h.kind !== 'chiasma') return;
    const svg = svgRef.current;
    const b = scene.bivalents.find((x) => x.pair === h.pair);
    if (!svg || !b) return;
    const pt = clientToSvg(svg, clientX, clientY);
    if (!pt) return;
    const pos = Math.max(0, Math.min(1, posOnBivalent(g, b, pt[0], pt[1])));
    setHover({ pair: h.pair, pos });
  };

  // ── vodítko při najetí na bivalent ──
  let guide: ReactNode = null;
  let activeMarker: string | null = null;
  if (step === 3 && hover) {
    const b = scene.bivalents.find((x) => x.pair === hover.pair);
    if (b) {
      const chs = state.chiasmata[hover.pair];
      const near = nearbyChiasma(chs, hover.pos);
      const place = near >= 0 ? null : placeChiasma(hover.pair, chs, hover.pos);
      const ext = g.sis / 2 + g.w / 2 + g.hom / 2 + g.sis / 2 + g.w / 2 + 5;
      if (near >= 0) {
        const ch = chs[near];
        activeMarker = `m${hover.pair}-${ch.pos.toFixed(4)}-${ch.a}${ch.b}`;
        const [bx, by] = bivalentPoint(g, b, ch.pos, ext + 10);
        guide = (
          <g pointerEvents="none">
            <circle cx={bx} cy={by} r={9} style={{ fill: 'var(--bad)' }} />
            <text x={bx} y={by + 4} textAnchor="middle" fontSize={13} fontWeight={700} style={{ fill: 'var(--surface)' }}>
              ×
            </text>
          </g>
        );
      } else {
        const pos = place && place.ok ? place.pos : hover.pos;
        const [x1, y1] = bivalentPoint(g, b, pos, -ext);
        const [x2, y2] = bivalentPoint(g, b, pos, ext);
        const [bx, by] = bivalentPoint(g, b, pos, ext + 10);
        const ok = !!place && place.ok;
        guide = (
          <g pointerEvents="none">
            <line x1={x1} y1={y1} x2={x2} y2={y2} strokeWidth={1.5} strokeDasharray="4 3" style={{ stroke: ok ? 'var(--accent)' : 'var(--ink-3)' }} />
            <circle cx={bx} cy={by} r={9} style={{ fill: ok ? 'var(--accent)' : 'var(--surface-3)' }} />
            <text x={bx} y={by + 4.5} textAnchor="middle" fontSize={14} fontWeight={700} style={{ fill: ok ? 'var(--accent-ink)' : 'var(--ink-3)' }}>
              {ok ? '+' : '–'}
            </text>
          </g>
        );
      }
    }
  }

  const chiasmaPositions = useMemo(() => state.chiasmata.map((c) => c.map((x) => x.pos)), [state.chiasmata]);
  const look = (c: ChromatidNode) => {
    const biv = bivalents[c.pair];
    const segs = c.resolved ? biv.chromatids[c.track] : biv.original[c.track];
    const pair = LAB_PAIRS[c.pair];
    const alleles = allelesOn(segs, pair);
    return {
      segments: segs,
      length: g.L[c.pair],
      width: g.w,
      centromere: pair.cen,
      tags: pair.loci.map((l, k) => ({ pos: l.pos, allele: alleles[k] })),
      sweep: toggled && toggled.pair === c.pair ? [toggled.pos] : chiasmaPositions[c.pair],
    };
  };

  // ── ovládání podle kroku ──
  const watch = (text: string) => (
    <span className={s.hint}>
      <Icon name="eye" size={16} />
      {nbsp(text)}
    </span>
  );
  /** nápověda, co si v kroku vyzkoušet (klikání do scény) */
  const tryIt = (text: string) => (
    <span className={`${s.hint} ${s.tryHint}`}>
      <TapIcon />
      {nbsp(text)}
    </span>
  );
  let controls: ReactNode;
  switch (step) {
    case 0:
      controls = fresh(watch('Najdi dvojice: ke každému růžovému chromozomu patří stejně dlouhý modrý se stejným genem (A k a, B k b…).'));
      break;
    case 1:
      controls = fresh(watch('Sleduj, jak se z jedné chromatidy stanou dvě stejné.'));
      break;
    case 2:
      controls = fresh(watch('Sleduj, jak se k sobě najdou chromozomy téhož páru – poznají se podle téměř shodné sekvence DNA.'));
      break;
    case 3:
      controls = (
        <>
          <Button size="sm" icon="dice" onClick={shuffleChiasmata}>
            Náhodná chiasmata
          </Button>
          <Button size="sm" variant="ghost" icon="close" onClick={clearChiasmata} disabled={chiasmaCount === 0}>
            Bez crossing-overu
          </Button>
          <Segmented label="Kříží se chromatidy" value={strand} onChange={setStrand} options={STRAND_OPTIONS} />
          {notice ? (
            <span className={s.notice} role="status">
              <Icon name="warning" size={16} />
              {notice}
            </span>
          ) : (
            tryIt('Klikni na bivalent a přidej chiasma, klikem na × ho zrušíš.')
          )}
        </>
      );
      break;
    case 4:
      controls = (
        <>
          <Button size="sm" icon="shuffle" onClick={() => shuffleOrientation('I')}>
            Náhodně rozestavit
          </Button>
          {tryIt('Klikni na pár a otoč ho.')}
          <span className={s.mathLine}>
            Kombinací chromozomů v gametě: <strong>2³{NB}={NB}8</strong> · u{NB}člověka <strong>2²³{NB}={NB}{formatInt(FACTS.assortmentCombinations.value)}</strong>
          </span>
        </>
      );
      break;
    case 5:
      controls = watch('Vlákna táhnou celé chromozomy – obě sesterské chromatidy naráz, ne každou zvlášť.');
      break;
    case 6:
      controls = watch(
        egg
          ? 'Všimni si, jak malé je pólové tělísko – nese ale celou sadu stejně velkých chromozomů (kreslíme je zmenšené).'
          : 'Porovnej sesterské chromatidy v jedné buňce: liší se tam, kde proběhl crossing-over.',
      );
      break;
    case 7:
      controls = (
        <>
          <Button size="sm" icon="shuffle" onClick={() => shuffleOrientation('II')}>
            Náhodně rozestavit
          </Button>
          {tryIt('Klikni na chromozom a otoč ho.')}
        </>
      );
      break;
    case 8:
      controls = watch('Porovnej s 6. krokem: tehdy vlákna táhla celé chromozomy, teď jednotlivé chromatidy.');
      break;
    default:
      controls = (
        <>
          {egg ? (
            <span className={s.hint}>
              Vajíčko: <AlleleChips info={gametes[0]} />
            </span>
          ) : allDistinct ? (
            <Pill tone="good">
              <Icon name="check" size={14} /> Žádné dvě nemají stejnou DNA
            </Pill>
          ) : (
            <Pill tone="warn">Dvě a dvě gamety jsou stejné</Pill>
          )}
          {!egg && (
            <span className={s.hint}>
              <span>
                Různých kombinací alel: <strong className="mono">{alleleDistinct}</strong> ze 4
              </span>
            </span>
          )}
          <Button size="sm" variant="primary" icon="shuffle" onClick={newMeiosis}>
            Nová meióza
          </Button>
        </>
      );
  }

  // ── údaje o buňkách ──
  const readout = useMemo(() => {
    const r = (cells: string, chrom: string, chromatids: string, more: { bivalents?: string; cellsNote?: string } = {}) => ({
      cells,
      chrom,
      chromatids,
      ...more,
    });
    if (step === 0) return r('1', `6${NB}(2n)`, '1');
    if (step <= 4) return r('1', `6${NB}(2n)`, '2', { bivalents: step >= 2 ? '3' : undefined });
    // v oogenezi se pólové tělísko v anafázi teprve odškrcuje – hotové ho počítáme až od telofáze
    if (step === 5) return r(`1${NB}→${NB}2`, `6${NB}→${NB}2${NB}×${NB}3`, '2', { cellsNote: egg ? 'pólové tělísko právě vzniká' : undefined });
    if (step <= 7) return r(egg ? `1${NB}+${NB}pólové tělísko` : '2', `3${NB}(n)`, '2');
    if (step === 8)
      return r(egg ? `1${NB}+${NB}pólové tělísko` : `2${NB}→${NB}4`, `3${NB}(n)`, `2${NB}→${NB}1`, { cellsNote: egg ? 'druhé právě vzniká' : undefined });
    return r(egg ? `1 vajíčko + 2${NB}pólová tělíska` : '4', `3${NB}(n)`, '1');
  }, [step, egg]);

  const readoutEl = (
    <div className={`${s.readout} ${narrow ? s.readoutNarrow : g.id === 'mid' ? s.readoutTwoLines : ''}`} aria-live="off">
      <span className={s.readoutItem}>
        <span className={s.readoutLabel}>Buňky</span>{' '}
        <span className={s.readoutValue}>
          {readout.cells}
          {readout.cellsNote && (
            <>
              {' '}
              <span className={s.readoutNote}>({readout.cellsNote})</span>
            </>
          )}
        </span>
      </span>
      <span className={s.readoutItem}>
        <span className={s.readoutLabel}>Chromozomy v buňce</span> <span className={s.readoutValue}>{readout.chrom}</span>
      </span>
      {readout.bivalents && (
        <span className={s.readoutItem}>
          <span className={s.readoutLabel}>Bivalenty</span> <span className={s.readoutValue}>{readout.bivalents}</span>
        </span>
      )}
      {step >= 3 && step <= 4 && (
        <span className={s.readoutItem}>
          <span className={s.readoutLabel}>Chiasmata</span> <span className={s.readoutValue}>{chiasmaCount}</span>
        </span>
      )}
      <span className={s.readoutItem}>
        <span className={s.readoutLabel}>Chromatidy v chromozomu</span> <span className={s.readoutValue}>{readout.chromatids}</span>
      </span>
      {missingPairs > 0 && step >= 3 && step <= 4 && (
        <span className={`${s.readoutItem} ${s.readoutWarn}`}>
          <Icon name="warning" size={14} />
          {missingPairs}
          {NB}
          {plural(missingPairs, 'pár', 'páry', 'párů')} bez chiasmatu
        </span>
      )}
    </div>
  );

  const legend = (
    <ul className="bl-legend" aria-label="Legenda">
      <li>
        <span className={s.legendChromatid} style={{ background: 'var(--origin-mom)' }} />
        <span>DNA od mámy</span>
      </li>
      <li>
        <span className={s.legendChromatid} style={{ background: 'var(--origin-dad)' }} />
        <span>DNA od táty</span>
      </li>
      <li>
        <span className={s.legendTag}>A</span>
        <span>alela (A, a…)</span>
      </li>
      <li>
        <span className={s.legendX}>×</span>
        <span>chiasma (místo crossing-overu)</span>
      </li>
      <li>
        <span className={s.chipGroup} data-recombinant="true">
          <span className={s.chip} data-origin="mom">
            B
          </span>
        </span>
        <span>rekombinantní chromozom (mozaika DNA od mámy i od táty)</span>
      </li>
    </ul>
  );

  return (
    <Figure
      title="Meiotická laboratoř"
      actions={
        <>
          <Segmented
            label="Typ meiózy"
            hideLabel
            value={mode}
            onChange={setMode}
            options={[
              { value: 'sperm', label: 'Spermatogeneze', title: 'Meióza ve varleti: 4 spermie' },
              { value: 'egg', label: 'Oogeneze', title: 'Meióza ve vaječníku: 1 vajíčko' },
            ]}
          />
          <Button size="sm" icon="shuffle" onClick={newMeiosis} title="Nová náhodná chiasmata i orientace">
            Nová meióza
          </Button>
        </>
      }
      controls={narrow ? undefined : <div className={s.controls}>{controls}</div>}
      legend={narrow ? <div className={s.narrowLegend}>{legend}</div> : legend}
      caption="Velké a malé písmeno jsou dvě alely téhož genu: velké přišlo od mámy, malé od táty. S dominancí tu nepracujeme."
    >
      <div ref={wrapRef} className={s.sceneWrap}>
        <svg
          ref={svgRef}
          className={`${s.scene} ${narrow ? s.sceneTall : ''}`}
          viewBox={`0 0 ${g.W} ${g.H}`}
          role="group"
          aria-label={`Meióza, krok ${step + 1} z 10: ${steps[step]?.title ?? ''}`}
          onPointerLeave={() => setHover(null)}
        >
          <SceneLayers
            store={store}
            scene={scene}
            look={look}
            knob={{ span: g.sis, width: g.w }}
            tagR={g.tagR}
            tagFont={g.tagFont}
            instant={reduced}
            activeMarker={activeMarker}
          />
          {scene.gameteLabels.map((gl) => (
            <GameteLabelSvg key={`${gl.id}-${mode}-${g.id}`} label={gl} info={gametes[gl.gamete]} g={g} />
          ))}
          {scene.hits.map((h) => (
            <g
              key={h.id}
              className={s.hit}
              role="button"
              tabIndex={0}
              aria-label={hitLabel(h)}
              onClick={(e) => onHitClick(h, e.clientX, e.clientY)}
              onPointerMove={(e) => onHitMove(h, e.clientX, e.clientY)}
              onPointerLeave={() => setHover(null)}
              onKeyDown={(e) => onHitKey(h, e)}
            >
              <rect x={h.x} y={h.y} width={h.w} height={h.h} rx={12} fill="transparent" />
              <rect className={s.hitRing} x={h.x} y={h.y} width={h.w} height={h.h} rx={12} />
            </g>
          ))}
          {guide}
        </svg>
      </div>
      {narrow ? (
        // přehrávač hned pod scénou: jeho tlačítka se mezi kroky neposouvají, ať jde rychle klepat dál;
        // pod ním údaje a ovládání kroku, vyprávění až na konci
        <StepPlayer
          stepper={stepper}
          steps={steps}
          narrationPosition="bottom"
          between={
            <div className={s.narrowBetween}>
              {readoutEl}
              <div className={`${s.controls} ${s.narrowControls}`}>{controls}</div>
            </div>
          }
        />
      ) : (
        <>
          {readoutEl}
          <StableStepPlayer stepper={stepper} steps={steps} />
        </>
      )}
      {/* odezva na přidání a zrušení chiasmatu pro čtečky obrazovky */}
      <span className="visually-hidden" aria-live="polite">
        {step === 3 ? `${chiasmaCount} ${plural(chiasmaCount, 'chiasma', 'chiasmata', 'chiasmat')}` : ''}
      </span>
    </Figure>
  );
}

/** Štítek gamety ve výsledku: název a alely po chromozomech (orámované = rekombinantní chromozom). */
function GameteLabelSvg({ label, info, g }: { label: GameteLabelOut; info: GameteInfo; g: LabGeom }) {
  const chipW = 15;
  const chipH = 17;
  const gapIn = 2;
  const gapOut = 7;
  const groupW = (n: number) => n * chipW + (n - 1) * gapIn;
  const total = info.alleles.reduce((a, al) => a + groupW(al.length), 0) + gapOut * (info.alleles.length - 1);
  const x0 = label.anchor === 'middle' ? label.x - total / 2 : label.x;
  const chipY = label.y + 8;
  let cursor = x0;
  return (
    <g className={s.fadeIn}>
      <text x={label.anchor === 'middle' ? label.x : x0} y={label.y} textAnchor={label.anchor} fontSize={g.font} fontWeight={700} style={{ fill: 'var(--ink)' }}>
        {label.title}
      </text>
      {info.alleles.map((al, i) => {
        const gx = cursor;
        cursor += groupW(al.length) + gapOut;
        return (
          <g key={i}>
            {info.recombinant[i] && (
              <rect x={gx - 2.5} y={chipY - 2.5} width={groupW(al.length) + 5} height={chipH + 5} rx={5} fill="none" strokeWidth={1.6} style={{ stroke: 'var(--accent)' }} />
            )}
            {al.map((a, k) => {
              const origin = info.origins[i][k];
              return (
                <g key={k}>
                  <rect x={gx + k * (chipW + gapIn)} y={chipY} width={chipW} height={chipH} rx={4} style={{ fill: `var(--origin-${origin})` }} />
                  <text
                    x={gx + k * (chipW + gapIn) + chipW / 2}
                    y={chipY + chipH / 2 + 4}
                    textAnchor="middle"
                    fontSize={11}
                    fontWeight={700}
                    style={{ fill: `var(--origin-${origin}-ink)`, fontFamily: 'var(--font-mono)' }}
                  >
                    {a}
                  </text>
                </g>
              );
            })}
          </g>
        );
      })}
    </g>
  );
}
