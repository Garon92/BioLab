import type { CSSProperties } from 'react';
import { createRng } from '@/lib/random';
import { A, Arrow, B, Helix, Mark, P, PAIR, Person, S, Strand, T, Tag, type Letter } from './kit';
import type { FilmDef, StageProps } from './types';

const TRY: readonly (readonly [Letter, Letter])[] = [['A', 'T'], ['A', 'G'], ['G', 'C'], ['C', 'T'], ['T', 'A'], ['A', 'C'], ['C', 'G'], ['G', 'T']];
const LETTERS: readonly Letter[] = ['A', 'C', 'G', 'T'];
const pairOf = (s: string) => [...s].map((b) => PAIR[b as Letter]).join('');

function Stage({ i, taps, seed }: StageProps) {
  const [a, b] = TRY[taps[2] % TRY.length];
  const fits = PAIR[a] === b;
  const bonds = a === 'A' || a === 'T' ? 2 : 3;
  const r = createRng(seed + taps[4] * 31);
  const row = Array.from({ length: 8 }, () => r.pick(LETTERS)).join('');
  const long = 'ATGCCGTAACGTTAGC';
  return (
    <>
      <A i={i} at={{ 0: [200, 160], 1: [200, 160, 1.1, 0] }}><Helix w={356} amp={62} turn={190} thick={9} /></A>
      <A i={i} at={{ 0: [200, 160, 0.8, 0], 1: [200, 160], 3: [200, 160, 0.86] }}>
        <Strand seq="ATGCCATG" y={-44} gap={44} s={36} rail={-1} />
        <Strand seq={pairOf('ATGCCATG')} y={44} gap={44} s={36} rail={1} />
        {[...'ATGCCATG'].map((c, k) => <path key={k} d={`M${(k - 3.5) * 44}-24V24`} stroke="var(--hbond)" strokeWidth={c === 'A' || c === 'T' ? 8 : 13} strokeDasharray="4 4" />)}
      </A>
      <S i={i} at="2">
        <g key={taps[2]}>
          <P x={fits ? 104 : 92} y={150} cls="f-pop"><B b={a} s={92} /></P>
          <P x={fits ? 296 : 308} y={150} cls="f-pop" d={140}><B b={b} s={92} /></P>
          {fits
            ? Array.from({ length: bonds }, (_, k) => <path key={k} className="f-draw" style={{ '--d': `${400 + k * 130}ms` } as CSSProperties} pathLength={1} d={`M156 ${150 + (k - (bonds - 1) / 2) * 24}h88`} stroke="var(--ink-3)" strokeWidth={7} strokeLinecap="round" />)
            : <Mark ok={false} x={200} y={150} r={26} d={350} />}
          <P x={200} y={250} cls="f-fade" d={500}><T s={18} b c={fits ? 'var(--good-text)' : 'var(--bad-text)'}>{fits ? `sedí, drží ${bonds === 2 ? 'dvěma' : 'třemi'} můstky` : 'tohle k sobě nejde'}</T></P>
        </g>
      </S>
      <S i={i} at="3">
        <Arrow from={[52, 82]} to={[346, 82]} c="var(--accent)" w={6} d={300} />
        <Arrow from={[348, 240]} to={[54, 240]} c="var(--accent)" w={6} d={800} />
        <T x={28} y={88} s={17} b>5′</T><T x={372} y={88} s={17} b>3′</T>
        <T x={372} y={246} s={17} b>5′</T><T x={28} y={246} s={17} b>3′</T>
      </S>
      <S i={i} at="4">
        <g key={taps[4]}>
          <Strand seq={row} x={200} y={112} gap={44} s={38} rail={-1} />
          <Strand seq={pairOf(row)} x={200} y={206} gap={44} s={38} rail={1} d={(k) => 500 + k * 220} />
          {[...row].map((_, k) => <path key={k} d={`M${200 + (k - 3.5) * 44} 135v48`} stroke="var(--hbond)" strokeWidth={8} strokeDasharray="4 4" />)}
        </g>
      </S>
      <S i={i} at="5">
        <clipPath id="pas"><rect x={10} y={60} width={380} height={52} rx={12} /></clipPath>
        <g clipPath="url(#pas)"><g transform="translate(10 86)"><g className="f-roll" style={{ '--turn': `${-long.length * 38}px`, animationDuration: '16s' } as CSSProperties}><Strand seq={long + long} x={(long.length * 2 - 1) * 19 + 20} gap={38} s={33} /></g></g></g>
        <Arrow from={[200, 122]} to={[200, 154]} w={5} d={200} />
        <P x={200} y={218} s={1.5} cls="f-pop" d={600}><Person who="k" c="var(--accent)" /></P>
        <Tag x={318} y={222} s={14} c="var(--surface-2)" ink="var(--ink)">3 miliardy písmen</Tag>
      </S>
    </>
  );
}

const film: FilmDef = {
  scenes: [
    { say: 'DNA je žebřík stočený do šroubovice.', terms: [['dvousroubovice', 'dvoušroubovice']], covers: [1], see: 'zebrik-stoceny-do-sroubovice' },
    { say: 'Příčky tvoří čtyři písmena: A, T, G a C.', terms: [['baze', 'báze']], covers: [1], see: 'z-ceho-je-vlakno' },
    { say: 'A patří k T a G patří k C.', act: 'Zkusit jiný pár', terms: [['parovani-bazi', 'párování bází']], covers: [2], see: 'proc-a-jen-s-t-a-g-jen-s-c' },
    { say: 'Postranice žebříku běží proti sobě.', terms: [['protibeznost', 'protiběžná vlákna']], covers: [3], see: 'z-ceho-je-vlakno' },
    { say: 'Z jednoho vlákna poznáš to druhé.', act: 'Jiné vlákno', covers: [4], see: 'postav-druhe-vlakno' },
    { say: 'A v pořadí písmen je zapsaný návod na tebe.', terms: [['genom', 'genom']], see: 'informace-ulozena-dvakrat' },
  ],
  Stage,
};
export default film;
