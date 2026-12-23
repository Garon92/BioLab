import type { CSSProperties } from 'react';
import { DAD, Mark, Mini, MOM, P, Person, Rod, S, T, Tag, seq } from './kit';
import type { FilmDef, StageProps } from './types';

const GOOD = 'var(--good)';
const OFF = 'var(--film-grey)';
const EVIL = 'var(--bad)';

/** Dva chromozomy s kopií téhož genu. ok: funguje, off: nefunguje, bad: škodí */
type Copy = 'ok' | 'off' | 'bad';
const COLOR: Record<Copy, string> = { ok: GOOD, off: OFF, bad: EVIL };

function Pair({ a, b }: { a: Copy; b: Copy }) {
  return (
    <g>
      {([[a, -28, MOM], [b, 28, DAD]] as const).map(([copy, x, c]) => (
        <g key={x} transform={`translate(${x} 0)`}>
          <Rod h={150} w={24} segs={[c]} />
          <rect className="f-c" x={-19} y={14} width={38} height={24} rx={6} fill={COLOR[copy]} stroke="var(--ink)" strokeWidth={2.5} />
          {copy === 'off' && <path d="M-8 19l16 14M8 19l-16 14" stroke="var(--ink)" strokeWidth={3} strokeLinecap="round" />}
        </g>
      ))}
    </g>
  );
}

/** Co kopie vyrábějí: řada bílkovin; škodlivé jsou zubaté. */
function Output({ a, b, x = 168 }: { a: Copy; b: Copy; x?: number }) {
  return (
    <g>
      {[a, b].map((copy, row) => seq(3).map((k) => copy !== 'off' && (
        <P key={`${row}${k}${copy}`} x={x + k * 30} y={146 + row * 44} cls="f-pop" d={250 + row * 150 + k * 130}>
          {copy === 'ok' ? <circle r={11} fill={GOOD} /> : <path d="M0-14L4-5L13-7L7 1L13 9L3 7L0 15L-4 7L-13 9L-7 1L-13-7L-4-5z" fill={EVIL} />}
        </P>
      )))}
    </g>
  );
}

/** Květ hledíku. */
const Flower = ({ c }: { c: string }) => (
  <g>
    <path d="M0 8C2 40-4 56 0 84M0 56c12-14 22-14 26-12c-4 12-16 16-26 12z" stroke="#3f8f4f" strokeWidth={5} fill="#3f8f4f" strokeLinecap="round" />
    {seq(5).map((k) => <ellipse key={k} cy={-17} rx={12} ry={18} fill={c} stroke="var(--ink-3)" strokeWidth={1.5} transform={`rotate(${k * 72})`} />)}
    <circle r={8} fill="var(--film-light)" />
  </g>
);

