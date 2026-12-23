import { DAD, MOM, P, Person, S, T, Tag, delay, seq } from './kit';
import type { FilmDef, StageProps } from './types';

const SICK = 'var(--bad)';
const LINE = { fill: 'none', stroke: 'var(--ink-3)', strokeWidth: 2.5, strokeLinejoin: 'round' as const };

/** Značka v rodokmenu: čtverec muž, kruh žena; s = nemoc, c = přenašeč (půlka výplně, jen když se má prozradit). */
function Kin({ sex, state, hint, r = 15 }: { sex: string; state: string; hint?: boolean; r?: number }) {
  const male = sex === 'm';
  const fill = state === 's' ? SICK : 'var(--surface)';
  return (
    <g>
      {male ? <rect x={-r} y={-r} width={2 * r} height={2 * r} rx={3} fill={fill} /> : <circle r={r + 1} fill={fill} />}
      {hint && state === 'c' && <path className="f-fade" style={delay(1300)} d={male ? `M0${-r}h${r}v${2 * r}h${-r}z` : `M0${-r - 1}a${r + 1} ${r + 1} 0 0 1 0 ${2 * r + 2}z`} fill={SICK} fillOpacity={0.55} />}
      {male ? <rect x={-r} y={-r} width={2 * r} height={2 * r} rx={3} fill="none" stroke="var(--ink)" strokeWidth={2.5} /> : <circle r={r + 1} fill="none" stroke="var(--ink)" strokeWidth={2.5} />}
    </g>
  );
}

/**
 * Tři generace: prarodiče 0, 1 · partner 2, jejich děti 3, 4, 5, partner 6 · vnoučata 7–9 (od 2 a 3) a 10–12 (od 5 a 6).
 * sex a state mají pro každého jeden znak: m/f a s (nemoc), c (přenašeč), . (nic).
 */
const AT: readonly (readonly [number, number])[] = [
  [150, 74], [250, 74], [56, 156], [118, 156], [200, 156], [282, 156], [344, 156], [44, 238], [87, 238], [130, 238], [270, 238], [313, 238], [356, 238],
];
const WIRE = 'M150 74H250M200 74V115M118 115H282M118 115V156M200 115V156M282 115V156M56 156H118M87 156V238M44 197H130M44 197V238M130 197V238M282 156H344M313 156V238M270 197H356M270 197V238M356 197V238';
type Fam = readonly [sex: string, state: string];
const RECESSIVE: readonly Fam[] = [['mfmfmmffmmfmf', '.sccccc.c..c.'], ['mfmfmmffmfmff', 'cc..scc...scs']];
const DOMINANT: readonly Fam[] = [['mffmffmfmmfmf', '.s.s.s.s.s.s.'], ['mfmfmmffmffmm', 's...ss....ss.']];
const X_LINKED: readonly Fam[] = [['mfmfmfmmfmfmm', 's..c.c.s..cs.'], ['mfmfmmffmmfmf', '.c.cs...ss...']];
// u recesivní rodiny musí být přenašeči oba rodiče nemocného dítěte
const FIRST: Fam = ['mfmfmmffmmfmf', '.sccc..sc...c'];

function Tree({ fam, hint }: { fam: Fam; hint?: boolean }) {
  return (
    <g>
      <path d={WIRE} {...LINE} />
      {AT.map(([x, y], k) => <P key={k} x={x} y={y} cls="f-pop" d={(k > 1 ? 1 : 0) * 250 + (k > 6 ? 1 : 0) * 250 + k * 25}><Kin sex={fam[0][k]} state={fam[1][k]} hint={hint} /></P>)}
    </g>
  );
}

const QUIZ = [
  [RECESSIVE[1], 'nejspíš recesivní'], [X_LINKED[1], 'nejspíš na chromozomu X'], [DOMINANT[1], 'nejspíš dominantní'],
  [FIRST, 'nejspíš recesivní'], [DOMINANT[0], 'nejspíš dominantní'], [X_LINKED[0], 'nejspíš na chromozomu X'],
] as const;

