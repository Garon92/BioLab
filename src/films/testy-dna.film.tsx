import { Arrow, B, DAD, Helix, Mark, Mini, MOM, P, Person, S, T, Tag, seq, type Letter } from './kit';
import type { FilmDef, StageProps } from './types';

const READ = 'var(--accent)';
const OFF = 'var(--film-grey)';
const BAD = 'var(--bad)';
const YELLOW = 'var(--film-light)';

const COLS = 24;
const CELLS = COLS * 11;
const at = (k: number) => [(k % COLS) * 13.4, Math.floor(k / COLS) * 13.4] as const;
const boxes = (list: readonly number[], size = 11) => list.map((k) => { const [x, y] = at(k); const o = (11 - size) / 2; return `M${x + o} ${y + o}h${size}v${size}h${-size}z`; }).join('');
const ALL = seq(CELLS);
/** co který test přečte: vybraná písmena, recepty (1–2 %), skoro všechno */
const TESTS = [
  { name: 'čip', note: 'jen předem vybraná písmena', lit: ALL.filter((k) => (k * 29) % 17 === 3), size: 4 },
  { name: 'exom', note: 'jen recepty na bílkoviny, 1–2 %', lit: [53, 54, 139, 220], size: 11 },
  { name: 'celý genom', note: 'skoro všechno', lit: ALL.filter((k) => ![0, 1, 130, 131, 132, 263].includes(k)), size: 11 },
];

const REGIONS = ['střední Evropa', 'východní Evropa', 'sever Evropy', 'jih Evropy'];
const FIRMS = [[52, 27, 14, 7], [38, 41, 6, 15], [64, 18, 18, 0]];

function Stage({ i, taps }: StageProps) {
  const test = TESTS[taps[0] % 3];
  const firm = taps[4] % 3;
  const row = 'GATCACAGTTC';
  const open = (k: number) => k < 3 || (k > 4 && k < 7) || k > 8;
  return (
    <>
      <S i={i} at="0">
        <g transform="translate(40 58)"><path d={boxes(ALL)} fill={OFF} opacity={0.6} /><path key={test.name} className="f-fade" d={boxes(test.lit, test.size)} fill={READ} /></g>
        <T x={200} y={238} s={22} b>{test.name}</T><T x={200} y={262} s={15}>{test.note}</T>
      </S>
      <S i={i} at="1">
        {[[0, 3], [5, 2], [9, 2]].map(([from, n]) => <P key={from} x={36 + from * 33} y={112} cls="f-pop" d={from * 90}><rect x={-18} y={-24} width={n * 33 + 3} height={48} rx={10} fill={READ} fillOpacity={0.16} stroke={READ} strokeWidth={3} /></P>)}
        {[...row].map((b, k) => <g key={k} opacity={open(k) ? 1 : k === 7 ? 1 : 0.32}><B b={b as Letter} x={35 + k * 33} y={112} s={27} /></g>)}
        <P x={266} y={112} cls="f-pop" d={1300}><rect x={-19} y={-19} width={38} height={38} rx={11} fill="none" stroke={BAD} strokeWidth={4.5} /></P><P x={266} y={160} cls="f-fade" d={1500}><T s={14} b c={BAD}>tuhle nečetl</T></P>
        <T x={86} y={160} s={14}>tohle test čte</T>
        <g transform="translate(200 224)"><rect x={-92} y={-28} width={184} height={58} rx={10} fill="var(--surface-2)" stroke="var(--line-strong)" strokeWidth={2} /><T y={-4} s={14}>výsledek testu</T><T y={18} s={17} b>nic nenalezeno</T></g>
      </S>
      <S i={i} at="2">
        {seq(48).map((k) => <Mini key={k} x={28 + (k % 6) * 19} y={68 + Math.floor(k / 6) * 24} s={0.95} c={[9, 27, 40].includes(k) ? YELLOW : OFF} />)}
        <Arrow from={[146, 152]} to={[180, 152]} w={5} d={300} />{seq(3).map((k) => <P key={k} x={218} y={92 + k * 58} s={1.9} cls="f-pop" d={600 + k * 120}><Mini c={YELLOW} /></P>)}
        <Arrow from={[256, 152]} to={[290, 152]} w={5} d={1100} />{seq(3).map((k) => <P key={k} x={330} y={92 + k * 58} s={1.9} cls="f-pop" d={1400 + k * 120}><Mini c={k === 1 ? BAD : 'var(--good)'} /></P>)}
        <T x={76} y={272} s={14}>všichni</T><T x={218} y={272} s={14}>podezření</T><T x={330} y={272} s={14}>jistota</T>
      </S>
      <S i={i} at="3">
        <P x={122} y={142} s={1.95}><Person who="f" c={MOM} /></P>
        <circle cx={122} cy={208} r={42} fill="var(--surface)" stroke={MOM} strokeWidth={3.5} /><P x={114} y={212} s={0.85}><Person who="b" c="var(--accent)" /></P>
        <P x={150} y={196} cls="f-pop" d={300}><path d="M-6-22c14 2 20 14 18 28c-2 12-10 18-18 18c-6-8 2-14 2-24s-8-12-2-22z" fill="#9b7bf0" /></P><T x={212} y={256} s={14}>placenta</T>
        <Arrow from={[176, 190]} to={[262, 152]} c="#9b7bf0" w={5} d={600} />
        <g transform="translate(306 146)"><rect x={-24} y={-72} width={48} height={140} rx={22} fill="var(--surface-2)" stroke="var(--line-strong)" strokeWidth={3} /><path d="M-21-20h42v64a21 21 0 0 1-42 0z" fill="var(--film-blood)" fillOpacity={0.3} />
          {seq(12).map((k) => <P key={k} x={-11 + (k % 3) * 11} y={-6 + Math.floor(k / 3) * 15} cls="f-pop" d={900 + k * 60}><rect x={-4} y={-2} width={9} height={4.5} rx={2.2} fill={k % 6 === 4 ? '#9b7bf0' : MOM} /></P>)}</g>
        <T x={306} y={240} s={14}>krev mámy</T>
      </S>
      <S i={i} at="4">
        <P x={78} y={136} s={1.5}><Person who="m" c="var(--accent)" /></P><P key={firm} x={78} y={230} cls="f-pop"><Tag s={16} c="var(--ink)" ink="var(--surface)">{`firma ${'ABC'[firm]}`}</Tag></P>
        {REGIONS.map((name, k) => <g key={name} transform={`translate(168 ${78 + k * 50})`}><T s={14} a="start">{name}</T><rect className="f-bar" y={8} width={FIRMS[firm][k] * 2.4} height={17} rx={6} fill={[READ, YELLOW, '#5aa9e6', '#ef7f6b'][k]} /><T x={200} y={22} s={16} b a="end">{`${FIRMS[firm][k]} %`}</T></g>)}
      </S>
      <S i={i} at="5">
        {([[66, 98, 'táta', 'm', '50 %', DAD], [334, 98, 'máma', 'f', '50 %', MOM], [66, 214, 'sourozenec', 'k', '50 %', READ], [334, 214, 'dítě', 'k', '50 %', READ], [200, 80, 'bratranec', 'm', '12,5 %', OFF]] as const).map(([x, y, name, who, share, c], k) => (
          <g key={name}>
            <path className="f-draw" style={{ animationDelay: `${300 + k * 200}ms` }} pathLength={1} d={`M200 182L${x} ${y}`} stroke={YELLOW} strokeWidth={share === '50 %' ? 9 : 4} strokeLinecap="round" />
            <P x={x} y={y} s={0.95}><Person who={who} c={c} /></P>{k < 4 ? <T x={x} y={y + 58} s={14}>{name}</T> : <T x={236} y={66} s={14} a="start">{name}</T>}<P x={(200 + x * 1.1) / 2.1} y={(182 + y * 1.1) / 2.1} cls="f-pop" d={600 + k * 200}><Tag s={13} c={YELLOW} ink="#142333">{share}</Tag></P>
          </g>
        ))}
        <P x={200} y={196} s={1.35}><Person who="k" long c="var(--ink-2)" /></P><T x={200} y={272} s={15} b>ty</T>
      </S>
      <S i={i} at="6">
        <P x={98} y={180} s={1.55}><Person who="m" c="var(--film-cloth)" /></P><P x={302} y={180} s={1.55} cls="f-pop" d={300}><Person who="f" c="#e9eef2" /><path d="M-9 8q-2 20 9 20t9-20" fill="none" stroke="var(--accent)" strokeWidth={3.5} strokeLinecap="round" /><circle cy={29} r={4} fill="var(--accent)" /></P>
        <P x={200} y={98} cls="f-pop" d={800}><path d="M-66-32h132a14 14 0 0 1 14 14v36a14 14 0 0 1-14 14h-22l22 26l-46-26h-86a14 14 0 0 1-14-14v-36a14 14 0 0 1 14-14z" fill="var(--accent-soft)" stroke="var(--accent)" strokeWidth={2.5} /><Helix w={92} amp={14} turn={46} thick={4} /></P>
        <T x={98} y={262} s={14}>ty</T><T x={302} y={262} s={14}>klinický genetik</T><Mark ok x={346} y={224} r={14} d={1200} />
      </S>
    </>
  );
}

