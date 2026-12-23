import { createRng } from '@/lib/random';
import { Mini, P, S, T, seq } from './kit';
import type { FilmDef, StageProps } from './types';

const ONE = 'var(--film-light)';
const TWO = 'var(--accent)';
const BAD = 'var(--bad)';

/** Četnost verze po generacích, když o ní rozhoduje jen náhoda. n = počet kopií genu ve skupině */
function drift(seed: number, n: number, generations: number) {
  const r = createRng(seed);
  const out = [0.5];
  for (let g = 1; g < generations; g++) {
    const p = out[g - 1];
    // ve velké skupině stačí normální rozdělení, losovat tisíce kopií by bylo zbytečné
    const next = n > 60 ? r.normal(n * p, Math.sqrt(n * p * (1 - p))) : seq(n).filter(() => r.chance(p)).length;
    out.push(Math.max(0, Math.min(1, next / n)));
  }
  return out;
}

/** Četnost výhodné verze. first = pomáhá už jedna kopie */
function spread(first: boolean, generations: number, s = 0.08) {
  const out = [0.02];
  for (let g = 1; g < generations; g++) {
    const p = out[g - 1];
    const q = 1 - p;
    const mean = first ? 1 - s * q * q : 1 - s * (1 - p * p);
    out.push((p * p + p * q * (first ? 1 : 1 - s)) / mean);
  }
  return out;
}

const line = (values: readonly number[], w: number, h: number) => `M${values.map((v, k) => `${((k / (values.length - 1)) * w).toFixed(1)} ${(h - v * h).toFixed(1)}`).join('L')}`;
const FAST = spread(true, 200);
const SLOW = spread(false, 200);

const Axes = ({ w, h, x, y }: { w: number; h: number; x: string; y: string }) => (
  <g><path d={`M0-8V${h}H${w + 10}`} fill="none" stroke="var(--ink-3)" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" /><T x={w} y={h + 20} s={14} a="end">{x}</T><T x={6} y={-14} s={14} a="start">{y}</T></g>
);

