import { A, Arrow, Cell, DAD, MOM, P, Person, Rod, S, Sperm, SpermBig, T, Tag, seq } from './kit';
import type { FilmDef, StageProps } from './types';

const YELLOW = 'var(--film-light)';

/** Mitochondrie: fazolka se záhyby. */
function Mito({ x, y, r = 0, d }: { x: number; y: number; r?: number; d: number }) {
  return (
    <P x={x} y={y} r={r} cls="f-pop" d={d}>
      <rect x={-15} y={-8} width={30} height={16} rx={8} fill="#f3a05a" stroke="#c9702a" strokeWidth={2} />
      <path d="M-9-4v6M-3 5v-6M3-4v6M9 5v-6" stroke="#c9702a" strokeWidth={2} strokeLinecap="round" />
    </P>
  );
}

const Set23 = ({ x, last }: { x: number; last: 'X' | 'XY' }) => (
  <g transform={`translate(${x} 0)`}>
    {seq(22).map((k) => <P key={k} x={-66 + (k % 11) * 13.2} y={-20 + Math.floor(k / 11) * 34} cls="f-pop" d={k * 25}><Rod h={30 - k * 0.7} w={7} segs={[last === 'X' ? MOM : DAD]} /></P>)}
  </g>
);

function Stage({ i, taps }: StageProps) {
  const age = 20 + Math.min(taps[6], 5) * 10;
  // průměr podle Jónsson a kol. 2017: asi 1,5 nové změny od otce za každý rok jeho věku
  const fresh = Math.round(age * 1.51 + 6);
  return (
    <>
      <A i={i} at={{ 0: [164, 162, 1.12], 1: [104, 118, 0.62], 2: [136, 164, 1.12] }}><Cell r={104} c={MOM} nucleus={0} />{i === 0 && <circle r={26} fill={MOM} fillOpacity={0.3} />}</A>
      <A i={i} at={{ 0: [322, 162, 0.42], 1: [296, 118, 1] }}>{i === 0 ? <Sperm /> : <SpermBig />}</A>
      <S i={i} at="0"><T x={322} y={196} s={14}>spermie</T><T x={164} y={168} s={14}>vajíčko</T></S>
      <S i={i} at="1">
        <g transform="translate(104 118) scale(.72)"><Set23 x={0} last="X" /></g><g transform="translate(296 118) scale(.5)"><Set23 x={0} last="XY" /></g>
        <T x={104} y={222} s={17} b>22 + X</T><T x={296} y={258} s={17} b>22 + X nebo Y</T>
      </S>
      <S i={i} at="2">
        <P x={136} y={164}><circle r={28} fill={MOM} fillOpacity={0.28} /></P>
        {[[74, 110, 20], [118, 92, -30], [176, 98, 40], [214, 142, -20], [208, 200, 30], [160, 236, 10], [104, 230, -25], [62, 186, 60], [56, 146, -50]].map(([x, y, r], k) => <Mito key={k} x={x} y={y} r={r} d={200 + k * 90} />)}
        {[[90, 144], [186, 170], [130, 212], [150, 122], [88, 206]].map(([x, y], k) => <P key={k} x={x} y={y} cls="f-pop" d={700 + k * 90}><circle r={8} fill={YELLOW} stroke="var(--warn)" strokeWidth={1.5} /></P>)}
        <P x={334} y={120} s={1.05} from={[60, 0]} d={600}><g transform="rotate(180)"><Sperm /></g></P>
        <T x={330} y={156} s={14}>jádro a startér</T>
        <P x={276} y={222}><Mito x={0} y={0} d={0} /></P><T x={296} y={227} s={13} a="start">mitochondrie</T>
        <circle cx={276} cy={250} r={7} fill={YELLOW} stroke="var(--warn)" strokeWidth={1.5} /><T x={296} y={255} s={13} a="start">zásoby</T>
      </S>
      <S i={i} at="3">
        <path d="M36 236H364" stroke="var(--line-strong)" strokeWidth={6} strokeLinecap="round" />
        <P x={66} y={176} s={0.95} cls="f-pop"><Person who="b" c={MOM} /></P><P x={196} y={162} s={1.15} cls="f-pop" d={700}><Person who="f" c={MOM} /></P><P x={330} y={162} s={1.15} cls="f-pop" d={1400}><Person who="f" c={MOM} hair="#a9a29c" /></P>
        <path className="f-draw" style={{ animationDuration: '2.2s' }} pathLength={1} d="M66 236H330" stroke={MOM} strokeWidth={6} strokeLinecap="round" />
        <T x={66} y={262} s={14}>před narozením</T><T x={196} y={262} s={14}>od puberty</T><T x={330} y={262} s={14}>kolem 50 let</T>
        {seq(3).map((k) => <P key={k} x={66 + (k - 1) * 22} y={108} cls="f-pop" d={200 + k * 80}><circle r={9} fill={MOM} fillOpacity={0.25} stroke={MOM} strokeWidth={2} /></P>)}
        {seq(2).map((k) => <P key={k} x={196 + (k - 0.5) * 24} y={88} cls="f-pop" d={900 + k * 80}><circle r={9} fill={MOM} fillOpacity={0.25} stroke={MOM} strokeWidth={2} /></P>)}
      </S>
      <S i={i} at="4">
        <P x={78} y={150} s={1.5}><Person who="m" c={DAD} /></P>
        <clipPath id="pas-spermii"><rect x={140} y={70} width={250} height={160} /></clipPath>
        <g clipPath="url(#pas-spermii)">{seq(15).map((k) => <g key={k} className="f-swim" style={{ animationDelay: `${-((k * 7) % 15) * 0.42}s` }}><g transform={`translate(150 ${90 + (k % 5) * 30})`}><Sperm /></g></g>)}</g>
        <T x={264} y={262} s={15}>jedna várka zraje asi 70 dní</T>
      </S>
      <S i={i} at="5">
        <path d="M200 52V276" stroke="var(--line)" strokeWidth={2} />
        <P x={100} y={84}><Cell r={28} c={DAD} /></P><P x={300} y={84}><Cell r={28} c={MOM} /></P>
        <Arrow from={[100, 120]} to={[100, 146]} d={300} /><Arrow from={[300, 120]} to={[300, 146]} d={300} />
        {seq(4).map((k) => <P key={k} x={42 + k * 39} y={196} r={-90} cls="f-pop" d={600 + k * 130}><Sperm /></P>)}
        <P x={286} y={204} cls="f-pop" d={700}><Cell r={46} c={MOM} /></P>
        {seq(3).map((k) => <P key={k} x={352} y={176 + k * 26} cls="f-pop" d={1200 + k * 130}><Cell r={8} c="var(--film-grey)" nucleus={0} /></P>)}
      </S>
      <S i={i} at="6">
        <P x={92} y={150} s={1.55}><Person who="m" c={DAD} hair={age >= 50 ? '#b9b2ab' : age >= 40 ? '#8d8178' : undefined} /></P>
        <T x={92} y={246} s={19} b>{age} let</T>
        <Tag x={274} y={74} s={14} c="var(--surface-2)" ink="var(--ink)">nové změny pro dítě</Tag>
        {seq(fresh).map((k) => <P key={`${age}-${k}`} x={178 + (k % 12) * 17.5} y={106 + Math.floor(k / 12) * 17.5} cls="f-pop" d={k * 9}><circle r={6.2} fill={k >= Math.round((age - 10) * 1.51 + 6) && taps[6] > 0 ? 'var(--bad)' : DAD} /></P>)}
        <T x={274} y={270} s={14}>{`od něj v průměru asi ${fresh}`}</T>
      </S>
    </>
  );
}

