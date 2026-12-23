import type { CSSProperties } from 'react';
import { Arrow, B, Blood, Bulb, Helix, Mark, P, Person, S, Strand, T, Tag, seq } from './kit';
import type { FilmDef, StageProps } from './types';

const BAD = 'var(--bad)';
const EDIT = 'var(--film-light)';

/** Nůžky ostřím dolů. */
const Scissors = () => (
  <g transform="rotate(180)">
    {[1, -1].map((side) => (
      <g key={side} className="f-snip" style={{ '--snip': `${side * 17}deg` } as CSSProperties}>
        <path d={side > 0 ? 'M-5 4L0-62L6 4z' : 'M-6 4L0-62L5 4z'} fill="#9fb0bc" stroke="#5b6b78" strokeWidth={2} strokeLinejoin="round" /><circle cx={side * -13} cy={26} r={13} fill="none" stroke={BAD} strokeWidth={7} />
      </g>
    ))}
    <circle r={4} fill="#5b6b78" />
  </g>
);

const Drop = ({ x, y, d }: { x: number; y: number; d: number }) => <P x={x} y={y} cls="f-pop" d={d}><circle r={8} fill="#ffe2a0" stroke="#d99a2b" strokeWidth={2} /><path d="M-4 0q2-3 4 0t4 0" fill="none" stroke="var(--accent)" strokeWidth={2} /></P>;

function Stage({ i, taps }: StageProps) {
  const treated = taps[4] % 2 === 0;
  const lab = taps[5] % 2 === 0;
  const embryo = taps[6] % 2 === 1;
  return (
    <>
      <S i={i} at="0">
        <P x={102} y={196} from={[13, 0]} d={500}><Helix w={176} amp={34} turn={88} /></P><P x={298} y={196} from={[-13, 0]} d={500}><Helix w={176} amp={34} turn={88} /></P>
        <P x={200} y={112} s={1.15}><Scissors /></P>
      </S>
      <S i={i} at="1">
        <Strand seq="GATTACAGTC" x={200} y={112} gap={33} s={28} rail={-1} />
        <P from={[0, 74]} ms={1500} d={300}><path d="M36 182q-26-34 8-52h312q34 18 8 52z" fill="#8a7bd8" fillOpacity={0.22} stroke="#8a7bd8" strokeWidth={3} strokeLinejoin="round" /><Strand seq="CUAAUGUCAG" x={200} y={152} gap={33} s={28} rail={1} /></P>
        <P x={200} y={236} cls="f-pop" d={1900}><Tag s={16} c="var(--good)" ink="var(--surface)">sedí</Tag></P><T x={64} y={214} s={14} a="start">krátká RNA</T><T x={36} y={82} s={14} a="start">DNA</T>
      </S>
      <S i={i} at="2-3">
        <P x={98} y={150} from={[-20, 0]} d={300} key={`l${i}`}><Strand seq="GATT" gap={38} s={33} rail={1} /></P><P x={302} y={150} from={[20, 0]} d={300} key={`r${i}`}><Strand seq="ACAG" gap={38} s={33} rail={1} /></P>
      </S>
      <S i={i} at="2">
        <P x={200} y={150} cls="f-pop" d={1200}><B b="T" s={33} /><rect x={-22} y={-22} width={44} height={44} rx={12} fill="none" stroke={BAD} strokeWidth={4.5} /></P>
        <P x={200} y={84}><g className="f-gone"><Bulb on s={1.2} /></g></P><P x={200} y={84} cls="f-fade" d={1500}><Bulb on={false} s={1.2} /></P>
        <T x={200} y={222} s={15} b>vloudí se chyba, gen zhasne</T>
      </S>
      <S i={i} at="3">
        <P from={[0, 60]} d={500}><path d="M66 222H334" stroke="var(--good)" strokeWidth={6} strokeLinecap="round" /><Strand seq="TAAGTGT" x={200} y={200} gap={38} s={33} /></P>
        <P x={200} y={150} cls="f-pop" d={1500}><B b="C" s={33} /><rect x={-22} y={-22} width={44} height={44} rx={12} fill="none" stroke="var(--good)" strokeWidth={4.5} /></P>
        <P x={200} y={84} cls="f-fade" d={1700}><Bulb on s={1.2} /></P><T x={200} y={252} s={15} b>předloha</T>
      </S>
      <S i={i} at="4">
        <P x={84} y={140} s={1.55}><Person who="k" long c="var(--accent)" mood={treated ? 'ok' : 'sad'} /></P><P key={String(treated)} x={84} y={226} cls="f-pop"><Tag s={15} c={treated ? 'var(--good)' : BAD} ink="var(--surface)">{treated ? 'po léčbě' : 'před léčbou'}</Tag></P>
        <path d="M172 118H388M172 234H388" stroke="var(--film-blood)" strokeWidth={8} strokeLinecap="round" /><rect x={172} y={118} width={216} height={116} fill="var(--film-blood)" fillOpacity={0.08} />
        {seq(7).map((k) => <P key={`${treated}${k}`} x={200 + (k % 4) * 52 + (k > 3 ? 22 : 0)} y={150 + (k > 3 ? 52 : 0)} r={treated ? 0 : k * 47} cls="f-pop" d={k * 80}><Blood sickle={!treated && k % 3 !== 1} s={1.05} /></P>)}
        <P x={204} y={78} s={0.95}><Bulb on={treated} /></P><T x={234} y={76} s={14} a="start">hemoglobin z doby</T><T x={234} y={93} s={14} a="start">před narozením</T>
      </S>
      <S i={i} at="5">
        <P x={76} y={150} s={1.5}><Person who="m" c="var(--film-cloth)" /></P>
        <g key={String(lab)}>
          {lab ? (
            <>
              <Arrow from={[120, 100]} to={[252, 84]} bend={-26} c="var(--film-blood)" w={6} /><Arrow from={[252, 214]} to={[126, 212]} bend={-26} c="var(--good)" w={6} d={1300} />
              <P x={316} y={150} cls="f-pop" d={500}><path d="M-16-64h32v44l34 66a10 10 0 0 1-9 14h-82a10 10 0 0 1-9-14l34-66z" fill="var(--surface)" stroke="var(--ink-2)" strokeWidth={4} strokeLinejoin="round" /><path d="M-32 14h64l16 32a6 6 0 0 1-6 9h-84a6 6 0 0 1-6-9z" fill="var(--film-blood)" fillOpacity={0.25} />{seq(5).map((k) => <P key={k} x={-24 + k * 12} y={36 + (k % 2) * 9} cls="f-pop" d={900 + k * 120}><circle r={7} fill={EDIT} stroke="#d99a2b" strokeWidth={2} /></P>)}</P>
              <T x={316} y={246} s={15} b>v laboratoři</T>
            </>
          ) : (
            <>
              <rect x={170} y={58} width={48} height={64} rx={9} fill="var(--surface-2)" stroke="var(--ink-2)" strokeWidth={3} />{seq(4).map((k) => <Drop key={k} x={184 + (k % 2) * 20} y={80 + Math.floor(k / 2) * 24} d={k * 100} />)}
              <path d="M194 122v34q0 20-24 20h-46" fill="none" stroke="var(--ink-3)" strokeWidth={4} strokeLinecap="round" /><Arrow from={[232, 150]} to={[262, 150]} w={5} d={600} />
              <P x={324} y={150} s={1.3} cls="f-pop" d={800}><path d="M-42-6c10-20 52-26 80-10c8 5 6 17-6 23c-14 8-24 6-34 16c-10 8-32 6-40-9c-4-8-4-14 0-20z" fill="#a8553f" /></P>{seq(5).map((k) => <Drop key={`j${k}`} x={296 + k * 14} y={142 + (k % 2) * 12} d={1200 + k * 120} />)}
              <T x={324} y={212} s={15} b>rovnou do jater</T><T x={194} y={46} s={14}>kapénky</T>
            </>
          )}
        </g>
      </S>
      <S i={i} at="6">
        <g key={String(embryo)}>
          <path d="M200 96V130M104 130H296M104 130V160M296 130V160M104 196V214M56 214H152M56 214V236M152 214V236M296 196V214M248 214H344M248 214V236M344 214V236" fill="none" stroke="var(--ink-3)" strokeWidth={2.5} />
          {embryo
            ? <P x={200} y={78} cls="f-pop"><circle r={27} fill={EDIT} fillOpacity={0.5} stroke="#d99a2b" strokeWidth={3} />{[[-9, -7], [9, -7], [-9, 9], [9, 9]].map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r={9} fill={EDIT} stroke="#d99a2b" strokeWidth={2} />)}</P>
            : <P x={200} y={78} s={1.05} cls="f-pop"><Person who="m" c={EDIT} /></P>}
          {[104, 296].map((x, k) => <P key={x} x={x} y={176} s={0.85} cls="f-pop" d={500 + k * 100}><Person who={k ? 'm' : 'f'} c={embryo ? EDIT : 'var(--film-cloth)'} /></P>)}
          {[56, 152, 248, 344].map((x, k) => <P key={x} x={x} y={250} s={0.72} cls="f-pop" d={900 + k * 100}><Person who="k" long={k % 2 === 0} c={embryo ? EDIT : 'var(--film-cloth)'} /></P>)}
          <T x={250} y={74} s={15} b a="start">{embryo ? 'embryo' : 'tělo'}</T><T x={250} y={93} s={14} a="start">{embryo ? 'v Evropě zakázané' : 'děti ji nezdědí'}</T><Mark ok={!embryo} x={140} y={78} r={15} d={1200} />
        </g>
      </S>
    </>
  );
}

