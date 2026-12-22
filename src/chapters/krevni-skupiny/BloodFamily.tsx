import { motion } from 'framer-motion';
import { useState } from 'react';
import { Figure, Icon, Prose, Segmented, Sources } from '@/components';
import { FACTS } from '@/content/facts';
import { formatPercent } from '@/lib/format';
import { useReducedMotionPref } from '@/lib/hooks';
import { ABO, RH, WHY_NOT_RH, childOdds, origins, tell, whyNotAbo, type AboAllele, type Locus, type Origin, type RhAllele } from './family';
import { label, type Abo, type BloodType, type Rh } from './model';
import s from './family.module.css';

/** Skupina člověka; null = nevím. */
interface Maybe {
  abo: Abo | null;
  rh: Rh | null;
}

const GROUPS: readonly Abo[] = ['0', 'A', 'B', 'AB'];
const RHS: readonly Rh[] = ['+', '−'];
const UNKNOWN = {
  value: '?' as const,
  title: 'nevím',
  label: (
    <>
      <span aria-hidden="true">?</span>
      <span className="visually-hidden">nevím</span>
    </>
  ),
};
const choices = <T extends string>(list: readonly T[], unknown: boolean) => [
  ...(unknown ? [UNKNOWN] : []),
  ...list.map((v) => ({ value: v, label: v })),
];
const known = <T extends string>(v: T | '?'): T | null => (v === '?' ? null : v);
const groupText = (p: Maybe) => (p.abo && p.rh ? label({ abo: p.abo, rh: p.rh }) : p.abo ? `${p.abo} (Rh neznám)` : p.rh ? `Rh${p.rh} (AB0 neznám)` : 'neznám');

/** Jeden člověk: přepínač skupiny AB0 a vedle něj Rh. */
function Person({ name, value, onChange, unknown = true }: { name: string; value: Maybe; onChange: (next: Maybe) => void; unknown?: boolean }) {
  return (
    <div className={s.person} role="group" aria-label={name}>
      <span className={s.personName} aria-hidden="true">
        {name}
      </span>
      <Segmented hideLabel label={`${name}: skupina AB0`} options={choices(GROUPS, unknown)} value={value.abo ?? '?'} onChange={(v) => onChange({ ...value, abo: known(v) })} />
      <Segmented hideLabel label={`${name}: Rh faktor`} options={choices(RHS, unknown)} value={value.rh ?? '?'} onChange={(v) => onChange({ ...value, rh: known(v) })} />
    </div>
  );
}

const W = 320;
const H = 216;
const CHIP = 28;
/** Předaná alela rodiče je blíž k dítěti, ať se čáry nekříží. */
const SPOT = {
  mom: { person: 66, given: 84, kept: 48, child: 143 },
  dad: { person: 254, given: 236, kept: 272, child: 177 },
} as const;
const PARENT_Y = 88;
const CHILD_Y = 150;

function Chip({ x, y, text, who }: { x: number; y: number; text: string; who?: 'mom' | 'dad' }) {
  return (
    <g>
      <rect
        x={x - CHIP / 2}
        y={y - CHIP / 2}
        width={CHIP}
        height={CHIP}
        rx={7}
        strokeWidth={1.5}
        style={who ? { fill: `var(--origin-${who})`, stroke: `var(--origin-${who})` } : { fill: 'var(--surface)', stroke: 'var(--line-strong)' }}
      />
      <text x={x} y={y + 5} textAnchor="middle" fontSize={15} fontWeight={700} style={{ fill: who ? `var(--origin-${who}-ink)` : 'var(--ink-2)', fontFamily: 'var(--font-mono)' }}>
        {text}
      </text>
    </g>
  );
}

