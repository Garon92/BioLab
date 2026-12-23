import type { CSSProperties } from 'react';
import { Arrow, B, Bead, Blood, Helix, Mark, P, S, Strand, T, Tag, type Letter } from './kit';
import type { FilmDef, StageProps } from './types';

const MET = 'var(--warn)';
const GLU = 'var(--aa-acidic)';
const LYS = 'var(--aa-basic)';
const VAL = '#8a7bd8';
const NEW = 'var(--accent)';
const CHAIN = [MET, GLU, LYS, VAL, GLU, NEW, LYS, MET, VAL, GLU, NEW, LYS];

/** Složená bílkovina: dílky stočené do klubíčka. */
function Folded({ s = 1 }: { s?: number }) {
  const spots = [[-26, -18], [-6, -27], [15, -22], [29, -6], [24, 14], [6, 25], [-15, 23], [-29, 7], [-13, 1], [6, -8], [11, 7], [-3, 13]];
  return (
    <g transform={`scale(${s})`}>
      <path d={`M${spots.map((p) => p.join(' ')).join('L')}`} fill="none" stroke="var(--ink-3)" strokeWidth={5} strokeLinejoin="round" />
      {spots.map(([x, y], k) => <Bead key={k} x={x} y={y} r={11} c={CHAIN[k]} />)}
    </g>
  );
}

const SWAPS = [
  { codon: 'GAG', bead: GLU, text: 'původní recept', at: -1 },
  { codon: 'GAA', bead: GLU, text: 'stejný dílek, nic se neděje', at: 2 },
  { codon: 'GUG', bead: VAL, text: 'jiný dílek', at: 1 },
  { codon: 'UAG', bead: null, text: 'stop, řetízek skončí brzy', at: 0 },
];

/** Řada písmen po trojicích s dílkem pod každou trojicí. */
function Codons({ row, beads, y, d = 0, mark }: { row: string; beads: readonly (string | null)[]; y: number; d?: number; mark?: number }) {
  return (
    <g transform={`translate(${200 - (row.length * 29 + Math.floor((row.length - 1) / 3) * 8) / 2} ${y})`}>
      {[...row].map((b, k) => (
        <P key={k} x={14 + k * 29 + Math.floor(k / 3) * 8} cls="f-pop" d={d + k * 40}>
          <B b={b as Letter} s={26} />{mark === k && <rect x={-16} y={-16} width={32} height={32} rx={9} fill="none" stroke="var(--bad)" strokeWidth={4} />}
        </P>
      ))}
      {beads.map((c, k) => c && (
        <g key={k} transform={`translate(${43 + k * 95} 0)`}>
          <path d="M-41 19v5h82v-5" fill="none" stroke="var(--ink-3)" strokeWidth={2} /><Bead y={40} r={13} c={c} d={d + 300 + k * 160} />
        </g>
      ))}
    </g>
  );
}

