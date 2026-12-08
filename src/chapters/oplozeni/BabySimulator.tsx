import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Button, Figure, Legend, ORIGIN_COLOR, ORIGIN_LABEL } from '@/components';
import { useElementSize, useReducedMotionPref, useTheme } from '@/lib/hooks';
import { createRng, randomSeed, type Rng } from '@/lib/random';
import { chromosome, type ChromosomeInfo } from '@/lib/genetics/chromosomes';
import {
  countCrossovers,
  fertilize,
  makeGamete,
  siblingSharedFraction,
  type Chromatid,
  type Gamete,
  type Genome,
} from '@/lib/genetics/meiosis';
import { formatInt, formatPercent, plural } from '@/lib/format';
import { FACTS } from '@/content/facts';
import { FATHER, GRANDPARENTS, MOTHER, NO_MATCH, grandparentShares, sharedSegments, type Grandparent } from './sim';
import { ChromBar } from './karyo';
import s from './oplozeni.module.css';

// ───────────────────────── model ─────────────────────────

interface GameteSlot {
  g: Gamete;
  id: number;
  crossovers: number;
  used: boolean;
  /** vznikla teď kliknutím → přehrát animaci vzniku */
  born: boolean;
}

interface Kid {
  g: Genome;
  id: number;
  /** přiletět z řádků gamet */
  fly: boolean;
  /** počet crossing-overů ve vajíčku a ve spermii, ze kterých dítě vzniklo */
  co: readonly [number, number];
}

interface Item {
  c: Chromatid;
  info: ChromosomeInfo;
}

const AUTOSOME_IDS = Array.from({ length: 22 }, (_, i) => String(i + 1));

function gameteItems(g: Gamete): Item[] {
  return [...g.autosomes.map((c, i) => ({ c, info: chromosome(AUTOSOME_IDS[i]) })), { c: g.sex.chromatid, info: chromosome(g.sex.kind) }];
}

function genomePairs(g: Genome): [Item, Item][] {
  const x = chromosome('X');
  return [
    ...g.autosomes.map(([m, p], i) => {
      const info = chromosome(AUTOSOME_IDS[i]);
      return [{ c: m, info }, { c: p, info }] as [Item, Item];
    }),
    [{ c: g.xFromMother, info: x }, { c: g.fromFather.chromatid, info: chromosome(g.fromFather.kind) }],
  ];
}

const SHARED_COLORS: Readonly<Record<string, string>> = { [NO_MATCH]: 'var(--surface-3)' };

/** Ze kterého řádku se počítají semínka úvodní ukázky – dcera s podílem babičky viditelně mimo 25 %. */
const INITIAL_SEED = 746;

function sexWord(g: Genome): string {
  return g.sex === 'F' ? 'dcera' : 'syn';
}
function karyotypeText(g: Genome): string {
  return g.sex === 'F' ? '46,XX' : '46,XY';
}

// ───────────────────────── rozvržení ─────────────────────────

interface StripLayout {
  labelX: number;
  labelY: number;
  cols: number[];
  base: number;
  numY: number;
}

interface KidBlock {
  labelY: number;
  slotX: number[];
  rowOf: number[];
  bases: number[];
  numYs: number[];
}

interface Layout {
  W: number;
  H: number;
  narrow: boolean;
  barW: number;
  pairGap: number;
  k: number;
  kp: number;
  pBarW: number;
  pGap: number;
  fontLabel: number;
  fontNum: number;
  /** čísla v řadách dítěte – na telefonu je jich 12 na řádek, takže je na ně víc místa */
  fontKidNum: number;
  mom: StripLayout;
  dad: StripLayout;
  egg: StripLayout;
  sperm: StripLayout;
  kids: KidBlock[];
}

