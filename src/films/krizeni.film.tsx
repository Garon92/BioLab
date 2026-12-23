import { createRng } from '@/lib/random';
import { A, Arrow, DAD, MOM, P, Person, Rod, S, T, Tag, seq } from './kit';
import type { FilmDef, StageProps } from './types';

const GOOD = 'var(--film-light)';
const BAD = '#5b6b78';

/** Alela jako žeton: žlutá funguje, šedá ne. */
function Coin({ ok, r = 17, x = 0, y = 0 }: { ok: boolean; r?: number; x?: number; y?: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <circle className="f-c" r={r} fill={ok ? GOOD : BAD} stroke="var(--surface)" strokeWidth={2.5} />
      {!ok && <path d={`M${-r * 0.4}${-r * 0.4}L${r * 0.4} ${r * 0.4}M${r * 0.4}${-r * 0.4}L${-r * 0.4} ${r * 0.4}`} stroke="#fff" strokeWidth={3} strokeLinecap="round" />}
    </g>
  );
}

const CELL = 74;
/** Čtverec: řádky jsou vajíčka (máma), sloupce spermie (táta). První alela funguje, druhá ne. */
function Square({ x, y, lit, tint }: { x: number; y: number; lit?: number; tint?: boolean }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <P x={-46} y={CELL}><g transform="scale(.8)"><Person who="f" c={MOM} /></g></P>
      <P x={CELL} y={-52}><g transform="scale(.8)"><Person who="m" c={DAD} /></g></P>
      {[0, 1].map((k) => <g key={k}><Coin ok={!k} r={11} x={-14} y={CELL / 2 + k * CELL} /><Coin ok={!k} r={11} x={CELL / 2 + k * CELL} y={-14} /></g>)}
      {seq(4).map((k) => {
        const mom = k >> 1;
        const dad = k & 1;
        const sick = k === 3;
        return (
          <g key={k} transform={`translate(${dad * CELL} ${mom * CELL})`}>
            <rect className="f-c" x={2} y={2} width={CELL - 4} height={CELL - 4} rx={12} fill={tint ? (sick ? 'var(--bad)' : 'var(--good)') : 'var(--surface-2)'} fillOpacity={tint ? 0.22 : 1} stroke={lit === k ? 'var(--ink)' : 'var(--line-strong)'} strokeWidth={lit === k ? 5 : 1.5} />
            <Coin ok={!mom} r={14} x={CELL / 2 - 13} y={CELL / 2} /><Coin ok={!dad} r={14} x={CELL / 2 + 13} y={CELL / 2} />
          </g>
        );
      })}
    </g>
  );
}

const face = (sick: boolean, s: number) => <g transform={`scale(${s})`}><Person who="k" c={sick ? 'var(--bad)' : 'var(--good)'} mood={sick ? 'sad' : 'ok'} /></g>;

