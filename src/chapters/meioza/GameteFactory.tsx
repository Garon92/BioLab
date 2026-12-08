import { useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Button, ChromosomeGlyph, Figure, Segmented, Stat } from '@/components';
import { useElementSize, useReducedMotionPref } from '@/lib/hooks';
import { formatInt, nbsp, plural } from '@/lib/format';
import { randomSeed } from '@/lib/random';
import { LAB_PAIRS } from './labModel';
import { ALL_COMBOS, produceGametes, type FactoryGamete } from './factoryModel';
import { AlleleChips } from './AlleleChips';
import s from './meioza.module.css';

const NB = ' ';

type Count = '1' | '10' | '100';
type CoMode = 'on' | 'off';

interface SizePreset {
  L: readonly number[];
  w: number;
  gap: number;
  cellW: number;
  cellH: number;
  font: number;
}

const PRESETS: Record<Count, SizePreset> = {
  '1': { L: [132, 106, 74], w: 16, gap: 40, cellW: 200, cellH: 200, font: 13 },
  // šířka 74 px: na telefonu se vejdou 4 gamety vedle sebe
  '10': { L: [62, 50, 35], w: 9, gap: 15, cellW: 74, cellH: 102, font: 11 },
  '100': { L: [40, 32, 22], w: 7, gap: 11, cellW: 50, cellH: 70, font: 9.5 },
};

function comboChips(alleles: string[][]) {
  return {
    alleles,
    origins: alleles.map((al, i) => al.map((a, k) => (a === LAB_PAIRS[i].loci[k].mom ? 'mom' : 'dad'))),
    recombinant: alleles.map(() => false),
  };
}