function computeLayout(W: number, kidBlocks: number): Layout {
  const narrow = W < 680;
  const barW = narrow ? 7 : 11;
  const pairGap = narrow ? 2 : 3;
  const k = (narrow ? 70 : 100) / 249;
  const kp = (narrow ? 30 : 40) / 249;
  const labelH = 24;
  const gap = narrow ? 18 : 24;
  const cols = (x0: number, width: number) => Array.from({ length: 23 }, (_, i) => x0 + (width * (i + 0.5)) / 23);
  const gamH = 249 * k;
  const parH = 249 * kp;
  let y = 0;
  let mom: StripLayout;
  let dad: StripLayout;
  let egg: StripLayout;
  let sperm: StripLayout;
  if (!narrow) {
    const gut = 40;
    const half = (W - gut) / 2;
    const c1 = cols(0, half);
    const c2 = cols(half + gut, half);
    mom = { labelX: 0, labelY: y + 13, cols: c1, base: y + labelH + parH, numY: 0 };
    dad = { ...mom, labelX: half + gut, cols: c2 };
    y = mom.base + 20;
    egg = { labelX: 0, labelY: y + 13, cols: c1, base: y + labelH + gamH, numY: y + labelH + gamH + 13 };
    sperm = { ...egg, labelX: half + gut, cols: c2 };
    y = egg.numY + gap;
  } else {
    const c = cols(0, W);
    mom = { labelX: 0, labelY: y + 13, cols: c, base: y + labelH + parH, numY: 0 };
    y = mom.base + 16;
    egg = { labelX: 0, labelY: y + 13, cols: c, base: y + labelH + gamH, numY: y + labelH + gamH + 12 };
    y = egg.numY + gap;
    dad = { labelX: 0, labelY: y + 13, cols: c, base: y + labelH + parH, numY: 0 };
    y = dad.base + 16;
    sperm = { labelX: 0, labelY: y + 13, cols: c, base: y + labelH + gamH, numY: y + labelH + gamH + 12 };
    y = sperm.numY + gap;
  }
  const kids: KidBlock[] = [];
  for (let b = 0; b < kidBlocks; b++) {
    const y0 = y;
    if (!narrow) {
      const base = y0 + labelH + gamH;
      kids.push({ labelY: y0 + 13, slotX: cols(0, W), rowOf: new Array(23).fill(0), bases: [base], numYs: [base + 13] });
      y = base + 13 + gap;
    } else {
      const slotX = Array.from({ length: 23 }, (_, i) => (i < 12 ? (W * (i + 0.5)) / 12 : (W * (i - 12 + 1)) / 12));
      const rowOf = Array.from({ length: 23 }, (_, i) => (i < 12 ? 0 : 1));
      const base1 = y0 + labelH + gamH;
      const base2 = base1 + 22 + chromosome('X').lengthMb * k;
      kids.push({ labelY: y0 + 13, slotX, rowOf, bases: [base1, base2], numYs: [base1 + 12, base2 + 12] });
      y = base2 + 12 + gap;
    }
  }
  return {
    W,
    H: y - gap + 6,
    narrow,
    barW,
    pairGap,
    k,
    kp,
    pBarW: narrow ? 3.4 : 5.5,
    pGap: narrow ? 1.2 : 1.6,
    fontLabel: narrow ? 12 : 13,
    // 23 sloupců vedle sebe: písmo podle šířky sloupce, aby se dvojciferná čísla nedotýkala
    fontNum: narrow ? Math.min(10, Math.max(8.5, (W / 23) * 0.66)) : 10.5,
    fontKidNum: 10.5,
    mom,
    dad,
    egg,
    sperm,
    kids,
  };
}

// ───────────────────────── komponenta ─────────────────────────

function newSlot(rng: Rng, parent: Genome, id: number, born: boolean): GameteSlot {
  const g = makeGamete(rng, parent);
  return { g, id, crossovers: countCrossovers(g), used: false, born };
}

