import { A, Arrow, Body, DAD, Mark, MOM, P, Person, S, T, Tag, seq } from './kit';
import type { FilmDef, StageProps } from './types';

/** Kytka v plné velikosti (120 jednotek), roste od [0, 0] nahoru. */
function Plant({ c = '#d8434b', leaf = '#3f9a54' }: { c?: string; leaf?: string }) {
  return (
    <g>
      <path d="M0 0V-104" stroke={leaf} strokeWidth={7} strokeLinecap="round" />
      {seq(3).map((k) => <path key={k} d={k % 2 ? 'M0 0c8-20 26-24 38-20c-4 18-20 26-38 20z' : 'M0 0c-8-20-26-24-38-20c4 18 20 26 38 20z'} transform={`translate(0 ${-18 - k * 25})`} fill={leaf} />)}
      <g transform="translate(0 -110)">{seq(6).map((k) => <ellipse key={k} cy={-14} rx={9} ry={14} fill={c} transform={`rotate(${k * 60})`} />)}<circle r={8} fill="var(--film-light)" /></g>
    </g>
  );
}

const Pot = () => <path d="M-26-4h52l-7 38h-38z" fill="#c9774d" stroke="#a65a34" strokeWidth={2} strokeLinejoin="round" />;
const Sun = ({ s = 1 }: { s?: number }) => <g transform={`scale(${s})`}><g className="f-spin">{seq(8).map((k) => <path key={k} d="M0-20V-28" transform={`rotate(${k * 45})`} stroke="var(--film-light)" strokeWidth={5} strokeLinecap="round" />)}</g><circle r={15} fill="var(--film-light)" /></g>;
const Water = ({ x, y, d }: { x: number; y: number; d: number }) => <P x={x} y={y} cls="f-pop" d={d}><path d="M0-9c5 7 7 10 7 14a7 7 0 0 1-14 0c0-4 2-7 7-14z" fill="#4aa3df" /></P>;

/** Talíř: běžné jídlo plné bílkovin, nebo dieta. */
function Plate({ diet }: { diet: boolean }) {
  return (
    <g>
      <circle r={52} fill="var(--surface-2)" stroke="var(--line-strong)" strokeWidth={3} /><circle r={38} fill="var(--surface)" />
      {diet ? (
        <g>
          <circle cx={-14} cy={-10} r={14} fill="#d8434b" /><path d="M-14-23q3-8 10-8" fill="none" stroke="#3f9a54" strokeWidth={4} strokeLinecap="round" />
          <path d="M4-6l30 9l-26 13z" fill="#ef8f35" stroke="#ef8f35" strokeWidth={4} strokeLinejoin="round" /><path d="M-24 14q10-9 20 0q8 10-2 16h-14q-10-6-4-16z" fill="#6cb85c" />
        </g>
      ) : (
        <g>
          <path d="M-32-6c4-18 30-20 36-6s-6 24-18 24s-20-8-18-18z" fill="#a8553f" /><circle cx={-14} cy={-6} r={5} fill="#f3d9c4" />
          <ellipse cx={18} cy={12} rx={17} ry={14} fill="#fff" stroke="#dcd6c8" strokeWidth={1.5} /><circle cx={18} cy={12} r={7} fill="#ffc531" />
          <path d="M8-26l24 6l-2 14l-22-6z" fill="#f2cf57" />
        </g>
      )}
    </g>
  );
}

const CROWD = [104, 118, 96, 124, 110, 90, 114];
/** o kolik jsou kytky v záhonu různé samy od sebe (v obou záhonech stejně) */
const VARIETY = [0.86, 1, 0.78, 0.93];

