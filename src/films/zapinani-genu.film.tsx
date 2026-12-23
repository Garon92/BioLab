import { createRng } from '@/lib/random';
import { A, Arrow, B, Bulb, Cell, Mark, P, Person, S, T, Tag, seq } from './kit';
import { CELLS } from './meritko.film';
import type { FilmDef, StageProps } from './types';

const DNA = 'var(--backbone)';
const GENE = 'var(--film-light)';
const SWITCH = 'var(--accent)';
const PROT = '#8a7bd8';

/** Úsek DNA: linka s vypínačem a genem, nad genem žárovka. */
function Gene({ on, x = 0, y = 0, d = 0 }: { on: boolean; x?: number; y?: number; d?: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d="M-170 0H170" stroke={DNA} strokeWidth={10} strokeLinecap="round" />
      <rect x={-76} y={-14} width={52} height={28} rx={6} fill={SWITCH} /><rect x={-4} y={-14} width={128} height={28} rx={6} fill={GENE} stroke="var(--warn)" strokeWidth={2} />
      <text x={60} y={6} textAnchor="middle" style={{ fontSize: 16, fontWeight: 720, fill: '#142333' }}>gen</text>
      <P x={60} y={-62} cls="f-fade" d={d}><Bulb on={on} s={1.25} /></P>
    </g>
  );
}

/** Opisy genu, které odcházejí dolů. */
const Copies = ({ x, y, n = 3, d = 700 }: { x: number; y: number; n?: number; d?: number }) => (
  <>{seq(n).map((k) => <P key={k} x={x + k * 9} y={y + k * 18} from={[-20, -34 - k * 18]} d={d + k * 260}><path d="M-44 0q11-9 22 0t22 0t22 0t22 0" fill="none" stroke={SWITCH} strokeWidth={5} strokeLinecap="round" /></P>)}</>
);

const Clamp = () => <path d="M-26-22a13 13 0 0 1 13-13h26a13 13 0 0 1 13 13v22h-52z" fill={PROT} />;

