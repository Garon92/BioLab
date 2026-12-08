import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Button, ChapterLink, Figure, Legend, Slider } from '@/components';
import { FACTS } from '@/content/facts';
import { useElementSize, useReducedMotionPref } from '@/lib/hooks';
import { formatInt, formatPercent, plural } from '@/lib/format';
import {
  AGE_STOP_COUNT,
  FETAL_AGE,
  MENOPAUSE,
  PUBERTY_F,
  PUBERTY_M,
  ageAtStop,
  ageLabel,
  divisionsAt,
  femalePhase,
  oocyteCount,
  oocyteText,
  nb,
  ovulationsSoFar,
} from './model';
import s from './gamety.module.css';

const pct = (x: number) => formatPercent(x).replace(' ', '\u00a0');

const LOG_MIN = 2; // 100
const LOG_MAX = 7; // 10 milionů
const DIV_MAX = 1100;

interface Geo {
  W: number;
  H: number;
  left: number;
  right: number;
  aTop: number;
  aBottom: number;
  bTop: number;
  bBottom: number;
  x: (age: number) => number;
  yA: (count: number) => number;
  yB: (div: number) => number;
  narrow: boolean;
}

function geometry(W: number): Geo {
  const narrow = W < 560;
  const left = narrow ? 50 : 66;
  const right = W - (narrow ? 10 : 18);
  const plot = right - left;
  const fetalW = plot * (narrow ? 0.09 : 0.07);
  const aTop = 26;
  const aBottom = narrow ? 168 : 190;
  const bTop = aBottom + (narrow ? 62 : 52);
  const bBottom = bTop + (narrow ? 118 : 132);
  const H = bBottom + 40;
  const x = (age: number) => (age < 0 ? left + fetalW * (1 - age / FETAL_AGE) : left + fetalW + ((plot - fetalW) * age) / 60);
  const yA = (count: number) => {
    const l = Math.log10(Math.max(10 ** LOG_MIN, count));
    return aBottom - ((l - LOG_MIN) / (LOG_MAX - LOG_MIN)) * (aBottom - aTop);
  };
  const yB = (div: number) => bBottom - (Math.min(div, DIV_MAX) / DIV_MAX) * (bBottom - bTop);
  return { W, H, left, right, aTop, aBottom, bTop, bBottom, x, yA, yB, narrow };
}

const LOG_TICKS: readonly { v: number; label: string }[] = [
  { v: 1e7, label: '10 mil.' },
  { v: 1e6, label: '1 mil.' },
  { v: 1e5, label: '100 tis.' },
  { v: 1e4, label: '10 tis.' },
  { v: 1e3, label: '1 tis.' },
  { v: 1e2, label: '100' },
];

function femaleStory(age: number): { title: string; text: ReactNode } {
  const ph = femalePhase(age);
  if (ph === 'fetal')
    return {
      title: 'Nejvíc za celý život',
      text: (
        <>
          Ve vaječnících plodu je {nb(FACTS.oocytesFetalPeak.text)} zárodečných buněk. Část z nich už začala první dělení meiózy a zastavila
          se v jeho první fázi, profázi&nbsp;I. Do narození se tak zastaví všechny, které přežijí – a nové už nevzniknou.
        </>
      ),
    };
  if (age === 0)
    return {
      title: 'Zásoba na celý život',
      text: (
        <>
          Při narození zbývá {nb(FACTS.oocytesAtBirth.text)} oocytů. Všechny čekají zastavené v profázi&nbsp;I – chromozomy mají už spárované
          a crossing-overy hotové.
        </>
      ),
    };
  if (ph === 'child')
    return {
      title: 'Zásoba se tenčí, i když nic nedozrává',
      text: <>Většina oocytů postupně zanikne, aniž by kdy dozrála. Vajíčka se zatím neuvolňují.</>,
    };
  if (ph === 'fertile')
    return {
      title: age <= PUBERTY_F + 1 ? 'Začínají ovulace' : 'Každý měsíc jedno vajíčko',
      text: (
        <>
          Každý cyklus začne růst skupina folikulů, ovuluje ale obvykle jen jeden. Jeho oocyt těsně před ovulací dokončí první dělení
          meiózy. Oocyt, který by ovuloval teď, čekal v profázi&nbsp;I asi{' '}
          <strong>{`${formatInt(age)} ${plural(age, 'rok', 'roky', 'let')}`}</strong>.
        </>
      ),
    };
  return {
    title: 'Menopauza',
    text: (
      <>
        Kolem padesáti let je zásoba skoro vyčerpaná a ovulace ustanou. Za celý život jich proběhlo jen {nb(FACTS.ovulationsLifetime.text)} –
        z 1–{'\u2060'}2{'\u00a0'}milionů oocytů, se kterými se žena narodila.
      </>
    ),
  };
}

