import { createRng } from '@/lib/random';
import { A, Cell, DAD, MOM, P, Rod, S, T, seq, type Pose, type Poses } from './kit';
import type { FilmDef, StageProps } from './types';

const TEAL = 'var(--accent)';
/** dlouhý a krátký pár */
const SIZE = [{ h: 104, w: 17 }, { h: 62, w: 17 }];

function Stage({ i, taps, seed }: StageProps) {
  const cross = createRng(seed + taps[2] * 17);
  // kde se dvojice překříží: podíl délky, nad kterým si kopie vymění konce
  const cut = [cross.int(2, 5) / 10 - 0.02, cross.int(3, 5) / 10];
  const turn = createRng(seed + 40 + taps[3] * 29);
  const flip = [turn.chance(0.5), turn.chance(0.5)];
  if (taps[3] % 2) flip[0] = !flip[0];

  const rods = seq(8).map((k) => {
    const pair = k >> 2;
    const dad = (k >> 1) & 1;
    const copy = k & 1;
    // po prvním dělení je doleva ten, který stál nad čarou vlevo
    const side = flip[pair] ? 1 - dad : dad;
    const row = pair ? 44 : -28;
    const lean = copy ? 15 : -15;
    const cell = 2 * side + copy;
    const at: Poses = {
      0: [[126, 174, 238, 278][pair * 2 + dad], 158 + (pair ? 4 : 0), 1, copy ? 0 : 1] as Pose,
      1: [[122, 180, 236, 284][pair * 2 + dad], 158, 1, 1, lean],
      2: [[128, 162, 244, 278][pair * 2 + dad], 158, 1, 1, lean],
      3: [200 + (side ? 26 : -26), 162 + row, 0.78, 1, lean],
      4: [(side ? 302 : 98) + (pair ? 28 : -24), 158, 0.78, 1, lean],
      5: [56 + cell * 96 + (pair ? 15 : -13), 158, 0.56],
    };
    // sousední kopie si vyměnily konce, vnější zůstaly celé
    const inner = dad ? copy === 0 : copy === 1;
    const own = dad ? DAD : MOM;
    const other = dad ? MOM : DAD;
    return { k, pair, at, early: [own], late: inner ? [[other, cut[pair]], [own, 1 - cut[pair]]] as const : [own] };
  });

  const batch = createRng(seed + 900 + taps[6] * 7);
  const part = (dad: boolean) => {
    const c = batch.int(2, 8) / 10;
    const [a, b] = dad ? [DAD, MOM] : [MOM, DAD];
    return batch.chance(0.25) ? [a] : ([[a, c], [b, 1 - c]] as const);
  };
  const results = seq(10).map(() => [part(batch.chance(0.5)), part(batch.chance(0.5))] as const);

  return (
    <>
      <A i={i} at={{ '0-2': [200, 162], 3: [200, 162], 4: [200, 162, 1, 0] }}><Cell r={120} nucleus={0} c={TEAL} /></A>
      <S i={i} at="3"><path className="f-draw" pathLength={1} d="M200 50V274" stroke="var(--warn)" strokeWidth={3} /></S>
      {[0, 1].map((k) => <A key={k} i={i} at={{ 3: [200, 158, 1.1, 0], 4: [k ? 302 : 98, 158], 5: [k ? 296 : 104, 158, 0.6, 0] }}><Cell r={88} nucleus={0} c={TEAL} /></A>)}
      {seq(4).map((k) => <A key={k} i={i} at={{ 4: [k > 1 ? 302 : 98, 158, 1.4, 0], 5: [56 + k * 96, 158], 6: [56 + k * 96, 158, 0.7, 0] }}><Cell r={46} nucleus={0} c={TEAL} /></A>)}
      {rods.map(({ k, pair, at, early, late }) => <A key={k} i={i} at={at}><Rod {...SIZE[pair]} segs={i < 2 ? early : late} /></A>)}
      <S i={i} at="0"><T x={150} y={238} s={14}>dlouhý pár</T><T x={258} y={238} s={14}>krátký pár</T></S>
      <S i={i} at="4"><T x={98} y={272} s={14}>od každého páru jeden</T><T x={302} y={272} s={14}>od každého páru jeden</T></S>
      <S i={i} at="6">
        {results.map(([a, b], k) => (
          <P key={`${taps[6]}-${k}`} x={48 + (k % 5) * 76} y={104 + Math.floor(k / 5) * 96} cls="f-pop" d={k * 110}>
            <Cell r={35} nucleus={0} c={TEAL} /><g transform="translate(-10 0) scale(.46)"><Rod {...SIZE[0]} w={22} segs={a} /></g><g transform="translate(12 0) scale(.46)"><Rod {...SIZE[1]} w={22} segs={b} /></g>
          </P>
        ))}
        <T x={200} y={276} s={14}>u člověka je takových chromozomů 23</T>
      </S>
    </>
  );
}

const film: FilmDef = {
  scenes: [
    { say: 'Od každého chromozomu máš dva: růžový od mámy, modrý od táty.', terms: [['homologni-chromozomy', 'páry']], see: 'meioticka-laborator' },
    { say: 'Nejdřív se každý zkopíruje.', terms: [['chromatida', 'dvě chromatidy']], covers: [1], see: 'meioticka-laborator' },
    { say: 'Pak se pár přitiskne a prohodí si kousky.', act: 'Prohodit jinak', terms: [['crossing-over', 'crossing-over']], covers: [2], see: 'meioticka-laborator' },
    { say: 'Páry se postaví na čáru. Kdo bude vlevo, rozhodne náhoda.', act: 'Postavit znovu', terms: [['nezavisla-segregace', 'náhodné natočení']], covers: [3], see: 'meioticka-laborator' },
    { say: 'První dělení od sebe oddělí páry.', covers: [4], see: 'tovarna-na-gamety' },
    { say: 'Druhé dělení oddělí kopie. Z jedné buňky jsou čtyři.', terms: [['haploidni', 'poloviční sada']], covers: [1, 4], see: 'tovarna-na-gamety' },
    { say: 'Proto je každá spermie i každé vajíčko jiné.', act: 'Další várka', terms: [['gameta', 'gamety']], covers: [3], see: 'jak-je-to-u-cloveka' },
  ],
  Stage,
};
export default film;
