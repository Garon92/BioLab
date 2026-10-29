/**
 * Model replikační vidličky jako čistá funkce času t (sekundy simulace).
 * Stejná funkce kreslí krokovaný i plynulý režim, takže se oba chovají stejně.
 *
 * Orientace: vidlička jede doprava. Horní předloha běží 3′(vlevo)→5′(vpravo), nové vlákno pod ní
 * 5′→3′ ve směru vidličky = vedoucí vlákno. Spodní předloha běží 5′→3′, nové vlákno nad ní se musí
 * stavět od vidličky pryč (doleva) po Okazakiho fragmentech = opožďující se vlákno.
 */

export interface ForkConfig {
  W: number;
  H: number;
  yc: number;
  /** počátek replikace (levý konec zobrazené DNA) */
  X0: number;
  /** kam až vidlička dojede (za pravý okraj) */
  Xmax: number;
  /** rychlost vidličky (jednotky scény za sekundu) */
  v: number;
  /** polymeráza na vedoucím vlákně (rychlejší, aby dohnala vidličku) */
  vLead: number;
  /** polymeráza na opožďujícím se vlákně */
  vLag: number;
  /** délka Okazakiho fragmentu */
  F: number;
  /** délka RNA primeru */
  Lp: number;
  /** o kolik se vidlička otevře v úvodu */
  openTo: number;
  /** odstup polymerázy vedoucího vlákna od vidličky */
  gapLead: number;
  /** odstup nového primeru od vidličky */
  gapPrime: number;
  /** délka přechodu ramen vidličky */
  A: number;
  /** polovina vzdálenosti vláken ve šroubovici */
  d0: number;
  /** polovina vzdálenosti rozpletených předloh */
  D: number;
  /** vzdálenost nového vlákna od předlohy */
  inner: number;
  /** jak dlouho ligáza spojuje jeden šev */
  tLig: number;
  /** perioda zkroucení dvoušroubovice před vidličkou */
  twist: number;
}

export const FORK: ForkConfig = {
  W: 900,
  H: 330,
  yc: 160,
  X0: 44,
  Xmax: 980,
  v: 55,
  vLead: 95,
  vLag: 88,
  F: 140,
  Lp: 16,
  openTo: 76,
  gapLead: 40,
  gapPrime: 34,
  A: 72,
  d0: 11,
  D: 62,
  inner: 19,
  tLig: 0.8,
  twist: 64,
};

export const T_OPEN = 1;
export const T_POL = 2;

export type Range = [number, number];

export interface Fragment {
  k: number;
  /** 5′ konec fragmentu (vpravo) = začátek primeru */
  p: number;
  /** kdy primáza položila primer */
  tau: number;
  /** kdy začala polymeráza */
  sigma: number;
  /** kam až fragment doroste (3′ konec) */
  end: number;
  /** kdy dorostl */
  done: number;
}

export function smooth01(x: number): number {
  const t = x < 0 ? 0 : x > 1 ? 1 : x;
  return t * t * (3 - 2 * t);
}

function clamp01(x: number): number {
  return x < 0 ? 0 : x > 1 ? 1 : x;
}

export interface ForkTimeline {
  fragments: Fragment[];
  tForkEnd: number;
  /** konec úklidu (poslední primery nahrazeny) */
  tClean: number;
  /** úplný konec včetně rozestoupení dceřiných molekul */
  tTotal: number;
}

export function timeline(c: ForkConfig = FORK): ForkTimeline {
  const tForkEnd = T_POL + (c.Xmax - c.X0 - c.openTo) / c.v;
  const p0 = c.X0 + c.openTo - c.gapPrime;
  const fragments: Fragment[] = [];
  for (let k = 0; ; k++) {
    const p = p0 + k * c.F;
    const tau = k === 0 ? 1.5 : T_POL + (k * c.F) / c.v;
    if (tau > tForkEnd) break;
    const sigma = k === 0 ? T_POL : tau + 0.45;
    const end = k === 0 ? c.X0 + 6 : p0 + (k - 1) * c.F - c.Lp;
    const done = sigma + (p - c.Lp - end) / c.vLag;
    fragments.push({ k, p, tau, sigma, end, done });
  }
  const last = fragments[fragments.length - 1];
  const tClean = Math.max(tForkEnd, last.done + c.tLig) + 1.4;
  return { fragments, tForkEnd, tClean, tTotal: tClean + 1.1 };
}

