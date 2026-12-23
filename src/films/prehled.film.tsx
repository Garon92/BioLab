import { createRng } from '@/lib/random';
import { A, Cell, DAD, MGF, MOM, PGM, Person, Rod, SpermBig, T } from './kit';
import type { FilmDef, StageProps } from './types';

/** Promíchaný chromozom: střídá úseky po babičce a po dědovi, řez jeden nebo dva. */
export function mixed(seed: number, a: string, b: string): string[] {
  const r = createRng(seed);
  const cuts = r.chance(0.5) ? [r.int(3, 9)] : [r.int(2, 5), r.int(7, 10)];
  let first = r.chance(0.5);
  return Array.from({ length: 12 }, (_, k) => {
    if (cuts.includes(k)) first = !first;
    return first ? a : b;
  });
}
const swap = (segs: string[], a: string, b: string) => segs.map((c) => (c === a ? b : a));
/** sourozenci si nejsou stejní ani na pohled */
const HAIR = ['var(--film-hair)', '#c98a3b', '#3d2c25', '#a4502b'];
const full = (c: string) => Array.from({ length: 12 }, () => c);

function Stage({ i, taps, seed }: StageProps) {
  const egg = mixed(seed + taps[2], MOM, MGF);
  const sperm = mixed(seed + 5000 + taps[3], PGM, DAD);
  // který z páru vyhrál losování: 0 vlevo, 1 vpravo
  const m = createRng(seed + 77 * (taps[2] + 1)).int(0, 1);
  const d = createRng(seed + 99 * (taps[3] + 1)).int(0, 1);
  const kids = [[egg, sperm], ...Array.from({ length: Math.min(taps[5], 3) }, (_, k) => [mixed(seed + 200 + k * 7 + taps[5], MOM, MGF), mixed(seed + 300 + k * 11 + taps[5], PGM, DAD)])];
  return (
    <>
      <A i={i} at={{ 0: [96, 158, 1.75] }}><Person who="f" c={MOM} /><T y={66} s={11}>máma</T></A>
      <A i={i} at={{ 2: [150, 168], 3: [108, 168], 4: [136, 168] }}><Cell r={82} c={MOM} nucleus={0} /></A>
      <A i={i} at={{ 3: [272, 142, 1, 1, 0] }}>
        <SpermBig />
      </A>
      {[0, 1].map((k) => (
        <A key={`m${k}`} i={i} wait={k * 90} at={{
          0: [215 + k * 92, 150], 1: [178 + k * 44, 160],
          2: k === m ? [150, 160] : [318, 160, 1, 0.28], 3: k === m ? [108, 160] : [30, 160, 1, 0], 4: k === m ? [114, 160] : [30, 160, 1, 0],
        }}>
          <Rod h={112} w={19} segs={i === 0 ? full(k ? MGF : MOM) : k === m ? egg : swap(egg, MOM, MGF)} />
        </A>
      ))}
      <A i={i} at={{ 0: [215, 0] }}><T y={244} s={14}>po babičce</T></A>
      <A i={i} at={{ 0: [307, 0] }}><T y={244} s={14}>po dědovi</T></A>
      {[0, 1].map((k) => (
        <A key={`d${k}`} i={i} wait={k * 90} at={{ 3: k === d ? [272, 134, 0.86] : [366, 144, 0.86, 0.28], 4: k === d ? [158, 160] : [390, 144, 1, 0] }}>
          <Rod h={112} w={19} segs={k === d ? sperm : swap(sperm, PGM, DAD)} />
        </A>
      ))}
      <A i={i} at={{ 4: [306, 156, 1.75] }}><Person who="k" c={MOM} c2={DAD} /><T y={58} s={11}>ty</T></A>
      {kids.map(([a, b], k) => {
        const gap = 380 / Math.max(3, kids.length);
        return (
          <A key={k} i={i} at={{ 5: [200 + (k - (kids.length - 1) / 2) * gap, 0] }}>
            <g transform="translate(0 92) scale(.95)"><Person who="k" c={MOM} c2={DAD} long={k % 2 === 1} hair={HAIR[k]} /></g>
            <g transform="translate(-14 196) scale(.86)"><Rod h={112} w={19} segs={a} /></g>
            <g transform="translate(14 196) scale(.86)"><Rod h={112} w={19} segs={b} /></g>
            <T y={280} s={14}>{k ? 'sourozenec' : 'ty'}</T>
          </A>
        );
      })}
    </>
  );
}

const film: FilmDef = {
  scenes: [
    { say: 'Máma má každý chromozom dvakrát.', terms: [['homologni-chromozomy', 'pár chromozomů']], see: 'od-rodicu-k-diteti' },
    { say: 'Než vznikne vajíčko, prohodí si kousky.', terms: [['crossing-over', 'crossing-over']], see: 'ctyri-hlavni-myslenky' },
    { say: 'Do vajíčka jde jen jeden z nich. Který, to je náhoda.', act: 'Jiné vajíčko', see: 'od-rodicu-k-diteti' },
    { say: 'U táty je to stejné, jen vznikne spermie.', act: 'Jiná spermie', see: 'od-rodicu-k-diteti' },
    { say: 'Spojí se. A jsi tu ty.', terms: [['oplozeni', 'oplození']], see: 'od-rodicu-k-diteti' },
    { say: 'Tvůj sourozenec? Nové losování.', act: 'Další sourozenec', see: 'sleduj-jednu-alelu' },
  ],
  Stage,
};
export default film;