function Stage({ i, taps, seed }: StageProps) {
  const bound = taps[1] % 2 === 0;
  const open = taps[3] % 2 === 1;
  const drinks = taps[6] % 2 === 0;
  const r = createRng(seed);
  const tight = seq(6).map((k) => [168 + (k % 3) * 32 + (k > 2 ? 16 : 0), 128 + (k > 2 ? 30 : 0)] as const);
  const marks = seq(4).map((k) => k % 2 === r.int(0, 1) % 2);
  return (
    <>
      <S i={i} at="0">
        {CELLS[0].map(({ name, reads, shape }, k) => (
          <g key={name} transform={`translate(${70 + k * 130} 0)`}>
            <P y={112} s={0.92} cls="f-pop" d={k * 200}>{shape}</P><T y={176} s={14}>{name}</T>
            {seq(4).map((n) => <P key={n} x={-42 + n * 28} y={222} s={0.78} cls="f-pop" d={500 + k * 200 + n * 60}><Bulb on={(reads as readonly number[]).some((q) => q % 4 === n)} s={0.8} /></P>)}
          </g>
        ))}
        <T x={200} y={274} s={14}>stejné geny, jinak rozsvícené</T>
      </S>
      <S i={i} at="1">
        <Gene on={bound} x={196} y={176} />
        <A i={i} at={{ 1: bound ? [146, 162] : [96, 92, 1, 0.55] }}><Clamp /></A>
        {bound && <Copies x={240} y={214} />}
        <T x={146} y={214} s={14}>vypínač</T><T x={92} y={122} s={14}>{bound ? '' : 'bílkovina'}</T>
      </S>
      <S i={i} at="2">
        <path d="M30 206H112" stroke={DNA} strokeWidth={10} strokeLinecap="round" />
        <P x={112} y={206} cls="f-grow" d={300}><path d="M0 0C-70-60-66-150 0-150S62-70 40-34" fill="none" stroke={DNA} strokeWidth={10} strokeLinecap="round" strokeDasharray="0" /></P>
        <path d="M112 206H374" stroke={DNA} strokeWidth={10} strokeLinecap="round" />
        <rect x={130} y={192} width={52} height={28} rx={6} fill={SWITCH} /><rect x={200} y={192} width={128} height={28} rx={6} fill={GENE} stroke="var(--warn)" strokeWidth={2} />
        <text x={264} y={212} textAnchor="middle" style={{ fontSize: 16, fontWeight: 720, fill: '#142333' }}>gen</text>
        <P x={152} y={166} r={6} cls="f-pop" d={1500}><rect x={-26} y={-13} width={52} height={26} rx={6} fill={SWITCH} /></P><P x={156} y={184} cls="f-pop" d={1900}><circle r={11} fill={PROT} /></P>
        <P x={264} y={134} cls="f-pop" d={2200}><Bulb on s={1.25} /></P>
        <T x={184} y={78} s={14} a="start">vzdálený vypínač</T><T x={184} y={95} s={14} a="start">se ke genu přiblíží</T><T x={156} y={244} s={14}>vypínač u genu</T>
      </S>
      {/* cívky, na kterých je DNA namotaná */}
      <S i={i} at="3">
        <path className="f-c" d="M30 186H370" stroke={DNA} strokeWidth={8} strokeLinecap="round" opacity={open ? 1 : 0} />
        <path className="f-c" d="M30 143H156M262 158H370" stroke={DNA} strokeWidth={8} strokeLinecap="round" opacity={open ? 0 : 1} />
      </S>
      {tight.map(([x, y], k) => (
        <A key={k} i={i} wait={k * 40} at={{ 3: open ? [[56, 100, 144, 300, 336, 364][k], 186, 0.62] : [x, y] }}>
          <circle r={19} fill={GENE} stroke="var(--warn)" strokeWidth={2} /><path d="M-19-6Q0 6 19-6M-19 6Q0 18 19 6" fill="none" stroke={DNA} strokeWidth={6} strokeLinecap="round" />
        </A>
      ))}
      <S i={i} at="3">
        <g className="f-c" opacity={open ? 1 : 0}><rect x={172} y={172} width={100} height={28} rx={6} fill={GENE} stroke="var(--warn)" strokeWidth={2} /><text x={222} y={192} textAnchor="middle" style={{ fontSize: 16, fontWeight: 720, fill: '#142333' }}>gen</text></g>
        <P x={open ? 222 : 208} y={open ? 122 : 78}><Bulb on={open} s={1.1} /></P><T x={200} y={252} s={15} b>{open ? 'rozbalená: jde číst' : 'zabalená: gen je schovaný'}</T>
      </S>
      <S i={i} at="4">
        <Gene on x={196} y={204} d={1800} />
        <P x={146} y={190} from={[-120, -120]} d={500} ms={1300}><Clamp /><circle cy={-38} r={11} fill="var(--bad)" /></P>
        <P x={62} y={84} from={[-30, -20]}><circle r={11} fill="var(--bad)" /></P><T x={84} y={89} s={14} a="start">hormon</T>
        <P x={336} y={86} cls="f-pop" d={900}><circle r={32} fill="var(--surface-2)" stroke="var(--ink-2)" strokeWidth={4} /><path d="M0-32v-9M-8-41h16" stroke="var(--ink-2)" strokeWidth={5} strokeLinecap="round" /><path d="M0 0V-20A20 20 0 0 1 17 10z" fill="var(--accent)" /></P>
        <T x={336} y={140} s={14} b>minuty</T>
      </S>
      <S i={i} at="5">
        {[[200, 94, 1.1], [96, 212, 1], [304, 212, 1]].map(([x, y, s], k) => (
          <P key={k} x={x} y={y} cls="f-pop" d={k ? 900 : 0}><g transform={`scale(${s})`}><Cell r={50} nucleus={0} /><g transform="translate(-30 -2)">{marks.map((on, n) => <g key={n} transform={`translate(${n * 20} 0)`}>{on ? <Bulb on s={0.55} /> : <g><circle r={9} fill={GENE} stroke="var(--warn)" strokeWidth={1.5} /><path d="M-9-2Q0 4 9-2M-9 4Q0 10 9 4" fill="none" stroke={DNA} strokeWidth={3} /></g>}</g>)}</g></g></P>
        ))}
        <Arrow from={[158, 136]} to={[126, 164]} w={4} d={500} /><Arrow from={[242, 136]} to={[274, 164]} w={4} d={500} />
        <T x={200} y={284} s={14}>z jaterní buňky vznikne zase jaterní</T>
      </S>
      <S i={i} at="6">
        <path d="M26 118H232" stroke={DNA} strokeWidth={9} strokeLinecap="round" /><path d="M118 118H150" stroke="var(--surface)" strokeWidth={13} /><path d="M120 126L128 110M138 126L146 110" stroke={DNA} strokeWidth={4} strokeLinecap="round" />
        <g key={String(drinks)}><P x={70} y={118} cls="f-pop"><B b={drinks ? 'T' : 'C'} s={52} /></P></g>
        <rect x={164} y={104} width={64} height={28} rx={6} fill={GENE} stroke="var(--warn)" strokeWidth={2} /><text x={196} y={123} textAnchor="middle" style={{ fontSize: 14, fontWeight: 720, fill: '#142333' }}>laktáza</text>
        <P x={196} y={66}><Bulb on={drinks} s={1.05} /></P><T x={70} y={166} s={14}>písmeno</T><T x={70} y={183} s={14}>daleko od genu</T>
        <P x={318} y={150} s={1.6}><Person who="m" c="var(--film-cloth)" mood={drinks ? 'ok' : 'sad'} /></P>
        <g transform="translate(256 208)"><path d="M-14-24h28l-4 50h-20z" fill="var(--surface)" stroke="var(--ink-2)" strokeWidth={3} strokeLinejoin="round" /><path d="M-12-10h24l-3 34h-18z" fill="#f4f1e6" /></g>
        <Mark key={`m${drinks}`} ok={drinks} x={362} y={206} r={17} />
        <T x={200} y={272} s={14}>{drinks ? 'gen svítí i v dospělosti' : 'gen po dětství zhasne, mléko nadýmá'}</T>
      </S>
      <S i={i} at="7">
        <path d="M34 88H340a27 27 0 0 1 0 54H60a27 27 0 0 0 0 54H366" fill="none" stroke="var(--film-grey)" strokeWidth={15} strokeLinecap="round" />
        <path className="f-draw" pathLength={1} d="M200 142H252" stroke={GENE} strokeWidth={24} /><Tag x={226} y={142} s={14} c={GENE} ink="#142333">recept</Tag>
        {[[92, 88], [262, 88], [128, 196], [318, 196]].map(([x, y], k) => <P key={k} x={x} y={y} cls="f-pop" d={600 + k * 180}><rect x={-17} y={-13} width={34} height={26} rx={7} fill={SWITCH} /><path d="M0-6V6" stroke="var(--surface)" strokeWidth={4} strokeLinecap="round" /></P>)}
        <rect x={64} y={246} width={24} height={18} rx={5} fill={SWITCH} /><T x={96} y={260} s={14} a="start">vypínače</T><path d="M206 255h30" stroke="var(--film-grey)" strokeWidth={13} strokeLinecap="round" /><T x={250} y={260} s={14} a="start">ostatní DNA</T>
      </S>
    </>
  );
}

