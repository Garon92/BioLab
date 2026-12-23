import { useId } from 'react';
import { createRng } from '@/lib/random';
import { Arrow, Bulb, Cell, DAD, Mito, MOM, P, Person, Rod, S, T, seq } from './kit';
import type { FilmDef, StageProps } from './types';

const ORANGE = '#ef9a3a';
const BLACK = '#3a3532';
const MITO = '#c9702a';

const CAT = (
  <>
    <path d="M-66 0C-96-6-106-34-99-64a8.5 8.5 0 0 1 17 2C-88-38-80-20-56-18z" />
    {[-62, -42, 14, 34].map((x) => <rect key={x} x={x} y={14} width={17} height={62} rx={8} />)}
    <ellipse cx={-8} cy={4} rx={64} ry={34} />
    <path d="M36-44l3-34l24 17zM88-44l-3-34l-24 17z" />
    <circle cx={62} cy={-34} r={31} />
  </>
);

/** Tříbarevná kočka; rozložení skvrn je pokaždé jiné. */
function Cat({ seed }: { seed: number }) {
  const id = useId();
  const r = createRng(seed);
  return (
    <g>
      <clipPath id={id}>{CAT}</clipPath>
      <g fill="#fffaf2" stroke="#8b7f75" strokeWidth={4} strokeLinejoin="round">{CAT}</g>
      <g clipPath={`url(#${id})`}>
        <rect x={-120} y={-90} width={230} height={180} fill="#fffaf2" />
        {seq(17).map((k) => <ellipse key={k} cx={-100 + (k % 9) * 24 + r.int(-9, 9)} cy={(k > 8 ? 12 : -40) + r.int(-18, 14)} rx={r.int(13, 24)} ry={r.int(11, 19)} transform={`rotate(${r.int(-20, 20)})`} fill={r.chance(0.52) ? ORANGE : BLACK} />)}
      </g>
      <circle cx={51} cy={-37} r={5.5} fill="#8fd16a" stroke={BLACK} strokeWidth={2} /><circle cx={75} cy={-37} r={5.5} fill="#8fd16a" stroke={BLACK} strokeWidth={2} />
      <path d="M59-24h8l-4 5z" fill="#e57f8f" stroke="#e57f8f" strokeWidth={2} strokeLinejoin="round" />
    </g>
  );
}

const WOMAN = (
  <>
    <path d="M-27-172a27 27 0 0 1 54 0v26a9 9 0 0 1-9 9h-36a9 9 0 0 1-9-9z" />
    <path d="M-30-128h60a14 14 0 0 1 14 13l5 56a7 7 0 0 1-14 2l-7-42l22 74h-100l22-74l-7 42a7 7 0 0 1-14-2l5-56a14 14 0 0 1 14-13z" />
    <path d="M-23-30h18v30h-18zM5-30h18v30h-18z" />
  </>
);

/** Postava složená z buněk; sousední buňky pocházejí ze stejné linie, proto dělají skvrny. */
function Mosaic({ seed }: { seed: number }) {
  const id = useId();
  const r = createRng(seed);
  const spots = seq(30).map((k) => [r.int(-52, 52), r.int(-198, 0), k % 2 === 0] as const);
  return (
    <g>
      <clipPath id={id}>{WOMAN}</clipPath>
      <g clipPath={`url(#${id})`}>
        {seq(20 * 11).map((k) => {
          const x = -52 + (k % 11) * 10.4;
          const y = -196 + Math.floor(k / 11) * 10.2;
          const near = spots.reduce((a, b) => ((b[0] - x) ** 2 + (b[1] - y) ** 2 < (a[0] - x) ** 2 + (a[1] - y) ** 2 ? b : a));
          return <circle key={k} cx={x} cy={y} r={5.4} fill={near[2] ? MOM : DAD} />;
        })}
      </g>
    </g>
  );
}