export function BabySimulator() {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const reduced = useReducedMotionPref();
  const [ref, size] = useElementSize<HTMLDivElement>();
  const W = Math.max(280, Math.round(size.width || 720));

  const idRef = useRef(10);
  const rngRef = useRef<Rng | null>(null);
  const timers = useRef<number[]>([]);

  const initial = useMemo(() => {
    const rng = createRng(INITIAL_SEED);
    const egg = { ...newSlot(rng, MOTHER, 1, false), used: true };
    const sperm = { ...newSlot(rng, FATHER, 2, false), used: true };
    const kid: Kid = { g: fertilize(egg.g, sperm.g), id: 3, fly: false, co: [egg.crossovers, sperm.crossovers] };
    return { egg, sperm, kid };
  }, []);

  const [egg, setEgg] = useState<GameteSlot>(initial.egg);
  const [sperm, setSperm] = useState<GameteSlot>(initial.sperm);
  const [kid1, setKid1] = useState<Kid | null>(initial.kid);
  const [kid2, setKid2] = useState<Kid | 'pending' | null>(null);
  const [userBuilt, setUserBuilt] = useState(false);

  const rng = () => {
    if (!rngRef.current) rngRef.current = createRng(randomSeed());
    return rngRef.current;
  };
  const nextId = () => ++idRef.current;
  const clearTimers = () => {
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];
  };
  useEffect(() => clearTimers, []);

  const makeEgg = () => {
    clearTimers();
    setEgg(newSlot(rng(), MOTHER, nextId(), true));
    setKid1(null);
    setKid2(null);
  };
  const makeSperm = () => {
    clearTimers();
    setSperm(newSlot(rng(), FATHER, nextId(), true));
    setKid1(null);
    setKid2(null);
  };
  const doFertilize = () => {
    if (egg.used || sperm.used) return;
    clearTimers();
    setKid1({ g: fertilize(egg.g, sperm.g), id: nextId(), fly: !reduced, co: [egg.crossovers, sperm.crossovers] });
    setKid2(null);
    setEgg({ ...egg, used: true });
    setSperm({ ...sperm, used: true });
    setUserBuilt(true);
  };
  const addSibling = () => {
    if (!kid1) return;
    clearTimers();
    const e = newSlot(rng(), MOTHER, nextId(), true);
    const sp = newSlot(rng(), FATHER, nextId(), true);
    setEgg(e);
    setSperm(sp);
    setKid2('pending');
    const finish = () => {
      setKid2({ g: fertilize(e.g, sp.g), id: nextId(), fly: !reduced, co: [e.crossovers, sp.crossovers] });
      setEgg({ ...e, used: true });
      setSperm({ ...sp, used: true });
    };
    if (reduced) finish();
    else timers.current.push(window.setTimeout(finish, 1250));
  };

  const sibling = kid2 !== null;
  const L = useMemo(() => computeLayout(W, sibling ? 3 : 1), [W, sibling]);
  const kid2g = kid2 && kid2 !== 'pending' ? kid2 : null;

  const shares1 = useMemo(() => (kid1 ? grandparentShares(kid1.g) : null), [kid1]);
  const shares2 = useMemo(() => (kid2g ? grandparentShares(kid2g.g) : null), [kid2g]);
  const shared = useMemo(() => (kid1 && kid2g ? siblingSharedFraction(kid1.g, kid2g.g) : null), [kid1, kid2g]);

  // ── stav a nápověda ──
  const ready = !egg.used && !sperm.used;
  let primary: 'egg' | 'sperm' | 'fert' | 'sib' = 'egg';
  if (ready) primary = 'fert';
  else if (!egg.used && sperm.used) primary = 'sperm';
  else if (egg.used && !sperm.used) primary = 'egg';
  else if (kid1 && (userBuilt || kid2 !== null)) primary = 'sib';

  let hint: string;
  if (kid2 === 'pending') hint = 'Vzniká nové vajíčko a nová spermie pro sourozence…';
  else if (kid1 && kid2g && shared !== null)
    hint = `Sourozenci sdílejí ${formatPercent(shared, 1)} DNA. Další kliknutí na „Další sourozenec“ vytvoří jiného.`;
  else if (ready) hint = 'Vajíčko i spermie jsou připravené. Klikni na „Oplodit“.';
  else if (!egg.used && sperm.used) hint = 'Vajíčko je hotové. Teď vytvoř spermii.';
  else if (egg.used && !sperm.used) hint = 'Spermie je hotová. Teď vytvoř vajíčko.';
  else if (kid1 && !userBuilt)
    hint = 'Tohle dítě vzniklo z vajíčka a spermie nahoře. Vytvoř nové gamety a poskládej další – nebo rovnou přidej sourozence.';
  else hint = 'Hotovo: 23 párů, v každém jeden chromozom z vajíčka a jeden ze spermie. Zkus „Další sourozenec“ a porovnej je.';

  const legendItems = GRANDPARENTS.map((k) => ({ label: ORIGIN_LABEL[k], color: ORIGIN_COLOR[k] }));

  return (
    <Figure
      title="Vajíčko + spermie = dítě"
      caption={
        <>
          Každý pár dítěte: vlevo chromozom z vajíčka, vpravo ze spermie. Trojúhelníček u chromozomu v gametě označuje
          crossing-over – místo, kde se úsek od babičky střídá s úsekem od dědy.
        </>
      }
    >
      <div className={s.sim}>
        <div className={s.toolbar}>
          <Button variant={primary === 'egg' ? 'primary' : 'secondary'} icon="plus" onClick={makeEgg}>
            Vytvoř vajíčko
          </Button>
          <Button variant={primary === 'sperm' ? 'primary' : 'secondary'} icon="plus" onClick={makeSperm}>
            Vytvoř spermii
          </Button>
          <Button variant={primary === 'fert' ? 'primary' : 'secondary'} icon="spark" onClick={doFertilize} disabled={!ready}>
            Oplodit
          </Button>
          <Button variant={primary === 'sib' ? 'primary' : 'secondary'} icon="dice" onClick={addSibling} disabled={!kid1 || kid2 === 'pending'}>
            Další sourozenec
          </Button>
        </div>
        <p className={s.status} aria-live="polite">
          {hint}
        </p>
        <div className={s.legendWrap}>
          <Legend items={legendItems} label="Barvy podle prarodičů dítěte" />
          {sibling && <Legend items={[{ label: 'sourozenci se tu liší', color: 'var(--surface-3)' }]} label="Porovnání sourozenců" />}
        </div>
        <div ref={ref} className={s.svgWrap}>
          <svg
            width={L.W}
            height={L.H}
            viewBox={`0 0 ${L.W} ${L.H}`}
            role="img"
            aria-label="Chromozomy mámy a táty, vajíčka, spermie a dítěte, obarvené podle čtyř prarodičů"
            className={s.karyo}
          >
            <ParentStrip L={L} strip={L.mom} parent={MOTHER} title="Máma" sub="46,XX" uid={`${uid}m`} />
            <ParentStrip L={L} strip={L.dad} parent={FATHER} title="Táta" sub="46,XY" uid={`${uid}d`} />
            <GameteRow L={L} strip={L.egg} slot={egg} parent={MOTHER} uid={`${uid}e`} reduced={reduced} forSibling={sibling} />
            <GameteRow L={L} strip={L.sperm} slot={sperm} parent={FATHER} uid={`${uid}s`} reduced={reduced} forSibling={sibling} />
            <KidRow L={L} block={L.kids[0]} kid={kid1} title={sibling ? 'Dítě 1' : 'Dítě'} uid={`${uid}k1`} reduced={reduced} />
            {sibling && (
              <>
                <KidRow L={L} block={L.kids[1]} kid={kid2g} title="Dítě 2 – sourozenec" uid={`${uid}k2`} reduced={reduced} />
                <SharedRow L={L} block={L.kids[2]} a={kid1} b={kid2g} shared={shared} uid={`${uid}sh`} reduced={reduced} />
              </>
            )}
          </svg>
        </div>
        <div className={s.cards}>
          {kid1 && shares1 ? (
            <KidCard title={sibling ? 'Dítě 1' : 'Dítě'} kid={kid1} shares={shares1} />
          ) : (
            <div className={s.card}>
              <span className={s.cardTitle}>Dítě</span>
              <p className={s.cardNote}>Zatím nevzniklo. Až budou vajíčko i spermie hotové, klikni na „Oplodit“.</p>
            </div>
          )}
          {sibling ? (
            <>
              {kid2g && shares2 ? (
                <KidCard title="Dítě 2" kid={kid2g} shares={shares2} />
              ) : (
                <div className={s.card}>
                  <span className={s.cardTitle}>Dítě 2</span>
                  <p className={s.cardNote}>Vzniká z nového vajíčka a nové spermie…</p>
                </div>
              )}
              <div className={`${s.card} ${s.cardAccent}`}>
                <span className={s.cardTitle}>Sourozenci</span>
                <span className={s.bigNum}>{shared !== null ? formatPercent(shared, 1) : '…'}</span>
                <span className={s.cardNote}>
                  autozomální DNA zdědili oba po stejném prarodiči. V průměru je to 50 %, u konkrétní dvojice obvykle zhruba 43⁠–⁠57 %.
                  Spodní řádek ukazuje kde: barevně stejný úsek, šedě rozdíl.
                </span>
              </div>
            </>
          ) : (
            <NoticeCard kid={kid1} />
          )}
        </div>
      </div>
    </Figure>
  );
}