export interface EnzymeState {
  x: number;
  y: number;
  /** 0–1 kvůli plynulému objevení */
  o: number;
}

export interface ForkState {
  t: number;
  xf: number;
  /** 0–1: rozestoupení dceřiných molekul na konci */
  apart: number;
  /** pokrytí nového horního (vedoucího) vlákna */
  leadPrimer: Range | null;
  leadDna: Range | null;
  /** 0–1: jak moc už je primer nahrazený DNA (na konci) */
  leadPrimerGone: number;
  /** úseky DNA opožďujícího se vlákna */
  lagDna: Range[];
  lagPrimers: Range[];
  /** nezacelené švy (x) a jak moc je ligáza spojila (0–1) */
  nicks: { x: number; seal: number }[];
  fragmentsStarted: number;
  helicase: EnzymeState | null;
  primases: EnzymeState[];
  leadPol: EnzymeState | null;
  lagPol: EnzymeState | null;
  ligase: EnzymeState | null;
}

export function forkX(t: number, c: ForkConfig = FORK): number {
  if (t <= 0) return c.X0;
  if (t <= T_OPEN) return c.X0 + c.openTo * smooth01(t / T_OPEN);
  if (t <= T_POL) return c.X0 + c.openTo;
  return Math.min(c.Xmax, c.X0 + c.openTo + c.v * (t - T_POL));
}

/** polovina vzdálenosti vláken v místě x (za vidličkou rozpletené, před ní šroubovice) */
export function separation(x: number, xf: number, apart: number, c: ForkConfig = FORK): number {
  const D = c.D + 14 * apart;
  if (x >= xf) return c.d0;
  const u = (xf - x) / c.A;
  if (u >= 1) return D;
  return c.d0 + (D - c.d0) * Math.sin((Math.PI / 2) * u);
}

export function yTemplate(strand: 'top' | 'bottom', x: number, xf: number, apart: number, c: ForkConfig = FORK): number {
  const sgn = strand === 'top' ? -1 : 1;
  if (x >= xf) return c.yc + sgn * c.d0 * Math.cos(((2 * Math.PI) / c.twist) * (x - xf));
  return c.yc + sgn * separation(x, xf, apart, c);
}

export function yNew(strand: 'top' | 'bottom', x: number, xf: number, apart: number, c: ForkConfig = FORK): number {
  const sep = separation(x, xf, apart, c);
  const off = Math.min(c.inner, (sep - c.d0) * 0.62);
  return strand === 'top' ? c.yc - sep + off : c.yc + sep - off;
}

