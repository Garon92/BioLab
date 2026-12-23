import { createRng } from '@/lib/random';
import { A, Arrow, Cell, DAD, MGF, MOM, P, PGM, Person, Rod, S, Sperm, SpermBig, T, seq } from './kit';
import type { FilmDef, StageProps } from './types';

const HAIR = ['var(--film-hair)', '#c98a3b', '#3d2c25', '#a4502b'];

/** Podíl DNA od jednoho ze dvou prarodičů: kolem 50 % z rodičovy půlky, u lidí běžně 20–30 % celku. */
const share = (seed: number) => Math.round(Math.max(18, Math.min(32, createRng(seed).normal(25, 2.6))));

const pieces = (seed: number, a: string, b: string) => {
  const r = createRng(seed);
  let on = r.chance(0.5);
  return seq(8).map(() => {
    if (r.chance(0.3)) on = !on;
    return on ? a : b;
  });
};

function Stage({ i, taps, seed }: StageProps) {
  const draws = seq(Math.min(taps[2] + 1, 24)).map((k) => createRng(seed + k * 1009).chance(0.5));
  const boy = draws[draws.length - 1];
  const gran = [share(seed + taps[4] * 7), share(seed + 500 + taps[4] * 11)];
  const parts = [[gran[0], MOM, 'babička'], [50 - gran[0], MGF, 'děda'], [gran[1], PGM, 'babička'], [50 - gran[1], DAD, 'děda']] as const;
  const me = seq(5).map((k) => [pieces(seed + k * 3, MOM, MGF), pieces(seed + 60 + k * 3, PGM, DAD)]);
  const sib = seq(5).map((k) => [pieces(seed + 700 + taps[5] * 41 + k * 3, MOM, MGF), pieces(seed + 800 + taps[5] * 43 + k * 3, PGM, DAD)]);
  return (
    <>
      <A i={i} at={{ 0: [238, 164, 1], 1: [200, 146, 0.98] }}><circle r={112} fill="none" stroke={MOM} strokeWidth={7} strokeOpacity={0.2} /><Cell r={102} c={MOM} nucleus={0} /></A>
      <S i={i} at="0">
        {seq(9).map((k) => {
          const a = Math.PI * (0.62 + k * 0.095);
          return k === 4 ? null : <P key={k} x={238 + Math.cos(a) * 134} y={164 - Math.sin(a) * 134} r={180 - (a * 180) / Math.PI} from={[-110, 0]} d={k * 90}><g className="f-bob" style={{ animationDuration: '.7s' }}><Sperm /></g></P>;
        })}
      </S>
      <A i={i} at={{ 0: [172, 164], 1: [238, 146] }}>{i === 0 ? <P from={[-150, 0]} ms={1700} d={500}><Sperm /></P> : <circle r={40} fill={DAD} fillOpacity={0.22} stroke={DAD} strokeWidth={2.5} />}</A>
      <A i={i} at={{ 0: [262, 164, 0.8], 1: [162, 146] }}><circle r={40} fill={MOM} fillOpacity={0.22} stroke={MOM} strokeWidth={2.5} /></A>
      <S i={i} at="1">
        <T x={162} y={153} s={22} b>23</T><T x={238} y={153} s={22} b>23</T><T x={200} y={153} s={22} b>+</T>
        <P x={200} y={278} cls="f-pop" d={700}><T s={22} b>= 46</T></P>
      </S>
      <S i={i} at="2">
        <g key={taps[2]}>
          <P x={74} y={118}><Cell r={42} c={MOM} nucleus={0} /><T y={9} s={26} b>X</T></P>
          <T x={136} y={126} s={24} b>+</T>
          <P x={194} y={112} s={0.62} from={[0, 70]}><SpermBig /></P><T x={194} y={122} s={26} b>{boy ? 'Y' : 'X'}</T>
          <Arrow from={[232, 118]} to={[268, 118]} w={5} d={300} />
          <P x={324} y={114} s={1.45} cls="f-pop" d={500}><Person who="k" long={!boy} c={boy ? DAD : MOM} /></P>
          <P x={324} y={186} cls="f-fade" d={600}><T s={17} b>{boy ? 'syn' : 'dcera'}</T></P>
        </g>
        {draws.map((b, k) => <circle key={k} cx={56 + (k % 24) * 12.6} cy={232} r={5} fill={b ? DAD : MOM} />)}
        <T x={200} y={268} s={14}>{`dcery ${draws.filter((b) => !b).length} : ${draws.filter(Boolean).length} synové`}</T>
      </S>
      <A i={i} at={{ 3: [200, 172, 2.2], 4: [92, 164, 1.45] }}><Person who="k" c={MOM} c2={DAD} /></A>
      <S i={i} at="3">
        <P x={62} y={124} cls="f-pop"><Person who="f" c={MOM} /></P><P x={338} y={124} cls="f-pop" d={200}><Person who="m" c={DAD} /></P>
        <Arrow from={[92, 172]} to={[122, 206]} c={MOM} w={6} d={400} /><Arrow from={[308, 172]} to={[278, 206]} c={DAD} w={6} d={600} />
        <T x={62} y={196} s={18} b>50 %</T><T x={338} y={196} s={18} b>50 %</T>
      </S>
      <S i={i} at="4">
        {parts.map(([size, c, name], k) => (
          <g key={k} transform={`translate(${184 + k * 56} 0)`}>
            <rect className="f-bar" x={-19} y={204 - size * 4.4} width={38} height={size * 4.4} rx={7} fill={c} />
            <T y={224} s={16} b>{`${size} %`}</T><T y={242} s={13}>{name}</T>
          </g>
        ))}
        <path d="M160 94H376" stroke="var(--ink)" strokeWidth={2} strokeDasharray="5 5" /><T x={154} y={99} s={14} a="end" b>čtvrtina</T><T x={212} y={268} s={14}>od mámy</T><T x={324} y={268} s={14}>od táty</T>
      </S>
      <S i={i} at="5">
        {[me, sib].map((set, row) => (
          <g key={row} transform={`translate(0 ${row * 116})`}>
            <P key={row ? taps[5] : 'ja'} x={46} y={100} s={0.92} cls="f-pop"><Person who="k" long={row === 1 && taps[5] % 2 === 0} hair={HAIR[row ? 1 + (taps[5] % 3) : 0]} c={MOM} c2={DAD} /></P>
            {set.map(([a, b], k) => <g key={k} transform={`translate(${112 + k * 58} 104)`}><g transform="translate(-9 0)"><Rod h={86 - k * 7} w={13} segs={a} /></g><g transform="translate(9 0)"><Rod h={86 - k * 7} w={13} segs={b} /></g></g>)}
          </g>
        ))}
        <T x={46} y={158} s={13}>ty</T><T x={46} y={274} s={13}>sourozenec</T>
      </S>
      <S i={i} at="6">
        <P x={92} y={84}><Person who="f" c={MOM} /></P><P x={308} y={84}><Person who="m" c={DAD} /></P>
        <P x={92} y={218}><Person who="k" long c={MOM} /></P><P x={308} y={218}><Person who="k" c={DAD} /></P>
        <Arrow from={[92, 134]} to={[92, 166]} c="#c9702a" w={5} d={200} /><Arrow from={[132, 116]} to={[262, 196]} c="#c9702a" w={5} d={500} />
        <Arrow from={[308, 134]} to={[308, 166]} c={DAD} w={5} d={1000} />
        <T x={22} y={156} s={13} a="start">mito-</T><T x={22} y={171} s={13} a="start">chondrie</T><T x={322} y={156} s={16} a="start" b>Y</T>
        <T x={92} y={280} s={14}>dcera</T><T x={308} y={280} s={14}>syn</T>
      </S>
    </>
  );
}