function NoticeCard({ kid }: { kid: Kid | null }) {
  return (
    <div className={s.card}>
      <span className={s.cardTitle}>Všimni si</span>
      <ul className={s.noticeList}>
        <li>V každém páru je jeden chromozom v barvách mámy (babička a děda z její strany) a jeden v barvách táty.</li>
        <li>Svislá čára v pruhu se nikdy nehne: od mámy i od táty je to vždy přesně 50 %. Mění se jen poměr prarodičů.</li>
        <li>
          {kid && kid.g.sex === 'M'
            ? 'Syn má od táty Y – celý, v barvě dědy z otcovy strany.'
            : 'Dcera má od táty X – celý, v barvě babičky z otcovy strany. Táta na X v meióze nemá s kým měnit kusy.'}
        </li>
      </ul>
    </div>
  );
}

// ───────────────────────── části scény ─────────────────────────

function StripLabel({ x, y, title, sub, size }: { x: number; y: number; title: string; sub?: string; size: number }) {
  return (
    <text x={x} y={y} fontSize={size} style={{ fontWeight: 650, fill: 'var(--ink)' }}>
      {title}
      {sub && (
        <tspan style={{ fontWeight: 500, fill: 'var(--ink-3)' }}>
          {' · '}
          {sub}
        </tspan>
      )}
    </text>
  );
}