export function forkState(t: number, c: ForkConfig = FORK, tl: ForkTimeline = timeline(c)): ForkState {
  const xf = forkX(t, c);
  const apart = smooth01((t - tl.tClean) / 1.0);
  const cleanup = smooth01((t - (tl.tClean - 1.2)) / 0.8);

  // ── vedoucí vlákno ──
  const lp0 = c.X0 + 6;
  const lpGrow = clamp01((t - 1.0) / 0.45);
  const leadPrimer: Range | null = lpGrow > 0 ? [lp0, lp0 + c.Lp * lpGrow] : null;
  const lpEnd = lp0 + c.Lp;
  let leadDna: Range | null = null;
  let leadEnd = lpEnd;
  if (t > T_POL) {
    leadEnd = Math.max(lpEnd, Math.min(lpEnd + c.vLead * (t - T_POL), xf - c.gapLead));
    leadDna = [lpEnd, leadEnd];
  }

  // ── opožďující se vlákno ──
  const lagDna: Range[] = [];
  const lagPrimers: Range[] = [];
  const nicks: { x: number; seal: number }[] = [];
  let lagPol: EnzymeState | null = null;
  let ligase: EnzymeState | null = null;
  const primases: EnzymeState[] = [];
  let started = 0;
  const frs = tl.fragments;
  const x3 = (f: Fragment) => (t < f.sigma ? f.p - c.Lp : Math.max(f.end, f.p - c.Lp - c.vLag * (t - f.sigma)));

  for (let i = 0; i < frs.length; i++) {
    const f = frs[i];
    if (t < f.tau) break;
    started++;
    const grow = clamp01((t - f.tau) / 0.4);
    // primer roste od 5′ konce (vpravo) doleva
    let primerLeft = f.p - c.Lp * grow;
    let primerRight = f.p;
    // další fragment primer „sežere“ zprava, jak k němu dorůstá
    const next = frs[i + 1];
    if (next && t >= next.sigma) {
      const nx = x3(next);
      if (nx < primerRight) primerRight = Math.max(primerLeft, nx);
    }
    // úklid na konci: zbylé primery se nahradí DNA
    if (cleanup > 0 && (!next || t < next.sigma)) {
      primerLeft = primerLeft + (primerRight - primerLeft) * cleanup;
    }
    if (primerRight - primerLeft > 0.3) lagPrimers.push([primerLeft, primerRight]);
    const tip = x3(f);
    if (t >= f.sigma && tip < f.p - c.Lp) lagDna.push([tip, f.p - c.Lp]);
    if (cleanup > 0 && (!next || t < next.sigma)) lagDna.push([f.p - c.Lp, f.p - c.Lp + c.Lp * cleanup]);
    if (t >= f.sigma && t < f.done) {
      lagPol = { x: tip, y: 0, o: smooth01((t - f.sigma) / 0.2) };
    }
    if (f.k > 0 && t >= f.done) {
      const seal = clamp01((t - f.done) / c.tLig);
      nicks.push({ x: f.end, seal });
      if (seal < 1) ligase = { x: f.end, y: 0, o: Math.min(1, seal * 6, (1 - seal) * 6) };
    }
    const pEnd = f.k === 0 ? T_POL : f.tau + 0.45;
    if (t >= f.tau - 0.15 && t < pEnd) {
      primases.push({ x: f.p - c.Lp / 2, y: yNew('bottom', f.p - c.Lp / 2, xf, apart, c), o: Math.min(1, (t - f.tau + 0.15) * 6, (pEnd - t) * 6) });
    }
  }
  if (t >= 0.95 && t < T_POL) {
    primases.push({ x: lp0 + c.Lp / 2, y: yNew('top', lp0 + c.Lp / 2, xf, apart, c), o: Math.min(1, (t - 0.95) * 6, (T_POL - t) * 6) });
  }

  const helicase = xf < c.Xmax - 4 ? { x: Math.max(xf + 3, c.X0 + 30), y: c.yc, o: 1 } : null;
  const leadPol = t > T_POL - 0.1 && leadEnd < c.W + 30 ? { x: leadEnd, y: 0, o: smooth01((t - (T_POL - 0.1)) / 0.25) } : null;

  // y polohy enzymů na nových vláknech
  if (leadPol) leadPol.y = yNew('top', leadPol.x, xf, apart, c);
  if (lagPol) lagPol.y = yNew('bottom', lagPol.x, xf, apart, c);
  if (ligase) ligase.y = yNew('bottom', ligase.x, xf, apart, c);

  return {
    t,
    xf,
    apart,
    leadPrimer,
    leadDna,
    leadPrimerGone: cleanup,
    lagDna,
    lagPrimers,
    nicks,
    fragmentsStarted: started,
    helicase,
    primases,
    leadPol,
    lagPol,
    ligase,
  };
}

/** Časy, na kterých se zastaví krokovaný režim. */
export function stepTimes(c: ForkConfig = FORK): number[] {
  const tl = timeline(c);
  const f3 = tl.fragments[3];
  // polymeráza právě dojíždí k primeru předchozího fragmentu (primer je ještě celý vidět;
  // dál vlevo už jsou primery starších fragmentů nahrazené DNA)
  const replacing = f3.sigma + (c.F - c.Lp - 16) / c.vLag;
  const sealing = f3.done + c.tLig * 0.5;
  // 0,9: vidlička je skoro otevřená, primáza ještě nepřijela
  return [0, 0.9, 1.85, 4.6, 8.3, replacing, sealing, tl.tTotal];
}
