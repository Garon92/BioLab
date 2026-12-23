import type { CSSProperties } from 'react';
import { Arrow, Mark, P, Person, S, T, Tag, seq } from './kit';
import type { FilmDef, StageProps } from './types';

const BAD = 'var(--bad)';
const GOOD = 'var(--good)';
const HEAT = ['#ffc531', '#f7a03b', '#ea6b3c', 'var(--bad)'];

/** Středy buněk ve včelí plástvi kolem [0, 0]. */
const hex = (cols: number, rows: number, gap: number) =>
  seq(cols * rows).map((k) => [(k % cols - (cols - 1) / 2 + (Math.floor(k / cols) % 2 ? 0.25 : -0.25)) * gap, (Math.floor(k / cols) - (rows - 1) / 2) * gap * 0.88] as const);

/** Buňka ve tkáni. */
const Dot = ({ r, c = 'var(--film-grey)' }: { r: number; c?: string }) => <><circle className="f-c" r={r} fill={c} fillOpacity={0.55} stroke={c} strokeWidth={1.5} /><circle className="f-c" r={r * 0.36} fill={c} /></>;

const BIG = hex(12, 7, 30);
const MID = hex(9, 8, 27);

/** Auto: jede, nebo stojí. */
function Car({ go }: { go: boolean }) {
  return (
    <g>
      {go && seq(3).map((k) => <path key={k} className="f-pulse" d={`M${-104 - (k % 2) * 12} ${-46 + k * 17}h-30`} stroke="var(--ink-3)" strokeWidth={5} strokeLinecap="round" />)}
      <path d="M-78 0c-6 0-10-4-10-10v-12c0-8 6-12 14-13l22-3l20-22c4-4 8-6 14-6h34c7 0 12 3 16 8l16 21l24 4c9 2 14 8 14 16v9c0 5-4 8-9 8z" fill="#4a7fd6" />
      <path d="M-42-39l14-15c2-2 4-3 7-3h10v18zM-3-57h18c4 0 7 1 9 4l11 14h-38z" fill="#d3ecfa" />
      {[-48, 48].map((x) => <g key={x} transform={`translate(${x} 0)`}><circle r={16} fill="#2f3b45" /><g className={go ? 'f-spin' : undefined} style={{ animationDuration: '.7s' }}><path d="M-9 0h18M0-9v18" stroke="#b9c5cd" strokeWidth={4} strokeLinecap="round" /></g></g>)}
    </g>
  );
}

/** Silnice, která pod autem ubíhá. */
const Road = ({ go }: { go: boolean }) => (
  <g>
    <path d="M14 18H386" stroke="var(--line-strong)" strokeWidth={5} strokeLinecap="round" />
    <clipPath id="silnice"><rect x={14} y={24} width={372} height={14} /></clipPath>
    <g clipPath="url(#silnice)"><g className={go ? 'f-roll' : undefined} style={{ '--turn': '-48px', animationDuration: '.5s' } as CSSProperties}>{seq(10).map((k) => <path key={k} d={`M${k * 48} 31h24`} stroke="var(--line-strong)" strokeWidth={5} strokeLinecap="round" />)}</g></g>
  </g>
);

/** Pedál. down = sešlápnutý, broken = pokažený */
const Pedal = ({ down, broken, c }: { down: boolean; broken: boolean; c: string }) => (
  <g>
    <path d="M0-46V-6" stroke="var(--ink-3)" strokeWidth={7} strokeLinecap="round" />
    <g className="f-x" style={{ transform: `translateY(${down ? 14 : 0}px)` }}>
      <rect className="f-c" x={-19} y={-20} width={38} height={46} rx={8} fill={broken ? BAD : c} /><path d="M-10-9h20M-10 2h20M-10 13h20" stroke="var(--surface)" strokeWidth={4} strokeLinecap="round" />
    </g>
  </g>
);

const near = (cells: readonly (readonly [number, number])[], r: number, x = 0, y = 0) => cells.filter(([a, b]) => Math.hypot(a - x, b - y) <= r);

