import { DOWN_RISK_BY_MATERNAL_AGE } from '@/content/facts';
import { formatInt } from '@/lib/format';
import { Arrow, Body, Cell, DAD, Helix, MOM, P, Person, Rod, S, Strand, T, seq } from './kit';
import type { FilmDef, StageProps } from './types';

const BAD = 'var(--bad)';

/** Kolik dětí připadá na jedno s trisomií 21: tolik čtverečků, jeden červený. */
function OneIn({ n }: { n: number }) {
  const w = 196;
  const cols = Math.ceil(Math.sqrt(n * (w / 172)));
  const step = w / cols;
  const gap = step * 0.18;
  const box = (k: number) => `M${(k % cols) * step} ${Math.floor(k / cols) * step}h${step - gap}v${step - gap}h${gap - step}z`;
  const red = Math.floor(n / cols / 2) * cols + Math.floor(cols / 2);
  const size = Math.max(step - gap, 9);
  return (
    <g>
      <path d={seq(n).filter((k) => k !== red).map(box).join('')} fill="var(--film-grey)" />
      <rect className="f-pop" x={(red % cols) * step - (size - step + gap) / 2} y={Math.floor(red / cols) * step - (size - step + gap) / 2} width={size} height={size} rx={size * 0.2} fill={BAD} />
    </g>
  );
}

function Stage({ i, taps }: StageProps) {
  const germ = taps[2] % 2 === 1;
  const risk = DOWN_RISK_BY_MATERNAL_AGE[Math.min(taps[6] + 2, DOWN_RISK_BY_MATERNAL_AGE.length - 1)];
  return (
    <>
      <S i={i} at="0">
        <Strand seq="GATTACA" x={200} y={126} gap={48} s={40} rail={-1} /><Strand seq="CTAGTGT" x={200} y={184} gap={48} s={40} rail={1} d={(k) => 200 + k * 220} />
        <P x={200} y={184} cls="f-pop" d={1900}><rect x={-26} y={-26} width={52} height={52} rx={14} fill="none" stroke={BAD} strokeWidth={5} /></P><T x={200} y={258} s={14}>k T patří A, ne G</T>
      </S>
      <S i={i} at="1">
        <P x={76} y={94}><g className="f-spin">{seq(8).map((k) => <path key={k} d="M0-32V-44" transform={`rotate(${k * 45})`} stroke="var(--film-light)" strokeWidth={7} strokeLinecap="round" />)}</g><circle r={24} fill="var(--film-light)" /></P>
        <g transform="translate(300 116)"><rect x={-44} y={-8} width={66} height={16} rx={3} fill="#fbf8f0" stroke="var(--ink-3)" strokeWidth={2} /><rect x={22} y={-8} width={26} height={16} rx={3} fill="#e0a25a" /><rect x={-50} y={-8} width={9} height={16} rx={3} fill={BAD} />
          <path className="f-bob" d="M-52-18c-16-12 8-20-6-34M-36-20c-12-12 10-18-2-32" fill="none" stroke="var(--film-grey)" strokeWidth={6} strokeLinecap="round" /></g>
        {[[112, 128, 146, 176], [272, 140, 246, 176]].map(([x1, y1, x2, y2]) => <Arrow key={x1} from={[x1, y1]} to={[x2, y2]} c={BAD} w={5} d={400} />)}
        <P x={200} y={214}><Helix w={340} amp={26} turn={86} /></P>
        <P x={152} y={210} cls="f-pop" d={900}><path d="M-6-24L6-8L-7 2L8 22" fill="none" stroke={BAD} strokeWidth={7} strokeLinecap="round" strokeLinejoin="round" /></P><P x={242} y={210} cls="f-pop" d={1200}><path d="M-6-24L6-8L-7 2L8 22" fill="none" stroke={BAD} strokeWidth={7} strokeLinecap="round" strokeLinejoin="round" /></P>
      </S>
      <S i={i} at="2">
        <P x={104} y={250}><Body h={192} c="var(--film-cloth)" /></P>
        <g key={String(germ)}>
          <P x={germ ? 104 : 128} y={germ ? 172 : 128} cls="f-pop"><circle className="f-pulse" r={14} fill={BAD} fillOpacity={0.3} /><circle r={7.5} fill={BAD} /></P>
          <Arrow from={[166, 170]} to={[230, 170]} w={6} d={300} />
          <P x={300} y={160} s={1.7} cls="f-pop" d={600}><Person who="k" c={germ ? BAD : 'var(--good)'} /></P>
          <P x={300} y={246} cls="f-fade" d={800}><T s={15} b>{germ ? 'dítě ji má v každé buňce' : 'dítě ji nemá'}</T></P>
        </g>
        <T x={104} y={276} s={14}>{germ ? 've spermii nebo vajíčku' : 'v kůži'}</T>
      </S>
      <S i={i} at="3">
        <P x={86} y={156} s={1.55}><Person who="k" c="var(--accent)" /></P>
        {seq(65).map((k) => <P key={k} x={180 + (k % 11) * 18.6} y={90 + Math.floor(k / 11) * 21} cls="f-pop" d={k * 14}><circle r={7} fill={k < 52 ? DAD : MOM} /></P>)}
        <circle cx={186} cy={240} r={7} fill={DAD} /><T x={199} y={245} s={14} a="start">od táty</T><circle cx={282} cy={240} r={7} fill={MOM} /><T x={295} y={245} s={14} a="start">od mámy</T>
      </S>
      <S i={i} at="4">
        <P x={78} y={160}><Cell r={58} c={MOM} nucleus={0} /></P><P x={64} y={156}><Rod h={56} w={15} segs={[MOM]} /></P><P x={92} y={156}><Rod h={56} w={15} segs={[DAD]} /></P>
        <Arrow from={[146, 140]} to={[190, 112]} w={5} d={300} /><Arrow from={[146, 182]} to={[190, 208]} w={5} d={300} />
        <P x={244} y={104}><Cell r={46} c={MOM} nucleus={0} /></P><P x={244} y={222}><Cell r={46} c={MOM} nucleus={0} /></P>
        <P x={231} y={101} from={[-150, 50]} d={600}><Rod h={52} w={14} segs={[MOM]} /></P><P x={258} y={101} from={[-150, 50]} d={600}><Rod h={52} w={14} segs={[DAD]} /></P>
        <T x={302} y={102} s={17} b a="start">24</T><T x={302} y={120} s={14} a="start">jeden navíc</T><T x={302} y={220} s={17} b a="start">22</T><T x={302} y={238} s={14} a="start">jeden chybí</T>
      </S>
      <S i={i} at="5">
        <P x={104} y={150} s={1.6}><Person who="k" c="var(--accent)" /></P><T x={104} y={246} s={18} b>47 chromozomů</T>
        {[0, 1, 2].map((k) => <P key={k} x={256 + k * 42} y={156} cls="f-pop" d={300 + k * 350}><Rod h={84} w={24} cen={0.24} segs={[k === 1 ? DAD : MOM]} /></P>)}
        <P x={340} y={162} cls="f-pop" d={1500}><rect x={-22} y={-42} width={44} height={92} rx={18} fill="none" stroke="var(--warn)" strokeWidth={4} /></P><T x={298} y={246} s={16} b>třikrát chromozom 21</T>
      </S>
      <S i={i} at="6">
        <P x={84} y={138} s={1.5}><Person who="f" c={MOM} hair={risk.age > 40 ? '#8d8178' : undefined} /></P><T x={84} y={232} s={20} b>{`${risk.age} let`}</T>
        <g key={risk.age} transform="translate(180 56)"><OneIn n={risk.oneIn} /></g>
        <T x={278} y={262} s={16} b>{`asi 1 dítě z ${formatInt(risk.oneIn)}`}</T>
      </S>
    </>
  );
}

