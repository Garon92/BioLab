import { createRng } from '@/lib/random';
import { Arrow, DAD, Mark, MOM, P, Person, S, T, Tag, seq } from './kit';
import type { FilmDef, StageProps } from './types';

const CA = 'var(--film-light)';
const CB = '#6fb7f0';
type Group = '0' | 'A' | 'B' | 'AB';
const GROUPS: readonly Group[] = ['A', 'B', 'AB', '0'];

/** Krvinka se značkami. A kolečko, B čtvereček, Rh malý trojúhelník. */
function Red({ g, rh, s = 1, n = 12 }: { g: Group; rh?: boolean; s?: number; n?: number }) {
  const a = g.includes('A');
  const b = g.includes('B');
  return (
    <g transform={`scale(${s})`}>
      {(a || b) && seq(n).map((k) => {
        const square = b && (!a || k % 2 === 1);
        return (
          <g key={k} transform={`rotate(${(k * 360) / n}) translate(0 -52)`}>
            <path d="M0 6V-6" stroke="var(--ink-2)" strokeWidth={3} />
            {square ? <rect x={-7} y={-19} width={14} height={14} rx={2.5} fill={CB} stroke="#142333" strokeWidth={1.5} /> : <circle cy={-12} r={8} fill={CA} stroke="#142333" strokeWidth={1.5} />}
          </g>
        );
      })}
      {rh && seq(6).map((k) => <g key={k} transform={`rotate(${k * 60 + 15}) translate(0 -50)`}><path d="M-8 2L0-15L8 2z" fill="#c4b3ff" stroke="#142333" strokeWidth={1.5} strokeLinejoin="round" /></g>)}
      <circle r={50} fill="var(--film-blood)" /><circle r={24} fill="var(--film-blood-in)" />
    </g>
  );
}

/** Protilátka: ypsilon, které sedne na cizí značku. */
const Anti = ({ c }: { c: string }) => <path d="M0 16V0L-11-12M0 0L11-12" fill="none" stroke={c} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" />;

const Drop = ({ c, s = 1 }: { c: string; s?: number }) => <path transform={`scale(${s})`} d="M0-24C10-9 17 0 17 9a17 17 0 0 1-34 0C-17 0-10-9 0-24z" fill={c} />;

const RED = 'var(--film-blood)';
const PLASMA = '#e8b64c';

function Star({ x, label, out, c, ink }: { x: number; label: string; out: boolean; c: string; ink: string }) {
  return (
    <g transform={`translate(${x} 158)`}>
      {seq(8).map((k) => {
        const a = (k * Math.PI) / 4 + Math.PI / 8;
        const near = [Math.cos(a) * 40, Math.sin(a) * 40] as const;
        const far = [Math.cos(a) * 66, Math.sin(a) * 66] as const;
        return <g key={k}><Arrow from={out ? near : far} to={out ? far : near} c={c} w={3.5} d={300 + k * 70} /><P x={Math.cos(a) * 82} y={Math.sin(a) * 82}><circle r={9} fill="var(--film-grey)" /></P></g>;
      })}
      <Drop c={c} s={1.7} /><T y={18} s={19} b c={ink}>{label}</T>
    </g>
  );
}

