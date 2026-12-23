import { Arrow, B, Blood, DAD, Mark, MOM, P, PAIR, Rod, S, Strand, T, Tag, seq, type Letter } from './kit';
import type { FilmDef, StageProps } from './types';

const BAD = 'var(--bad)';

/** Věta z třípísmenných slov, čtená po trojicích jako DNA. */
function Words({ text, y, hit, d = 0, stop }: { text: string; y: number; hit?: number; d?: number; stop?: boolean }) {
  const letters = [...text];
  return (
    <g transform={`translate(36 ${y})`}>
      {letters.map((ch, k) => (
        <P key={k} x={14 + k * 31 + Math.floor(k / 3) * 12} cls={d ? 'f-pop' : undefined} d={d + k * 45}>
          <rect x={-14} y={-19} width={28} height={38} rx={8} fill="var(--surface-2)" stroke={hit === k ? BAD : 'var(--line-strong)'} strokeWidth={hit === k ? 4 : 1.5} />
          <T y={8} s={22} b>{ch}</T>
        </P>
      ))}
      {seq(Math.ceil(letters.length / 3)).map((k) => <path key={k} d={`M${k * 105} 26v6h${Math.min(3, letters.length - k * 3) * 31 - 3}v-6`} fill="none" stroke="var(--ink-3)" strokeWidth={2} />)}
      {stop && <P x={248} cls="f-pop" d={d + 400}><path d="M-9-22h18l13 13v18l-13 13h-18l-13-13v-18z" fill={BAD} /><T y={5} s={13} b c="#ffffff">STOP</T></P>}
    </g>
  );
}

const TYPOS = [
  { text: 'LESŽRESÝR', hit: 0, note: 'jiný smysl' },
  { text: 'PESŽRESYR', hit: 7, note: 'skoro stejné', fine: true },
  { text: 'PESŽRE', hit: undefined, stop: true, note: 'konec moc brzy' },
];
const SHIFTS = [{ text: 'PAESŽRESÝR', hit: 1, note: 'A navíc' }, { text: 'PSŽRESÝR', hit: undefined, note: 'E vypadlo' }];

const [C1, C2, C3, C4, C5] = ['#2fb3a2', '#ffc531', '#9b7bf0', '#ef7f6b', '#5aa9e6'];
const WHOLE = [C1, C2, C3, C4, C5];
const PIECES: readonly (readonly [string, readonly (readonly [readonly string[], number])[]])[] = [
  ['kus chybí', [[[C1, C2, C4, C5], 0.8]]],
  ['kus je dvakrát', [[[C1, C2, C3, C3, C4, C5], 1.2]]],
  ['kus je obráceně', [[[C1, C4, C3, C2, C5], 1]]],
  ['kusy si vyměnily místo', [[[C1, C2, C3, C4, '#b9c5cd'], 1], [['#8b9aa5', '#8b9aa5', '#b9c5cd', C5], 0.8]]],
];