function Stage({ i, taps }: StageProps) {
  const diet = taps[1] % 2 === 1;
  const swap = taps[4] % 2 === 1;
  return (
    <>
      <S i={i} at="0">
        <path d="M200 52V240" stroke="var(--line)" strokeWidth={2} />
        <P x={110} y={218} s={1.12} cls="f-rise" d={300}><Plant /></P><g transform="translate(110 218)"><Pot /></g>
        <P x={290} y={218} s={0.5} cls="f-rise" d={300}><Plant leaf="#a99a4a" /></P><g transform="translate(290 218)"><Pot /></g>
        <P x={44} y={84}><Sun /></P>{seq(3).map((k) => <Water key={k} x={38 + k * 14} y={150 + (k % 2) * 16} d={500 + k * 120} />)}
        <path d="M318 78a14 14 0 0 1 14-14a18 18 0 0 1 34 4a13 13 0 0 1 0 26h-44a13 13 0 0 1-4-16z" fill="var(--film-grey)" />
        <T x={200} y={280} s={15}>stejné semínko, stejné geny</T>
      </S>
      <S i={i} at="1">
        <g key={String(diet)}><P x={76} y={142} cls="f-pop"><Plate diet={diet} /></P><T x={76} y={222} s={15} b>{diet ? 'dieta' : 'běžné jídlo'}</T></g>
        <Arrow from={[138, 142]} to={[168, 142]} w={5} />
        <rect x={186} y={68} width={34} height={150} rx={17} fill="var(--surface-2)" stroke="var(--line-strong)" strokeWidth={2.5} />
        <rect className="f-bar" x={191} y={diet ? 186 : 84} width={24} height={diet ? 27 : 129} rx={12} fill={diet ? 'var(--good)' : 'var(--bad)'} />
        <T x={203} y={238} s={14}>škodlivá</T><T x={203} y={254} s={14}>látka v krvi</T>
        <Arrow from={[236, 142]} to={[266, 142]} w={5} d={300} />
        <P x={326} y={142} s={1.5}><Person who="k" c="var(--accent)" mood={diet ? 'ok' : 'sad'} /></P><Mark key={`m${diet}`} ok={diet} x={366} y={184} r={16} d={400} />
        <T x={326} y={222} s={14}>{diet ? 'vyvíjí se zdravě' : 'poškodí se mozek'}</T>
      </S>
      <S i={i} at="2">
        <P x={104} y={142} s={2}><Person who="b" c="var(--accent)" /></P>
        <P x={146} y={214} from={[0, -14]} ms={700}><path d="M0-9c5 7 7 10 7 14a7 7 0 0 1-14 0c0-4 2-7 7-14z" fill="var(--film-blood)" /></P>
        <Arrow from={[176, 160]} to={[214, 160]} w={5} d={400} />
        <rect x={234} y={92} width={130} height={136} rx={10} fill="var(--surface-2)" stroke="var(--line-strong)" strokeWidth={2.5} /><path d="M252 112h70M252 126h46" stroke="var(--ink-3)" strokeWidth={4} strokeLinecap="round" />
        {seq(6).map((k) => <P key={k} x={262 + (k % 3) * 37} y={160 + Math.floor(k / 3) * 40} cls="f-pop" d={700 + k * 130}><circle r={14} fill="none" stroke="var(--ink-3)" strokeWidth={1.5} strokeDasharray="3 3" /><circle r={11.5} fill="var(--film-blood)" /></P>)}
        <T x={200} y={272} s={14}>kdo má nemoc v genech, dostane dietu hned</T>
      </S>
      <S i={i} at="3">
        {CROWD.map((h, k) => <P key={k} x={32 + k * 35} y={186} cls="f-rise" d={k * 70}><Body h={h} c={k % 2 ? MOM : DAD} long={k % 2 === 1} /></P>)}
        <rect className="f-pop" x={18} y={204} width={186} height={26} rx={8} fill="var(--accent)" /><rect x={208} y={204} width={44} height={26} rx={8} fill="var(--film-light)" />
        <text x={111} y={222} textAnchor="middle" style={{ fontSize: 15, fontWeight: 700, fill: 'var(--surface)' }}>geny</text>
        <T x={18} y={254} s={14} a="start">rozdíly ve výšce</T><T x={252} y={254} s={14} a="end">prostředí</T>
        <path d="M278 56V262" stroke="var(--line)" strokeWidth={2} />
        <P x={332} y={196} cls="f-rise" d={600}><Body h={124} c="var(--accent)" /></P><Tag x={332} y={222} s={14} c="var(--surface-2)" ink="var(--ink)">80 % z tebe</Tag><Mark ok={false} x={332} y={250} r={13} d={1200} />
      </S>
      <S i={i} at="4">
        {[0, 1].map((side) => {
          const rich = (side === 0) !== swap;
          return (
            <g key={side} transform={`translate(${104 + side * 192} 0)`}>
              <path className="f-c" d="M-86 212h172l-9 40h-154z" fill={rich ? '#6b4630' : '#d3bd96'} stroke="#4f3324" strokeOpacity={0.4} strokeWidth={2} strokeLinejoin="round" />
              {VARIETY.map((v, k) => <A key={k} i={i} wait={k * 60} at={{ 4: [-62 + k * 41, 212, v * (rich ? 1.02 : 0.5)] }}><Plant c={k % 2 ? '#f0a5b5' : '#d8434b'} /></A>)}
              <T y={274} s={15} b>{rich ? 'dobrá půda' : 'chudá půda'}</T>
            </g>
          );
        })}
      </S>
      <S i={i} at="5">
        <path d="M14 256H386" stroke="var(--line-strong)" strokeWidth={4} strokeLinecap="round" />
        {([[56, 152.8, MOM, 0], [122, 168, DAD, 100], [258, 168.5, MOM, 700], [324, 180.1, DAD, 800]] as const).map(([x, cm, c, d]) => <P key={x} x={x} y={254} cls="f-rise" d={d}><Body h={cm * 1.05} c={c} long={c === MOM} /></P>)}
        <path d={`M56 ${254 - 160.4}H292M122 ${254 - 176.4}H366`} stroke="var(--ink)" strokeWidth={2} strokeDasharray="5 5" />
        <P x={190} y={126} cls="f-pop" d={1300}><Tag s={15} c={MOM} ink="var(--surface)">+16 cm</Tag></P><P x={190} y={58} cls="f-pop" d={1500}><Tag s={15} c={DAD} ink="var(--surface)">+12 cm</Tag></P>
        <T x={89} y={280} s={16} b>1896</T><T x={291} y={280} s={16} b>1996</T>
      </S>
    </>
  );
}