function Stage({ i, taps }: StageProps) {
  const broken = [0, 1, 2, 1][taps[2] % 4];
  const now: readonly [Copy, Copy] = i === 0 ? ['ok', 'ok'] : i === 1 ? ['ok', 'off'] : i === 2 ? [broken > 1 ? 'off' : 'ok', broken > 0 ? 'off' : 'ok'] : ['ok', 'bad'];
  const sick = i === 3 || (i === 2 && broken === 2);
  return (
    <>
      <S i={i} at="0-3">
        <P x={78} y={142}><Pair a={now[0]} b={now[1]} /></P>
        <g key={`${i}${taps[2]}`}><Output a={now[0]} b={now[1]} /></g>
        <P x={322} y={160} s={1.45}><Person who="k" long c="var(--accent)" mood={sick ? 'sad' : 'ok'} /></P>
        <T x={78} y={270} s={14}>dvě kopie genu</T><T x={198} y={236} s={14}>{now[0] === 'off' && now[1] === 'off' ? 'nevzniká nic' : 'bílkoviny'}</T>
        <Mark key={`${i}${sick}`} ok={!sick} x={362} y={206} r={17} d={700} />
      </S>
      <S i={i} at="1"><P x={322} y={258} cls="f-fade" d={900}><T s={15} b>zdravý přenašeč</T></P></S>
      <S i={i} at="2"><T x={322} y={258} s={15} b>{broken === 2 ? 'nemoc' : broken ? 'zdravý přenašeč' : 'zdravý'}</T></S>
      <S i={i} at="3"><P x={322} y={258} cls="f-fade" d={900}><T s={15} b>stačí jedna</T></P></S>
      <S i={i} at="4">
        <P x={76} y={130} cls="f-pop"><Flower c="#d8434b" /></P><T x={138} y={138} s={28} b>+</T><P x={200} y={130} cls="f-pop" d={250}><Flower c="#ffffff" /></P><T x={262} y={138} s={28} b>=</T><P x={324} y={130} cls="f-pop" d={700}><Flower c="#f3a3b4" /></P>
        <T x={76} y={246} s={14}>červený</T><T x={200} y={246} s={14}>bílý</T><T x={324} y={246} s={14} b>růžový</T>
      </S>
      <S i={i} at="5">
        <P x={88} y={150}><Pair a="ok" b="ok" /></P><rect x={41} y={164} width={38} height={24} rx={6} fill="var(--film-light)" stroke="var(--ink)" strokeWidth={2.5} /><rect x={97} y={164} width={38} height={24} rx={6} fill="#6fb7f0" stroke="var(--ink)" strokeWidth={2.5} />
        <T x={60} y={182} s={17} b c="#142333">A</T><T x={116} y={182} s={17} b c="#142333">B</T>
        <P x={284} y={158} cls="f-pop" d={300}>
          <circle r={62} fill="var(--film-blood)" /><circle r={30} fill="var(--film-blood-in)" />
          {seq(10).map((k) => <g key={k} transform={`rotate(${k * 36}) translate(0 -66)`}><path d="M0 8V-4" stroke="var(--ink-2)" strokeWidth={3} />{k % 2 ? <circle cy={-10} r={8} fill="var(--film-light)" stroke="var(--ink)" strokeWidth={1.5} /> : <rect x={-7} y={-18} width={14} height={14} rx={2} fill="#6fb7f0" stroke="var(--ink)" strokeWidth={1.5} />}</g>)}
        </P>
        <P x={284} y={268} cls="f-pop" d={700}><Tag s={15} c="var(--film-blood)" ink="#ffffff">krevní skupina AB</Tag></P>
      </S>
      <S i={i} at="6">
        <path d="M200 52V276" stroke="var(--line)" strokeWidth={2} />
        {[0, 1].map((side) => (
          <g key={side} transform={`translate(${side * 200} 0)`}>
            {seq(88).map((k) => <Mini key={k} x={24 + (k % 11) * 15.2} y={58 + Math.floor(k / 11) * 21.5} s={0.78} c={side ? (k * 7) % 3 === 1 ? 'var(--film-blood)' : OFF : k === 49 ? 'var(--bad)' : OFF} />)}
            <T x={100} y={250} s={14} b>{side ? 'krevní skupina 0' : 'Huntingtonova choroba'}</T>
            <T x={100} y={270} s={13}>{side ? 'recesivní, a přesto častá' : 'dominantní, a přesto vzácná'}</T>
          </g>
        ))}
        <circle cx={100} cy={144} r={14} fill="none" stroke="var(--bad)" strokeWidth={3} />
      </S>
      <S i={i} at="7">
        {seq(7).map((k) => <P key={k} x={50} y={70 + k * 30} cls="f-pop" d={k * 80}><rect x={-26} y={-8} width={52} height={16} rx={8} fill={k % 2 ? MOM : DAD} /></P>)}
        {seq(7).map((k) => <path key={k} className="f-draw" style={{ '--d': `${300 + k * 60}ms` } as CSSProperties} pathLength={1} d={`M82 ${70 + k * 30}Q130 ${70 + k * 30} 160 160`} fill="none" stroke="var(--line-strong)" strokeWidth={2.5} />)}
        {[84, 132, 180, 228].map((y, k) => <path key={y} className="f-draw" style={{ '--d': `${900 + k * 100}ms` } as CSSProperties} pathLength={1} d={`M296 ${y}Q274 ${y} 260 160`} fill="none" stroke="var(--line-strong)" strokeWidth={2.5} />)}
        <P x={210} y={150} s={1.6} cls="f-pop" d={700}><Person who="k" c="var(--accent)" /></P>
        {[['jídlo', 84], ['spánek', 132], ['pohyb', 180], ['náhoda', 228]].map(([name, y], k) => <P key={name} x={332} y={y as number} cls="f-pop" d={900 + k * 120}><Tag s={14} c="var(--accent-soft)" ink="var(--accent-strong)">{name as string}</Tag></P>)}
        <T x={50} y={280} s={14}>mnoho genů</T><T x={332} y={280} s={14}>prostředí</T>
      </S>
    </>
  );
}

const film: FilmDef = {
  scenes: [
    { say: 'Od každého genu máš dvě kopie. Buňka čte obě.', covers: [1], see: 'bunecna-tovarna' },
    { say: 'Když jedna nefunguje, druhá to většinou zvládne.', terms: [['recesivni', 'recesivní'], ['prenasec', 'přenašeč']], covers: [2], see: 'bunecna-tovarna' },
    { say: 'Nemoc se ukáže, až když nefunguje ani jedna.', act: 'Rozbít nebo opravit kopii', terms: [['recesivni', 'recesivní nemoc']], covers: [2], see: 'bunecna-tovarna' },
    { say: 'Někdy ale jedna kopie sama škodí. Pak stačí jediná.', terms: [['dominantni', 'dominantní']], covers: [3], see: 'bunecna-tovarna' },
    { say: 'Jindy vyjde něco mezi.', terms: [['neuplna-dominance', 'neúplná dominance']], covers: [3], see: 'genotyp-a-fenotyp' },
    { say: 'A někdy jsou vidět obě verze vedle sebe.', terms: [['kodominance', 'kodominance']], covers: [4], see: 'genotyp-a-fenotyp' },
    { say: 'Dominantní neznamená častější ani lepší.', covers: [5], see: 'co-dominance-nerika' },
    { say: 'Většinu vlastností řídí mnoho genů a k tomu prostředí.', terms: [['polygenni', 'polygenní vlastnosti']], covers: [5], see: 'vetsina-vlastnosti-je-polygenni' },
  ],
  Stage,
};
export default film;