function Stage({ i, taps, seed }: StageProps) {
  const quiz = QUIZ[(seed + taps[6]) % QUIZ.length];
  return (
    <>
      <S i={i} at="0">
        {[0, 1, 2].map((k) => <P key={k} x={76 + k * 124} y={116} s={1.25} cls="f-pop" d={k * 350}><Person who={k === 1 ? 'm' : 'f'} c={k === 2 ? SICK : k ? DAD : MOM} mood={k === 2 ? 'sad' : 'ok'} /></P>)}
        {['f', 'm', 'f'].map((sex, k) => <P key={k} x={76 + k * 124} y={210} cls="f-pop" d={200 + k * 350}><Kin sex={sex} state={k === 2 ? 's' : '.'} r={23} /></P>)}
        <T x={76} y={266} s={15}>žena</T><T x={200} y={266} s={15}>muž</T><T x={324} y={266} s={15}>má nemoc</T>
      </S>
      <S i={i} at="1">
        <path d="M130 100H270M200 100V204M110 152H290M110 152V204M290 152V204" {...LINE} />
        <P x={130} y={100}><Kin sex="m" state="c" hint r={24} /></P><P x={270} y={100}><Kin sex="f" state="c" hint r={24} /></P>
        {['.', 's', 'c'].map((state, k) => <P key={k} x={110 + k * 90} y={210} cls="f-pop" d={300 + k * 120}><Kin sex={k === 1 ? 'f' : 'm'} state={state} hint r={24} /></P>)}
        <P x={56} y={106} cls="f-fade" d={1500}><T s={14}>přenašeč</T></P><P x={348} y={106} cls="f-fade" d={1500}><T s={14}>přenašečka</T></P>
        <T x={200} y={268} s={14}>nemocné dítě zdravých rodičů</T>
      </S>
      <S i={i} at="2"><Tree fam={FIRST} hint /><P x={200} y={280} cls="f-fade" d={1500}><T s={14}>babička ji má, její děti ne, vnučka zase ano</T></P></S>
      <S i={i} at="3"><Tree fam={DOMINANT[0]} /><P x={200} y={280} cls="f-fade" d={900}><T s={14}>každý nemocný má nemocného rodiče</T></P></S>
      <S i={i} at="4"><Tree fam={X_LINKED[0]} hint /><P x={200} y={280} cls="f-fade" d={1500}><T s={14}>přenášejí ji dcery, nemocní jsou jejich synové</T></P></S>
      <S i={i} at="5">
        <path d="M168 66H232M200 66V94M126 94H274M126 94V122M274 94V122M62 122H126M94 122V150M94 150H150V180M274 122H338M306 122V150M306 150H250V180M200 183V238" {...LINE} />
        <path d="M150 177H250M150 184H250" {...LINE} />
        {[[[168, 66], [126, 122], [150, 180], [200, 240]], [[168, 66], [274, 122], [250, 180], [200, 240]]].map((path, side) => (
          <path key={side} className="f-draw" style={{ ...delay(700), animationDuration: '2.2s' }} pathLength={1} d={`M${path.map((p) => p.join(' ')).join('L')}`} fill="none" stroke={SICK} strokeOpacity={0.45} strokeWidth={13} strokeLinejoin="round" strokeLinecap="round" />
        ))}
        {([[168, 66, 'm', 'c'], [232, 66, 'f', '.'], [62, 122, 'f', '.'], [126, 122, 'm', 'c'], [274, 122, 'f', 'c'], [338, 122, 'm', '.'], [150, 180, 'm', 'c'], [250, 180, 'f', 'c'], [200, 240, 'f', 's']] as const).map(([x, y, sex, state], k) => (
          <P key={k} x={x} y={y} cls="f-pop" d={k * 60}><Kin sex={sex} state={state} hint r={14} /></P>
        ))}
        <T x={92} y={186} s={14}>bratranec</T><T x={318} y={186} s={14}>sestřenice</T><T x={200} y={280} s={14}>stejná skrytá chyba přišla z obou stran</T>
      </S>
      <S i={i} at="6">
        <g key={taps[6]}><Tree fam={quiz[0]} /><P x={200} y={278} cls="f-pop" d={3600}><Tag s={15} c="var(--accent)" ink="var(--surface)">{quiz[1]}</Tag></P></g>
        <g key={`t${taps[6]}`} className="f-gone" style={{ animationDuration: '3.6s' }}>{seq(3).map((k) => <circle key={k} cx={186 + k * 14} cy={278} r={3.5} fill="var(--ink-3)" />)}</g>
      </S>
    </>
  );
}

const film: FilmDef = {
  scenes: [
    { say: 'Rodokmen: kruh je žena, čtverec muž. Plný má sledovanou nemoc.', terms: [['rodokmen', 'rodokmen']], covers: [1], see: 'postav-si-rodinu-pres-ctyri-generace' },
    { say: 'Přenašeče nepoznáš. Je zdravý, ale chybu může předat dál.', terms: [['prenasec', 'přenašeč']], covers: [1], see: 'postav-si-rodinu-pres-ctyri-generace' },
    { say: 'Nemoc přeskočila generaci? Bývá recesivní.', terms: [['recesivni', 'recesivní']], covers: [2], see: 'tri-typicke-vzorce' },
    { say: 'Je v každé generaci? Bývá dominantní.', terms: [['dominantni', 'dominantní']], covers: [3], see: 'tri-typicke-vzorce' },
    { say: 'Mají ji hlavně muži? Bývá na chromozomu X.', terms: [['x-vazana', 'vázaná na X']], covers: [4], see: 'tri-typicke-vzorce' },
    { say: 'Příbuzní mívají stejné skryté chyby. U jejich dětí riziko roste.', terms: [['pribuzensky-snatek', 'příbuzní partneři']], covers: [5], see: 'pribuzenske-snatky' },
    { say: 'Zkus to sám: jak se dědí nemoc v téhle rodině?', act: 'Jiná rodina', covers: [2, 3, 4], see: 'urci-typ-dedicnosti' },
  ],
  Stage,
};
export default film;