function Stage({ i, taps }: StageProps) {
  const typo = TYPOS[taps[1] % TYPOS.length];
  const shift = SHIFTS[taps[2] % 2];
  const [name, after] = PIECES[taps[3] % PIECES.length];
  const row = 'GATTACA';
  return (
    <>
      <S i={i} at="0">
        <Strand seq={row} x={200} y={126} gap={50} s={42} rail={-1} hide={(k) => k === 3} /><Strand seq={[...row].map((b) => PAIR[b as Letter]).join('')} x={200} y={186} gap={50} s={42} rail={1} hide={(k) => k === 3} />
        <g className="f-gone"><B b="T" x={200} y={126} s={42} /><B b="A" x={200} y={186} s={42} /></g>
        <P x={200} y={126} cls="f-pop" d={1700}><B b="C" s={42} /></P><P x={200} y={186} cls="f-pop" d={1850}><B b="G" s={42} /></P>
        <P x={200} y={156} cls="f-pop" d={2000}><rect x={-28} y={-58} width={56} height={116} rx={16} fill="none" stroke={BAD} strokeWidth={5} /></P>
        <T x={200} y={262} s={14}>jiný pár, a zkopíruje se i příště</T>
      </S>
      <S i={i} at="1">
        <Words text="PESŽRESÝR" y={92} /><Arrow from={[200, 136]} to={[200, 160]} w={5} />
        <g key={taps[1]}><Words text={typo.text} y={196} hit={typo.hit} stop={typo.stop} d={200} /><P x={200} y={264} cls="f-pop" d={800}><Tag s={15} c={typo.fine ? 'var(--good)' : BAD} ink="var(--surface)">{typo.note}</Tag></P></g>
      </S>
      <S i={i} at="2">
        <Words text="PESŽRESÝR" y={92} /><Arrow from={[200, 136]} to={[200, 160]} w={5} />
        <g key={taps[2]}><Words text={shift.text} y={196} hit={shift.hit} d={200} /><P x={200} y={264} cls="f-pop" d={900}><Tag s={15} c={BAD} ink="var(--surface)">{shift.note}</Tag></P></g>
      </S>
      <S i={i} at="3">
        <P x={96} y={150}><Rod h={150} w={36} segs={WHOLE} /></P>{taps[3] % 4 === 3 && <P x={146} y={150}><Rod h={120} w={36} segs={['#8b9aa5', '#8b9aa5', '#b9c5cd', '#b9c5cd']} /></P>}
        <Arrow from={[178, 156]} to={[232, 156]} w={6} />
        <g key={taps[3]}>{after.map(([segs, size], k) => <P key={k} x={(after.length > 1 ? 278 : 300) + k * 50} y={150} cls="f-pop" d={250}><Rod h={150 * size} w={36} segs={segs} /></P>)}
          <P x={200} y={274} cls="f-fade" d={400}><T s={16} b>{name}</T></P></g>
      </S>
      <S i={i} at="4">
        {[0, 1, 2].map((n) => (
          <g key={n} transform={`translate(${70 + n * 130} 0)`}>
            {[0, 1].map((k) => <P key={k} x={k ? 20 : -20} y={100}><Rod h={84} w={19} segs={[k ? DAD : MOM]} bands={[[0.78, k < n ? BAD : 'var(--film-light)']]} /></P>)}
            <Arrow from={[0, 158]} to={[0, 178]} d={300 + n * 400} />
            {[[-28, 206], [6, 200], [32, 222]].map(([x, y], k) => <P key={k} x={x} y={y} cls="f-pop" d={500 + n * 400 + k * 90}><g transform={n === 2 ? `rotate(${k * 55 - 40})` : undefined}><Blood sickle={n === 2} s={0.95} /></g></P>)}
            <T y={262} s={14}>{['zdravý', 'přenašeč', 'nemocný'][n]}</T>
          </g>
        ))}
        <rect x={132} y={278} width={13} height={9} rx={2} fill={BAD} /><T x={152} y={287} s={13} a="start">změněné písmeno</T>
      </S>
      <S i={i} at="5">
        <path d="M24 106H376M24 194H376" stroke="var(--backbone)" strokeWidth={9} strokeLinecap="round" />
        {seq(10).map((k) => {
          const hurt = k % 3 === 1;
          return (
            <g key={k} transform={`translate(${42 + k * 35} 150)`}>
              <path d="M0-39V39" stroke="var(--accent)" strokeWidth={9} strokeLinecap="round" />
              {hurt && <g className="f-gone" style={{ animationDuration: `${1.6 + k * 0.42}s` }}><rect x={-10} y={-37} width={20} height={74} fill="var(--surface)" /><path d="M0-39V-12l-8 8M0 39V12l8-8" fill="none" stroke={BAD} strokeWidth={8} strokeLinecap="round" /></g>}
              {hurt && <Mark ok y={66} r={12} d={1500 + k * 420} />}
            </g>
          );
        })}
        <P x={356} y={76} from={[-320, 0]} ms={5200} d={600}><g className="f-bob" style={{ animationDuration: '.5s' }}><path d="M-6-22a12 12 0 1 0 12 0v11h-12zM-4 0h8v28h-8z" transform="rotate(200)" fill="var(--warn)" stroke="var(--warn)" strokeWidth={3} strokeLinejoin="round" /></g></P>
        <T x={200} y={266} s={14}>když oprava selže a chyba se zkopíruje, je to mutace</T>
      </S>
      <S i={i} at="6">
        {seq(105).map((k) => <circle key={k} className="f-fade" style={{ animationDelay: `${(k % 15) * 40}ms` }} cx={46 + (k % 15) * 22} cy={62 + Math.floor(k / 15) * 25} r={8.5} fill={k === 68 ? 'var(--good)' : [8, 19, 41, 50, 77, 94].includes(k) ? BAD : 'var(--film-grey)'} />)}
        {([[56, 'nic neudělá', 'var(--film-grey)'], [182, 'škodí', BAD], [272, 'pomůže', 'var(--good)']] as const).map(([x, label, c]) => <g key={label}><circle cx={x} cy={256} r={8} fill={c} /><T x={x + 14} y={261} s={14} a="start">{label}</T></g>)}
      </S>
    </>
  );
}

const film: FilmDef = {
  scenes: [
    { say: 'Mutace je trvalá změna v DNA.', terms: [['mutace', 'mutace']], covers: [1], see: 'zmen-bazi-sleduj-bilkovinu' },
    { say: 'Jediné písmeno může změnit smysl. Nebo taky skoro nic.', act: 'Jiný překlep', terms: [['bodova-mutace', 'záměna']], covers: [2], see: 'zmen-bazi-sleduj-bilkovinu' },
    { say: 'Když písmeno přibude nebo zmizí, rozsype se všechno za ním.', act: 'Přidat nebo ubrat', terms: [['posun-ramce', 'posun čtecího rámce']], covers: [2], see: 'zmen-bazi-sleduj-bilkovinu' },
    { say: 'Někdy se pohne celý kus chromozomu.', act: 'Jiná změna', terms: [['delece', 'delece'], ['inverze', 'inverze'], ['translokace', 'translokace']], covers: [1], see: 'kdyz-se-pohnou-cele-kusy-chromozomu' },
    { say: 'Tady stačí jedno písmeno. Kdo ho má dvakrát, onemocní.', terms: [['srpkovita-anemie', 'srpkovitá anémie']], covers: [3], see: 'od-jedne-baze-k-nemocne-krvince' },
    { say: 'DNA se kazí pořád. Buňka ji opraví desetitisíckrát denně.', terms: [['oprava-dna', 'oprava DNA']], covers: [4], see: 'dna-se-kazi-porad-a-porad-se-opravuje' },
    { say: 'Většina mutací nic neudělá. Některé škodí, vzácně pomohou.', covers: [5], see: 'vetsina-mutaci-nic-nedela' },
  ],
  Stage,
};
export default film;