export function GameteFactory() {
  const reduced = useReducedMotionPref();
  const [count, setCount] = useState<Count>('10');
  const [co, setCo] = useState<CoMode>('on');
  const [seed, setSeed] = useState(20261028);
  const [focus, setFocus] = useState<string | null>(null);
  const [pinned, setPinned] = useState<string | null>(null);
  const runs = useRef(0);
  const [ref, size] = useElementSize<HTMLDivElement>();

  const n = Number(count);
  const gametes = useMemo(() => produceGametes(seed, n, co === 'on'), [seed, n, co]);
  const distinctAlleles = useMemo(() => new Set(gametes.map((g) => g.alleleKey)).size, [gametes]);
  const distinctMosaics = useMemo(() => new Set(gametes.map((g) => g.mosaic)).size, [gametes]);
  const tally = useMemo(() => {
    const m = new Map<string, number>();
    for (const g of gametes) m.set(g.alleleKey, (m.get(g.alleleKey) ?? 0) + 1);
    return m;
  }, [gametes]);
  const maxTally = Math.max(1, ...tally.values());
  const active = pinned ?? focus;

  const regenerate = () => {
    runs.current += 1;
    setSeed(randomSeed());
  };

  const preset = PRESETS[count];
  const width = Math.max(260, size.width || 900);
  const cols = Math.max(1, Math.min(n, Math.floor(width / preset.cellW)));
  const rows = Math.ceil(n / cols);
  const gridW = cols * preset.cellW;
  const gridH = rows * preset.cellH;
  const animateIn = runs.current > 0 && !reduced;

  const renderGamete = (g: FactoryGamete, idx: number) => {
    const col = idx % cols;
    const row = Math.floor(idx / cols);
    const x = col * preset.cellW;
    const y = row * preset.cellH;
    const top = 10;
    const spanW = (LAB_PAIRS.length - 1) * preset.gap;
    const x0 = preset.cellW / 2 - spanW / 2;
    const dim = active !== null && active !== g.alleleKey;
    return (
      <g key={idx} transform={`translate(${x} ${y})`}>
        <motion.g
          initial={animateIn ? { opacity: 0, y: 8 } : false}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, delay: animateIn ? Math.min(0.9, idx * (n > 20 ? 0.008 : 0.05)) : 0 }}
        >
          <g style={{ opacity: dim ? 0.18 : 1, transition: reduced ? undefined : 'opacity 180ms ease' }}>
          <rect
            x={3}
            y={3}
            width={preset.cellW - 6}
            height={preset.cellH - 6}
            rx={8}
            style={{ fill: 'var(--surface)', stroke: active === g.alleleKey ? 'var(--accent)' : 'var(--line)' }}
            strokeWidth={active === g.alleleKey ? 1.6 : 1}
          />
          {g.chromatids.map((c, i) => (
            <ChromosomeGlyph
              key={i}
              chromatids={[c]}
              centromere={LAB_PAIRS[i].cen}
              length={preset.L[i]}
              width={preset.w}
              x={x0 + i * preset.gap}
              y={top}
              anchor="top"
              loci={LAB_PAIRS[i].loci.map((l, k) => ({ pos: l.pos, alleles: count === '1' ? [g.alleles[i][k]] : undefined }))}
            />
          ))}
          {count !== '1' && (
            <text
              x={preset.cellW / 2}
              y={preset.cellH - 12}
              textAnchor="middle"
              fontSize={preset.font}
              fontWeight={700}
              style={{ fill: 'var(--ink-2)', fontFamily: 'var(--font-mono)' }}
            >
              {g.alleleKey.replace(/ /g, '·')}
            </text>
          )}
          </g>
        </motion.g>
      </g>
    );
  };

  const possible = co === 'on' ? 16 : 8;
  const groups = [
    { title: '2. chromozom s původní dvojicí alel: B s C, b s c', combos: ALL_COMBOS.filter((c) => !c.recombinantBC) },
    { title: '2. chromozom s novou dvojicí alel: B s c, b s C', combos: ALL_COMBOS.filter((c) => c.recombinantBC) },
  ];

  return (
    <Figure
      title="Továrna na gamety"
      actions={
        <>
          {/* nastavení nahoře u tlačítka: na telefonu by pod dlouhým seznamem kombinací zapadlo */}
          <Segmented
            label="Kolik gamet vyrobit"
            hideLabel
            value={count}
            onChange={(v) => {
              runs.current += 1;
              setCount(v);
              setPinned(null);
              setFocus(null);
            }}
            options={[
              { value: '1', label: '1 gameta' },
              { value: '10', label: '10 gamet' },
              { value: '100', label: '100 gamet' },
            ]}
          />
          <Segmented
            label="Crossing-over"
            hideLabel
            value={co}
            onChange={(v) => {
              runs.current += 1;
              setCo(v);
              setPinned(null);
              setFocus(null);
            }}
            options={[
              { value: 'on', label: 's crossing-overem' },
              { value: 'off', label: 'bez crossing-overu' },
            ]}
          />
          <Button size="sm" variant="primary" icon="shuffle" onClick={regenerate}>
            Vyrob nové
          </Button>
        </>
      }
      caption={
        co === 'on'
          ? 'Každá gameta pochází z vlastní meiózy – vždy z buňky se stejnými chromozomy jako v laboratoři nahoře. Chiasmata se pokaždé losují znovu: na každém páru aspoň jedno, na větších často dvě i víc.'
          : 'Bez crossing-overu rozhoduje jen to, jak se páry natočí v metafázi I: každý chromozom je celý od mámy, nebo celý od táty.'
      }
    >
      <div className={s.factoryTop}>
        <div className={s.stats}>
          <Stat value={formatInt(n)} label={plural(n, 'gameta', 'gamety', 'gamet')} hint="každá z vlastní meiózy" />
          <Stat
            value={formatInt(distinctAlleles)}
            label={`${plural(distinctAlleles, 'kombinace', 'kombinace', 'kombinací')} alel`}
            hint={co === 'on' ? `možných je 2⁴${NB}=${NB}16` : `víc než 2³${NB}=${NB}8 bez crossing-overu nejde`}
          />
          <Stat
            value={formatInt(distinctMosaics)}
            label={`${plural(distinctMosaics, 'různá mozaika', 'různé mozaiky', 'různých mozaik')} DNA`}
            hint={co === 'off' ? 'jen celé chromozomy: nanejvýš 8' : n === 1 ? 'vyrob 10 nebo 100 gamet a porovnej je' : `z ${formatInt(n)} – skoro každá gameta je jiná`}
          />
        </div>
        <div ref={ref} className={`${s.gameteGrid} ${n === 1 ? s.singleGamete : ''}`}>
          <div className={n === 100 ? s.gameteScroll : undefined}>
            <svg
              className={s.gameteGridSvg}
              viewBox={`0 0 ${gridW} ${gridH}`}
              style={{ maxWidth: gridW }}
              role="img"
              aria-label={`${formatInt(n)} ${plural(n, 'gameta', 'gamety', 'gamet')}: ${distinctAlleles} různých kombinací alel, ${distinctMosaics} různých mozaik DNA`}
            >
              {gametes.map(renderGamete)}
            </svg>
          </div>
          {n === 1 && (
            <div className={s.singleInfo}>
              <span className={s.tallyHead}>Tahle gameta nese</span>
              <AlleleChips info={gametes[0]} />
              <span className={s.hint}>
                {(() => {
                  const k = gametes[0].recombinant.filter(Boolean).length;
                  if (k === 0) return nbsp('Žádný chromozom v téhle gametě nenese místo výměny – každý je celý od mámy, nebo celý od táty.');
                  if (k === 3) return nbsp('Všechny 3 chromozomy nesou místo výměny (orámované) – každý je mozaika DNA od mámy a od táty.');
                  return nbsp(`Místo výměny ${k === 1 ? 'nese 1 ze 3 chromozomů (orámovaný)' : 'nesou 2 ze 3 chromozomů (orámované)'}.`);
                })()}
              </span>
            </div>
          )}
        </div>
        {n > 1 && (
          <div className={s.tally} aria-label="Kolikrát vyšla která kombinace alel">
            {groups.map((gr) => (
              <div key={gr.title} className={s.tallyGroup}>
                <span className={s.tallyHead}>{gr.title}</span>
                {gr.combos.map((c) => {
                  const k = tally.get(c.key) ?? 0;
                  const impossible = co === 'off' && c.recombinantBC;
                  return (
                    <button
                      key={c.key}
                      type="button"
                      className={s.tallyRow}
                      data-active={active === c.key ? 'true' : undefined}
                      data-impossible={impossible ? 'true' : undefined}
                      aria-pressed={pinned === c.key}
                      title={impossible ? 'Bez crossing-overu nemůže vzniknout' : 'Zvýraznit tyhle gamety'}
                      onMouseEnter={() => setFocus(c.key)}
                      onMouseLeave={() => setFocus(null)}
                      onFocus={() => setFocus(c.key)}
                      onBlur={() => setFocus(null)}
                      onClick={() => {
                        // druhé klepnutí zvýraznění zruší úplně – na dotykové obrazovce by jinak zůstalo viset přes „najetí“
                        if (pinned === c.key) {
                          setPinned(null);
                          setFocus(null);
                        } else setPinned(c.key);
                      }}
                    >
                      <AlleleChips info={comboChips(c.alleles)} label={`Kombinace ${c.key}`} />
                      <span className={s.tallyBarTrack} aria-hidden="true">
                        <span className={s.tallyBar} style={{ width: `${(k / maxTally) * 100}%`, display: 'block' }} />
                      </span>
                      <span className={s.tallyCount}>{impossible ? '–' : `${k}×`}</span>
                    </button>
                  );
                })}
              </div>
            ))}
          </div>
        )}
        <span className="visually-hidden">Možných kombinací alel: {possible}.</span>
      </div>
    </Figure>
  );
}