const film: FilmDef = {
  scenes: [
    { say: 'Geny jsou recept. Výsledek dělá i prostředí.', see: 'nemoc-z-genu-kterou-leci-jidlo' },
    { say: 'Tady vadný gen škodí jen s běžným jídlem. S dietou ne.', act: 'Změnit jídlo', terms: [['fenylketonurie', 'fenylketonurie']], covers: [1], see: 'nemoc-z-genu-kterou-leci-jidlo' },
    { say: 'Proto se každému miminku bere kapka krve.', terms: [['novorozenecky-screening', 'novorozenecký screening']], covers: [1], see: 'nemoc-z-genu-kterou-leci-jidlo' },
    { say: 'Dědivost mluví o rozdílech mezi lidmi. O tobě samotném nic neříká.', terms: [['heritabilita', 'dědivost']], covers: [2], see: 'dedivost-kolik-rozdilu-jde-na-vrub-genum' },
    { say: 'Stejná semínka, jiná půda. Rozdíl mezi záhony dělá jen prostředí.', act: 'Prohodit půdu', covers: [3], see: 'dedivost-kolik-rozdilu-jde-na-vrub-genum' },
    { say: 'Výška je hodně dědivá. A přesto Češi za sto let vyrostli.', covers: [4], see: 'vyska-velmi-dediva-a-presto-rostla' },
  ],
  Stage,
};
export default film;
