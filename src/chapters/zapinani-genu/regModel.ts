/**
 * Oddíl 1 „Jak se gen zapíná“ – čistá logika obou panelů:
 *  1. genový vypínač (chromatin, aktivátor na zesilovači, represor, smyčka DNA, RNA polymerázy),
 *  2. laktáza (genotyp −13910 C/T × věk → aktivita laktázy → trávení hrnku mléka).
 * Bez Reactu, ať jde otestovat (regModel.test.ts).
 */

// ═════════════════════════════ 1. Genový vypínač ═════════════════════════════

/** Co čtenář nastavuje přepínači. */
export interface RegInputs {
  /** chromatin kolem zesilovače a promotoru je otevřený (nukleozomy odsunuté stranou) */
  open: boolean;
  /** aktivátor je v jádře (aktivní) */
  activator: boolean;
  /** represor je v jádře */
  repressor: boolean;
}

/** Jak často na promotor nasedá RNA polymeráza. */
export type PolMode = 'none' | 'occasional' | 'busy';

/** Co je vidět ve scéně. */
export interface RegScene {
  /** nukleozomy zakrývají zesilovač i promotor */
  closed: boolean;
  activatorPresent: boolean;
  activatorBound: boolean;
  repressorPresent: boolean;
  repressorBound: boolean;
  /** DNA je ohnutá do smyčky, zesilovač s aktivátorem je u promotoru */
  looped: boolean;
  pol: PolMode;
}

/** Ustálený stav scény pro dané nastavení. */
export function targetScene(i: RegInputs): RegScene {
  const closed = !i.open;
  const activatorBound = i.open && i.activator;
  const repressorBound = i.open && i.repressor;
  return {
    closed,
    activatorPresent: i.activator,
    activatorBound,
    repressorPresent: i.repressor,
    repressorBound,
    looped: activatorBound,
    pol: closed || repressorBound ? 'none' : activatorBound ? 'busy' : 'occasional',
  };
}

/** Je stav fyzikálně možný? (na zavřený chromatin nic nesedne, smyčku drží aktivátor…) */
export function sceneValid(s: RegScene): boolean {
  if (s.closed && (s.activatorBound || s.repressorBound)) return false;
  if (s.looped && !s.activatorBound) return false;
  if (s.pol !== 'none' && (s.closed || s.repressorBound)) return false;
  if (s.pol === 'busy' && !s.looped) return false;
  return true;
}

export function sameScene(a: RegScene, b: RegScene): boolean {
  return (
    a.closed === b.closed &&
    a.activatorPresent === b.activatorPresent &&
    a.activatorBound === b.activatorBound &&
    a.repressorPresent === b.repressorPresent &&
    a.repressorBound === b.repressorBound &&
    a.looped === b.looped &&
    a.pol === b.pol
  );
}

const POL_RANK: Readonly<Record<PolMode, number>> = { none: 0, occasional: 1, busy: 2 };

/**
 * Jeden krok od zobrazeného stavu k cílovému. Změny jdou po sobě, ať je vidět příčina a následek:
 * nejdřív odchází, co odejít má (polymerázy přestanou nasedat, smyčka povolí, bílkoviny odplují),
 * pak se chromatin zavře nebo otevře, pak si bílkoviny sednou, DNA se ohne a nakonec nasedají
 * polymerázy. Výjimka: represor si sedne na promotor a tím polymerázám rovnou zastoupí cestu.
 */
export function stepToward(d: RegScene, t: RegScene): RegScene {
  // přítomnost bílkoviny v jádře se mění hned (připlave nebo začne odplouvat)
  const s: RegScene = { ...d, activatorPresent: t.activatorPresent, repressorPresent: t.repressorPresent };

  if (t.repressorBound && !s.repressorBound && !s.closed) {
    return { ...s, repressorBound: true, pol: 'none' };
  }

  const polDown = POL_RANK[s.pol] > POL_RANK[t.pol];
  const unloop = s.looped && !t.looped;
  const activatorOff = s.activatorBound && !t.activatorBound;
  const repressorOff = s.repressorBound && !t.repressorBound;
  if (polDown || unloop || activatorOff || repressorOff) {
    return {
      ...s,
      pol: polDown ? t.pol : s.pol,
      looped: unloop ? false : s.looped,
      activatorBound: activatorOff ? false : s.activatorBound,
      repressorBound: repressorOff ? false : s.repressorBound,
    };
  }

  if (s.closed !== t.closed) return { ...s, closed: t.closed };
  if (t.activatorBound && !s.activatorBound) return { ...s, activatorBound: true };
  if (t.looped && !s.looped) return { ...s, looped: true };
  if (s.pol !== t.pol) return { ...s, pol: t.pol };
  return s;
}

