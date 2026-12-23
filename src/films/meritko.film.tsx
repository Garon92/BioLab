import { A, Arrow, Blood, Body, Cell, Helix, P, Rod, S, T, Tag, Tangle, Xrod, seq } from './kit';
import type { FilmDef, StageProps } from './types';

const ON = 'var(--film-light)';
const TEAL = 'var(--accent)';

/** Buňky různých tkání: tvar, barva a které ze šesti genů čtou. */
export const CELLS = [
  [
    { name: 'nerv', reads: [0, 3], shape: <g stroke="#7a6fd0" strokeWidth={5} strokeLinecap="round" fill="none"><path d="M0 0L-38-26M0 0L-42 12M0 0L-14-44M0 0L30-34M0 0q30 4 44 34" /><circle r={23} fill="#a79ff0" /></g> },
    { name: 'sval', reads: [1, 4, 5], shape: <g><rect x={-54} y={-21} width={108} height={42} rx={21} fill="#e08078" stroke="#c0564e" strokeWidth={3} />{seq(7).map((k) => <path key={k} d={`M${-36 + k * 12}-17v34`} stroke="#c0564e" strokeWidth={2} opacity={0.6} />)}</g> },
    { name: 'kůže', reads: [2, 3], shape: <path d="M-42-12L-20-32H24L44-10L32 28H-28z" fill="#f0c39e" stroke="#cf9565" strokeWidth={3} strokeLinejoin="round" /> },
  ],
  [
    { name: 'játra', reads: [0, 2, 5], shape: <path d="M-36-20L0-40L36-20V20L0 40L-36 20z" fill="#c98f7c" stroke="#a0604a" strokeWidth={3} strokeLinejoin="round" /> },
    { name: 'tuk', reads: [4], shape: <g><circle r={41} fill="#fbe7b4" stroke="#d9b14c" strokeWidth={3} /><circle cx={3} cy={-4} r={28} fill="#f5cf6b" /></g> },
    { name: 'obrana těla', reads: [1, 3], shape: <path d="M-36-6c-8-26 18-38 32-26c18-12 40 2 34 22c14 14 0 38-18 34c-14 16-40 8-40-8c-12-4-14-14-8-22z" fill="#cfe3f2" stroke="#6f9dbd" strokeWidth={3} /> },
  ],
];

