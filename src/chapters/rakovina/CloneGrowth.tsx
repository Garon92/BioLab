import { useMemo, useRef, useState } from 'react';
import { Button, Figure, Slider, Sources, Switch } from '@/components';
import { countLabel, formatPercent } from '@/lib/format';
import { useRafLoop, useReducedMotionPref } from '@/lib/hooks';
import { createRng, randomSeed } from '@/lib/random';
import { CELLS, COLS, ROWS, TUMOR, YEARS, levelCounts, risk80, simulateTissue, story, type Clone } from './clones';
import s from './clones.module.css';

const LEVELS = ['bez změny', 'jedna změna', 'dvě změny', 'tři změny: nádor'];
/** celý život za 11 sekund */
const YEARS_PER_SECOND = YEARS / 11;

// ── kreslení: buňky v šestiúhelníkové mřížce, každá úroveň je jediná cesta (stovky kroužků by při přehrávání brzdily) ──
const D = 10;
const ROW = D * Math.sin(Math.PI / 3);
const W = COLS * D + D / 2 + 2;
const H = (ROWS - 1) * ROW + D + 2;
const at = (i: number) => {
  const row = Math.floor(i / COLS);
  return { x: 1 + D / 2 + (i % COLS) * D + (row % 2) * (D / 2), y: 1 + D / 2 + row * ROW };
};
const discs = (r: number) =>
  Array.from({ length: CELLS }, (_, i) => {
    const p = at(i);
    return `M${(p.x - r).toFixed(1)} ${p.y.toFixed(1)}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`;
  });
const CELL = discs(4.2);
const CELL_TUMOR = discs(5.6);
const CORE = discs(1.4);
const MARK_R = 9.5;

/** Značky změn; když by se překrývaly, pozdější se odsune. */
function marks(chain: readonly Clone[]): { n: number; year: number; x: number; y: number }[] {
  const out: { n: number; year: number; x: number; y: number }[] = [];
  for (const c of chain) {
    let { x, y } = at(c.cell);
    for (const m of out) {
      const d = Math.hypot(x - m.x, y - m.y);
      if (d >= 2 * MARK_R) continue;
      const [ux, uy] = d < 0.1 ? [m.x < W / 2 ? 1 : -1, 0] : [(x - m.x) / d, (y - m.y) / d];
      x = m.x + ux * 2 * MARK_R;
      y = m.y + uy * 2 * MARK_R;
    }
    out.push({ n: c.level, year: c.year, x: Math.min(W - MARK_R, Math.max(MARK_R, x)), y: Math.min(H - MARK_R, Math.max(MARK_R, y)) });
  }
  return out;
}