const film: FilmDef = {
  scenes: [
    { say: 'Vajíčko je obr, spermie trpaslík.', terms: [['gameta', 'pohlavní buňky']], covers: [2], see: 'obr-a-trpaslik' },
    { say: 'Obě nesou polovinu: 23 chromozomů.', terms: [['pohlavni-chromozomy', 'X a Y']], covers: [1], see: 'co-si-kazda-bunka-nese' },
    { say: 'Vajíčko přinese i mitochondrie a zásoby. Spermie skoro jen DNA.', terms: [['mitochondrialni-dna', 'mitochondrie']], covers: [2], see: 'co-si-kazda-bunka-nese' },
    { say: 'Vajíčka vznikla ještě před narozením. Pak desítky let čekají.', terms: [['oocyt', 'nezralé vajíčko']], covers: [3], see: 'vajicka-od-narozeni-spermie-porad-nove' },
    { say: 'Spermie vznikají pořád, od puberty do stáří.', terms: [['spermatogeneze', 'vznik spermií']], covers: [4], see: 'vajicka-od-narozeni-spermie-porad-nove' },
    { say: 'Z jedné buňky jsou čtyři spermie, ale jen jedno vajíčko.', terms: [['polove-telisko', 'pólová tělíska']], covers: [5], see: 'ctyri-spermie-nebo-jedno-vajicko' },
    { say: 'Čím starší táta, tím víc nových změn v DNA předá.', act: 'O 10 let starší', terms: [['de-novo', 'nové mutace']], covers: [4], see: 'vajicka-od-narozeni-spermie-porad-nove' },
  ],
  Stage,
};
export default film;