function Stage({ i, taps }: StageProps) {
  const swap = SWAPS[taps[5] % SWAPS.length];
  return (
    <>
      <S i={i} at="0">
        <P x={200} y={92}><Helix w={340} amp={25} turn={86} thick={5} c1="var(--backbone)" /></P>
        <rect x={128} y={54} width={144} height={76} rx={13} fill="var(--film-light)" fillOpacity={0.3} stroke="var(--warn)" strokeWidth={3} />
        <Tag x={200} y={146} c="var(--warn)" ink="var(--surface)">gen</Tag>
        <Arrow from={[200, 166]} to={[200, 194]} w={5} d={400} />
        <P x={200} y={240} cls="f-pop" d={800}><Folded /></P>
        <T x={300} y={246} s={14}>bílkovina</T>
      </S>
      <S i={i} at="1">
        <ellipse cx={200} cy={164} rx={186} ry={122} fill={NEW} fillOpacity={0.09} stroke={NEW} strokeWidth={3} strokeDasharray="13 7" />
        <Strand seq="TACCTCTTC" x={200} y={126} gap={34} s={30} rail={-1} />
        <Strand seq="AUGGAGAAG" x={200} y={184} gap={34} s={30} rail={1} d={(k) => 400 + k * 180} />
        <T x={200} y={92} s={14}>DNA zůstává v jádře</T><T x={200} y={232} s={15} b c="var(--accent-strong)">opis: mRNA</T>
      </S>
      <S i={i} at="2">
        <path d="M268 40A176 176 0 0 1 268 288" fill="none" stroke={NEW} strokeWidth={4} strokeDasharray="60 28 72 28 200" />
        <T x={44} y={62} s={14} a="start" c="var(--accent-strong)">jádro</T>
        {[[72, 92], [178, 112]].map(([x, w], k) => <g key={x} className="f-gone" style={{ animationDuration: '1.5s' }}><rect x={x + 20 - k * 6} y={150} width={w - 58} height={28} fill="var(--film-grey)" /></g>)}
        <P from={[-44, 0]} d={1300}><rect x={66} y={150} width={62} height={28} rx={8} fill={NEW} /></P>
        <P from={[-6, 0]} d={1300}><rect x={126} y={150} width={60} height={28} fill={NEW} /></P>
        <P from={[46, 0]} d={1300}><rect x={184} y={150} width={62} height={28} rx={8} fill={NEW} /></P>
        <Arrow from={[262, 164]} to={[366, 164]} c={NEW} w={7} d={2200} />
        <T x={128} y={214} s={14}>zbytečné části vypadnou</T>
      </S>
      <S i={i} at="3">
        <Strand seq="AUGGAGAAGUAA" x={200} y={200} gap={30} s={27} />
        {[MET, GLU, LYS, 'var(--ink)'].map((c, k) => <rect key={k} x={22 + k * 90} y={183} width={86} height={34} rx={10} fill="none" stroke={c} strokeWidth={3} />)}
        <P x={245} y={0} from={[-180, 0]} ms={2600} d={300}>
          <path d="M-54 178c-12-52 22-76 54-76s66 24 54 76z" fill={NEW} fillOpacity={0.25} stroke={NEW} strokeWidth={3} />
          <path d="M-46 222h92c0 24-18 32-46 32s-46-8-46-32z" fill={NEW} fillOpacity={0.25} stroke={NEW} strokeWidth={3} />
        </P>
        {[MET, GLU, LYS].map((c, k) => <g key={k}>{k > 0 && <path className="f-fade" style={{ '--d': `${900 + k * 900}ms` } as CSSProperties} d={`M${65 + k * 90 - 74} 78h58`} stroke="var(--ink-3)" strokeWidth={5} />}<Bead x={65 + k * 90} y={78} r={17} c={c} d={700 + k * 900} /></g>)}
        <P x={335} y={78} cls="f-pop" d={3400}><T s={15} b>stop</T></P>
        <T x={200} y={280} s={14}>ribozom</T>
      </S>
      <S i={i} at="4">
        {CHAIN.slice(0, 7).map((c, k) => <Bead key={k} x={36 + (k % 2) * 16} y={76 + k * 28} r={13} c={c} d={k * 90} />)}
        <Arrow from={[84, 162]} to={[122, 162]} w={5} d={700} />
        <P x={200} y={162} cls="f-pop" d={1000}><Folded s={1.55} /></P>
        <Arrow from={[266, 162]} to={[300, 162]} w={5} d={1500} />
        <P x={346} y={146} s={1.9} cls="f-pop" d={1800}><Blood /></P>
        <T x={346} y={206} s={14}>hemoglobin</T><T x={346} y={223} s={14}>nese kyslík</T>
      </S>
      <S i={i} at="5">
        <g key={taps[5]}>
          {[...swap.codon].map((b, k) => <P key={k} x={66 + k * 62} y={140} cls={k === swap.at ? 'f-pop' : undefined}><B b={b as Letter} s={56} />{k === swap.at && <rect x={-34} y={-34} width={68} height={68} rx={18} fill="none" stroke="var(--bad)" strokeWidth={5} />}</P>)}
          <Arrow from={[236, 140]} to={[284, 140]} w={5} d={200} />
          {swap.bead ? <Bead x={332} y={140} r={34} c={swap.bead} d={450} /> : <Mark ok={false} x={332} y={140} r={32} d={450} />}
          <P x={200} y={236} cls="f-fade" d={500}><T s={18} b>{swap.text}</T></P>
        </g>
      </S>
      <S i={i} at="6">
        <Codons row="AUGGAGAAGCUG" beads={[MET, GLU, LYS, VAL]} y={74} mark={4} />
        <Arrow from={[156, 146]} to={[156, 176]} c="var(--bad)" w={5} d={900} />
        <Codons row="AUGGGAAGCUG" beads={[MET, NEW, 'var(--film-light)']} y={204} d={1200} />
        <Mark ok={false} x={352} y={246} r={15} d={2300} />
      </S>
      <S i={i} at="7">
        {([['GAG', GLU, false], ['GTG', VAL, true]] as const).map(([codon, c, sick], k) => (
          <g key={codon} transform={`translate(${104 + k * 192} 0)`}>
            <Strand seq={codon} y={76} gap={42} s={37} mark={sick ? 1 : undefined} />
            <Arrow from={[0, 106]} to={[0, 126]} d={300 + k * 700} /><Bead y={148} r={16} c={c} d={500 + k * 700} />
            <Arrow from={[0, 170]} to={[0, 190]} d={700 + k * 700} />
            {[[-46, 232], [2, 220], [44, 242]].map(([x, y], n) => <P key={n} x={x} y={y} cls="f-pop" d={900 + k * 700 + n * 120}><g transform={sick ? `rotate(${n * 50 - 40})` : undefined}><Blood sickle={sick} s={1.15} /></g></P>)}
            <T y={284} s={14}>{sick ? 'srpkovitá krvinka' : 'zdravá krvinka'}</T>
          </g>
        ))}
        <path d="M200 60V270" stroke="var(--line)" strokeWidth={2} />
      </S>
    </>
  );
}