/** Kousek tkáně od narození do 90 let: klony buněk s řídicími změnami rostou a z jednoho může vzniknout nádor. */
export function CloneGrowth() {
  const [smoking, setSmoking] = useState(false);
  const [inherited, setInherited] = useState(false);
  const [seed, setSeed] = useState(110);
  const [year, setYear] = useState(60);
  const [playing, setPlaying] = useState(false);
  const [paused, setPaused] = useState(false);
  const clock = useRef(0);
  const reduce = useReducedMotionPref();

  const tissue = useMemo(() => simulateTissue(createRng(seed), { smoking, inherited }), [seed, smoking, inherited]);
  const chain = useMemo(() => story(tissue), [tissue]);
  const points = useMemo(() => marks(chain), [chain]);

  useRafLoop((dt) => {
    clock.current = Math.min(YEARS, clock.current + dt * YEARS_PER_SECOND);
    setYear(Math.floor(clock.current));
    if (clock.current >= YEARS) setPlaying(false);
  }, playing);

  const stop = () => {
    setPlaying(false);
    setPaused(false);
  };
  const toggle = () => {
    if (playing) {
      setPlaying(false);
      setPaused(true);
      return;
    }
    if (reduce) {
      setYear(YEARS);
      return;
    }
    clock.current = paused && year < YEARS ? year : 0;
    setYear(Math.floor(clock.current));
    setPlaying(true);
  };

  const paths = ['', '', '', ''];
  let cores = '';
  tissue.years[year].forEach((clone, i) => {
    const level = tissue.clones[clone].level;
    paths[level] += level === TUMOR ? CELL_TUMOR[i] : CELL[i];
    if (level === 2) cores += CORE[i];
  });
  const counts = levelCounts(tissue, year);
  const reached = (n: number) => points.find((p) => p.n === n && p.year <= year);
  const first = inherited ? 0 : (points[0]?.year ?? 0);

  const texts = [
    { key: 'zadny', on: counts[TUMOR] === 0 && counts[1] + counts[2] === 0, text: 'Všechny buňky jsou zatím stejné. Která z nich dostane změnu první, rozhodne náhoda.' },
    {
      key: 'klony',
      on: counts[TUMOR] === 0 && counts[1] + counts[2] > 0,
      text: 'Buňky se změnou zaplňují volná místa častěji než sousedi, a tak jejich klony rostou. Nádor to ale není.',
    },
    {
      key: 'nador',
      on: counts[TUMOR] > 0,
      text: `Nádor vyrostl z jediné buňky, ve které se sešly tři změny. Od první k poslední to trvalo ${countLabel((tissue.tumorAt ?? 0) - first, 'rok', 'roky', 'let')}.`,
    },
  ];
  const now = texts.find((t) => t.on)!.text;
  const label = playing ? 'Pauza' : paused && year < YEARS ? 'Pokračovat' : 'Přehrát život';

  return (
    <Figure
      title="Jeden kousek tkáně od narození do 90 let"
      controlsPosition="top"
      actions={
        <Button
          size="sm"
          icon="shuffle"
          onClick={() => {
            stop();
            setSeed(randomSeed());
          }}
        >
          Jiný člověk
        </Button>
      }
      controls={
        <>
          <Switch id="klony-koureni" label="Kouření: změn přibývá dvakrát víc" checked={smoking} onChange={setSmoking} />
          <Switch id="klony-zdedena" label="Zděděná varianta: každá buňka začíná s jednou změnou" checked={inherited} onChange={setInherited} />
          <p className={s.risk}>
            V modelu má do 80 let nádor <strong>{risk80({ smoking, inherited })} ze 100 lidí</strong>.
          </p>
        </>
      }
      caption={
        <>
          Zjednodušeno: skutečná tkáň má miliony buněk a takové změny jsou v ní mnohem vzácnější. Čísla modelu proto nejsou skutečná rizika.
          <Sources>
            Mřížka {COLS} × {ROWS} buněk, každá se obnoví zhruba jednou za rok. Buňka s jednou změnou zaplní volné místo 1,45× častěji než
            zdravá, se dvěma 2× častěji. Klony ve zdravém jícnu: Martincorena a kol., Science 2018. Dvojnásobek u kouření je odhad: v
            průduškách kuřáků neslo řídicí mutaci aspoň 25 % buněk, u nekuřáků středního věku 4–14 % (Yoshida a kol., Nature 2020).
          </Sources>
        </>
      }
    >
      <div className={s.layout}>
        <div className={s.scene}>
          <svg className={s.tissue} viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Tkáň ve věku ${countLabel(year, 'rok', 'roky', 'let')}. ${now}`}>
            {paths.map((d, level) => (
              <path key={level} d={d} className={s.cells} data-level={level} />
            ))}
            <path d={cores} className={s.core} />
            {points.map(
              (p) =>
                p.year <= year && (
                  <g key={p.n} transform={`translate(${p.x} ${p.y})`} className={s.mark}>
                    <circle r={MARK_R} />
                    <text y={4.2} textAnchor="middle" fontSize={12}>
                      {p.n}
                    </text>
                  </g>
                ),
            )}
          </svg>
          <div className={s.player}>
            <Button reserve={['Pauza', 'Pokračovat', 'Přehrát život']} variant="primary" icon={playing ? 'pause' : 'play'} onClick={toggle}>
              {label}
            </Button>
            <Slider
              id="klony-vek"
              label="Věk"
              min={0}
              max={YEARS}
              value={year}
              onChange={(v) => {
                stop();
                setYear(v);
              }}
              format={(v) => countLabel(v, 'rok', 'roky', 'let')}
            />
          </div>
        </div>

        <div className={s.side}>
          <div>
            <h4 className={s.heading}>Kolik tkáně zabraly</h4>
            <ul className={s.shares}>
              {LEVELS.map((name, level) => (
                <li key={name}>
                  <span className={s.swatch} data-level={level} />
                  <span>{name}</span>
                  <strong>{formatPercent(counts[level] / CELLS)}</strong>
                  <span className={s.bar}>
                    <span data-level={level} style={{ width: `${(counts[level] / CELLS) * 100}%` }} />
                  </span>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h4 className={s.heading}>Příběh jednoho klonu</h4>
            <ol className={s.story}>
              {[1, 2, 3].map((n) => {
                const born = inherited && n === 1;
                const hit = reached(n);
                return (
                  <li key={n} data-off={(!born && !hit) || undefined}>
                    <span className={s.badge}>{n}</span>
                    <span>{born ? 'zděděná změna' : n === TUMOR ? '3. změna a nádor' : `${n}. změna`}</span>
                    <strong>{born ? 'od narození' : hit ? countLabel(hit.year, 'rok', 'roky', 'let') : year === YEARS ? 'nepřišla' : 'zatím ne'}</strong>
                  </li>
                );
              })}
            </ol>
          </div>
          <div className={s.texts} aria-live={playing ? 'off' : 'polite'}>
            {texts.map((t) => (
              <p key={t.key} data-off={!t.on || undefined} aria-hidden={!t.on || undefined}>
                {t.text}
              </p>
            ))}
          </div>
        </div>
      </div>
    </Figure>
  );
}
