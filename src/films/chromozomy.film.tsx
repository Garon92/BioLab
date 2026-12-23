import { createRng } from '@/lib/random';
import { A, Arrow, DAD, Helix, MOM, P, Person, Rod, S, T, Tag, seq } from './kit';
import type { FilmDef, StageProps } from './types';

/** Délky chromozomů 1–22 a X v milionech párů bází, jen na poměr velikostí. */
const MB = [249, 242, 198, 190, 181, 171, 159, 145, 138, 133, 135, 133, 114, 107, 102, 90, 83, 80, 59, 64, 47, 51, 156];
const ALLELES = ['var(--film-light)', '#2fb3a2', '#ffffff', '#9b7bf0'];
/** tři geny a jejich výška na chromozomu */
const LOCI = [-44, 28, 62];

function Stage({ i, taps, seed }: StageProps) {
  const r = createRng(seed);
  const rods = seq(46).map((k) => {
    const pair = Math.floor(k / 2);
    const angle = r.next() * Math.PI * 2;
    const far = Math.sqrt(r.next()) * 96;
    return {
      k, pair, dad: k % 2 === 1,
      mess: [200 + Math.cos(angle) * far, 164 + Math.sin(angle) * far, 1, 1, r.int(-90, 90)] as const,
      sorted: [38 + (pair % 8) * 46 + (pair >= 16 ? 23 : 0) + (k % 2 ? 7 : -7), 88 + Math.floor(pair / 8) * 76, 1] as const,
    };
  });
  const pick = createRng(seed + taps[5] * 13);
  const left = pick.int(0, 3);
  const right = taps[5] === 0 ? (left + 1) % 4 : pick.int(0, 3);
  return (
    <>
      <A i={i} at={{ 0: [200, 164] }}><circle r={122} fill="var(--accent-soft)" stroke="var(--accent)" strokeWidth={2.5} strokeDasharray="9 6" /></A>
      {rods.slice(2).map(({ k, pair, dad, mess, sorted }) => (
        <A key={k} i={i} wait={pair * 16} at={{ 0: mess, 1: sorted }}><Rod h={14 + (MB[pair] / 249) * 46} w={10} segs={[dad ? DAD : MOM]} /></A>
      ))}
      {/* první pár hraje ve všech obrazech */}
      <A i={i} at={{ 0: rods[1].mess, 1: rods[1].sorted, 2: [120, 158, 1, 0], '4-5': [262, 158, 2.9], 6: [104, 158, 2.3] }}><Rod h={60} w={10} segs={[DAD]} /></A>
      <A i={i} at={{ 0: rods[0].mess, 1: rods[0].sorted, 2: [84, 146, 2.9], 3: [200, 150, 2.9, 1, 0], '4-5': [138, 158, 2.9], 6: [54, 158, 2.3] }}>
        <g className="f-x" style={{ transform: `rotate(${i === 3 ? 14 : 0}deg)` }}><Rod h={60} w={10} segs={[MOM]} /></g>
        <g className="f-x" style={{ transform: `rotate(${i === 3 ? -14 : 0}deg)`, opacity: i === 3 ? 1 : 0 }}><Rod h={60} w={10} segs={[MOM]} /></g>
      </A>
      <S i={i} at="1"><T x={318} y={278} s={14} c="var(--ink-2)">23 párů</T></S>
      <S i={i} at="2">
        <path className="f-draw" pathLength={1} d="M84 240C84 292 128 292 140 240C150 200 128 160 160 158" fill="none" stroke={MOM} strokeWidth={6} strokeLinecap="round" />
        <P x={270} y={158} cls="f-grow" d={500}><Helix w={222} amp={34} turn={104} c1={MOM} thick={7} /></P>
      </S>
      <S i={i} at="3"><P x={200} y={272} cls="f-fade" d={700}><T>dvě stejné kopie</T></P></S>
      <S i={i} at="4-5">
        {LOCI.map((y, k) => (
          <g key={y} opacity={i === 5 && k !== 1 ? 0.25 : 1} className="f-c">
            <path d={`M154 ${158 + y}H246`} stroke="var(--ink-3)" strokeWidth={2.5} strokeDasharray="5 5" />
            {[138, 262].map((x, side) => <rect key={x} className="f-c" x={x - 17} y={158 + y - 9} width={34} height={18} rx={4} stroke="var(--ink)" strokeWidth={2.5}
              fill={k !== 1 ? 'var(--film-grey)' : i === 4 ? ALLELES[0] : ALLELES[side ? right : left]} />)}
          </g>
        ))}
      </S>
      <S i={i} at="4"><Tag x={336} y={186} s={14} c="var(--surface-2)" ink="var(--ink)">stejný gen</Tag></S>
      <S i={i} at="5">
        <T x={76} y={190} s={14}>verze</T><T x={76} y={207} s={14}>od mámy</T>
        <T x={326} y={190} s={14}>verze</T><T x={326} y={207} s={14}>od táty</T>
      </S>
      <S i={i} at="6">
        <Tag x={54} y={182} c={ALLELES[0]} ink="#142333" s={17}>A</Tag><Tag x={104} y={182} c="var(--film-grey)" ink="#142333" s={17}>0</Tag>
        <Arrow from={[150, 158]} to={[206, 158]} w={5} d={300} />
        <P x={296} y={140} s={1.9} cls="f-pop" d={500}><Person who="k" c="var(--accent)" /></P>
        <T x={80} y={262} s={14}>co máš zapsané</T>
        <P x={296} y={252} cls="f-pop" d={900}><Tag s={16} c="var(--film-blood)" ink="#ffffff">krevní skupina A</Tag></P>
      </S>
    </>
  );
}

const film: FilmDef = {
  scenes: [
    { say: 'Tvoje DNA je rozdělená na 46 kusů, chromozomů.', terms: [['chromozom', 'chromozom']], covers: [1], see: '23-paru-chromozomu' },
    { say: 'Tvoří páry. Jeden je vždy od mámy, druhý od táty.', terms: [['homologni-chromozomy', 'pár']], covers: [1], see: '23-paru-chromozomu' },
    { say: 'Chromozom je jedna dlouhá molekula DNA.', covers: [2], see: 'z-ceho-se-chromozom-sklada' },
    { say: 'Před dělením se zkopíruje. Proto ten tvar X.', terms: [['chromatida', 'chromatidy']], covers: [2], see: 'z-ceho-se-chromozom-sklada' },
    { say: 'Gen má na chromozomu své pevné místo.', terms: [['gen', 'gen'], ['lokus', 'lokus']], covers: [3], see: 'gen-alela-lokus' },
    { say: 'Verze téhož genu se můžou lišit.', act: 'Jiné verze', terms: [['alela', 'alela']], covers: [3], see: 'gen-alela-lokus' },
    { say: 'Obě verze dohromady rozhodnou, co je vidět.', terms: [['genotyp', 'genotyp'], ['fenotyp', 'fenotyp']], covers: [4], see: 'gen-alela-lokus' },
  ],
  Stage,
};
export default film;