function ParentStrip({ L, strip, parent, title, sub, uid }: { L: Layout; strip: StripLayout; parent: Genome; title: string; sub: string; uid: string }) {
  const pairs = genomePairs(parent);
  return (
    <g>
      <StripLabel x={strip.labelX} y={strip.labelY} title={title} sub={sub} size={L.fontLabel} />
      {pairs.map(([a, b], i) => {
        const cx = strip.cols[i];
        const off = (L.pBarW + L.pGap) / 2;
        const ha = a.info.lengthMb * L.kp;
        const hb = b.info.lengthMb * L.kp;
        return (
          <g key={i}>
            <ChromBar clipId={`${uid}-${i}a`} cx={cx - off} top={strip.base - ha} w={L.pBarW} h={ha} cen={a.info.centromere} chromatid={a.c} />
            <ChromBar clipId={`${uid}-${i}b`} cx={cx + off} top={strip.base - hb} w={L.pBarW} h={hb} cen={b.info.centromere} chromatid={b.c} />
          </g>
        );
      })}
    </g>
  );
}

function GameteRow({
  L,
  strip,
  slot,
  parent,
  uid,
  reduced,
  forSibling,
}: {
  L: Layout;
  strip: StripLayout;
  slot: GameteSlot;
  parent: Genome;
  uid: string;
  reduced: boolean;
  forSibling: boolean;
}) {
  const items = gameteItems(slot.g);
  const parentPairs = genomePairs(parent);
  const usedOpacity = useTheme() === 'dark' ? 0.45 : 0.32;
  const isEgg = slot.g.kind === 'egg';
  const animateBirth = slot.born && !reduced;
  const name = isEgg ? 'Vajíčko' : 'Spermie';
  const co = `${formatInt(slot.crossovers)} ${plural(slot.crossovers, 'crossing-over', 'crossing-overy', 'crossing-overů')}`;
  const sub = slot.used
    ? `už je v dítěti${forSibling ? ' 2' : ''} · ${co}`
    : `23 chromozomů · ${co}${isEgg || L.narrow ? '' : ` · nese ${slot.g.sex.kind}`}`;
  return (
    <g key={slot.id}>
      <StripLabel x={strip.labelX} y={strip.labelY} title={name} sub={sub} size={L.fontLabel} />
      {items.map((it, i) => {
        const cx = strip.cols[i];
        const h = it.info.lengthMb * L.k;
        const top = strip.base - h;
        const delay = i * 0.025;
        const [ga, gb] = parentPairs[i];
        const off = L.barW * 0.95 + 2;
        return (
          <g key={i}>
            {animateBirth && !slot.used && (
              <>
                <motion.g initial={{ x: -off, opacity: 0.95 }} animate={{ x: 0, opacity: 0 }} transition={{ duration: 0.7, delay, ease: 'easeInOut' }}>
                  <ChromBar
                    clipId={`${uid}-${slot.id}-${i}ga`}
                    cx={cx}
                    top={strip.base - ga.info.lengthMb * L.k}
                    w={L.barW}
                    h={ga.info.lengthMb * L.k}
                    cen={ga.info.centromere}
                    chromatid={ga.c}
                  />
                </motion.g>
                <motion.g initial={{ x: off, opacity: 0.95 }} animate={{ x: 0, opacity: 0 }} transition={{ duration: 0.7, delay, ease: 'easeInOut' }}>
                  <ChromBar
                    clipId={`${uid}-${slot.id}-${i}gb`}
                    cx={cx}
                    top={strip.base - gb.info.lengthMb * L.k}
                    w={L.barW}
                    h={gb.info.lengthMb * L.k}
                    cen={gb.info.centromere}
                    chromatid={gb.c}
                  />
                </motion.g>
              </>
            )}
            <motion.g
              initial={animateBirth ? { opacity: 0 } : false}
              animate={{ opacity: slot.used ? usedOpacity : 1 }}
              transition={
                reduced
                  ? { duration: 0 }
                  : slot.used
                    ? { duration: 0.35, delay: 0.1 + i * 0.03 }
                    : { duration: 0.4, delay: animateBirth ? delay + 0.4 : 0 }
              }
            >
              <ChromBar
                clipId={`${uid}-${slot.id}-${i}`}
                cx={cx}
                top={top}
                w={L.barW}
                h={h}
                cen={it.info.centromere}
                chromatid={it.c}
                marks={!slot.used}
              />
            </motion.g>
            <text x={cx} y={strip.numY} fontSize={L.fontNum} textAnchor="middle" className="tabular" style={{ fill: 'var(--ink-3)' }}>
              {i < 22 ? i + 1 : it.info.id}
            </text>
          </g>
        );
      })}
    </g>
  );
}

