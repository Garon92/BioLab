import { createRng } from '@/lib/random';
import { A, Arrow, Cell, DAD, MOM, P, Person, Rod, S, Sperm, T, Xrod, seq } from './kit';
import type { FilmDef, StageProps } from './types';

/** Buňka se dvěma páry chromozomů. set: 2 = oba z páru, 1 = jen jeden; x = zkopírované */
function Small({ r, set, x, pick = [0, 0] }: { r: number; set: 1 | 2; x?: boolean; pick?: readonly [number, number] }) {
  const long = { h: r * 1.05, w: r * 0.19 };
  const short = { h: r * 0.62, w: r * 0.19 };
  const one = (dad: number, size: typeof long, at: number) => (
    <g transform={`translate(${at * r} 0)`}>{x ? <Xrod left={[dad ? DAD : MOM]} spread={16} {...size} /> : <Rod segs={[dad ? DAD : MOM]} {...size} />}</g>
  );
  return (
    <Cell r={r} nucleus={0} c="var(--accent)">
      {set === 2 ? <>{one(0, long, -0.55)}{one(1, long, -0.2)}{one(0, short, 0.2)}{one(1, short, 0.52)}</> : <>{one(pick[0], long, -0.27)}{one(pick[1], short, 0.3)}</>}
    </Cell>
  );
}

function Stage({ i, taps, seed }: StageProps) {
  const r = createRng(seed + taps[6] * 101);
  const mix = seq(23).map(() => r.int(0, 1));
  return (
    <>
      <S i={i} at="0">
        <P x={200} y={82}><Small r={42} set={2} /></P>
        <Arrow from={[164, 124]} to={[122, 158]} w={4} /><Arrow from={[236, 124]} to={[278, 158]} w={4} />
        {[62, 140].map((x, k) => <P key={x} x={x} y={204} cls="f-pop" d={500 + k * 150}><Small r={36} set={2} /></P>)}
        {seq(4).map((k) => <P key={k} x={262 + (k % 2) * 62 + 4} y={184 + Math.floor(k / 2) * 52} cls="f-pop" d={900 + k * 130}><Small r={24} set={1} pick={[k % 2, k > 1 ? 1 : 0]} /></P>)}
        <T x={101} y={274} s={16} b>mitóza</T><T x={356} y={150} s={16} b>meióza</T>
      </S>
      {[0, 1].map((k) => (
        <A key={k} i={i} wait={700} at={{ 0: [200, 156, 1, 0], 1: [k ? 296 : 104, 156] }}><Small r={82} set={2} /><T y={114} s={16} b>46</T></A>
      ))}
      <S i={i} at="2">
        <P x={66} y={222} cls="f-pop"><Person who="b" c="var(--accent)" /></P>
        <Arrow from={[100, 214]} to={[126, 210]} d={400} />
        <P x={172} y={198} s={1.35} cls="f-pop" d={600}><Person who="k" c="var(--accent)" long />
          <g transform="translate(12 -25) rotate(28)"><rect x={-9} y={-3.5} width={18} height={7} rx={3.5} fill="#f7e3cf" stroke="#c9936b" strokeWidth={1.2} /><rect x={-3} y={-3.5} width={6} height={7} fill="#e9bd97" /></g>
        </P>
        <Arrow from={[222, 200]} to={[248, 194]} d={1000} />
        <P x={318} y={172} s={1.95} cls="f-pop" d={1200}><Person who="f" c="var(--accent)" /></P>
      </S>
      <S i={i} at="3">
        <P x={62} y={160}><Small r={50} set={2} /></P><T x={62} y={234} s={16} b>46</T>
        {[0, 1].map((k) => <g key={k}><Arrow from={[116, 160]} to={[146, k ? 200 : 120]} d={300} /><P x={188} y={k ? 224 : 96} cls="f-pop" d={600}><Small r={39} set={1} x pick={[k, 1 - k]} /></P></g>)}
        {seq(4).map((k) => <g key={k}><Arrow from={[232, k > 1 ? 224 : 96]} to={[274, 62 + k * 66]} d={1200} /><P x={310} y={64 + k * 65} cls="f-pop" d={1500 + k * 100}><Small r={28} set={1} pick={[k > 1 ? 1 : 0, k > 1 ? 0 : 1]} /></P><T x={362} y={70 + k * 65} s={15} b>23</T></g>)}
      </S>
      <S i={i} at="4">
        <path d="M200 52V250" stroke="var(--line)" strokeWidth={2} />
        <P x={52} y={140} from={[38, 0]} d={600}><Xrod left={[MOM]} h={104} w={18} /></P><P x={148} y={140} from={[-38, 0]} d={600}><Xrod left={[DAD]} h={104} w={18} /></P>
        <Arrow from={[92, 226]} to={[52, 226]} d={1000} /><Arrow from={[108, 226]} to={[148, 226]} d={1000} />
        <T x={100} y={262} s={15}>první dělení: páry</T>
        <P x={258} y={140} from={[30, 0]} d={2100}><Rod segs={[MOM]} h={104} w={18} /></P><P x={342} y={140} from={[-30, 0]} d={2100}><Rod segs={[MOM]} h={104} w={18} /></P>
        <Arrow from={[292, 226]} to={[256, 226]} d={2500} /><Arrow from={[308, 226]} to={[344, 226]} d={2500} />
        <T x={300} y={262} s={15}>druhé dělení: kopie</T>
      </S>
      <S i={i} at="5">
        <path d="M200 52V276" stroke="var(--line)" strokeWidth={2} />
        <P x={64} y={106} s={1.05}><Person who="m" c={DAD} /></P>
        {seq(4).map((k) => <P key={k} x={112 + (k % 2) * 6} y={166 + k * 24} cls="f-rise" d={500 + k * 180}><Sperm /></P>)}
        <P x={256} y={106} s={1.05}><Person who="f" c={MOM} /></P>
        <P x={286} y={212} cls="f-pop" d={900}><Cell r={48} c={MOM} nucleus={15} /></P>
        {[[348, 176], [360, 206], [350, 236]].map(([x, y], k) => <P key={k} x={x} y={y} cls="f-pop" d={1400 + k * 120}><Cell r={9} c="var(--film-grey)" nucleus={0} /></P>)}
        <T x={132} y={106} s={14}>4 spermie</T><T x={334} y={106} s={14}>1 vajíčko</T>
      </S>
      <S i={i} at="6">
        <g key={taps[6]}>
          {mix.map((dad, k) => <P key={k} x={42 + (k % 12) * 28.5 + (k > 11 ? 14 : 0)} y={90 + (k > 11 ? 70 : 0)} cls="f-pop" d={k * 45}><Rod h={56 - k * 1.3} w={13} segs={[dad ? DAD : MOM]} /></P>)}
        </g>
        <T x={200} y={246} s={34} b>8 388 608</T><T x={200} y={272} s={14}>různých směsí, a to se ještě prohazují kousky</T>
      </S>
    </>
  );
}