/** Tři úrovně výstupu pro měřidlo a vyprávění. */
export type RegLevel = 'off' | 'trickle' | 'full';

export function levelOf(pol: PolMode): RegLevel {
  return pol === 'busy' ? 'full' : pol === 'occasional' ? 'trickle' : 'off';
}

/** Relativní rychlost přepisu pro měřidlo – jen schematicky (naplno = 1). */
export const POL_RATE: Readonly<Record<PolMode, number>> = { none: 0, occasional: 0.12, busy: 1 };

/** Proč je gen ve výsledném stavu zapnutý či vypnutý (klíč vyprávění). */
export type RegReason = 'closed' | 'basal' | 'active' | 'repressed';

export function reasonOf(i: RegInputs): RegReason {
  if (!i.open) return 'closed';
  if (i.repressor) return 'repressed';
  return i.activator ? 'active' : 'basal';
}

export type RegPresetId = 'zabaleny' | 'klid' | 'signal' | 'brzda';

/** Typické situace, které jde jedním klepnutím nastavit. */
export const REG_PRESETS: readonly { id: RegPresetId; label: string; inputs: RegInputs }[] = [
  { id: 'zabaleny', label: 'Gen zabalený', inputs: { open: false, activator: true, repressor: false } },
  { id: 'klid', label: 'Bez signálu', inputs: { open: true, activator: false, repressor: false } },
  { id: 'signal', label: 'Přišel signál', inputs: { open: true, activator: true, repressor: false } },
  { id: 'brzda', label: 'Zabrzděno represorem', inputs: { open: true, activator: true, repressor: true } },
];

export function presetOf(i: RegInputs): RegPresetId | null {
  const p = REG_PRESETS.find((x) => x.inputs.open === i.open && x.inputs.activator === i.activator && x.inputs.repressor === i.repressor);
  return p ? p.id : null;
}

// ───────────── RNA polymerázy na genu (částicová animace) ─────────────

/** Jedna polymeráza: s < 0 = přistává na promotor (od −TX.land), 0…1 = přepisuje gen. */
export interface PolParticle {
  id: number;
  s: number;
}

/** Hotová mRNA, která odplouvá z jádra: t 0…1. */
export interface RnaParticle {
  id: number;
  t: number;
}

export interface TxState {
  pols: PolParticle[];
  rnas: RnaParticle[];
  /** čas od posledního nasednutí polymerázy (s) */
  timer: number;
  nextId: number;
  /** kolik mRNA zatím vzniklo */
  released: number;
}

/** Časování animace (sekundy); jen pro názornost, ne skutečné rychlosti. */
export const TX = {
  /** kolik z dráhy s připadá na přistání a start (v jednotkách délky genu) */
  land: 0.3,
  /** jak dlouho polymeráze trvá celý gen */
  traverse: 3.4,
  /** po kolika sekundách nasedá další polymeráza, když gen jede naplno */
  busyEvery: 0.95,
  /** … a když jen občas */
  occasionalEvery: 4.4,
  /** jak dlouho hotová mRNA odplouvá */
  rnaLife: 2.2,
} as const;

export function emptyTx(): TxState {
  return { pols: [], rnas: [], timer: 0, nextId: 1, released: 0 };
}

/** Ustálený snímek pro daný režim – první vykreslení i klidová scéna bez animací. */
export function txSnapshot(mode: PolMode): TxState {
  if (mode === 'none') return emptyTx();
  const gap = (mode === 'busy' ? TX.busyEvery : TX.occasionalEvery) / TX.traverse;
  const pols: PolParticle[] = [];
  let id = 1;
  if (mode === 'busy') {
    for (let s = 0.92; s >= -TX.land + 0.04; s -= gap) pols.push({ id: id++, s: Number(s.toFixed(3)) });
  } else {
    pols.push({ id: id++, s: 0.42 });
  }
  const rnas: RnaParticle[] = mode === 'busy' ? [{ id: id++, t: 0.22 }, { id: id++, t: 0.64 }] : [{ id: id++, t: 0.5 }];
  return { pols, rnas, timer: mode === 'busy' ? 0.2 : 1.5, nextId: id, released: rnas.length };
}

/**
 * Posun animace o dt sekund. Nové polymerázy nasedají jen v režimu busy/occasional; ty, které už
 * přepisují, gen vždycky dojedou. Přistávající polymeráza, které cestu zastoupí represor nebo
 * nukleozomy (režim none), zmizí.
 */