function KidRow({
  L,
  block,
  kid,
  title,
  uid,
  reduced,
}: {
  L: Layout;
  block: KidBlock;
  kid: Kid | null;
  title: string;
  uid: string;
  reduced: boolean;
}) {
  const off = (L.barW + L.pairGap) / 2;
  if (!kid) {
    const x = chromosome('X');
    return (
      <g>
        <StripLabel x={0} y={block.labelY} title={title} sub="čeká na oplození" size={L.fontLabel} />
        {Array.from({ length: 23 }, (_, i) => {
          const info = i < 22 ? chromosome(AUTOSOME_IDS[i]) : x;
          const h = info.lengthMb * L.k;
          const base = block.bases[block.rowOf[i]];
          const cx = block.slotX[i];
          return (
            <g key={i}>
              <ChromBar clipId="" empty cx={cx - off} top={base - h} w={L.barW} h={h} cen={info.centromere} chromatid={[]} />
              <ChromBar clipId="" empty cx={cx + off} top={base - h} w={L.barW} h={h} cen={info.centromere} chromatid={[]} />
              <text x={cx} y={block.numYs[block.rowOf[i]]} fontSize={L.fontKidNum} textAnchor="middle" style={{ fill: 'var(--ink-3)' }}>
                {i < 22 ? i + 1 : 'X?'}
              </text>
            </g>
          );
        })}
      </g>
    );
  }
  const pairs = genomePairs(kid.g);
  const fly = kid.fly && !reduced;
  return (
    <g key={kid.id}>
      <StripLabel x={0} y={block.labelY} title={title} sub={`${sexWord(kid.g)} · ${karyotypeText(kid.g)} · 23 párů`} size={L.fontLabel} />
      {pairs.map(([m, p], i) => {
        const row = block.rowOf[i];
        const base = block.bases[row];
        const cx = block.slotX[i];
        const hm = m.info.lengthMb * L.k;
        const hp = p.info.lengthMb * L.k;
        const mx = cx - off;
        const px = cx + off;
        const t = { duration: 0.85, delay: 0.1 + i * 0.03, ease: [0.3, 0.7, 0.2, 1] as const };
        return (
          <g key={i}>
            <motion.g initial={fly ? { x: L.egg.cols[i] - mx, y: L.egg.base - base } : false} animate={{ x: 0, y: 0 }} transition={t}>
              <ChromBar clipId={`${uid}-${kid.id}-${i}m`} cx={mx} top={base - hm} w={L.barW} h={hm} cen={m.info.centromere} chromatid={m.c} />
            </motion.g>
            <motion.g initial={fly ? { x: L.sperm.cols[i] - px, y: L.sperm.base - base } : false} animate={{ x: 0, y: 0 }} transition={t}>
              <ChromBar clipId={`${uid}-${kid.id}-${i}p`} cx={px} top={base - hp} w={L.barW} h={hp} cen={p.info.centromere} chromatid={p.c} />
            </motion.g>
            <motion.text
              x={cx}
              y={block.numYs[row]}
              fontSize={L.fontKidNum}
              textAnchor="middle"
              className="tabular"
              style={{ fill: 'var(--ink-3)' }}
              initial={fly ? { opacity: 0 } : false}
              animate={{ opacity: 1 }}
              transition={{ delay: fly ? 0.9 + i * 0.03 : 0 }}
            >
              {i < 22 ? i + 1 : `X${p.info.id}`}
            </motion.text>
          </g>
        );
      })}
    </g>
  );
}