function Stage({ i, taps }: StageProps) {
  const hits = 1 + (taps[2] % 4);
  const broken = [1, 2, 0][taps[4] % 3];
  const reach = [8, 40, 66, 106][hits - 1];
  return (
    <>
      <S i={i} at="0">
        <g transform="translate(200 160)">
          {BIG.map(([x, y], k) => <g key={k} transform={`translate(${x} ${y})`}><Dot r={13} /></g>)}
          {near(BIG, 78, 7.5, 0).map(([x, y]) => <P key={`${x}${y}`} x={x} y={y} cls="f-pop" d={400 + Math.hypot(x - 7.5, y) * 34}><circle r={14} fill="var(--surface)" /><Dot r={13} c={BAD} /></P>)}
        </g>
      </S>
      <S i={i} at="1">
        <g transform="translate(136 160)">
          {MID.map(([x, y], k) => {
            const patch = ([[-70, -50, 34], [30, -60, 24], [64, 30, 38], [-40, 62, 26]] as const).some(([a, b, r]) => Math.hypot(x - a, y - b) < r);
            return <g key={k} transform={`translate(${x} ${y})`}><Dot r={12} c={patch ? HEAT[0] : undefined} /></g>;
          })}
        </g>
        <P x={328} y={144} s={1.35}><Person who="m" c={GOOD} /></P><Mark ok x={364} y={182} r={16} d={600} />
        <circle cx={284} cy={228} r={8} fill={HEAT[0]} /><T x={298} y={233} s={14} a="start">jedna změna</T>
      </S>
      <S i={i} at="2">
        <g transform="translate(136 150)">
          {MID.map(([x, y], k) => <g key={k} transform={`translate(${x} ${y})`}><Dot r={12} c={Math.hypot(x - 6.75, y - 11.9) <= reach ? HEAT[hits - 1] : undefined} /></g>)}
        </g>
        <T x={328} y={86} s={14}>změn v buňce</T><T x={328} y={134} s={46} b>{hits}</T>
        {seq(4).map((k) => <rect key={k} className="f-c" x={286 + k * 22} y={152} width={17} height={17} rx={5} fill={k < hits ? HEAT[hits - 1] : 'var(--surface-2)'} stroke="var(--line-strong)" strokeWidth={1.5} />)}
        <T x={328} y={202} s={15} b>{['skoro nic', 'roste rychleji', 'utlačuje ostatní', 'nádor'][hits - 1]}</T>
        <T x={200} y={284} s={14}>kolik změn je potřeba, se nádor od nádoru liší</T>
      </S>
      <S i={i} at="3-4"><g transform="translate(0 230)"><Road go={i === 3 || broken === 2} /></g><P x={150} y={230}><Car go={i === 3 || broken === 2} /></P></S>
      <S i={i} at="3">
        <P x={284} y={104}><Pedal down={false} broken={false} c={GOOD} /></P><P x={344} y={104}><Pedal down broken c={GOOD} /></P>
        <T x={314} y={166} s={14}>jeden se zasekl</T><Tag x={96} y={86} s={16} c={GOOD} ink="var(--surface)">plyn</Tag><T x={96} y={122} s={14}>dvě kopie genu</T>
      </S>
      <S i={i} at="4">
        {[0, 1].map((k) => <P key={k} x={284 + k * 60} y={104}><Pedal down={broken <= k} broken={broken > k} c="#5b6b78" />{broken > k && <path className="f-pop" d="M-15-16l30 38M15-16l-30 38" stroke="var(--ink)" strokeWidth={5} strokeLinecap="round" />}</P>)}
        <T x={314} y={166} s={14}>{['obě fungují', 'druhá ještě brzdí', 'nebrzdí nic'][broken]}</T><Tag x={96} y={86} s={16} c="#5b6b78" ink="#ffffff">brzda</Tag><T x={96} y={122} s={14}>dvě kopie genu</T>
      </S>
      <S i={i} at="5">
        <path d="M200 52V276" stroke="var(--line)" strokeWidth={2} />
        {[0, 1].map((side) => (
          <g key={side} transform={`translate(${100 + side * 200} 0)`}>
            <P x={-62} y={92} s={0.8}><Person who="k" c={side ? 'var(--warn)' : GOOD} /></P><T x={24} y={88} s={14}>{side ? 'zdědil jednu' : 'zdědil obě'}</T><T x={24} y={105} s={14}>{side ? 'pokaženou' : 'v pořádku'}</T>
            {seq(12).map((k) => {
              const hit = k === 5;
              return (
                <g key={k} transform={`translate(${-63 + (k % 4) * 42} ${154 + Math.floor(k / 4) * 40})`}>
                  <circle r={17} fill="var(--surface-2)" stroke="var(--line-strong)" strokeWidth={1.5} />
                  {hit && side === 1 && <circle className="f-fade" style={{ '--d': '1700ms' } as CSSProperties} r={18} fill={BAD} fillOpacity={0.3} stroke={BAD} strokeWidth={4} />}
                  <circle cx={-6} r={5} fill={side ? BAD : GOOD} /><circle cx={6} r={5} fill={GOOD} />
                  {hit && <circle className="f-pop" style={{ '--d': '1200ms' } as CSSProperties} cx={6} r={6} fill={BAD} />}
                </g>
              );
            })}
            <P y={274} cls="f-fade" d={1700}><T s={14} b>{side ? 'jeden zásah stačí' : 'zásah ještě nevadí'}</T></P>
          </g>
        ))}
      </S>
      <S i={i} at="6">
        <g transform="translate(76 92)"><rect x={-42} y={-7} width={60} height={14} rx={3} fill="#fbf8f0" stroke="var(--ink-3)" strokeWidth={2} /><rect x={18} y={-7} width={24} height={14} rx={3} fill="#e0a25a" /><rect x={-48} y={-7} width={9} height={14} rx={3} fill={BAD} /><path className="f-bob" d="M-46-16c-12-9 6-15-4-24" fill="none" stroke="var(--film-grey)" strokeWidth={5} strokeLinecap="round" /></g>
        <P x={200} y={88}><g className="f-spin">{seq(8).map((k) => <path key={k} d="M0-24V-33" transform={`rotate(${k * 45})`} stroke="var(--film-light)" strokeWidth={6} strokeLinecap="round" />)}</g><circle r={18} fill="var(--film-light)" /></P>
        <g transform="translate(324 88)"><circle r={27} fill="var(--surface-2)" stroke="var(--ink-2)" strokeWidth={4} /><path d="M0-15V0L10 8" fill="none" stroke="var(--ink)" strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" /></g>
        {[76, 200, 324].map((x, c) => <g key={x}><Arrow from={[x, 126]} to={[x, 146]} c={BAD} w={4} d={200 + c * 250} />{seq(12).map((k) => <P key={k} x={x - 30 + (k % 4) * 20} y={166 + Math.floor(k / 4) * 20} cls="f-pop" d={300 + c * 250 + k * 110}><circle r={7} fill={BAD} /></P>)}</g>)}
        <path d="M36 236v7h204v-7M284 236v7h80v-7" fill="none" stroke="var(--ink-3)" strokeWidth={2.5} /><T x={138} y={266} s={15} b>tohle ovlivníš</T><T x={324} y={266} s={15} b>tohle ne</T>
      </S>
    </>
  );
}