export function txStep(st: TxState, mode: PolMode, dt: number): TxState {
  const v = dt / TX.traverse;
  const pols: PolParticle[] = [];
  const rnas: RnaParticle[] = [];
  let released = st.released;
  let nextId = st.nextId;
  for (const r of st.rnas) {
    const t = r.t + dt / TX.rnaLife;
    if (t < 1) rnas.push({ id: r.id, t });
  }
  for (const p of st.pols) {
    if (mode === 'none' && p.s < 0) continue;
    const s = p.s + v;
    if (s >= 1) {
      rnas.push({ id: nextId++, t: 0 });
      released++;
    } else pols.push({ id: p.id, s });
  }
  let timer = st.timer + dt;
  const every = mode === 'busy' ? TX.busyEvery : mode === 'occasional' ? TX.occasionalEvery : Infinity;
  // nová polymeráza přistane, jen když je promotor volný
  const promoterFree = !pols.some((p) => p.s < -TX.land + (TX.busyEvery * 0.8) / TX.traverse);
  if (timer >= every && promoterFree) {
    pols.push({ id: nextId++, s: -TX.land });
    timer = 0;
  }
  if (mode === 'none') timer = Math.min(timer, TX.busyEvery);
  return { pols, rnas, timer, nextId, released };
}

// ───────────── Geometrie scény vypínače ─────────────

export interface RegGeom {
  W: number;
  H: number;
  /** výška DNA */
  y0: number;
  left: number;
  right: number;
  enhLen: number;
  /** začátek zesilovače na natažené DNA */
  enhStraight: number;
  /** začátek zesilovače, když je DNA ohnutá do smyčky */
  enhLooped: number;
  promX0: number;
  promX1: number;
  geneX0: number;
  geneX1: number;
  exons: readonly (readonly [number, number])[];
  /** jak hluboko visí smyčka pod DNA a její poloviční šířka */
  loopDepth: number;
  loopHalf: number;
  nucR: number;
  /** nukleozomy, které jsou na DNA vždycky (po stranách) */
  nucOpen: readonly number[];
  /** nukleozomy, které nasednou, když se chromatin zavře – zakryjí zesilovač i promotor */
  nucClosed: readonly number[];
  /** výška, ve které „čekají“ bílkoviny, které nemají kam sednout */
  hoverY: number;
  /** kde čeká represor, který nemá kam sednout (aktivátor čeká nad zesilovačem) */
  repHoverX: number;
  /** kde na promotoru sedí polymeráza (a kam si sedá represor) */
  dockX: number;
  /** odkud přilétají volné RNA polymerázy */
  polHome: { x: number; y: number };
  /** nejdelší ocásek rostoucí mRNA */
  tailMax: number;
  /** velikost písma popisků */
  fs: number;
}

export const GEOM_WIDE: RegGeom = {
  W: 830,
  H: 304,
  y0: 172,
  left: 10,
  right: 820,
  enhLen: 76,
  enhStraight: 112,
  enhLooped: 330,
  promX0: 426,
  promX1: 478,
  geneX0: 482,
  geneX1: 724,
  exons: [
    [482, 538],
    [586, 628],
    [676, 724],
  ],
  loopDepth: 104,
  loopHalf: 84,
  nucR: 13,
  nucOpen: [28, 56, 84, 752, 780, 808],
  nucClosed: [125, 151, 177, 410, 436, 462],
  hoverY: 92,
  // dost daleko od volné polymerázy, ať se popisek „represor“ nelepí pod „RNA polymeráza“
  repHoverX: 330,
  dockX: 444,
  polHome: { x: 444, y: 78 },
  tailMax: 70,
  fs: 13,
};

export const GEOM_NARROW: RegGeom = {
  W: 340,
  H: 318,
  y0: 176,
  left: 4,
  right: 336,
  enhLen: 40,
  enhStraight: 46,
  enhLooped: 98,
  promX0: 154,
  promX1: 180,
  geneX0: 182,
  geneX1: 296,
  exons: [
    [182, 206],
    [230, 250],
    [274, 296],
  ],
  loopDepth: 100,
  loopHalf: 52,
  nucR: 9.5,
  nucOpen: [13, 33, 311, 330],
  nucClosed: [57, 75, 150, 168],
  hoverY: 100,
  // na úzké scéně se mezi zesilovač a polymerázy nevejde – čeká vpravo od polymeráz, nad genem
  repHoverX: 222,
  dockX: 162,
  polHome: { x: 162, y: 86 },
  tailMax: 56,
  fs: 14.5,
};

/** začátek zesilovače v daném stavu */
export function enhStart(g: RegGeom, looped: boolean): number {
  return looped ? g.enhLooped : g.enhStraight;
}