function SharedRow({
  L,
  block,
  a,
  b,
  shared,
  uid,
  reduced,
}: {
  L: Layout;
  block: KidBlock;
  a: Kid | null;
  b: Kid | null;
  shared: number | null;
  uid: string;
  reduced: boolean;
}) {
  const off = (L.barW + L.pairGap) / 2;
  const title = 'Kde mají stejný kus od stejného prarodiče';
  if (!a || !b || shared === null) {
    return (
      <g>
        <StripLabel x={0} y={block.labelY} title={title} sub="počítám…" size={L.fontLabel} />
      </g>
    );
  }
  const x = chromosome('X');
  const pairsA = genomePairs(a.g);
  const pairsB = genomePairs(b.g);
  return (
    <motion.g
      key={`${a.id}-${b.id}`}
      initial={reduced ? false : { opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.5, delay: reduced ? 0 : 1.4 }}
    >
      <StripLabel x={0} y={block.labelY} title={L.narrow ? 'Shoda sourozenců' : title} sub={`sdílejí ${formatPercent(shared, 1)}`} size={L.fontLabel} />
      {pairsA.map(([am, ap], i) => {
        const [bm, bp] = pairsB[i];
        const row = block.rowOf[i];
        const base = block.bases[row];
        const cx = block.slotX[i];
        const left = sharedSegments(am.c, bm.c);
        const infoL = i < 22 ? am.info : x;
        const sameKind = ap.info.id === bp.info.id;
        const infoR = sameKind ? ap.info : x;
        const right = sameKind ? sharedSegments(ap.c, bp.c) : null;
        const hL = infoL.lengthMb * L.k;
        const hR = (right ? infoR : chromosome('Y')).lengthMb * L.k;
        let label: string;
        if (i < 22) label = String(i + 1);
        else if (!sameKind) label = 'X≠Y';
        else label = ap.info.id === 'Y' ? 'XY' : 'XX';
        return (
          <g key={i}>
            <ChromBar clipId={`${uid}-${i}l`} cx={cx - off} top={base - hL} w={L.barW} h={hL} cen={infoL.centromere} chromatid={left} colors={SHARED_COLORS} />
            {right ? (
              <ChromBar clipId={`${uid}-${i}r`} cx={cx + off} top={base - hR} w={L.barW} h={hR} cen={infoR.centromere} chromatid={right} colors={SHARED_COLORS} />
            ) : (
              <ChromBar clipId="" empty cx={cx + off} top={base - hR} w={L.barW} h={hR} cen={0.18} chromatid={[]} />
            )}
            <text x={cx} y={block.numYs[row]} fontSize={L.fontKidNum} textAnchor="middle" className="tabular" style={{ fill: 'var(--ink-3)' }}>
              {label}
            </text>
          </g>
        );
      })}
    </motion.g>
  );
}