const film: FilmDef = {
  scenes: [
    { say: 'Milionům spermií stojí v cestě vajíčko. Dovnitř se dostane jedna.', terms: [['oplozeni', 'oplození']], see: 'cesta-k-vajicku-a-oplozeni' },
    { say: 'Spojí se dvě poloviny. Vznikla první buňka nového člověka.', terms: [['zygota', 'zygota']], covers: [1], see: 'cesta-k-vajicku-a-oplozeni' },
    { say: 'Kluk, nebo holka? To rozhodne spermie.', act: 'Další dítě', terms: [['pohlavni-chromozomy', 'X a Y'], ['sry', 'gen SRY']], covers: [2], see: 'kluk-nebo-holka' },
    { say: 'Půlku DNA máš od mámy a půlku od táty.', covers: [3], see: 'co-dite-dostane-od-koho' },
    { say: 'Od každého prarodiče asi čtvrtinu. Přesně to nevyjde nikdy.', act: 'Jiné dítě', terms: [['sdilena-dna', 'sdílená DNA']], covers: [3], see: 'poskladej-dite' },
    { say: 'Sourozenci mají společnou asi polovinu. Každá dvojice jinou.', act: 'Další sourozenec', covers: [4], see: 'tisic-deti' },
    { say: 'Mitochondrie dávají jen mámy. Chromozom Y jen táta synovi.', terms: [['mitochondrialni-dna', 'mitochondrie'], ['pohlavni-chromozomy', 'Y']], covers: [5], see: 'co-dite-dostane-od-koho' },
  ],
  Stage,
};
export default film;