const film: FilmDef = {
  scenes: [
    { say: 'Gen je recept na bílkovinu.', terms: [['gen', 'gen'], ['bilkovina', 'bílkovina']], covers: [1], see: 'z-genu-bilkovina-z-bilkoviny-vlastnost' },
    { say: 'Buňka si recept v jádře opíše.', terms: [['transkripce', 'přepis'], ['mrna', 'mRNA']], covers: [1], see: 'prepis-z-dna-do-mrna' },
    { say: 'Část opisu vystřihne a zbytek pošle ven z jádra.', terms: [['exon-intron', 'introny']], covers: [1], see: 'prepis-z-dna-do-mrna' },
    { say: 'Ribozom čte po třech písmenech. Každá trojice je jeden dílek.', terms: [['kodon', 'kodon'], ['aminokyselina', 'aminokyselina']], covers: [2], see: 'preklad-ribozom-cte-po-trojicich' },
    { say: 'Hotový řetízek se složí a jde do práce.', terms: [['hemoglobin', 'hemoglobin']], covers: [5], see: 'od-bilkoviny-k-vlastnosti' },
    { say: 'Když se změní jedno písmeno, někdy se nestane nic.', act: 'Změnit písmeno', terms: [['geneticky-kod', 'genetický kód']], covers: [3], see: 'geneticky-kod' },
    { say: 'Když písmeno vypadne, posune se všechno za ním.', terms: [['posun-ramce', 'posun čtecího rámce']], covers: [4], see: 'geneticky-kod' },
    { say: 'Tady jediné písmeno změní tvar krvinky.', terms: [['srpkovita-anemie', 'srpkovitá anémie']], covers: [5], see: 'od-bilkoviny-k-vlastnosti' },
  ],
  Stage,
};
export default film;
