import { createRng } from '@/lib/random';
import { A, Arrow, B, Cell, Helix, Mark, P, PAIR, S, Strand, T, Tangle, seq, type Letter } from './kit';
import type { FilmDef, StageProps } from './types';

const ROW = 'ATGCCGTA';
const X = (k: number) => 60 + k * 40;
const NEW = 'var(--accent)';
const pairOf = (s: string) => [...s].map((b) => PAIR[b as Letter]).join('');

function Stage({ i, taps, seed }: StageProps) {
  const bad = (createRng(seed).int(0, 6) + taps[5] * 3) % 7;
  const row = 'GATTACA';
  const wrong: Letter = PAIR[row[bad] as Letter] === 'G' ? 'T' : 'G';
  return (
    <>
      <A i={i} at={{ 0: [200, 164] }}>
        <Cell r={112} nucleus={76} />
        <P x={-34} s={1.7}><Tangle /></P>
        <P x={34} s={1.7} cls="f-pop" d={900}><Tangle c="var(--film-light)" /></P>
      </A>
      {[...ROW].map((b, k) => (
        <g key={k}>
          <A i={i} wait={i === 1 ? k * 150 : 0} at={{ 0: [X(k), 144, 1, 0], 1: k < 5 ? [X(k), 92] : [X(k), 144], '2-3': [X(k), 84] }}><B b={b as Letter} s={32} /></A>
          <A i={i} wait={i === 1 ? k * 150 : 0} at={{ 0: [X(k), 184, 1, 0], 1: k < 5 ? [X(k), 236] : [X(k), 184], '2-3': [X(k), 244] }}><B b={PAIR[b as Letter]} s={32} /></A>
        </g>
      ))}
      <A i={i} at={{ 0: [40, 164, 1, 0], 1: [246, 164] }} wait={250}>
        <path d="M-26-24L22 0L-26 24Q-12 0-26-24z" fill="var(--warn)" stroke="var(--warn)" strokeWidth={9} strokeLinejoin="round" />
      </A>
      <S i={i} at="2-3">
        <Strand seq={pairOf(ROW)} x={200} y={121} gap={40} s={32} d={(k) => 250 + k * 170} />
        <Strand seq={ROW} x={200} y={207} gap={40} s={32} d={(k) => 250 + (7 - k) * 170} />
      </S>
      <A i={i} at={{ 1: [40, 104, 1, 0], 2: [356, 104, 1, 0.9] }}><path d="M-22 0a22 22 0 1 1 44 0v8a22 22 0 0 1-44 0z" fill={NEW} fillOpacity={0.35} stroke={NEW} strokeWidth={3} /></A>
      <A i={i} at={{ 1: [360, 224, 1, 0], 2: [44, 224, 1, 0.9] }}><path d="M-22 0a22 22 0 1 1 44 0v8a22 22 0 0 1-44 0z" fill={NEW} fillOpacity={0.35} stroke={NEW} strokeWidth={3} /></A>
      <S i={i} at="3">
        <Arrow from={[48, 152]} to={[352, 152]} c={NEW} w={6} />
        {[352, 248, 144].map((x, k) => <Arrow key={x} from={[x, 176]} to={[x - 82, 176]} c="var(--warn)" w={6} d={500 + k * 350} />)}
      </S>
      <S i={i} at="4">
        {[104, 214].map((y, k) => <P key={y} x={200} y={y} cls="f-rise" d={k * 250}><Helix w={330} amp={34} turn={132} thick={8} c1="var(--backbone)" c2={NEW} /></P>)}
        <circle cx={118} cy={277} r={6} fill="var(--backbone)" /><T x={130} y={282} a="start" s={14}>stará půlka</T>
        <circle cx={226} cy={277} r={6} fill={NEW} /><T x={238} y={282} a="start" s={14}>nová půlka</T>
      </S>
      <S i={i} at="5">
        <g key={taps[5]}>
          <Strand seq={row} x={200} y={126} gap={48} s={40} rail={-1} />
          <Strand seq={pairOf(row)} x={200} y={184} gap={48} s={40} rail={1} hide={(k) => k === bad} />
          <g transform={`translate(${200 + (bad - 3) * 48} 184)`}>
            <P cls="f-pop" d={1700}><B b={PAIR[row[bad] as Letter]} s={40} /></P>
            <g className="f-gone"><B b={wrong} s={40} /><rect x={-26} y={-26} width={52} height={52} rx={13} fill="none" stroke="var(--bad)" strokeWidth={5} /></g>
            <Mark ok x={20} y={24} r={13} d={2100} />
          </g>
        </g>
        <T x={200} y={262} s={15}>zůstane asi jedna z miliardy písmen</T>
      </S>
      <S i={i} at="6">
        <path d="M22 196H378" stroke="var(--backbone)" strokeWidth={11} strokeLinecap="round" /><path d="M22 196H378" stroke="var(--surface)" strokeWidth={3} />
        {seq(6).map((k) => <P key={k} x={52 + k * 59} y={196} cls="f-grow" d={200 + ((k * 5) % 6) * 160}><ellipse rx={26} ry={21} fill="var(--surface)" stroke={NEW} strokeWidth={6} /></P>)}
        <g transform="translate(200 98)">
          <circle r={36} fill="var(--surface-2)" stroke="var(--ink-2)" strokeWidth={4} />
          <g className="f-spin" style={{ animationDuration: '3s' }}><path d="M0 0V-26" stroke="var(--ink)" strokeWidth={4} strokeLinecap="round" /></g>
          <g className="f-spin" style={{ animationDuration: '24s' }}><path d="M0 0H17" stroke="var(--ink)" strokeWidth={5} strokeLinecap="round" /></g>
        </g>
        <T x={200} y={264} s={17} b>hotovo asi za 8 hodin</T>
      </S>
    </>
  );
}

const film: FilmDef = {
  scenes: [
    { say: 'Než se buňka rozdělí, zkopíruje celou DNA.', terms: [['replikace', 'replikace']], see: 'replikacni-vidlicka' },
    { say: 'Jeden enzym DNA rozepne jako zip.', terms: [['helikaza', 'helikáza']], covers: [1], see: 'replikacni-vidlicka' },
    { say: 'Další přidá ke každé půlce chybějící písmena.', terms: [['polymeraza', 'DNA polymeráza'], ['primaza', 'primáza']], covers: [1], see: 'replikacni-vidlicka' },
    { say: 'Jedno vlákno roste plynule, druhé po kouscích.', terms: [['okazakiho-fragmenty', 'kousky'], ['ligaza', 'spojí je ligáza']], covers: [1, 2], see: 'replikacni-vidlicka' },
    { say: 'Vzniknou dvě stejné DNA. Každá je napůl nová.', terms: [['semikonzervativni-replikace', 'napůl nová']], covers: [3], see: 'pul-stareho-pul-noveho' },
    { say: 'Kontrola opraví skoro každou chybu.', act: 'Udělat chybu', terms: [['kontrolni-cteni', 'kontrolní čtení']], covers: [4], see: 'kolik-chyb-by-vzniklo' },
    { say: 'Kopíruje se na tisících míst najednou.', terms: [['pocatek-replikace', 'počátky replikace']], covers: [5], see: 'proc-tolik-pocatku-replikace' },
  ],
  Stage,
};
export default film;