/** Buňka se dvěma X: jedno svítí, druhé je smotané v kuličce. */
const TwoX = ({ on, c }: { on: 0 | 1; c: string }) => (
  <Cell r={43} nucleus={0} c={c}>
    <g transform={`translate(${on ? 13 : -13} 4)`}><Rod h={56} w={14} segs={[c]} /></g><circle cx={on ? -16 : 16} cy={4} r={8.5} fill="var(--film-grey)" />
  </Cell>
);

function Stage({ i, taps, seed }: StageProps) {
  return (
    <>
      <S i={i} at="0">
        {['prababička', 'babička', 'máma', 'ty'].map((name, k) => (
          <g key={name} transform={`translate(${54 + k * 98} 0)`}>
            <P y={k === 3 ? 158 : 150} s={k === 3 ? 0.9 : 1.02} cls="f-pop" d={k * 380}><Person who={k === 3 ? 'k' : 'f'} hair={k ? (k === 1 ? '#a9a29c' : undefined) : '#dcd7d2'} c={k === 3 ? 'var(--accent)' : MOM} /></P>
            <Mito y={184} d={200 + k * 380} /><T y={222} s={14}>{name}</T>
            {k < 3 && <Arrow from={[35, 150]} to={[62, 150]} c={MITO} w={5} d={250 + k * 380} />}
          </g>
        ))}
        {[0, 1, 2].map((k) => <P key={k} x={104 + k * 98} y={78} s={0.62}><g opacity={0.5}><Person who="m" c="var(--film-grey)" /></g></P>)}
        <T x={200} y={266} s={14}>muži je mají taky, ale dál je nepředají</T>
      </S>
      <S i={i} at="1">
        {['děda', 'táta', 'syn'].map((name, k) => (
          <g key={name} transform={`translate(${72 + k * 128} 0)`}>
            <P y={142} s={k === 2 ? 1.1 : 1.2} cls="f-pop" d={k * 450}><Person who={k === 2 ? 'k' : 'm'} hair={k ? undefined : '#b9b2ab'} c={DAD} /></P>
            <P y={182} cls="f-pop" d={200 + k * 450}><circle r={19} fill="var(--surface)" stroke={DAD} strokeWidth={2.5} /><g transform="translate(0 -2)"><Rod h={26} w={11} segs={[DAD]} /></g></P>
            <T y={230} s={15}>{name}</T>{k < 2 && <Arrow from={[48, 142]} to={[82, 142]} c={DAD} w={6} d={300 + k * 450} />}
          </g>
        ))}
        <T x={200} y={268} s={14}>malý kroužek: chromozom Y</T>
      </S>
      <S i={i} at="2">
        <g key={taps[2]}><P x={140} y={172} s={1.12} cls="f-pop"><Cat seed={seed + taps[2] * 71} /></P></g>
        <P x={324} y={102}><TwoX on={0} c={ORANGE} /></P><P x={324} y={208}><TwoX on={1} c="var(--ink-2)" /></P>
        <T x={140} y={284} s={14}>zrzavá nebo černá podle zapnutého X</T>
      </S>
      <S i={i} at="3">
        <P x={124} y={272} s={1.08} cls="f-fade"><Mosaic seed={seed} /></P>
        <circle cx={216} cy={134} r={9} fill={MOM} /><T x={232} y={139} s={15} a="start">zapnuté X od mámy</T><circle cx={216} cy={170} r={9} fill={DAD} /><T x={232} y={175} s={15} a="start">zapnuté X od táty</T>
      </S>
      <S i={i} at="4">
        <path d="M200 52V276" stroke="var(--line)" strokeWidth={2} />
        <P x={100} y={82}><Cell r={25} c="var(--accent)" /></P><P x={270} y={82}><Cell r={25} c={MOM} /></P><P x={332} y={82}><Cell r={25} c="var(--warn)" /></P>
        <Arrow from={[88, 112]} to={[66, 146]} w={4} d={300} /><Arrow from={[112, 112]} to={[134, 146]} w={4} d={300} /><Arrow from={[270, 114]} to={[270, 146]} w={4} d={300} /><Arrow from={[332, 114]} to={[332, 146]} w={4} d={300} />
        {[62, 138].map((x) => <P key={x} x={x} y={190} cls="f-pop" d={700}><Person who="k" long c="var(--accent)" /></P>)}
        <P x={264} y={190} cls="f-pop" d={900}><Person who="k" long hair="#c98a3b" c={MOM} /></P><P x={338} y={190} cls="f-pop" d={1000}><Person who="k" hair="#3d2c25" c="var(--warn)" /></P>
        <T x={100} y={256} s={15} b>z jednoho vajíčka</T><T x={301} y={256} s={15} b>ze dvou vajíček</T>
      </S>
      <S i={i} at="5">
        {([['ty', 100, 'k'], ['máma', 50, 'f'], ['babička', 25, 'f'], ['prababička', 12.5, 'f']] as const).map(([name, share, who], k) => (
          <g key={name} transform={`translate(${58 + k * 95} 0)`}>
            <P y={196} cls="f-rise" d={k * 300}><rect x={-26} y={-share * 1.2} width={52} height={share * 1.2} rx={8} fill={k ? MOM : 'var(--accent)'} /></P>
            <P y={186 - share * 1.2} cls="f-pop" d={300 + k * 300}><T s={18} b>{`${String(share).replace('.', ',')} %`}</T></P>
            <P y={228} s={0.72}><Person who={who} c={k ? MOM : 'var(--accent)'} hair={k === 3 ? '#dcd7d2' : k === 2 ? '#a9a29c' : undefined} /></P><T y={280} s={14}>{name}</T>
          </g>
        ))}
      </S>
      <S i={i} at="6">
        <path d="M200 52V276" stroke="var(--line)" strokeWidth={2} />
        {[0, 1].map((side) => (
          <g key={side} transform={`translate(${100 + side * 200} 0)`}>
            {[0, 1].map((k) => <g key={k} transform={`translate(${k ? 38 : -38} 0)`}><P y={96} cls="f-fade" d={400 + side * 500}><Bulb on={k === side} s={1.05} /></P><g transform="translate(0 188)"><Rod h={104} w={21} segs={[k ? DAD : MOM]} bands={[[0.2, k === side ? 'var(--film-light)' : 'var(--film-grey)']]} /></g></g>)}
            <T y={274} s={15} b>{side ? 'jen od táty' : 'jen od mámy'}</T>
          </g>
        ))}
      </S>
    </>
  );
}