const film: FilmDef = {
  scenes: [
    { say: 'CRISPR jsou nůžky, které přestřihnou DNA.', terms: [['crispr', 'CRISPR']], covers: [1], see: 'genove-nuzky' },
    { say: 'Na místo je dovede krátká RNA, která tam přesně sedí.', terms: [['vodici-rna', 'vodicí RNA'], ['pam', 'signál PAM']], covers: [1], see: 'genove-nuzky' },
    { say: 'Buňka střih slepí, většinou s chybou. Gen přestane fungovat.', terms: [['nhej-hdr', 'oprava střihu']], covers: [2], see: 'genove-nuzky' },
    { say: 'Vzácněji ho opraví přesně podle předlohy.', terms: [['nhej-hdr', 'oprava podle předlohy']], covers: [2], see: 'genove-nuzky' },
    { say: 'První lék znovu zapne hemoglobin miminek. Krvinky se pak nekroutí.', act: 'Před léčbou a po ní', terms: [['srpkovita-anemie', 'srpkovitá anémie']], covers: [3], see: 'lecba-ktera-uz-funguje' },
    { say: 'Buňky se upraví v laboratoři. Nebo lék doputuje rovnou do jater.', act: 'Druhá cesta', covers: [4], see: 'lecba-ktera-uz-funguje' },
    { say: 'Úprava těla skončí s tebou. Úpravu embrya by zdědily i děti.', act: 'Tělo, nebo embryo', terms: [['zarodecna-uprava', 'úprava embrya']], covers: [5], see: 'kde-jsou-hranice' },
  ],
  Stage,
};
export default film;