function maleStory(age: number): { title: string; text: ReactNode } {
  if (age <= 0)
    return {
      title: 'Spermie se zatím netvoří',
      text: (
        <>
          {age < 0
            ? 'Varlata plodu už obsahují zárodečné buňky, ze kterých po narození vzniknou kmenové spermatogonie.'
            : 'Varlata novorozence obsahují zárodečné buňky, ze kterých během prvních měsíců vzniknou kmenové spermatogonie.'}{' '}
          Do puberty se dělí jen málo: od zygoty po pubertu proběhne v jejich linii zhruba 30&nbsp;dělení.
        </>
      ),
    };
  if (age < PUBERTY_M)
    return {
      title: 'Spermie se zatím netvoří',
      text: (
        <>
          Varlata už obsahují zárodečné kmenové buňky (spermatogonie), ty se ale do puberty dělí jen málo. Od zygoty po pubertu proběhne v jejich
          linii zhruba 30&nbsp;dělení.
        </>
      ),
    };
  return {
    title: age <= PUBERTY_M + 1 ? 'Začíná tvorba spermií' : 'Tvorba spermií běží nepřetržitě',
    text: (
      <>
        Při každém dělení spermatogonie zůstane jedna dceřiná buňka kmenová a druhá se vydá na cestu ke spermiím. Takových cest běží
        najednou obrovské množství – každý den dozrají desítky až stovky milionů spermií. S věkem tvorba slábne, ale nezastaví se.
      </>
    ),
  };
}

