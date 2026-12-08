import { motion } from 'framer-motion';
import { useId, useMemo, useRef, useState } from 'react';
import { Button, Figure, Legend, Pill, Segmented, Slider, type SegmentedOption } from '@/components';
import { useElementSize, useKeepInPlace, useRafLoop, useReducedMotionPref } from '@/lib/hooks';
import { formatInt } from '@/lib/format';
import {
  AGE_BREAKS,
  DIET_START_DAY,
  HORIZON_DAYS,
  PHE,
  PHE_AXIS_MAX,
  ageLabel,
  ageToU,
  devLevel,
  dietStartDay,
  pheLevel,
  pheZone,
  pkuTimeline,
  timelineAt,
  uToAge,
  type DevLevel,
  type PahGenotype,
  type PkuDiet,
} from './envModel';
import s from './env.module.css';

const GENOTYPES: readonly SegmentedOption<PahGenotype>[] = [
  { value: 'healthy', label: 'dvě', title: 'Obě kopie genu PAH fungují' },
  { value: 'carrier', label: 'jedna – přenašeč', title: 'Jedna kopie funguje, druhá ne' },
  { value: 'pku', label: 'žádná – PKU', title: 'Ani jedna kopie nefunguje: fenylketonurie' },
];

const DIETS: readonly SegmentedOption<PkuDiet>[] = [
  { value: 'none', label: 'běžná', title: 'Běžné mléko a jídlo – PKU se nenašla' },
  { value: 'early', label: 'dieta včas', title: 'Dieta s málem fenylalaninu hned po screeningu (9. den života)' },
  { value: 'late', label: 'dieta až od 2 let', title: 'PKU se našla až ve 2 letech' },
];

const ALL_DIETS: readonly PkuDiet[] = ['none', 'early', 'late'];

const FATE_LABEL: Record<PkuDiet, string> = { none: 'běžná strava', early: 'dieta včas', late: 'dieta až od 2 let' };

/** dny, ve kterých se křivka vzorkuje: rovnoměrně po ose + hustě kolem začátků diety (stejné pro všechny varianty, aby šla křivka plynule přelít) */
const SAMPLE_DAYS: readonly number[] = (() => {
  const set = new Set<number>();
  const n = 220;
  for (let i = 0; i <= n; i++) set.add(Number(uToAge(i / n).toFixed(3)));
  for (const start of Object.values(DIET_START_DAY)) for (const dd of [0, 0.5, 1, 1.5, 2, 3, 4, 6]) set.add(start + dd);
  return [...set].filter((d) => d <= HORIZON_DAYS).sort((a, b) => a - b);
})();

const PLAY_SECONDS = 10;
/** Prvních 16 dní (screening, začátek diety, pád hladiny) přehrávání zpomalí, jinak by proběhly za necelou sekundu. */
const SLOW_U = ageToU(16);
const SLOW_RATE = 0.3;

/** popisky osy času: na úzkém grafu jen ty hlavní */
const TICKS_WIDE: readonly { day: number; label: string }[] = [
  { day: 0, label: 'narození' },
  { day: 14, label: '2 týdny' },
  { day: 28, label: '1 měsíc' },
  { day: 182.6, label: '6 měsíců' },
  { day: 365, label: '1 rok' },
  { day: 730, label: '2 roky' },
  { day: 1461, label: '4 roky' },
  { day: HORIZON_DAYS, label: '6 let' },
];
const TICKS_NARROW: readonly { day: number; label: string }[] = [
  { day: 0, label: 'narození' },
  { day: 28, label: '1 měsíc' },
  { day: 365, label: '1 rok' },
  { day: HORIZON_DAYS, label: '6 let' },
];
const MINOR_TICKS = [7, 14, 21, 182.6, 730, 1461];
const Y_TICKS = [0, PHE.targetHigh, PHE.harmful, PHE.classic, 1800];

type Tone = 'good' | 'warn' | 'bad';