const film: FilmDef = {
  scenes: [
    { say: 'Všechny tvoje buňky mají stejnou DNA. Každá ale svítí jinými geny.', terms: [['regulace-genu', 'zapínání genů']], covers: [1], see: 'jak-se-gen-zapina' },
    { say: 'Gen má vypínač. Zapne ho bílkovina, která na něj sedne.', act: 'Cvaknout', terms: [['promotor', 'promotor'], ['transkripcni-faktor', 'transkripční faktor']], covers: [1], see: 'jak-se-gen-zapina' },
    { say: 'Další vypínače leží daleko. DNA se k genu ohne.', terms: [['zesilovac', 'zesilovač']], covers: [1, 4], see: 'jak-se-gen-zapina' },
    { say: 'Pevně zabalená DNA se číst nedá.', act: 'Rozbalit nebo zabalit', terms: [['histon', 'histony'], ['epigenetika', 'epigenetika']], covers: [1], see: 'jak-se-gen-zapina' },
    { say: 'Na signál umí buňka gen zapnout během minut.', covers: [2], see: 'jak-se-gen-zapina' },
    { say: 'Zabalení vydrží roky a zdědí ho i nové buňky.', terms: [['methylace-dna', 'chemické značky']], covers: [2], see: 'jak-se-gen-zapina' },
    { say: 'Jestli v dospělosti strávíš mléko, rozhoduje hlavně jediné písmeno.', act: 'Změnit písmeno', terms: [['laktaza', 'laktáza']], covers: [3], see: 'skutecny-vypinac-traveni-mleka' },
    { say: 'Většina DNA není recept. Jsou v ní ale i vypínače genů.', terms: [['zesilovac', 'vypínače']], covers: [4], see: 'jak-se-gen-zapina' },
  ],
  Stage,
};
export default film;