function Stage({ i, taps }: StageProps) {
  const cells = CELLS[taps[5] % 2];
  return (
    <>
      <A i={i} at={{ 0: [92, 286], 2: [82, 286, 0.86] }}><Body h={222} c="var(--accent)" /></A>
      <S i={i} at="0">
        <path d="M100 116L214 86M100 122L226 232" stroke="var(--line-strong)" strokeWidth={2} strokeDasharray="5 5" />
        <clipPath id="lupa"><circle cx={284} cy={164} r={96} /></clipPath>
        <circle cx={284} cy={164} r={96} fill="var(--accent-soft)" />
        <g clipPath="url(#lupa)">
          {seq(56).map((k) => {
            const row = Math.floor(k / 8);
            return <P key={k} x={184 + (k % 8) * 29 + (row % 2) * 14.5} y={76 + row * 27} cls="f-pop" d={300 + ((k * 37) % 50) * 14}><circle r={12.5} fill={TEAL} fillOpacity={0.24} stroke={TEAL} strokeWidth={1.8} /><circle r={4} fill={TEAL} /></P>;
          })}
        </g>
        <circle cx={284} cy={164} r={96} fill="none" stroke={TEAL} strokeWidth={5} />
      </S>
      <A i={i} at={{ 0: [284, 164, 0.12, 0], 1: [164, 166], 2: [322, 218, 0.52] }}>
        <Cell r={116} nucleus={52} />
        <Tangle s={1.9} />
      </A>
      <S i={i} at="1"><T x={164} y={248} s={15}>jádro</T><P x={336} y={196} s={1.7} cls="f-pop" d={900}><Blood /></P><P x={336} y={250} cls="f-fade" d={1100}><T s={13}>krvinka</T><T y={16} s={13}>jádro nemá</T></P></S>
      <S i={i} at="2">
        <path className="f-draw" pathLength={1} d="M304 218C262 206 262 286 216 280" fill="none" stroke={TEAL} strokeWidth={3} />
        <P x={204} y={166} r={90} cls="f-grow" d={350}><Helix w={236} amp={13} turn={50} thick={4} /></P>
        <Tag x={258} y={110} s={17} c={TEAL} ink="var(--accent-ink)">2 metry</Tag>
      </S>
      <S i={i} at="3">
        <P x={52} y={160} cls="f-pop"><Helix w={76} amp={15} turn={38} thick={4} /></P>
        <P x={150} y={160} cls="f-pop" d={600}>
          <path d="M-42 8Q-28-20-14 6T14 2T42-8" fill="none" stroke={TEAL} strokeWidth={3.5} />
          {[[-29, -6], [-4, 8], [22, -4]].map(([x, y]) => <g key={x}><circle cx={x} cy={y} r={11} fill={ON} /><path d={`M${x - 11} ${y - 3}q11 7 22 0M${x - 11} ${y + 4}q11 7 22 0`} stroke={TEAL} strokeWidth={2.6} fill="none" /></g>)}
        </P>
        <P x={248} y={160} cls="f-pop" d={1200}>
          <path d="M-36 0c-14-34 18-40 14-6c-2 22 26 24 20-4c-6-34 26-36 20-2c-4 24 24 22 18-6M-32 6c-10 30 20 34 18 4M-2 6c-8 30 22 34 20 4M24 6c-4 26 18 26 16 2" fill="none" stroke={TEAL} strokeWidth={4} strokeLinecap="round" />
        </P>
        <P x={346} y={164} cls="f-pop" d={1800}><Rod h={128} w={26} segs={[TEAL]} /></P>
        {[92, 192, 292].map((x, k) => <Arrow key={x} from={[x, 236]} to={[x + 18, 236]} d={500 + k * 600} />)}
        <T x={52} y={241} s={13}>vlákno</T><T x={150} y={241} s={13}>korálky</T><T x={248} y={241} s={13}>smyčky</T><T x={350} y={262} s={13}>chromozom</T>
      </S>
      <S i={i} at="4">
        <P x={104} y={158} cls="f-bob"><Tangle s={2.9} /></P>
        <T x={104} y={262} s={15}>většinu času</T>
        <P x={292} y={150} cls="f-pop" d={700}><Xrod left={[TEAL]} h={164} w={28} spread={15} /></P>
        <Arrow from={[172, 158]} to={[222, 158]} d={300} />
        <T x={292} y={275} s={15}>při dělení: dvě kopie</T>
      </S>
      <S i={i} at="5">
        {cells.map((cell, k) => (
          <g key={`${taps[5]}-${cell.name}`} transform={`translate(${70 + k * 130} 0)`}>
            <P y={112} cls="f-pop" d={k * 160}>{cell.shape}</P>
            <T y={184} s={14}>{cell.name}</T>
            {seq(6).map((g) => <P key={g} x={-45 + g * 18} y={214} cls="f-pop" d={450 + g * 60}><rect x={-7} y={-15} width={14} height={30} rx={4} fill={cell.reads.includes(g) ? ON : 'var(--film-grey)'} /></P>)}
          </g>
        ))}
        <T x={200} y={268} s={13} c="var(--ink-2)">žluté geny buňka čte</T>
      </S>
      <S i={i} at="6">
        {seq(100).map((k) => <P key={k} x={52 + (k % 10) * 20} y={62 + Math.floor(k / 10) * 22} cls="f-pop" d={(k % 10) * 30 + Math.floor(k / 10) * 30}><rect x={-8} y={-9} width={16} height={18} rx={4} fill={k === 44 ? ON : k === 45 ? 'url(#pul)' : 'var(--film-grey)'} opacity={k === 44 || k === 45 ? 1 : 0.5} /></P>)}
        <linearGradient id="pul"><stop offset="50%" stopColor={ON} /><stop offset="50%" stopColor="var(--film-grey)" /></linearGradient>
        <P x={320} y={146} cls="f-pop" d={900}><T s={36} b>1–2 %</T></P>
        <T x={320} y={174} s={14}>recepty</T><T x={320} y={192} s={14}>na bílkoviny</T>
      </S>
    </>
  );
}

const film: FilmDef = {
  scenes: [
    { say: 'Tvoje tělo je ze 30 bilionů buněk.', see: 'zoom-z-tela-az-k-pismenum' },
    { say: 'Skoro každá má jádro a v něm DNA.', terms: [['dna', 'DNA']], covers: [1, 4], see: 'zoom-z-tela-az-k-pismenum' },
    { say: 'Natažená by měřila dva metry. Víc než ty.', covers: [1], see: 'kolik-dna-se-vejde-do-jadra' },
    { say: 'Vejde se tam, protože se navíjí.', terms: [['nukleozom', 'nukleozomy'], ['chromozom', 'chromozom']], covers: [2], see: 'kolik-dna-se-vejde-do-jadra' },
    { say: 'Tvar X má chromozom, jen když se buňka dělí.', terms: [['chromatida', 'chromatidy']], covers: [3], see: 'zoom-z-tela-az-k-pismenum' },
    { say: 'Všechny buňky mají stejné geny, jen čtou jiné.', act: 'Jiné buňky', covers: [4], see: 'kazda-bunka-ma-stejnou-knihovnu' },
    { say: 'Recepty na bílkoviny jsou jen kousek DNA.', terms: [['bilkovina', 'bílkoviny']], covers: [5], see: 'kazda-bunka-ma-stejnou-knihovnu' },
  ],
  Stage,
};
export default film;
