import { useMemo, useState } from 'react';
import { Button, ChromosomeGlyph, Figure, Legend, Segmented, Stat } from '@/components';
import { useElementSize } from '@/lib/hooks';
import { formatInt, formatPercent, plural } from '@/lib/format';
import { createRng, randomSeed } from '@/lib/random';
import { AUTOSOMES, chromosome } from '@/lib/genetics/chromosomes';
import { countCrossovers, founderGenome, makeGamete, originAt, solid, type Chromatid, type Gamete } from '@/lib/genetics/meiosis';
import { FACTS } from '@/content/facts';
import s from './meioza.module.css';

type Kind = 'sperm' | 'egg';
type CoMode = 'on' | 'off';

interface HumanGamete {
  chromosomes: { id: string; chromatid: Chromatid; lengthMb: number; centromere: number }[];
  crossovers: number;
  momShare: number;
  momCentromeres: number;
  sexKind: 'X' | 'Y';
}

/** Gameta člověka: 22 autozomů + X nebo Y. S crossing-overem podle genetické mapy (makeGamete). */
function makeHumanGamete(seed: number, kind: Kind, co: CoMode): HumanGamete {
  const rng = createRng(seed);
  const sex = kind === 'egg' ? 'F' : 'M';
  let gamete: Gamete;
  if (co === 'on') {
    gamete = makeGamete(rng, founderGenome(sex, 'mom', 'dad'));
  } else {
    // bez crossing-overu: z každého páru celý chromozom od mámy, nebo celý od táty
    const autosomes = AUTOSOMES.map(() => solid(rng.chance(0.5) ? 'mom' : 'dad'));
    const sexChrom: Gamete['sex'] =
      kind === 'egg'
        ? { kind: 'X', chromatid: solid(rng.chance(0.5) ? 'mom' : 'dad') }
        : rng.chance(0.5)
          ? { kind: 'X', chromatid: solid('mom') }
          : { kind: 'Y', chromatid: solid('dad') };
    gamete = { kind: kind === 'egg' ? 'egg' : 'sperm', autosomes, sex: sexChrom };
  }
  const list = [
    ...AUTOSOMES.map((info, i) => ({ id: info.id, chromatid: gamete.autosomes[i], lengthMb: info.lengthMb, centromere: info.centromere })),
    (() => {
      const info = chromosome(gamete.sex.kind);
      return { id: info.id, chromatid: gamete.sex.chromatid, lengthMb: info.lengthMb, centromere: info.centromere };
    })(),
  ];
  let mom = 0;
  let total = 0;
  for (const c of list) {
    for (const seg of c.chromatid) {
      if (seg.origin === 'mom') mom += (seg.end - seg.start) * c.lengthMb;
    }
    total += c.lengthMb;
  }
  return {
    chromosomes: list,
    crossovers: countCrossovers(gamete),
    momShare: mom / total,
    momCentromeres: list.filter((c) => originAt(c.chromatid, c.centromere) === 'mom').length,
    sexKind: gamete.sex.kind,
  };
}