const film: FilmDef = {
  scenes: [
    { say: 'Buňky se dělí dvěma způsoby.', terms: [['mitoza', 'mitóza'], ['meioza', 'meióza']], see: 'dve-deleni-vedle-sebe' },
    { say: 'Mitóza: z jedné buňky dvě stejné.', terms: [['mitoza', 'mitóza']], covers: [1], see: 'dve-deleni-vedle-sebe' },
    { say: 'Díky ní rosteš a hojí se ti rány.', covers: [1], see: 'mitoza-a-meioza-v-kostce' },
    { say: 'Meióza dělí dvakrát a počet chromozomů půlí.', terms: [['meioza', 'meióza']], covers: [2], see: 'dve-deleni-vedle-sebe' },
    { say: 'Nejdřív se rozejdou páry, potom kopie.', terms: [['homologni-chromozomy', 'pár'], ['chromatida', 'kopie']], covers: [3], see: 'mitoza-a-meioza-v-kostce' },
    { say: 'U muže vzniknou čtyři spermie, u ženy jedno vajíčko.', terms: [['polove-telisko', 'zbylé buňky zaniknou']], covers: [2], see: 'mitoza-a-meioza-v-kostce' },
    { say: 'Pokaždé vyjde jiná směs od mámy a od táty.', act: 'Zamíchat', covers: [4], see: 'kolik-ruznych-gamet-muze-vzniknout' },
  ],
  Stage,
};
export default film;