/**
 * Celá DNA jako jedna cesta: konec vlevo → zesilovač → mezikus (2 Bézierovy úseky) → promotor,
 * gen a konec vpravo. Natažená i ohnutá verze mají stejné příkazy i počet čísel, takže je
 * framer-motion umí plynule prolnout.
 */
export function dnaPath(g: RegGeom, looped: boolean): string {
  const y = g.y0;
  const e0 = enhStart(g, looped);
  const e1 = e0 + g.enhLen;
  const p0 = g.promX0;
  const f = (n: number) => Number(n.toFixed(1));
  let c: number[];
  if (!looped) {
    const m = (e1 + p0) / 2;
    c = [e1 + (m - e1) / 3, y, e1 + (2 * (m - e1)) / 3, y, m, y, m + (p0 - m) / 3, y, m + (2 * (p0 - m)) / 3, y, p0, y];
  } else {
    const d = g.loopDepth;
    const cx = (e1 + p0) / 2;
    const w = g.loopHalf;
    c = [e1, y + d * 0.5, cx - w * 1.15, y + d, cx, y + d, cx + w * 1.15, y + d, p0, y + d * 0.5, p0, y];
  }
  const n = c.map(f);
  return (
    `M ${g.left} ${y} L ${f(e0)} ${y} L ${f(e1)} ${y} ` +
    `C ${n[0]} ${n[1]} ${n[2]} ${n[3]} ${n[4]} ${n[5]} C ${n[6]} ${n[7]} ${n[8]} ${n[9]} ${n[10]} ${n[11]} L ${g.right} ${y}`
  );
}

/** Poloha polymerázy podle s: přistání z „čekárny“ na promotor, start, jízda po genu. */
export function polPose(g: RegGeom, s: number): { x: number; y: number } {
  const dockX = g.dockX;
  const dockY = g.y0 - 13;
  if (s < 0) {
    // první dvě třetiny přistání sjíždí, poslední třetinu stojí na promotoru (start přepisu)
    const u = Math.min(1, (s + TX.land) / (TX.land * 0.66));
    const e = u * u * (3 - 2 * u);
    return { x: g.polHome.x + (dockX - g.polHome.x) * e, y: g.polHome.y + (dockY - g.polHome.y) * e };
  }
  return { x: dockX + (g.geneX1 - dockX) * s, y: dockY };
}

/** Jakou část genu už polymeráza přepsala (podle ní roste ocásek mRNA). */
export function transcribedFraction(g: RegGeom, s: number): number {
  const { x } = polPose(g, s);
  return Math.max(0, Math.min(1, (x - g.geneX0) / (g.geneX1 - g.geneX0)));
}

// ═════════════════════════════ 2. Laktáza ═════════════════════════════

export type LctAllele = 'C' | 'T';
export type LctGenotype = 'CC' | 'CT' | 'TT';

export const LCT_GENOTYPES: readonly LctGenotype[] = ['CC', 'CT', 'TT'];

/**
 * Genotypy v místě −13910 u 288 dospělých Čechů (Hubáček a kol., Genet Mol Biol 2017;40:450):
 * C/C 23,6 %, C/T 50,7 %, T/T 25,7 %.
 */
export const CZ_GENOTYPE_SHARE: Readonly<Record<LctGenotype, number>> = { CC: 0.236, CT: 0.507, TT: 0.257 };

export function allelesOf(g: LctGenotype): [LctAllele, LctAllele] {
  return [g[0] as LctAllele, g[1] as LctAllele];
}

/**
 * Průměrná aktivita laktázy ve sliznici tenkého střeva dospělých (U/g bílkoviny) podle genotypu
 * −13910: Enattah a kol., World J Gastroenterol 2007; 13(25):3508 – 222 finských dospělých
 * (C/C 6,86; C/T 37,8; T/T 57,6).
 */
export const LCT_ADULT_U: Readonly<Record<LctGenotype, number>> = { CC: 6.86, CT: 37.8, TT: 57.6 };

/** Zjednodušení: kojenec má laktázu vysokou bez ohledu na genotyp – kreslíme ji jako u dospělého T/T. */
export const LCT_INFANT_U = LCT_ADULT_U.TT;

/** Hranice nízké aktivity laktázy (U/g bílkoviny), Rasinperä a kol., Gut 2004. */
export const LCT_LOW_U = 10;