const film: FilmDef = {
  scenes: [
    { say: 'Testy DNA čtou různě velký kus.', act: 'Jiný test', terms: [['dna-cip', 'čip'], ['exom', 'exom'], ['sekvenovani', 'celý genom']], covers: [1], see: 'cip-exom-nebo-cely-genom' },
    { say: 'Co test nepřečte, to nenajde.', terms: [['pokryti', 'pokrytí']], covers: [1], see: 'cip-exom-nebo-cely-genom' },
    { say: 'Screening jen vytipuje, koho vyšetřit znovu.', terms: [['screening', 'screening'], ['prediktivni-hodnota', 'kolik podezření sedí']], covers: [2], see: 'test-z-krve-tehotne-zeny' },
    { say: 'Test z krve těhotné čte DNA placenty, ne dítěte.', terms: [['nipt', 'NIPT']], covers: [2], see: 'test-z-krve-tehotne-zeny' },
    { say: 'Původ je jen odhad. Jiná firma dá jiná čísla.', act: 'Jiná firma', terms: [['polygenni-skore', 'polygenní skóre']], covers: [3], see: 'puvod-skore-a-prenaseci-a-kde-maji-testy-meze' },
    { say: 'Tvoje DNA prozradí něco i o příbuzných.', terms: [['sdilena-dna', 'sdílená DNA']], covers: [4], see: 'puvod-skore-a-prenaseci-a-kde-maji-testy-meze' },
    { say: 'S vážným výsledkem pomůže lékař genetik.', terms: [['geneticke-poradenstvi', 'genetické poradenství']], covers: [4], see: 'puvod-skore-a-prenaseci-a-kde-maji-testy-meze' },
  ],
  Stage,
};
export default film;