function Stage({ i, taps, seed }: StageProps) {
  const g = GROUPS[taps[0] % 4];
  const rh = taps[1] % 2 === 0;
  const kids = seq(Math.min(taps[5], 23) + 1).map((k) => createRng(seed + k * 211));
  const drawn = kids.map((r) => [r.chance(0.5) ? 'A' : '0', r.chance(0.5) ? 'B' : '0'] as const);
  const [m, d] = drawn[drawn.length - 1];
  const group = (x: string, y: string) => (x + y).replace(/0/g, '') || '0';
  const tally = GROUPS.map((name) => [name, drawn.filter(([x, y]) => group(x, y) === name).length] as const);
  return (
    <>
      <S i={i} at="0">
        <g key={g}><P x={132} y={166} cls="f-pop"><Red g={g} s={1.45} /></P><P x={308} y={158} cls="f-pop" d={300}><T s={70} b c={RED}>{g}</T></P></g>
        <T x={308} y={196} s={14}>krevní skupina</T>
        <circle cx={268} cy={240} r={8} fill={CA} stroke="#142333" strokeWidth={1.5} /><T x={282} y={245} s={14} a="start">A</T><rect x={312} y={233} width={14} height={14} rx={2.5} fill={CB} stroke="#142333" strokeWidth={1.5} /><T x={334} y={245} s={14} a="start">B</T>
      </S>
      <S i={i} at="1">
        <g key={String(rh)}><P x={132} y={166} cls="f-pop"><Red g="A" rh={rh} s={1.45} /></P><P x={308} y={158} cls="f-pop" d={300}><T s={70} b c={RED}>{rh ? 'A+' : 'A−'}</T></P></g>
        <path d="M-8 2L0-15L8 2z" transform="translate(256 240)" fill="#c4b3ff" stroke="#142333" strokeWidth={1.5} strokeLinejoin="round" /><T x={272} y={241} s={14} a="start">značka Rh</T>
        <T x={308} y={196} s={14}>{rh ? 'značku má' : 'značka chybí'}</T>
      </S>
      <S i={i} at="2">
        <P x={70} y={150} s={1.2}><Person who="m" c="var(--film-cloth)" /></P><Tag x={70} y={222} c={RED} ink="#ffffff" s={15}>skupina A</Tag>
        <P x={286} y={158} from={[90, 0]}><Red g="B" s={1.05} /></P>
        {seq(6).map((k) => { const a = (k * Math.PI) / 3 + 0.26; return <P key={k} x={286 + Math.cos(a) * 88} y={158 + Math.sin(a) * 88} r={(a * 180) / Math.PI - 90} from={[0, 60]} d={700 + k * 90}><Anti c="var(--accent)" /></P>; })}
        <T x={286} y={284} s={14}>cizí krvinka B a protilátky</T>
      </S>
      <S i={i} at="3">
        <Star x={104} label="0−" out c={RED} ink="#ffffff" /><Star x={296} label="AB+" out={false} c={RED} ink="#ffffff" />
        <T x={104} y={276} s={15}>dá všem</T><T x={296} y={276} s={15}>vezme od všech</T>
      </S>
      <S i={i} at="4">
        <Star x={104} label="AB" out c={PLASMA} ink="#142333" /><Star x={296} label="0" out={false} c={PLASMA} ink="#142333" />
        <T x={104} y={276} s={15}>dá všem</T><T x={296} y={276} s={15}>vezme od všech</T>
      </S>
      <S i={i} at="5">
        <P x={62} y={92}><Person who="f" c={MOM} /></P><P x={338} y={92}><Person who="m" c={DAD} /></P>
        {([[118, 'A', MOM, m], [282, 'B', DAD, d]] as const).map(([x, letter, c, now]) => [letter, '0'].map((v, k) => (
          <g key={x + v} className="f-c" opacity={now === v ? 1 : 0.3} transform={`translate(${x + (x < 200 ? k * 38 : k * -38)} 92)`}><circle r={17} fill={c} /><text y={6} textAnchor="middle" style={{ fontSize: 17, fontWeight: 760, fill: 'var(--surface)' }}>{v}</text></g>
        )))}
        <g key={taps[5]}>
          <Arrow from={[m === 'A' ? 122 : 158, 116]} to={[182, 156]} c={MOM} w={5} /><Arrow from={[d === 'B' ? 278 : 242, 116]} to={[218, 156]} c={DAD} w={5} />
          <P x={200} y={190} cls="f-pop" d={400}><Person who="k" c={RED} /></P><P x={270} y={196} cls="f-pop" d={600}><T s={30} b c={RED}>{group(m, d)}</T></P>
        </g>
        {tally.map(([name, n], k) => <T key={name} x={80 + k * 80} y={274} s={16} b={n > 0} c={n ? 'var(--ink)' : 'var(--ink-3)'}>{`${name}: ${n}×`}</T>)}
      </S>
      <S i={i} at="6">
        <P x={128} y={130} s={1.75}><Person who="f" c={MOM} /></P><P x={128} y={190} cls="f-pop" d={300}><circle r={27} fill="var(--surface)" stroke={MOM} strokeWidth={3} /><g transform="scale(.62)"><Person who="b" c="var(--accent)" /></g></P>
        <T x={52} y={116} s={24} b>Rh−</T><T x={186} y={218} s={18} b a="start">Rh+</T>
        <P x={222} y={138} from={[70, 0]} d={700}>
          <path d="M0 0h22M22-9h52v18h-52zM74 0h20M94-9v18" fill="var(--surface)" stroke="var(--ink-2)" strokeWidth={4} strokeLinejoin="round" strokeLinecap="round" /><rect x={25} y={-6} width={30} height={12} fill="var(--accent)" />
        </P>
        <P x={330} y={200} cls="f-pop" d={1500}><g transform="scale(.95)"><Person who="b" c="var(--good)" /></g><Mark ok x={20} y={22} r={11} d={1800} /></P><T x={330} y={264} s={14}>další dítě</T><T x={330} y={281} s={14}>v bezpečí</T>
        <T x={272} y={112} s={14}>injekce anti-D</T>
      </S>
    </>
  );
}

const film: FilmDef = {
  scenes: [
    { say: 'Krvinky mají na povrchu značky: A, B, obě, nebo žádnou.', act: 'Jiná skupina', terms: [['krevni-skupina', 'krevní skupina']], covers: [1], see: 'kdo-muze-darovat-komu' },
    { say: 'Plus znamená, že máš ještě značku Rh. Minus, že chybí.', act: 'Plus, nebo minus', terms: [['rh-faktor', 'Rh faktor']], covers: [1], see: 'kdo-muze-darovat-komu' },
    { say: 'Značku, kterou tělo nezná, napadne.', covers: [1], see: 'kdo-muze-darovat-komu' },
    { say: 'Krvinky 0− můžou komukoli. AB+ je vezme od každého.', covers: [2], see: 'kdo-muze-darovat-komu' },
    { say: 'U plazmy je to obráceně.', covers: [3], see: 'kdo-muze-darovat-komu' },
    { say: 'Skupinu dávají oba rodiče. Nula se umí schovat.', act: 'Další dítě', terms: [['kodominance', 'A a B'], ['recesivni', 'nula']], covers: [4], see: 'po-kom-mam-krevni-skupinu' },
    { say: 'Máma Rh− s dítětem Rh+ dostane injekci. Chrání další dítě.', terms: [['hemolyticka-nemoc', 'proč']], covers: [5], see: 'rh-faktor-a-tehotenstvi' },
  ],
  Stage,
};
export default film;