/** Rodiče nahoře, dítě dole; barevné alely jsou ty předané. Bez `origin` skupiny nesedí. */
function Tree({ mom, dad, child, origin, describe }: { mom: string; dad: string; child: string; origin: Origin<string> | null; describe: string }) {
  const reduced = useReducedMotionPref();
  const person = { fill: 'var(--surface-2)', stroke: 'var(--ink-3)' };
  const name = { fill: 'var(--ink-2)', fontFamily: 'var(--font-display)' };
  const group = { fill: 'var(--ink)', fontFamily: 'var(--font-display)' };
  const size = (text: string) => (text.length > 2 ? 13 : 16);
  return (
    <svg className={s.tree} viewBox={`0 0 ${W} ${H}`} role="img" aria-label={describe}>
      <circle cx={SPOT.mom.person} cy={42} r={21} strokeWidth={1.5} style={person} />
      <rect x={SPOT.dad.person - 20} y={22} width={40} height={40} strokeWidth={1.5} style={person} />
      <path d={`M${W / 2} 170 l25 22 l-25 22 l-25 -22 Z`} strokeWidth={1.5} style={person} />
      {(['mom', 'dad'] as const).map((who) => (
        <g key={who}>
          <text x={SPOT[who].person} y={12} textAnchor="middle" fontSize={12} fontWeight={600} style={name}>
            {who === 'mom' ? 'Máma' : 'Táta'}
          </text>
          <text x={SPOT[who].person} y={42} dy="0.35em" textAnchor="middle" fontSize={size(who === 'mom' ? mom : dad)} fontWeight={700} style={group}>
            {who === 'mom' ? mom : dad}
          </text>
        </g>
      ))}
      <text x={W / 2 - 37} y={196} textAnchor="end" fontSize={12} fontWeight={600} style={name}>
        Ty
      </text>
      <text x={W / 2} y={192} dy="0.35em" textAnchor="middle" fontSize={size(child)} fontWeight={700} style={group}>
        {child}
      </text>

      {(['mom', 'dad'] as const).map((who) => {
        const at = SPOT[who];
        const from = PARENT_Y + CHIP / 2;
        const to = CHILD_Y - CHIP / 2;
        const line = `M${at.given} ${from} C${at.given} ${from + 22} ${at.child} ${to - 22} ${at.child} ${to}`;
        if (!origin)
          return (
            <g key={who}>
              <path d={line} fill="none" strokeWidth={2} strokeDasharray="4 5" style={{ stroke: 'var(--line-strong)' }} />
              <Chip x={at.given} y={PARENT_Y} text="?" />
              <Chip x={at.kept} y={PARENT_Y} text="?" />
              <Chip x={at.child} y={CHILD_Y} text="?" />
            </g>
          );
        return (
          <g key={who}>
            <path d={line} fill="none" strokeWidth={3} strokeLinecap="round" style={{ stroke: `var(--origin-${who})` }} />
            <Chip x={at.kept} y={PARENT_Y} text={origin[`${who}Kept`] ?? '?'} />
            <Chip x={at.given} y={PARENT_Y} text={origin[who]} who={who} />
            <motion.g
              key={`${origin.mom}${origin.dad}${mom}${dad}`}
              initial={reduced ? false : { x: at.given - at.child, y: PARENT_Y - CHILD_Y }}
              animate={{ x: 0, y: 0 }}
              transition={{ duration: 0.6, ease: [0.3, 0.7, 0.2, 1] }}
            >
              <Chip x={at.child} y={CHILD_Y} text={origin[who]} who={who} />
            </motion.g>
          </g>
        );
      })}
    </svg>
  );
}