function KidCard({ title, kid, shares }: { title: string; kid: Kid; shares: Record<Grandparent, number> }) {
  const daughter = kid.g.sex === 'F';
  return (
    <div className={s.card}>
      <div className={s.cardHead}>
        <span className={s.cardTitle}>{title}</span>
        <span className={s.sexTag}>
          {sexWord(kid.g)} · <span className="mono">{karyotypeText(kid.g)}</span>
        </span>
      </div>
      <div
        className={s.shareBar}
        role="img"
        aria-label={`Podíl DNA od prarodičů: ${GRANDPARENTS.map((k) => `${ORIGIN_LABEL[k]} ${formatPercent(shares[k], 1)}`).join(', ')}`}
      >
        {GRANDPARENTS.map((k) => (
          <span key={k} style={{ width: `${shares[k] * 100}%`, background: ORIGIN_COLOR[k] }} />
        ))}
        <span className={s.halfMark} aria-hidden="true" />
      </div>
      <div className={s.halfLabels} aria-hidden="true">
        <span>od mámy 50 %</span>
        <span>od táty 50 %</span>
      </div>
      <ul className={s.shareList}>
        {GRANDPARENTS.map((k) => (
          <li key={k}>
            <span className={s.swatch} style={{ background: ORIGIN_COLOR[k] }} />
            <span className={s.shareName}>{ORIGIN_LABEL[k]}</span>
            <strong className="tabular">{formatPercent(shares[k], 1)}</strong>
          </li>
        ))}
      </ul>
      <p className={s.cardNote}>
        Podíl autozomální DNA; průměr všech dětí je 25 %.{' '}
        {daughter ? 'X od táty je celý od babičky z otcovy strany.' : 'Y od táty je celý od dědy z otcovy strany.'}
      </p>
      <p className={s.cardNote}>
        Vajíčko mělo <strong className="tabular">{formatInt(kid.co[0])}</strong> {plural(kid.co[0], 'crossing-over', 'crossing-overy', 'crossing-overů')} (průměr asi {FACTS.crossoversFemale.value}), spermie{' '}
        <strong className="tabular">{formatInt(kid.co[1])}</strong> (průměr asi {FACTS.crossoversMale.value}).
      </p>
    </div>
  );
}