const film: FilmDef = {
  scenes: [
    { say: 'Buňka při kopírování DNA občas udělá chybu.', terms: [['mutace', 'mutace']], covers: [1], see: 'telo-nebo-zarodecna-linie' },
    { say: 'DNA ničí i slunce a kouř. Něco se opravit nestihne.', terms: [['mutagen', 'mutageny']], covers: [2], see: 'telo-nebo-zarodecna-linie' },
    { say: 'Záleží, kde mutace vznikne. Podle toho ji dítě dostane, nebo ne.', act: 'Jiné místo', terms: [['somaticka-mutace', 'v těle'], ['zarodecna-mutace', 'v zárodečné linii']], covers: [4], see: 'telo-nebo-zarodecna-linie' },
    { say: 'Každé dítě má asi 60 až 70 nových. Většinu od táty.', terms: [['de-novo', 'nové mutace']], covers: [1, 4], see: 'nove-mutace-a-vek-rodicu' },
    { say: 'Někdy se chromozomy špatně rozejdou a jeden je navíc.', terms: [['nondisjunkce', 'nondisjunkce']], covers: [3], see: 'chromozom-navic-nebo-chybi' },
    { say: 'Dítě se třemi chromozomy 21 má Downův syndrom.', terms: [['trisomie', 'trisomie'], ['downuv-syndrom', 'Downův syndrom']], covers: [3], see: 'chromozom-navic-nebo-chybi' },
    { say: 'Vajíčka čekají desítky let. Proto riziko roste s věkem mámy.', act: 'O 5 let starší máma', terms: [['kohezin', 'proč']], covers: [3], see: 'proc-zalezi-na-veku-matky' },
  ],
  Stage,
};
export default film;