export function LifeTimeline() {
  const reduced = useReducedMotionPref();
  const [ref, size] = useElementSize<HTMLDivElement>();
  const [stop, setStop] = useState(31); // 30 let
  const [playing, setPlaying] = useState(false);
  /** přehrávání bylo pozastavené uprostřed – tlačítko pak pokračuje, jinak hraje celý život od plodu */
  const [paused, setPaused] = useState(false);
  const age = ageAtStop(stop);
  const g = geometry(Math.max(300, size.width || 760));

  useEffect(() => {
    if (!playing) return;
    if (stop >= AGE_STOP_COUNT - 1) {
      setPlaying(false);
      return;
    }
    const id = window.setTimeout(() => setStop((v) => Math.min(AGE_STOP_COUNT - 1, v + 1)), stop < 2 ? 900 : 230);
    return () => window.clearTimeout(id);
  }, [playing, stop]);

  const togglePlay = () => {
    if (playing) {
      setPlaying(false);
      setPaused(true);
      return;
    }
    if (!paused || stop >= AGE_STOP_COUNT - 1) setStop(0);
    setPaused(false);
    setPlaying(true);
  };

  const curve = useMemo(() => {
    const pts: string[] = [];
    for (let a = FETAL_AGE; a <= 60.001; a += a < 0 ? 0.1 : 0.5) pts.push(`${g.x(a).toFixed(1)},${g.yA(oocyteCount(a)).toFixed(1)}`);
    return pts;
  }, [g.W]); // eslint-disable-line react-hooks/exhaustive-deps

  const div = divisionsAt(age);
  const ratio = Math.round(div.male / div.female);
  /** model je hrubý – počty dělení u muže ukazujeme zaokrouhlené na desítky (jako ve FACTS: asi 380 ve 30 letech) */
  const maleShown = Math.round(div.male / 10) * 10;
  const fem = femaleStory(age);
  const mal = maleStory(age);
  const cx = g.x(age);
  const ovul = ovulationsSoFar(age);
  const xTicks = [0, 10, 20, 30, 40, 50, 60];

  return (
    <Figure
      title="Celý život vaječníků a varlat"
      actions={
        <Button reserve={['Pauza', 'Pokračovat', 'Přehrát život']} size="sm" variant="primary" icon={playing ? 'pause' : 'play'} onClick={togglePlay}>
          {playing ? 'Pauza' : paused ? 'Pokračovat' : 'Přehrát život'}
        </Button>
      }
      legend={
        <Legend
          items={[
            { label: 'žena: vaječníky a vajíčka', color: 'var(--origin-mom)' },
            { label: 'muž: varlata a spermie', color: 'var(--origin-dad)' },
          ]}
        />
      }
      caption={
        <>
          Počty oocytů jsou přibližné průměry pro oba vaječníky; osa je logaritmická (každá vodorovná čára je desetkrát méně) a úsek před
          narozením je kvůli čitelnosti roztažený. Čárky dole v grafu jsou ovulace – jedna čárka za rok, tedy asi 12 ovulací (bez těhotenství).
          Počty dělení podle modelu J. F. Crowa: u ženy asi 23 bez ohledu na věk, u muže asi 30 do puberty a pak asi 23 ročně.
        </>
      }
    >
      <div ref={ref} className={s.lifeWrap}>
        <svg width={g.W} height={g.H} viewBox={`0 0 ${g.W} ${g.H}`} className={s.lifeSvg} role="img" aria-label={`Časová osa života, věk ${ageLabel(age)}`}>
          {/* ── panel A: zásoba oocytů ── */}
          <text x={g.left} y={g.aTop - 12} className={s.panelTitle}>
            Oocyty ve vaječnících
          </text>
          {LOG_TICKS.map((t) => (
            <g key={t.v}>
              <line x1={g.left} x2={g.right} y1={g.yA(t.v)} y2={g.yA(t.v)} className={t.v === 1e2 ? s.axisLine : s.gridLine} />
              <text x={g.left - 6} y={g.yA(t.v) + 4} textAnchor="end" className={s.tickText}>
                {t.label}
              </text>
            </g>
          ))}
          <rect x={g.x(PUBERTY_F)} y={g.aTop} width={g.x(MENOPAUSE) - g.x(PUBERTY_F)} height={g.aBottom - g.aTop} className={s.fertileZone} />
          <text x={g.x(PUBERTY_F) + 8} y={g.aTop + 14} className={s.zoneText}>
            plodné období
          </text>
          <path d={`M ${g.x(FETAL_AGE)},${g.aBottom} L ${curve.join(' L ')} L ${g.x(60)},${g.aBottom} Z`} className={s.oocyteArea} />
          <path d={`M ${curve.join(' L ')}`} className={s.oocyteLine} />
          {/* ovulace: jedna čárka ≈ jeden rok (asi 12 ovulací) */}
          {Array.from({ length: MENOPAUSE - PUBERTY_F }, (_, i) => {
            const a = PUBERTY_F + 0.5 + i;
            const done = a <= age;
            return <rect key={i} x={g.x(a) - 1.2} y={g.aBottom - 9} width={2.4} height={7} rx={1} className={done ? s.ovuDone : s.ovuTodo} />;
          })}
          {/* ── panel B: dělení ── */}
          <text x={g.left} y={g.bTop - 12} className={s.panelTitle}>
            Dělení buněk za jednou gametou
          </text>
          {[0, 250, 500, 750, 1000].map((v) => (
            <g key={v}>
              <line x1={g.left} x2={g.right} y1={g.yB(v)} y2={g.yB(v)} className={v === 0 ? s.axisLine : s.gridLine} />
              <text x={g.left - 6} y={g.yB(v) + 4} textAnchor="end" className={s.tickText}>
                {formatInt(v)}
              </text>
            </g>
          ))}
          <line x1={g.x(0)} x2={g.x(15)} y1={g.yB(30)} y2={g.yB(30)} className={s.maleLineDash} />
          <line x1={g.x(15)} x2={g.x(60)} y1={g.yB(30)} y2={g.yB(divisionsAt(60).male)} className={s.maleLine} />
          <line x1={g.x(0)} x2={g.x(MENOPAUSE)} y1={g.yB(23)} y2={g.yB(23)} className={s.femaleLine} />
          {/* tvorba spermií */}
          <line x1={g.x(PUBERTY_M)} x2={g.x(60)} y1={g.bBottom + 12} y2={g.bBottom + 12} className={reduced ? s.spermStreamStatic : s.spermStream} />
          <text x={g.x(PUBERTY_M)} y={g.bBottom + 30} className={s.zoneText}>
            {g.narrow ? 'tvorba spermií' : 'tvorba spermií – nepřetržitě od puberty'}
          </text>
          {/* kurzor */}
          <line x1={cx} x2={cx} y1={g.aTop - 4} y2={g.bBottom} className={s.cursor} />
          {/* osa x – popisky až nad kurzorem, ať je čára nepřeškrtne */}
          {xTicks.map((a) => (
            <g key={a}>
              <line x1={g.x(a)} x2={g.x(a)} y1={g.aBottom} y2={g.aBottom + 4} className={s.axisLine} />
              {!(g.narrow && a === 0) && (
                <text x={g.x(a)} y={g.aBottom + 16} textAnchor="middle" className={s.axisText}>
                  {a}
                </text>
              )}
            </g>
          ))}
          <text x={g.x(FETAL_AGE / 2) - 3} y={g.aBottom + 16} textAnchor="middle" className={s.axisText}>
            plod
          </text>
          <text x={g.right} y={g.aBottom + 30} textAnchor="end" className={s.axisText}>
            věk (roky)
          </text>
          <circle cx={cx} cy={g.yA(oocyteCount(age))} r={5} className={s.cursorDotF} />
          {age >= 0 && (
            <circle cx={cx} cy={g.yB(age < PUBERTY_M ? 30 : div.male)} r={5} className={age < PUBERTY_M ? s.cursorDotMuted : s.cursorDotM} />
          )}
          {age >= 0 && age <= MENOPAUSE && <circle cx={cx} cy={g.yB(23)} r={4.5} className={s.cursorDotF} />}
        </svg>
      </div>

      {/* posuvník hned pod grafem, ať je při posouvání vidět kurzor i na telefonu */}
      <div className={s.lifeSlider}>
        <Slider
          id="gam-age"
          label="Věk"
          min={0}
          max={AGE_STOP_COUNT - 1}
          value={stop}
          onChange={(v) => {
            setPlaying(false);
            setPaused(false);
            setStop(v);
          }}
          format={(v) => ageLabel(ageAtStop(v))}
          hint={'Začíná u plodu ve 20.\u00a0týdnu těhotenství, kdy je zárodečných buněk ve vaječnících nejvíc.'}
        />
      </div>

      <div className={s.lifeCards} aria-live={playing ? 'off' : 'polite'}>
        <section className={s.lifeCard} data-owner="egg">
          <span className={s.lifeCardKicker}>Vaječníky · {ageLabel(age)}</span>
          <h3 className={s.lifeCardTitle}>{fem.title}</h3>
          <p className={s.lifeCardNum}>
            <strong>{oocyteText(age)}</strong>&nbsp;{age < 0 ? 'zárodečných buněk' : age > MENOPAUSE + 1 ? 'oocyty' : 'oocytů'}
            {age > PUBERTY_F ? ` · ovulovalo zatím asi ${formatInt(ovul)}` : ''}
          </p>
          <p className={s.lifeCardText}>{fem.text}</p>
        </section>
        <section className={s.lifeCard} data-owner="sperm">
          <span className={s.lifeCardKicker}>Varlata · {ageLabel(age)}</span>
          <h3 className={s.lifeCardTitle}>{mal.title}</h3>
          <p className={s.lifeCardNum}>
            {div.maleActive ? (
              <>
                za spermií asi <strong>{formatInt(maleShown)}</strong>&nbsp;dělení
              </>
            ) : (
              <>zatím žádné spermie</>
            )}
          </p>
          <p className={s.lifeCardText}>{mal.text}</p>
        </section>
      </div>

      <div className={s.bridge}>
        <div className={s.bridgeBars} aria-hidden="true">
          <div className={s.bridgeRow}>
            <span className={s.bridgeLabel}>spermie</span>
            <span className={s.bridgeTrack}>
              <span className={s.bridgeMale} style={{ width: `${Math.max(1.5, ((div.maleActive ? div.male : 30) / DIV_MAX) * 100)}%` }} />
            </span>
            <span className={s.bridgeNum}>{div.maleActive ? formatInt(maleShown) : '–'}</span>
          </div>
          <div className={s.bridgeRow}>
            <span className={s.bridgeLabel}>vajíčko</span>
            <span className={s.bridgeTrack}>
              <span className={s.bridgeFemale} style={{ width: `${(div.female / DIV_MAX) * 100}%` }} />
            </span>
            <span className={s.bridgeNum}>{formatInt(div.female)}</span>
          </div>
        </div>
        <p className={s.bridgeText}>
          {div.maleActive ? (
            <>
              Spermie {formatInt(age)}letého {age < 18 ? 'chlapce' : 'muže'} má za sebou asi <strong>{formatInt(maleShown)}</strong>&nbsp;dělení buněk,
              vajíčko ženy v jakémkoli věku jen asi <strong>{formatInt(div.female)}</strong>
              {ratio > 1 ? <> – zhruba {formatInt(ratio)}× méně</> : null}. Při každém dělení se kopíruje celá DNA a občas proklouzne chyba. I proto
              je většina nových mutací (asi {pct(FACTS.deNovoPaternalShare.value)}) od otce a s jeho věkem jich přibývá.
              {ratio >= 5 ? (
                <>
                  {' '}
                  Není jich ale {formatInt(ratio)}× víc než od matky, jen asi 3–4×: část mutací vzniká poškozením DNA, které na počtu dělení
                  nezávisí.
                </>
              ) : null}{' '}
              Víc v kapitole <ChapterLink to="puvod-mutaci" />.
            </>
          ) : (
            <>
              Až začne tvorba spermií, bude za první z nich asi 30 dělení a pak přibude zhruba 23 dělení ročně (kmenová buňka se dělí asi každých
              16&nbsp;dní). Za vajíčkem je jich asi 23 a skoro všechna proběhnou ještě před narozením.
            </>
          )}
        </p>
      </div>
    </Figure>
  );
}