/**
 * Kdy u kopie s C laktáza klesá (roky). Rasinperä a kol., Gut 2004;53:1571 – biopsie 329 dětí
 * (252 finských, 65 afrických, 12 jiných bělochů): pod 10 U/g má většina dětí C/C testovaných
 * po 8. roce (40 ze 43) a všechny po 12. roce; z finských dětí C/C mladších 5 let jen 1 z 11.
 * U afrických dětí klesá dřív. Model: hladký pokles mezi 2,5 a 9 lety (bělošská data).
 */
export const LCT_DECLINE_FROM = 2.5;
export const LCT_DECLINE_TO = 9;

/** Nejvyšší věk na posuvníku – po dospění se už nic nemění. */
export const LCT_AGE_MAX = 20;

/** Jak daleko je za odstavením: 0 = kojenec, 1 = pokles hotový (hladký průběh). */
export function lctDecline(age: number): number {
  const u = Math.max(0, Math.min(1, (age - LCT_DECLINE_FROM) / (LCT_DECLINE_TO - LCT_DECLINE_FROM)));
  return u * u * (3 - 2 * u);
}

/** Aktivita laktázy (U/g bílkoviny) pro genotyp a věk – schematická křivka mezi kojencem a dospělým. */
export function lactaseActivity(g: LctGenotype, age: number): number {
  return LCT_INFANT_U - lctDecline(age) * (LCT_INFANT_U - LCT_ADULT_U[g]);
}

/**
 * Zbytková aktivita jedné kopie s C v dospělosti (polovina hodnoty C/C vůči polovině T/T, asi 12 %).
 * Zhruba sedí na měření mRNA u heterozygotů (Rasinperä a kol., Gut 2005;54:1660, 12 dětí C/T): do 5 let
 * se gen přepisuje z kopie s C i s T 1 : 1, po 6. roce připadá na kopii s C jen asi 13–24 % mRNA genu.
 */
export const LCT_C_RESIDUAL = LCT_ADULT_U.CC / LCT_ADULT_U.TT;

/** Jak moc je jedna kopie genu LCT zapnutá (0–1) – jen pro obrázek dvou kopií. */
export function copyActivity(a: LctAllele, age: number): number {
  return a === 'T' ? 1 : 1 - lctDecline(age) * (1 - LCT_C_RESIDUAL);
}

export type CopyState = 'on' | 'fading' | 'off';

export function copyState(a: LctAllele, age: number): CopyState {
  const v = copyActivity(a, age);
  return v > 0.85 ? 'on' : v < 0.25 ? 'off' : 'fading';
}

// ───────────── Hrnek mléka ─────────────

export type MilkDose = 'cup' | 'half';

/**
 * Laktóza v dávce mléka (g): kravské mléko má asi 4,8 g laktózy na 100 ml, hrnek 250 ml ≈ 12 g,
 * půl litru ≈ 24 g. NIH Consensus 2010: dospělí s malabsorpcí laktózy většinou snesou asi 12 g
 * najednou bez potíží nebo jen s mírnými. Evidence report AHRQ 2010 (Wilt a kol., č. 192):
 * nad 12 g potíží přibývá, od 24 g jsou znatelné, 50 g je vyvolá u velké většiny.
 */
export const LACTOSE_G: Readonly<Record<MilkDose, number>> = { cup: 12, half: 24 };

/** Kolik molekul kreslíme pro dávku (jedna kulička ≈ 2 g laktózy). */
export const LACTOSE_DOTS: Readonly<Record<MilkDose, number>> = { cup: 6, half: 12 };

/** Schematická „kapacita“ střeva: kolik gramů laktózy najednou rozštěpí 1 U/g aktivity. */
export const DIGEST_G_PER_U = 0.75;

export type DigestOutcome = 'ok' | 'mild' | 'likely';

/** Od kolika gramů nestrávené laktózy (při půllitru najednou) mluvíme o větší šanci na potíže – orientačně. */
export const LIKELY_FROM_G = 8;

export interface Digestion {
  total: number;
  digested: number;
  /** kolik gramů laktózy dojde do tlustého střeva */
  undigestedG: number;
  outcome: DigestOutcome;
}

export function digestion(g: LctGenotype, age: number, dose: MilkDose): Digestion {
  const grams = LACTOSE_G[dose];
  const capacity = lactaseActivity(g, age) * DIGEST_G_PER_U;
  const fraction = Math.min(1, capacity / grams);
  const total = LACTOSE_DOTS[dose];
  const digested = Math.round(total * fraction);
  const undigestedG = Math.max(0, grams - capacity);
  const outcome: DigestOutcome = digested >= total ? 'ok' : dose === 'half' && undigestedG >= LIKELY_FROM_G ? 'likely' : 'mild';
  return { total, digested, undigestedG, outcome };
}