export function HumanGametes() {
  const [kind, setKind] = useState<Kind>('sperm');
  const [co, setCo] = useState<CoMode>('on');
  const [seed, setSeed] = useState(4242);
  const [made, setMade] = useState(1);
  const [ref, size] = useElementSize<HTMLDivElement>();
  const g = useMemo(() => makeHumanGamete(seed, kind, co), [seed, kind, co]);

  const narrow = size.width > 0 && size.width < 640;
  const perRow = narrow ? 12 : 23;
  const slot = narrow ? 26 : 40;
  const maxLen = narrow ? 92 : 150;
  const w = narrow ? 8 : 11;
  const rowsN = Math.ceil(g.chromosomes.length / perRow);
  const maxMb = chromosome('1').lengthMb;
  // výška řádku podle nejdelšího chromozomu v něm (karyotyp zarovnaný dolů)
  const rowMax = Array.from({ length: rowsN }, (_, r) =>
    Math.max(...g.chromosomes.slice(r * perRow, (r + 1) * perRow).map((c) => (c.lengthMb / maxMb) * maxLen)),
  );
  const rowTop = rowMax.map((_, r) => rowMax.slice(0, r).reduce((a, m) => a + m + 34, 0));
  const W = perRow * slot;
  const H = rowMax.reduce((a, m) => a + m + 34, 0) + 6;

  const again = () => {
    setSeed(randomSeed());
    setMade((m) => m + 1);
  };

  return (
    <Figure
      title={kind === 'sperm' ? 'Jedna lidská spermie' : 'Jedno lidské vajíčko'}
      actions={
        <>
          {/* přepínače nahoře u scény, ať je na telefonu vidět, co změní */}
          <Segmented
            label="Gameta"
            hideLabel
            value={kind}
            onChange={(v) => {
              setKind(v);
              setMade(1);
            }}
            options={[
              { value: 'sperm', label: 'spermie (muž)' },
              { value: 'egg', label: 'vajíčko (žena)' },
            ]}
          />
          <Segmented
            label="Crossing-over"
            hideLabel
            value={co}
            onChange={setCo}
            options={[
              { value: 'on', label: 's crossing-overem' },
              { value: 'off', label: 'bez crossing-overu' },
            ]}
          />
          <Button size="sm" variant="primary" icon="shuffle" onClick={again}>
            {kind === 'sperm' ? 'Vyrob další spermii' : 'Vyrob další vajíčko'}
          </Button>
        </>
      }
      legend={
        <Legend
          items={[
            { label: kind === 'sperm' ? 'DNA, kterou muž dostal od své mámy' : 'DNA, kterou žena dostala od své mámy', color: 'var(--origin-mom)' },
            { label: 'od svého táty', color: 'var(--origin-dad)' },
          ]}
        />
      }
      caption="Délky chromozomů odpovídají skutečnosti (GRCh38), počet crossing-overů na každém chromozomu se losuje podle lidské genetické mapy. Drobné koncové úseky, kde se kříží X s Y, zanedbáváme."
    >
      <div className="bl-stack">
        <div ref={ref} className={s.humanStage}>
          <svg
            className={s.humanSvg}
            viewBox={`0 0 ${W} ${H}`}
            role="img"
            aria-label={`${kind === 'sperm' ? 'Spermie' : 'Vajíčko'} s 23 chromozomy, ${g.crossovers} crossing-overů, od mámy ${formatPercent(g.momShare)} DNA`}
          >
            {g.chromosomes.map((c, i) => {
              const row = Math.floor(i / perRow);
              const col = i % perRow;
              const len = (c.lengthMb / maxMb) * maxLen;
              const x = col * slot + slot / 2;
              const base = rowTop[row] + rowMax[row] + 6;
              return (
                <g key={c.id}>
                  <ChromosomeGlyph chromatids={[c.chromatid]} centromere={c.centromere} length={len} width={w} x={x} y={base - len} anchor="top" />
                  <text x={x} y={base + 16} textAnchor="middle" fontSize={narrow ? 10 : 11.5} fontWeight={c.id === 'X' || c.id === 'Y' ? 700 : 500} style={{ fill: 'var(--ink-2)' }}>
                    {c.id}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
        <div className={`${s.stats} ${s.stats4}`}>
          <Stat
            value={formatInt(g.crossovers)}
            label={plural(g.crossovers, 'crossing-over', 'crossing-overy', 'crossing-overů')}
            hint={
              co === 'on'
                ? kind === 'sperm'
                  ? `v průměru asi ${FACTS.crossoversMale.value} na spermii`
                  : `v průměru asi ${FACTS.crossoversFemale.value} na vajíčko`
                : 'crossing-over je vypnutý'
            }
          />
          <Stat value={formatPercent(g.momShare)} label="DNA od mámy" hint={`od táty ${formatPercent(1 - g.momShare)}`} />
          <Stat
            value={`${g.momCentromeres} : ${23 - g.momCentromeres}`}
            label="chromozomů máma : táta"
            hint="podle centromery: od koho je chromozom, rozhodlo natočení párů v metafázi I"
          />
          <Stat value={g.sexKind} label="pohlavní chromozom" hint={kind === 'sperm' ? (g.sexKind === 'Y' ? 'oplodí-li vajíčko, bude to chlapec' : 'oplodí-li vajíčko, bude to dívka') : 'vajíčko nese vždy X, pohlaví dítěte určí spermie'} />
        </div>
        <p className={s.hint} style={{ display: 'block' }}>
          {plural(made, 'Vyrobena', 'Vyrobeny', 'Vyrobeno')} {formatInt(made)} {plural(made, 'gameta', 'gamety', 'gamet')} – dvě stejné prakticky nevzniknou: už jen kombinací celých chromozomů je 2²³ a crossing-over přidává další.
        </p>
      </div>
    </Figure>
  );
}