/** Jeden gen: rodokmen, seznam možností a vysvětlení k vybrané. */
function Gene<A extends string, P extends string>({
  title,
  place,
  locus,
  hidden,
  mom,
  dad,
  child,
  show,
  whyNot,
}: {
  title: string;
  place: string;
  locus: Locus<A, P>;
  hidden: A;
  mom: P | null;
  dad: P | null;
  child: P;
  show: (p: P | null) => string;
  whyNot: string;
}) {
  const list = origins(locus, mom, dad, child);
  // výběr patří k zadaným skupinám: po jejich změně zase začíná nejpravděpodobnější možnost
  const input = `${mom}|${dad}|${child}`;
  const [picked, setPicked] = useState({ input, i: 0 });
  const i = picked.input === input ? picked.i : 0;
  const chosen = list[i] ?? null;
  const stories = list.map((o) => tell(o, { hidden, mom, dad, certain: list.length === 1 }));
  const pick = (next: number) => setPicked({ input, i: next });
  return (
    <section className={s.gene} aria-label={title}>
      <p className={s.geneHead}>
        <strong>{title}</strong> <span>{place}</span>
      </p>
      <Tree mom={show(mom)} dad={show(dad)} child={show(child)} origin={chosen} describe={`Máma ${show(mom)}, táta ${show(dad)}, ty ${show(child)}. ${chosen ? stories[i] : whyNot}`} />
      {chosen ? (
        <>
          {/* text ke všem možnostem leží na jednom místě (vidět je jen vybraný), takže se volby pod ním nehnou */}
          <div className={s.stories} aria-live="polite">
            {stories.map((text, k) => (
              <p key={text} data-off={k !== i || undefined} aria-hidden={k !== i || undefined}>
                {text}
              </p>
            ))}
          </div>
          <div
            className={s.options}
            role="radiogroup"
            aria-label={`${title}: jak k tomu mohlo dojít`}
            onKeyDown={(e) => {
              const step = e.key === 'ArrowDown' || e.key === 'ArrowRight' ? 1 : e.key === 'ArrowUp' || e.key === 'ArrowLeft' ? -1 : 0;
              if (!step) return;
              e.preventDefault();
              const next = (i + step + list.length) % list.length;
              pick(next);
              e.currentTarget.querySelectorAll<HTMLButtonElement>('[role="radio"]')[next]?.focus();
            }}
          >
            {list.map((o, k) => (
              <button
                key={`${o.mom}-${o.dad}`}
                type="button"
                role="radio"
                aria-checked={k === i}
                tabIndex={k === i ? 0 : -1}
                className={s.option}
                style={{ backgroundSize: `${o.share * 100}% 100%` }}
                onClick={() => pick(k)}
              >
                <span>
                  <b data-who="mom">{o.mom}</b> od mámy, <b data-who="dad">{o.dad}</b> od táty
                </span>
                <span className={s.share}>{list.length === 1 ? 'jediná možnost' : `asi ${formatPercent(o.share)}`}</span>
              </button>
            ))}
          </div>
        </>
      ) : (
        <div className={s.clash} aria-live="polite">
          <p>
            <Icon name="warning" size={16} /> <strong>Takhle to podle pravidel vyjít nemůže.</strong>
          </p>
          <p>{whyNot}</p>
          <p>
            Než z toho něco vyvodíš, ověř skupiny v lékařské zprávě, z paměti se snadno popletou. Vzácně existují i výjimky, třeba slabá
            varianta alely, kterou běžný test nezachytí.
          </p>
        </div>
      )}
    </section>
  );
}