function Stage({ i, taps, seed }: StageProps) {
  const crowd = createRng(seed);
  const rows = drift(seed + taps[1] * 61, 10, 8);
  // pomáhá už jedna kopie: za 50 generací se poměr obou verzí zvětší asi sedmkrát
  const step = taps[3] % 5;
  const odds = (0.05 / 0.95) * 7.4 ** step;
  const have = Math.round((odds / (1 + odds)) * 60);
  return (
    <>
      <S i={i} at="0">
        {seq(28).map((k) => {
          const pair = [crowd.chance(0.55), crowd.chance(0.55)];
          return <g key={k} transform={`translate(${52 + (k % 7) * 49} ${72 + Math.floor(k / 7) * 58})`}><Mini s={1.45} d={k * 25} /><P y={24} cls="f-pop" d={300 + k * 25}>{pair.map((one, n) => <circle key={n} cx={n ? 6 : -6} r={5.5} fill={one ? ONE : TWO} />)}</P></g>;
        })}
      </S>
      <S i={i} at="1">
        <g key={taps[1]}>
          {rows.map((p, g) => seq(10).map((k) => <P key={`${g}-${k}`} x={96 + k * 27} y={64 + g * 26} cls="f-pop" d={g * 320}><circle r={10} fill={k < Math.round(p * 10) ? ONE : TWO} /></P>))}
          <P x={200} y={284} cls="f-fade" d={2600}><T s={15} b>{rows[7] === 0 || rows[7] === 1 ? 'jedna verze zmizela' : `žlutá: z 5 na ${Math.round(rows[7] * 10)}`}</T></P>
        </g>
        <T x={74} y={69} s={14} a="end">prarodiče</T><T x={74} y={251} s={14} a="end">potomci</T><path d="M50 82V232M44 224l6 9l6-9" fill="none" stroke="var(--ink-3)" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" />
      </S>
      <S i={i} at="2">
        {[[20, 'malá skupina'], [4000, 'velká skupina']].map(([n, name], side) => (
          <g key={name} transform={`translate(${28 + side * 194} 84)`}>
            <Axes w={150} h={140} x="čas" y="" />
            {seq(4).map((k) => <path key={k} className="f-draw" style={{ animationDuration: '2.4s' }} pathLength={1} d={line(drift(seed + 300 + k * 17 + side * 5, n as number, 30), 150, 140)} fill="none" stroke={[ONE, TWO, '#9b7bf0', '#ef7f6b'][k]} strokeWidth={3.5} strokeLinejoin="round" />)}
            <T x={75} y={-20} s={15} b>{name as string}</T>
          </g>
        ))}
        <T x={200} y={278} s={14}>jak častá je jedna verze</T>
      </S>
      <S i={i} at="3">
        {seq(60).map((k) => <Mini key={k} x={44 + (k % 12) * 28.4} y={70 + Math.floor(k / 12) * 34} s={1.12} c={(k * 37) % 60 < have ? ONE : 'var(--film-grey)'} />)}
        <T x={200} y={252} s={18} b>{step ? `po ${step * 50} generacích` : 'na začátku'}</T><T x={200} y={276} s={14}>{`výhodná verze: ${Math.round((have / 60) * 100)} %`}</T>
      </S>
      <S i={i} at="4">
        <g transform="translate(56 78)">
          <Axes w={290} h={160} x="čas" y="jak častá je výhodná verze" />
          <path className="f-draw" style={{ animationDuration: '2.6s' }} pathLength={1} d={line(FAST, 290, 160)} fill="none" stroke={TWO} strokeWidth={6} strokeLinecap="round" /><path className="f-draw" style={{ animationDuration: '2.6s' }} pathLength={1} d={line(SLOW, 290, 160)} fill="none" stroke="var(--warn)" strokeWidth={6} strokeLinecap="round" />
          <T x={136} y={92} s={15} b a="start" c="var(--accent-strong)">pomáhá už jedna kopie</T><T x={110} y={140} s={15} b a="start" c="var(--warn)">pomáhají až dvě</T>
        </g>
      </S>
      <S i={i} at="5">
        <P x={58} y={146} s={2.6} cls="f-pop"><Mini c={BAD} /></P><T x={58} y={204} s={14}>nemocný</T>
        {seq(100).map((k) => <P key={k} x={124 + (k % 14) * 19} y={64 + Math.floor(k / 14) * 25} s={0.86} cls="f-pop" d={300 + k * 12}><circle cy={-7} r={5} fill="var(--film-grey)" /><path d="M-8 10v-3a7 7 0 0 1 7-7h1v10z" fill={BAD} /><path d="M0 10V0h1a7 7 0 0 1 7 7v3z" fill="var(--film-grey)" /></P>)}
        <T x={248} y={270} s={14}>zdraví přenašeči cystické fibrózy</T>
      </S>
    </>
  );
}

const film: FilmDef = {
  scenes: [
    { say: 'Mezi lidmi koluje víc verzí téhož genu.', terms: [['alelova-frekvence', 'četnost alely']], covers: [1], see: 'nahoda-v-male-populaci' },
    { say: 'V malé skupině o nich rozhoduje náhoda.', act: 'Zkusit znovu', terms: [['geneticky-drift', 'genetický drift']], covers: [1], see: 'nahoda-v-male-populaci' },
    { say: 'Ve velké se náhody vyrovnají.', terms: [['geneticky-drift', 'genetický drift']], covers: [1], see: 'nahoda-v-male-populaci' },
    { say: 'Verze, se kterou přežije víc dětí, se šíří.', act: 'O 50 generací dál', terms: [['prirozeny-vyber', 'přírodní výběr']], covers: [2], see: 'vyhodna-alela-se-siri' },
    { say: 'Když pomáhá už jedna kopie, jde to rychle. Jinak skoro vůbec.', covers: [3], see: 'vyhodna-alela-se-siri' },
    { say: 'Nemoc se umí schovat. Přenašečů bývá stokrát víc než nemocných.', terms: [['prenasec', 'přenašeč']], covers: [4], see: 'proc-se-recesivni-nemoci-drzi' },
  ],
  Stage,
};
export default film;
