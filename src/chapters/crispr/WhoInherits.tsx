import { useMemo, useState } from 'react';
import { Button, Figure, Legend, Segmented, Stat } from '@/components';
import { formatPercent } from '@/lib/format';
import { createRng, randomSeed } from '@/lib/random';
import { BODY, COLS, ROWS, childChance, drawChildren, editedCells, germline, type Where } from './inherit';
import s from './inherit.module.css';

const WHERE: readonly { value: Where; label: string }[] = [
  { value: 'krev', label: 'krev dospělého' },
  { value: 'zygota', label: 'první buňka embrya' },
  { value: 'ctvrtina', label: 'jedna ze 4 buněk embrya' },
];
type Copies = '1' | '2';

const STEP = 10.4;
const BODY_X = 84;
const BODY_Y = 12;
const W = 372;
const H = BODY_Y + ROWS * STEP + 6;
const at = (x: number, y: number) => ({ cx: BODY_X + (x + 0.5) * STEP, cy: BODY_Y + (y + 0.5) * STEP });
/** popisky vpravo od postavy a místo, kam ukazují */
const LABELS = [
  { text: 'krev', to: at(9, 8) },
  { text: 'budoucí vajíčka', more: 'nebo spermie', to: at(9, 14.5) },
];

function story(where: Where, copies: Copies, edited: readonly boolean[]): string {
  if (where === 'krev') return 'Úpravu nesou krvetvorné buňky a krvinky z nich. Vajíčka a spermie vznikají z jiných buněk, takže ji žádné dítě nezdědí. Takhle funguje Casgevy.';
  if (where === 'zygota')
    return copies === '1'
      ? 'Z první buňky vzniklo celé tělo, i budoucí vajíčka nebo spermie. Změnila se jedna ze dvou kopií genu, takže ji každé dítě zdědí s poloviční šancí.'
      : 'Z první buňky vzniklo celé tělo, i budoucí vajíčka nebo spermie. Změnily se obě kopie genu, takže jednu upravenou dostane každé dítě.';
  const g = germline(edited);
  return g.edited
    ? `Tělo je mozaika: změnu nese jen část buněk. Tady se dostala i k ${g.edited} z ${g.all} zárodečných buněk, takže ji děti zdědit můžou.`
    : 'Tělo je mozaika: změnu nese jen část buněk. Tady vznikly všechny zárodečné buňky z těch neupravených, takže ji děti nezdědí. U jiného embrya to může dopadnout jinak.';
}

/** Embryo na začátku: jedna buňka, nebo čtyři, z toho jedna upravená. */
function Embryo({ where }: { where: Where }) {
  const cells = where === 'ctvrtina' ? [[27, 60], [47, 60], [27, 80], [47, 80]] : [[37, 70]];
  return (
    <g>
      <text x={37} y={38} textAnchor="middle" fontSize={12.5} className={s.label}>
        embryo
      </text>
      {cells.map(([x, y], i) => (
        <circle key={`${cells.length}-${i}`} cx={x} cy={y} r={cells.length > 1 ? 11 : 17} className={s.cell} data-on={(where !== 'krev' && i === 0) || undefined} data-special />
      ))}
      <path d="M62 70 h16 m-5 -4 l5 4 l-5 4" fill="none" strokeWidth={1.6} className={s.leader} />
    </g>
  );
}

function Child({ inherits }: { inherits: boolean }) {
  return (
    <li className={s.child}>
      <svg viewBox="0 0 40 62" width={40} height={62} aria-hidden="true">
        <g className={s.cell} data-on={inherits || undefined} data-special>
          <circle cx={20} cy={11} r={9} />
          <path d="M8 26 q0 -4 4 -4 h16 q4 0 4 4 v13 q0 3 -3 3 h-1 v15 q0 3 -3 3 h-10 q-3 0 -3 -3 v-15 h-1 q-3 0 -3 -3 Z" />
        </g>
      </svg>
      <span>{inherits ? 'zdědilo' : 'nezdědilo'}</span>
    </li>
  );
}

/** Které buňky se upraví, kdo změnu ponese a s jakou šancí ji zdědí děti. */
export function WhoInherits() {
  const [where, setWhere] = useState<Where>('zygota');
  const [copies, setCopies] = useState<Copies>('1');
  const [seed, setSeed] = useState(12);
  const edited = useMemo(() => editedCells(where, createRng(seed)), [where, seed]);
  const n = copies === '1' ? 1 : 2;
  const children = useMemo(() => drawChildren(edited, n, createRng(seed + 7919)), [edited, n, seed]);
  const chance = childChance(edited, n);
  // text ke všem volbám leží na jednom místě, ať se panel po přepnutí nemění
  const stories = WHERE.flatMap((w) => (['1', '2'] as const).map((c) => ({ key: w.value + c, on: w.value === where && c === copies, text: story(w.value, c, w.value === where ? edited : editedCells(w.value, createRng(seed))) })));
  const now = stories.find((t) => t.on)!.text;

  return (
    <Figure
      title="Komu se úprava předá"
      controlsPosition="top"
      actions={
        <Button size="sm" variant="primary" icon="dice" onClick={() => setSeed(randomSeed() % 1_000_000)}>
          Zkusit znovu
        </Button>
      }
      controls={
        <>
          <Segmented label="Které buňky se upraví" options={WHERE} value={where} onChange={setWhere} />
          <Segmented
            label="Kolik kopií genu se změní"
            options={[
              { value: '1', label: 'jedna' },
              { value: '2', label: 'obě' },
            ]}
            value={copies}
            onChange={setCopies}
          />
        </>
      }
      legend={
        <Legend
          items={[
            { label: 'upravená buňka', color: 'var(--accent)', shape: 'circle' },
            { label: 'neupravená buňka', color: 'var(--surface-3)', shape: 'circle', outline: 'var(--line-strong)' },
          ]}
        />
      }
      caption="Zjednodušeno: z buněk raného embrya vznikne i placenta, skvrny mozaiky bývají nerovnoměrné a zárodečných buněk je mnohem víc."
    >
      <div className={s.layout}>
        <svg className={s.body} viewBox={`0 0 ${W} ${H}`} role="img" aria-label={now}>
          <Embryo where={where} />
          {LABELS.map((l) => (
            <g key={l.text}>
              <path d={`M${l.to.cx} ${l.to.cy} H${BODY_X + COLS * STEP + 4}`} strokeWidth={1.2} className={s.leader} />
              <text x={BODY_X + COLS * STEP + 9} y={l.to.cy + 4} fontSize={12.5} className={s.label}>
                {l.text}
                {l.more && (
                  <tspan x={BODY_X + COLS * STEP + 9} dy={15}>
                    {l.more}
                  </tspan>
                )}
              </text>
            </g>
          ))}
          {BODY.map((c, i) => (
            <circle key={i} {...at(c.x, c.y)} r={4.4} className={s.cell} data-on={edited[i] || undefined} data-special={c.tissue !== 'telo' || undefined} style={{ transitionDelay: `${c.y * 14}ms` }} />
          ))}
        </svg>
        <div className={s.side}>
          <Stat value={formatPercent(chance)} label="šance, že dítě změnu zdědí" />
          <ul className={s.children} aria-label="Čtyři děti">
            {children.map((c, i) => (
              <Child key={i} inherits={c} />
            ))}
          </ul>
          <div className={s.stories} aria-live="polite">
            {stories.map((t) => (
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