/** Šance na jednotlivé skupiny dítěte jako vodorovné pruhy. */
function Odds<P extends string>({ title, kinds, odds, show }: { title: string; kinds: readonly P[]; odds: Record<P, number>; show: (p: P) => string }) {
  return (
    <div className={s.odds}>
      <p className={s.geneHead}>
        <strong>{title}</strong>
      </p>
      <dl>
        {kinds.map((k) => (
          <div key={k} className={s.odd} data-none={odds[k] === 0 || undefined}>
            <dt>{show(k)}</dt>
            <dd>
              <span className={s.track}>
                <span className={s.fill} style={{ width: `${odds[k] * 100}%` }} />
              </span>
              <span className={s.value}>{odds[k] === 0 ? 'nemůže' : odds[k] > 0.9999 ? 'vždy' : odds[k] < 0.01 ? 'pod 1 %' : `asi ${formatPercent(odds[k])}`}</span>
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

const showAbo = (p: Abo | null) => p ?? '?';
const showRh = (p: Rh | null) => (p ? `Rh${p}` : '?');

/** Po kom mám krevní skupinu a jakou můžou mít moje děti. Obě ukázky počítají se stejnou rodinou. */
export function BloodFamily() {
  const [me, setMe] = useState<BloodType>({ abo: '0', rh: '−' });
  const [mom, setMom] = useState<Maybe>({ abo: 'A', rh: '+' });
  const [dad, setDad] = useState<Maybe>({ abo: 'B', rh: '+' });
  const [partner, setPartner] = useState<Maybe>({ abo: 'A', rh: '+' });

  // když skupiny rodičů nesedí, počítá se jen s tou mojí
  const fit = <A extends string, P extends string>(locus: Locus<A, P>, m: P | null, d: P | null, c: P) => {
    const list = origins(locus, m, d, c);
    return list.length ? list : origins(locus, null, null, c);
  };
  const abo = childOdds<AboAllele, Abo>(ABO, fit(ABO, mom.abo, dad.abo, me.abo), partner.abo, GROUPS);
  const rh = childOdds<RhAllele, Rh>(RH, fit(RH, mom.rh, dad.rh, me.rh), partner.rh, RHS);
  const all = GROUPS.flatMap((g) => RHS.map((r) => ({ text: label({ abo: g, rh: r }), p: abo[g] * rh[r] }))).sort((a, b) => b.p - a.p);
  const clash = !origins(ABO, mom.abo, dad.abo, me.abo).length || !origins(RH, mom.rh, dad.rh, me.rh).length;

  return (
    <>
      <Figure
        title="Po kom to mám?"
        controlsPosition="top"
        controls={
          <div className={s.people}>
            <Person name="Ty" unknown={false} value={me} onChange={(v) => setMe({ abo: v.abo ?? me.abo, rh: v.rh ?? me.rh })} />
            <Person name="Máma" value={mom} onChange={setMom} />
            <Person name="Táta" value={dad} onChange={setDad} />
          </div>
        }
        caption={
          <>
            Barevnou alelu ti rodič předal, druhou si nechal. Otazník znamená, že ta druhá může být různá. Nic z toho, co zadáš, se neukládá
            ani neodesílá.
            <Sources>
              <p>
                Procenta počítají s tím, jak časté jsou skupiny v Česku: {FACTS.bloodGroupsCz.text}, Rh− má {FACTS.rhNegativeCz.text} (
                {FACTS.bloodGroupsCz.source}). Z toho vychází, že mezi alelami je A asi 29 %, B 14 %, 0 57 %, D 61 % a d 39 %.
              </p>
            </Sources>
          </>
        }
      >
        <div className={s.genes}>
          <Gene title="Skupina AB0" place="gen na chromozomu 9" locus={ABO} hidden="0" mom={mom.abo} dad={dad.abo} child={me.abo} show={showAbo} whyNot={whyNotAbo(mom.abo, dad.abo, me.abo)} />
          <Gene title="Rh faktor" place="gen na chromozomu 1" locus={RH} hidden="d" mom={mom.rh} dad={dad.rh} child={me.rh} show={showRh} whyNot={WHY_NOT_RH} />
        </div>
      </Figure>

      <Prose>
        <p>
          Svým dětem předáš z každé dvojice jen jednu alelu: tu po mámě, nebo tu po tátovi, obě se stejnou šancí. I alela, která na tobě není
          vidět, se tak může objevit u tvých dětí. Zadej skupinu druhého rodiče a uvidíš, co může vyjít.
        </p>
      </Prose>

      <Figure
        title="Jakou skupinu můžou mít moje děti?"
        controlsPosition="top"
        controls={<Person name="Druhý rodič" value={partner} onChange={setPartner} />}
        caption={
          clash
            ? `Počítá jen s tvou skupinou ${label(me)}, protože skupiny rodičů v předchozí ukázce k sobě nesedí.`
            : `Počítá s tvou skupinou ${label(me)} a s rodiči z předchozí ukázky (máma ${groupText(mom)}, táta ${groupText(dad)}).`
        }
      >
        <div className={s.genes}>
          <Odds title="Skupina AB0" kinds={GROUPS} odds={abo} show={(k) => k} />
          <Odds title="Rh faktor" kinds={RHS} odds={rh} show={(k) => `Rh${k}`} />
        </div>
        <p className={s.sum} aria-live="polite">
          Nejčastěji by vyšla skupina <strong>{all[0].text}</strong> ({all[0].p > 0.9999 ? 'jiná ani nemůže' : `asi ${formatPercent(all[0].p)}`}).
        </p>
      </Figure>
    </>
  );
}