const film: FilmDef = {
  scenes: [
    { say: 'Mitochondrie dědíš jen po mámě. A ona po své.', terms: [['mitochondrialni-dna', 'mitochondrie']], covers: [1], see: 'mitochondrie-od-mamy-chromozom-y-od-taty' },
    { say: 'Chromozom Y jde jen z otce na syna.', terms: [['pohlavni-chromozomy', 'chromozom Y']], covers: [1], see: 'mitochondrie-od-mamy-chromozom-y-od-taty' },
    { say: 'Samičí buňka vypne jedno X. Na kočce je to vidět.', act: 'Jiná kočka', terms: [['x-inaktivace', 'inaktivace X']], covers: [2], see: 'inaktivace-x-kazda-zena-je-mozaika' },
    { say: 'Proto je i každá žena mozaika ze dvou druhů buněk.', terms: [['mozaicismus', 'mozaika']], covers: [2], see: 'inaktivace-x-kazda-zena-je-mozaika' },
    { say: 'Jedno vajíčko: skoro stejná DNA. Dvě vajíčka: jako jiní sourozenci.', terms: [['dvojcata', 'dvojčata']], covers: [3], see: 'dvojcata' },
    { say: 'S každou generací se společná DNA zhruba půlí.', terms: [['sdilena-dna', 'sdílená DNA']], covers: [4], see: 'kolik-dna-sdilis-s-pribuznymi' },
    { say: 'U pár genů funguje jen kopie od mámy, u jiných od táty.', terms: [['imprinting', 'imprinting'], ['epigenetika', 'epigenetika']], covers: [5], see: 'imprinting-a-epigenetika' },
  ],
  Stage,
};
export default film;