function Stage({ i, taps, seed }: StageProps) {
  const throws = seq(Math.min(taps[0], 40) + 1).map((k) => createRng(seed + k * 97).int(0, 3));
  const now = throws[throws.length - 1];
  const kids = seq(Math.min(taps[3], 23) + 1).map((k) => createRng(seed + 5000 + k * 131).int(0, 3));
  const last = kids[kids.length - 1];
  const sickKids = kids.filter((k) => k === 3).length;
  const fams = createRng(seed + 9000 + taps[4] * 57);
  const families = seq(4).map(() => seq(4).map(() => fams.chance(0.25)));
  return (
    <>
      <S i={i} at="0">
        <P x={92} y={98} s={1.25}><Person who="f" c={MOM} /></P><P x={308} y={98} s={1.25}><Person who="m" c={DAD} /></P>
        {([[92, now >> 1], [308, now & 1]] as const).map(([x, pick]) => [0, 1].map((k) => (
          <g key={`${x}${k}`} className="f-c" opacity={pick === k ? 1 : 0.28}><Coin ok={!k} x={x + (k ? 24 : -24)} y={176} /></g>
        )))}
        <g key={taps[0]}>
          <Arrow from={[92 + (now >> 1 ? 24 : -24), 200]} to={[172, 246]} c={MOM} w={5} /><Arrow from={[308 + (now & 1 ? 24 : -24), 200]} to={[228, 246]} c={DAD} w={5} />
          <P x={184} y={252} cls="f-pop" d={450}><Coin ok={!(now >> 1)} /></P><P x={216} y={252} cls="f-pop" d={550}><Coin ok={!(now & 1)} /></P>
        </g>
        <T x={200} y={288} s={14}>dítě</T><T x={200} y={104} s={14}>50 : 50</T>
      </S>
      <A i={i} at={{ 1: [140, 112], 2: [140, 112], 3: [84, 112] }}><Square x={0} y={0} tint={i > 1} lit={i === 3 ? last : undefined} /></A>
      <S i={i} at="1">
        {seq(4).map((k) => <P key={k} x={140 + CELL * (k & 1) + CELL / 2} y={112 + CELL * (k >> 1) + 66} cls="f-pop" d={400 + k * 180}><T s={13} b>25 %</T></P>)}
        <Tag x={332} y={118} s={13} c="var(--surface-2)" ink="var(--ink)">funguje</Tag><Coin ok r={11} x={332} y={90} />
        <Tag x={332} y={194} s={13} c="var(--surface-2)" ink="var(--ink)">nefunguje</Tag><Coin ok={false} r={11} x={332} y={166} />
      </S>
      <S i={i} at="2">
        <P x={334} y={142} cls="f-pop" d={500}>{face(false, 1.1)}</P><T x={334} y={206} s={15} b>3 zdravé</T>
        <P x={334} y={232} cls="f-pop" d={900}>{face(true, 0.62)}</P><T x={334} y={276} s={15} b>1 nemocné</T>
      </S>
      <S i={i} at="3">
        {kids.map((k, n) => <P key={n} x={262 + (n % 6) * 24} y={86 + Math.floor(n / 6) * 46} cls="f-pop">{face(k === 3, 0.42)}</P>)}
        <T x={320} y={276} s={14}>{`nemocných ${sickKids} z ${kids.length}`}</T>
      </S>
      <S i={i} at="4">
        {families.map((fam, f) => (
          <g key={`${taps[4]}${f}`} transform={`translate(0 ${72 + f * 38})`}>
            {fam.map((sick, k) => <P key={k} x={40 + k * 33} y={0} cls="f-pop" d={f * 140 + k * 60}>{face(sick, 0.42)}</P>)}
            <T x={166} y={6} s={14} a="start">{`${fam.filter(Boolean).length} ze 4`}</T>
          </g>
        ))}
        <path d="M222 50V262" stroke="var(--line)" strokeWidth={2} />
        <g transform="translate(310 146)">
          <circle r={62} fill="var(--good)" fillOpacity={0.35} /><path className="f-pop" d="M0 0V-62A62 62 0 0 1 62 0z" fill="var(--bad)" />
          <T x={24} y={-20} s={14} b c="#ffffff">25 %</T>
        </g>
        <T x={110} y={256} s={14}>rodiny se 4 dětmi</T><T x={310} y={256} s={14}>tisíc rodin</T>
      </S>
      <S i={i} at="5">
        <P x={76} y={92}><Person who="f" c={MOM} /></P><P x={324} y={92}><Person who="m" c={DAD} /></P>
        {[134, 164].map((x, k) => <g key={x} transform={`translate(${x} 96)`}><Rod h={64} w={15} segs={[MOM]} bands={k ? [[0.72, BAD]] : [[0.72, GOOD]]} /></g>)}
        <g transform="translate(240 96)"><Rod h={64} w={15} segs={[DAD]} bands={[[0.72, GOOD]]} /></g><g transform="translate(270 96)"><Rod h={34} w={15} segs={[DAD]} /></g>
        <T x={134} y={62} s={14} b>X</T><T x={164} y={62} s={14} b>X</T><T x={240} y={62} s={14} b>X</T><T x={270} y={62} s={14} b>Y</T>
        <Arrow from={[164, 144]} to={[184, 186]} c={MOM} w={5} d={300} /><Arrow from={[270, 130]} to={[222, 188]} c={DAD} w={5} d={600} />
        <P x={186} y={228} from={[-22, -130]} d={300}><Rod h={64} w={15} segs={[MOM]} bands={[[0.72, BAD]]} /></P><P x={214} y={228} from={[56, -130]} d={600}><Rod h={34} w={15} segs={[DAD]} /></P>
        <P x={112} y={232} cls="f-pop" d={1100}><Person who="k" c={DAD} /></P><T x={112} y={286} s={14}>syn</T>
        <P x={312} y={236} cls="f-fade" d={1500}><T s={14}>druhé X, které by</T><T y={18} s={14}>chybu zakrylo, nemá</T></P>
      </S>
      <S i={i} at="6">
        <path d="M200 52V276" stroke="var(--line)" strokeWidth={2} />
        {[0, 1].map((far) => (
          <g key={far} transform={`translate(${far * 200} 0)`}>
            {[0, 1].map((k) => <P key={k} x={74 + k * 52} y={144} s={1.9}><Rod h={78} w={14} segs={k ? [[DAD, 0.5], [far ? MOM : DAD, 0.5]] : [[MOM, 0.5], [far ? DAD : MOM, 0.5]]} bands={far ? [[0.12, GOOD], [0.9, '#2fb3a2']] : [[0.72, GOOD], [0.86, '#2fb3a2']]} /></P>)}
            <T x={100} y={256} s={15} b>{far ? 'daleko od sebe' : 'blízko sebe'}</T><T x={100} y={275} s={14}>{far ? 'často se rozdělí' : 'jdou spolu'}</T>
          </g>
        ))}
      </S>
    </>
  );
}

const film: FilmDef = {
  scenes: [
    { say: 'Od každého genu má rodič dvě verze. Dítěti dá náhodně jednu.', act: 'Hodit znovu', terms: [['alela', 'alela']], covers: [1], see: 'punnettuv-ctverec' },
    { say: 'Všechny možnosti ukáže čtverec. Každá má 25 %.', terms: [['punnettuv-ctverec', 'Punnettův čtverec']], covers: [2], see: 'punnettuv-ctverec' },
    { say: 'Dva zdraví přenašeči: onemocní v průměru jedno dítě ze čtyř.', terms: [['prenasec', 'přenašeči']], covers: [2], see: 'punnettuv-ctverec' },
    { say: 'Každé dítě je nový hod. Na sourozencích nezáleží.', act: 'Další dítě', covers: [3], see: 'narodi-se-100-deti' },
    { say: 'V jedné rodině vyjde cokoli. Až v tisíci rodinách čtvrtina.', act: 'Jiné rodiny', covers: [3], see: 'narodi-se-100-deti' },
    { say: 'Syn má jediné X, a to od mámy.', terms: [['x-vazana', 'dědičnost vázaná na X']], covers: [4], see: 'punnettuv-ctverec' },
    { say: 'Geny, které leží blízko sebe, se dědí většinou spolu.', terms: [['vazba-genu', 'vazba genů']], covers: [5], see: 'dva-geny-nezavislost-a-vazba' },
  ],
  Stage,
};
export default film;