const film: FilmDef = {
  scenes: [
    { say: 'Rakovina začíná v jedné jediné buňce.', terms: [['rakovina', 'rakovina']], covers: [1], see: 'jak-klon-bunek-preroste-ostatni' },
    { say: 'Jedna změna nestačí. Takové buňky má skoro každý.', terms: [['somaticka-mutace', 'změna v těle']], covers: [2], see: 'jak-klon-bunek-preroste-ostatni' },
    { say: 'Zlé je, až když se jich v jedné linii buněk sejde víc.', act: 'Přidat změnu', terms: [['ridici-mutace', 'řídicí mutace']], covers: [1, 2], see: 'jak-klon-bunek-preroste-ostatni' },
    { say: 'Některé geny jsou plyn. Stačí, když se zasekne jeden.', terms: [['onkogen', 'onkogen']], covers: [3], see: 'plyn-a-brzdy' },
    { say: 'Jiné jsou brzda. Zklame, až když se pokazí obě kopie.', act: 'Pokazit nebo opravit', terms: [['nadorovy-supresor', 'nádorový supresor']], covers: [3], see: 'dva-zasahy-do-jednoho-genu' },
    { say: 'Zdědit se dá jedna pokažená brzda. Nádor ne.', terms: [['dvouzasahova-hypoteza', 'dva zásahy'], ['brca', 'geny BRCA']], covers: [4], see: 'kdyz-se-sklon-dedi' },
    { say: 'Kouření, slunce a věk přidávají další změny.', terms: [['mutagen', 'mutageny']], covers: [5], see: 'mutace-z-prostredi' },
  ],
  Stage,
};
export default film;