function zoneInfo(phe: number, genotype: PahGenotype, onDiet: boolean): { text: string; tone: Tone } {
  const z = pheZone(phe);
  if (z === 'normal') return { text: 'běžná hladina', tone: 'good' };
  if (z === 'target') return onDiet ? { text: 'v cílovém pásmu léčby', tone: 'good' } : { text: 'zvýšená', tone: 'warn' };
  if (z === 'above') return { text: genotype === 'pku' && onDiet ? 'nad cílovým pásmem' : 'zvýšená', tone: 'warn' };
  return { text: phe > PHE.classic ? 'velmi vysoká' : 'vysoká', tone: 'bad' };
}

const DEV_TONE: Record<DevLevel, Tone> = { normal: 'good', slipping: 'warn', delayed: 'bad', severe: 'bad' };

function devText(level: DevLevel, day: number, start: number | null, phe: number): string {
  if (start !== null && start > 300 && day > start) {
    return day < start + 365 ? 'poškozování se zastavilo, trochu se zlepšuje' : 'trvalé následky – zůstává pozadu';
  }
  if (level === 'normal') return phe > PHE.harmful ? 'navenek zatím bez následků' : 'vyvíjí se jako vrstevníci';
  if (level === 'slipping') return 'mozek se poškozuje, navenek zatím skoro nic';
  if (level === 'delayed') return 'vývoj se výrazně opožďuje';
  return day >= 3 * 365 ? 'těžké mentální postižení' : 'vývoj je silně opožděný';
}

/** Vyprávění k aktuálnímu okamžiku – mění se jen po fázích, proto může být v aria-live. */
function story(genotype: PahGenotype, diet: PkuDiet, day: number): string {
  if (genotype === 'healthy') {
    return 'Enzym PAH v játrech mění přebytečný fenylalanin z jídla na jinou aminokyselinu, tyrozin. Hladina zůstává nízká, ať dítě jí cokoli běžného. Screening ve 48–72 hodinách vyjde v pořádku.';
  }
  if (genotype === 'carrier') {
    return 'Jedna funkční kopie genu stačí: enzymu vznikne dost a hladina je jen o málo vyšší než u dítěte bez mutace. Přenašeč je zdravý a o své alele často neví – může ji ale předat dětem.';
  }
  if (day < 2) return 'Po narození je hladina skoro běžná – v děloze fenylalanin odbourávala matka. S prvním mlékem začne stoupat.';
  if (diet === 'early') {
    if (day < DIET_START_DAY.early) {
      return 'Mezi 48. a 72. hodinou se z patičky odebere pár kapek krve. Laboratoř najde vysoký fenylalanin a dítě hned posílá do specializovaného centra.';
    }
    if (day < DIET_START_DAY.early + 5) {
      return 'Začíná dieta: místo běžného mléka dostane dítě speciální mléko bez fenylalaninu. Hladina za dva tři dny spadne do cílového pásma.';
    }
    return 'Dítě dostává jen tolik fenylalaninu, kolik potřebuje k růstu: odměřené mateřské mléko, později jídlo s málem bílkovin. Zbytek bílkovin mu dodá speciální mléko a později směs bez fenylalaninu. Hladinu hlídají pravidelné kapky krve.';
  }
  if (diet === 'late' && day >= DIET_START_DAY.late) {
    return 'Ve 2 letech se na PKU konečně přijde a začne dieta. Další poškozování se zastaví a něco se ještě může zlepšit. Vrstevníky léčené od narození ale dítě většinou nedožene.';
  }
  if (day < 60) return 'Na PKU nikdo nepřišel, dítě pije běžné mléko. Fenylalanin se hromadí v krvi i v mozku. Dítě vypadá zdravě, mozek se ale už poškozuje.';
  if (day < 365) return 'Po několika měsících je znát, že se vývoj opožďuje. Mozek, který v prvních letech nejrychleji roste, vysoká hladina poškozuje nejvíc.';
  return 'Bez léčby vede klasická PKU téměř vždy k těžkému mentálnímu postižení, často s epileptickými záchvaty a poruchami chování. Tak dopadala většina dětí s PKU, než se začal dělat screening.';
}

function scenarioLabel(genotype: PahGenotype, diet: PkuDiet): string {
  const g = genotype === 'healthy' ? 'dvě funkční kopie genu PAH' : genotype === 'carrier' ? 'přenašeč, jedna funkční kopie' : 'fenylketonurie, žádná funkční kopie';
  if (genotype !== 'pku') return g;
  const d = diet === 'none' ? 'běžné jídlo' : diet === 'early' ? 'dieta hned po screeningu' : 'dieta až od 2 let';
  return `${g}, ${d}`;
}

export function EnvPku() {
  const keep = useKeepInPlace();
  const reduced = useReducedMotionPref();
  const clipId = `pku-clip-${useId().replace(/:/g, '')}`;
  const [genotype, setGenotype] = useState<PahGenotype>('pku');
  const [dietChoice, setDietChoice] = useState<PkuDiet>('early');
  const diet: PkuDiet = genotype === 'pku' ? dietChoice : 'none';
  const [u, setU] = useState(1);
  const uRef = useRef(u);
  uRef.current = u;
  const [playing, setPlaying] = useState(false);
  const [ref, size] = useElementSize<HTMLDivElement>();

  useRafLoop((dt) => {
    const rate = uRef.current < SLOW_U ? SLOW_RATE : 1;
    const next = Math.min(1, uRef.current + (dt * rate) / PLAY_SECONDS);
    uRef.current = next;
    setU(next);
    if (next >= 1) setPlaying(false);
  }, playing && !reduced);

  const day = uToAge(u);
  const timeline = useMemo(() => pkuTimeline(genotype, diet), [genotype, diet]);
  /** výsledek v 6 letech pro dítě s PKU podle stravy (stejné geny, tři osudy) */
  const fates = useMemo(
    () =>
      ALL_DIETS.map((d) => {
        const end = timelineAt(pkuTimeline('pku', d), HORIZON_DAYS);
        const st = dietStartDay('pku', d);
        const lvl = devLevel(end.dev);
        const tn: Tone = st !== null && st > 300 ? 'bad' : DEV_TONE[lvl];
        return { diet: d, text: devText(lvl, HORIZON_DAYS, st, end.phe), tone: tn };
      }),
    [],
  );
  const now = timelineAt(timeline, day);
  const start = dietStartDay(genotype, diet);
  const onDiet = start !== null && day > start;
  const screened = genotype !== 'pku' || diet === 'early';
  const zone = zoneInfo(now.phe, genotype, onDiet);
  const level = devLevel(now.dev);
  const tone = start !== null && start > 300 && day > start ? 'bad' : DEV_TONE[level];

  // ── geometrie grafu ──
  const W = Math.max(280, Math.round(size.width || 640));
  const narrow = W < 460;
  // nahoře dva řádky popisků (screening, začátek diety) – mimo plochu grafu, kudy jezdí kurzor
  const H = narrow ? 244 : 282;
  const m = { l: 42, r: 12, t: 36, b: 30 };
  const pw = W - m.l - m.r;
  const ph = H - m.t - m.b;
  const xOf = (d: number) => m.l + ageToU(d) * pw;
  const yOf = (p: number) => m.t + (1 - Math.min(PHE_AXIS_MAX, Math.max(0, p)) / PHE_AXIS_MAX) * ph;
  const pathFor = (g: PahGenotype, dt: PkuDiet) =>
    SAMPLE_DAYS.map((d, i) => `${i === 0 ? 'M' : 'L'}${xOf(d).toFixed(1)} ${yOf(pheLevel(g, dt, d)).toFixed(1)}`).join(' ');
  const mainPath = pathFor(genotype, diet);
  const ghosts = genotype === 'pku' ? ALL_DIETS.filter((d) => d !== diet) : [];
  const cx = xOf(day);
  const cy = yOf(now.phe);
  const tr = reduced ? { duration: 0 } : { duration: 0.6, ease: [0.3, 0.1, 0.3, 1] as const };
  const ticks = narrow ? TICKS_NARROW : TICKS_WIDE;
  const dotCls = zone.tone === 'good' ? s.dotGood : zone.tone === 'warn' ? s.dotWarn : s.dotBad;
  const fillCls = tone === 'good' ? s.fillGood : tone === 'warn' ? s.fillWarn : s.fillBad;

  const togglePlay = () => {
    if (playing) {
      setPlaying(false);
      return;
    }
    if (u >= 1) setU(0);
    setPlaying(true);
  };

  return (
    <Figure
      title={
        // jeden obal: štítek se zalomí za text nadpisu, ne vedle něj do úzkého sloupce (na mobilu)
        <span>
          Fenylketonurie: stejný gen, jiný osud <span className={s.modelBadge}>kvalitativní model</span>
        </span>
      }
      actions={
        !reduced && (
          <Button reserve={['Pauza', 'Přehrát prvních 6 let']} size="sm" variant="primary" icon={playing ? 'pause' : 'play'} onClick={togglePlay}>
            {playing ? 'Pauza' : 'Přehrát prvních 6 let'}
          </Button>
        )
      }
      legend={
        <div className={s.legendRow}>
          <Legend
            items={[
              { label: `běžně u zdravých dětí (asi ${PHE.normalLow}–${PHE.normalHigh} µmol/l)`, color: 'color-mix(in srgb, var(--good) 45%, transparent)' },
              { label: `cíl léčby PKU (${PHE.targetLow}–${PHE.targetHigh} µmol/l)`, color: 'var(--accent-soft)' },
              { label: `klasická PKU bez léčby (nad ${formatInt(PHE.classic)} µmol/l)`, color: 'var(--bad-soft)' },
              { label: 'hladina fenylalaninu v krvi', color: 'var(--ink)', shape: 'line' },
              ...(genotype === 'pku' ? [{ label: 'jiná strava (pro srovnání)', color: 'var(--ink-3)', shape: 'dashed' as const }] : []),
            ]}
          />
        </div>
      }
      caption={
        <>
          Kvalitativní model, ne měření konkrétního dítěte. Hranice pásem podle evropských doporučení pro PKU (2017), přehledu GeneReviews
          a laboratorních referenčních hodnot; tvar křivek a ukazatel vývoje ilustrují, co popisují studie: čím déle a čím víc je
          fenylalanin v prvních letech vysoko, tím větší poškození mozku. Ukazujeme klasickou PKU – mírnější formy mají nižší hladiny.
        </>
      }
    >
      <div className={s.pku}>
        <div className={s.pkuPickers}>
          <Segmented label="Kolik funkčních kopií genu PAH dítě má" options={GENOTYPES} value={genotype} onChange={setGenotype} />
          {/* vysvětlení vypnuté volby je přímo v popisku – žádný řádek navíc, graf při přepínání neposkočí */}
          <fieldset className={s.fieldset} disabled={genotype !== 'pku'}>
            <Segmented
              label={genotype === 'pku' ? 'Strava' : 'Strava – dítě bez PKU dietu nepotřebuje'}
              options={DIETS}
              value={diet}
              onChange={setDietChoice}
            />
          </fieldset>
        </div>

        <div className={s.pkuMain}>
          <div ref={ref} className={s.pkuChart}>
            <svg
              className={`${s.pkuSvg} ${s.svgText}`}
              viewBox={`0 0 ${W} ${H}`}
              role="img"
              aria-label={`Hladina fenylalaninu v krvi od narození do 6 let (${scenarioLabel(genotype, diet)}). Ve věku ${ageLabel(day)}: ${formatInt(now.phe)} µmol/l, ${zone.text}.`}
            >
              <defs>
                <clipPath id={clipId}>
                  <rect x={0} y={0} width={Math.max(0, cx)} height={H} />
                </clipPath>
              </defs>

              {/* pásma */}
              <rect x={m.l} y={yOf(PHE_AXIS_MAX)} width={pw} height={yOf(PHE.classic) - yOf(PHE_AXIS_MAX)} className={s.bandClassic} />
              <rect x={m.l} y={yOf(PHE.targetHigh)} width={pw} height={yOf(PHE.targetLow) - yOf(PHE.targetHigh)} className={s.bandTarget} />
              <rect x={m.l} y={yOf(PHE.normalHigh)} width={pw} height={yOf(PHE.normalLow) - yOf(PHE.normalHigh)} className={s.bandNormal} />

              <text x={xOf(30) + 5} y={yOf(PHE.classic) - 6} fontSize={10.5} className={s.bandText}>
                klasická PKU bez léčby
              </text>

              {/* osa y */}
              {Y_TICKS.map((v) => (
                <g key={v}>
                  <line x1={m.l} x2={W - m.r} y1={yOf(v)} y2={yOf(v)} className={v === 0 ? s.axis : s.grid} />
                  <text x={m.l - 6} y={yOf(v) + 4} fontSize={10.5} textAnchor="end" className={`${s.tick} tabular`}>
                    {formatInt(v)}
                  </text>
                </g>
              ))}
              <text x={m.l - 38} y={m.t - 8} fontSize={10.5} className={s.tick}>
                µmol/l
              </text>

              {/* zlomy měřítka času */}
              {AGE_BREAKS.map((d) => (
                <line key={d} x1={xOf(d)} x2={xOf(d)} y1={m.t} y2={H - m.b} className={s.breakLine} />
              ))}

              {/* osa x */}
              {MINOR_TICKS.map((d) => (
                <line key={d} x1={xOf(d)} x2={xOf(d)} y1={H - m.b} y2={H - m.b + 4} className={s.axis} />
              ))}
              {ticks.map((t, i) => (
                <g key={t.day}>
                  <line x1={xOf(t.day)} x2={xOf(t.day)} y1={H - m.b} y2={H - m.b + 5} className={s.axis} />
                  <text
                    x={xOf(t.day)}
                    y={H - m.b + 18}
                    fontSize={10.5}
                    textAnchor={i === 0 ? 'start' : i === ticks.length - 1 ? 'end' : 'middle'}
                    className={s.tick}
                  >
                    {t.label}
                  </text>
                </g>
              ))}

              {/* screening ve 48–72 h; u PKU bez včasné diety se na nemoc screeningem nepřišlo */}
              {screened ? (
                <>
                  <rect x={xOf(2)} y={m.t} width={Math.max(2, xOf(3) - xOf(2))} height={ph} className={s.screenBand} />
                  <text x={xOf(2) + 5} y={m.t - 21} fontSize={10.5} className={s.markerText}>
                    screening (48–72 h)
                  </text>
                </>
              ) : (
                <text x={xOf(2) + 5} y={m.t - 21} fontSize={10.5} className={s.tick}>
                  bez screeningu
                </text>
              )}

              {/* začátek diety: popisek nad grafem jako vlaječka na čáře, ať nezakrývá kurzor ani křivku */}
              {start !== null && (
                <g>
                  <line x1={xOf(start)} x2={xOf(start)} y1={m.t - 15} y2={H - m.b} className={s.markerLine} />
                  <text x={xOf(start) + 4} y={m.t - 5} fontSize={10.5} className={s.markerText}>
                    dieta
                  </text>
                </g>
              )}

              {/* křivky: srovnávací (čárkovaně) a vybraná */}
              <g clipPath={`url(#${clipId})`}>
                {ghosts.map((g) => (
                  <path key={g} d={pathFor('pku', g)} className={s.ghostLine} />
                ))}
                <motion.path initial={false} animate={{ d: mainPath }} transition={tr} className={s.pheLine} />
              </g>

              {/* kurzor */}
              <line x1={cx} x2={cx} y1={m.t} y2={H - m.b} className={s.cursorLine} />
              <g className={dotCls}>
                <circle cx={cx} cy={cy} r={6} className={s.cursorDot} />
              </g>
            </svg>
            {/* posuvník pod grafem – jezdec sedí pod kurzorem (8 px = polovina jezdce) */}
            <div className={s.ageSlider} style={{ paddingLeft: m.l - 8, paddingRight: Math.max(0, m.r - 8) }}>
              <Slider
                id="pku-age"
                label="Věk dítěte"
                min={0}
                max={1000}
                value={Math.round(u * 1000)}
                onChange={(v) => {
                  setPlaying(false);
                  setU(v / 1000);
                }}
                format={(v) => ageLabel(uToAge(v / 1000))}
                hint="Osa času není rovnoměrná: první měsíc je roztažený, protože v něm se rozhoduje."
              />
            </div>
          </div>

          <div className={s.pkuSide}>
            <span className={s.sideAge}>
              Věk dítěte: <strong>{ageLabel(day)}</strong>
            </span>
            <div className={s.pheReadout}>
              <span className={s.pheValue}>
                {formatInt(now.phe)}
                <span className={s.pheUnit}>µmol/l</span>
              </span>
              <span className={s.pheLabel}>fenylalanin v krvi</span>
              <Pill tone={zone.tone}>{zone.text}</Pill>
            </div>
            <div className={s.devBlock}>
              <span className={s.devLabel}>Vývoj mozku proti zdravým vrstevníkům</span>
              <div
                className={s.devTrack}
                role="meter"
                aria-label="Vývoj mozku proti zdravým vrstevníkům"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Math.round(now.dev * 100)}
                aria-valuetext={devText(level, day, start, now.phe)}
              >
                <div className={`${s.devFill} ${fillCls}`} style={{ width: `${(now.dev * 100).toFixed(1)}%` }} />
                <span className={s.devPeer} aria-hidden="true" />
              </div>
              <span className={s.devText}>{devText(level, day, start, now.phe)}</span>
            </div>
            <p className={s.story} aria-live="polite">
              {story(genotype, diet, day)}
            </p>
          </div>
        </div>

        <div className={s.fates}>
          {genotype === 'pku' ? (
            <>
              <span className={s.fatesTitle}>Stejné geny, tři osudy – jak je na tom dítě s PKU v 6 letech:</span>
              <div className={s.fateRow} role="group" aria-label="Výsledek v 6 letech podle stravy">
                {fates.map((f) => (
                  <button key={f.diet} type="button" className={s.fate} aria-pressed={f.diet === diet} onClick={(e) => {
                    keep(e.currentTarget);
                    setDietChoice(f.diet);
                  }}>
                    <span className={s.fateDiet}>{FATE_LABEL[f.diet]}</span>
                    <span className={s.fateOutcome}>
                      <span className={`${s.fateDot} ${f.tone === 'good' ? s.fillGood : f.tone === 'warn' ? s.fillWarn : s.fillBad}`} aria-hidden="true" />
                      {f.text}
                    </span>
                  </button>
                ))}
              </div>
            </>
          ) : (
            <p className={s.fateNote}>
              {`${genotype === 'healthy' ? 'Se dvěma funkčními kopiemi' : 'S jednou funkční kopií'} genu se dítě vyvíjí jako vrstevníci, ať jí cokoli běžného. Na stravě tu nezáleží – rozhoduje jen u dítěte s PKU. Přepni na „žádná – PKU“.`}
            </p>
          )}
        </div>
      </div>
    </Figure>
  );
}
