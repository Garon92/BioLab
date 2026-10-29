import { formatInt, formatNumber } from '@/lib/format';

/** Číslo se nesmí odtrhnout od slova za ním („asi 2 metry“, „přes 6 miliard“): doplní nezlomitelnou mezeru. */
export function keepNum(text: string): string {
  return text.replace(/(\d) (?=\p{L})/gu, '$1 ');
}

/** Největší „hezké“ číslo 1, 2 nebo 5 × 10ⁿ, které není větší než v. */
export function niceFloor(v: number): number {
  if (!(v > 0)) return 0;
  const exp = Math.floor(Math.log10(v));
  const base = Math.pow(10, exp);
  const f = v / base;
  const nice = f >= 5 ? 5 : f >= 2 ? 2 : 1;
  // zaokrouhlení kvůli plovoucí čárce (např. 2e-9 * 1 = 2.0000000000000003e-9)
  return Number((nice * base).toPrecision(6));
}

/** Délka v metrech česky s vhodnou jednotkou: 0.5 → „50 cm“, 2e-6 → „2 µm“, 3.4e-10 → „0,34 nm“. */
export function formatLength(m: number, digits = 1): string {
  const abs = Math.abs(m);
  const fmt = (v: number, d = digits) => formatNumber(Number(v.toPrecision(6)), d);
  const sp = '\u00a0'; // číslo a jednotka se nerozdělí na dva řádky
  if (abs >= 1000) return `${fmt(m / 1000)}${sp}km`;
  if (abs >= 1) return `${fmt(m)}${sp}m`;
  if (abs >= 0.01) return `${fmt(m * 100)}${sp}cm`;
  if (abs >= 0.001) return `${fmt(m * 1000)}${sp}mm`;
  if (abs >= 1e-6) return `${fmt(m * 1e6)}${sp}µm`;
  return `${fmt(m * 1e9, Math.max(2, digits))}${sp}nm`;
}

export interface ScaleBar {
  /** délka měřítka v metrech (hezké číslo) */
  meters: number;
  /** délka v jednotkách scény */
  units: number;
  label: string;
}

/**
 * Měřítko pro záběr vysoký `frameMeters` metrů, kreslený do `frameUnits` jednotek výšky.
 * Cílí na délku kolem `targetUnits` jednotek.
 */
export function scaleBar(frameMeters: number, frameUnits: number, targetUnits: number): ScaleBar {
  const meters = niceFloor((frameMeters * targetUnits) / frameUnits);
  return { meters, units: (meters / frameMeters) * frameUnits, label: formatLength(meters) };
}

/** Zvětšení jako text: 27500 → „27 500×“. */
export function formatZoom(factor: number): string {
  if (factor < 10) return `${formatNumber(factor, 1)}×`;
  // dvě platné číslice – víc přesnosti by bylo jen zdání
  return `${formatInt(Number(factor.toPrecision(2)))}×`;
}

// ───────────────────────── Kalkulačka „Kolik DNA se vejde do jádra“ ─────────────────────────

export interface StuffingResult {
  /** kolikrát zvětšujeme */
  factor: number;
  /** délka zvětšené DNA v metrech */
  lengthM: number;
  /** průměr zvětšeného jádra v metrech */
  nucleusM: number;
  /** podíl objemu jádra, který zabere samotná DNA (válec o průměru DNA) */
  volumeShare: number;
}

/**
 * Kdyby DNA měla tloušťku `thicknessM`, jak dlouhá by byla a jak velké by bylo jádro?
 * Vše se zvětší stejným poměrem: tloušťka / skutečný průměr DNA.
 */
export function stuffing(thicknessM: number, dnaDiameterM: number, dnaLengthM: number, nucleusDiameterM: number): StuffingResult {
  const factor = thicknessM / dnaDiameterM;
  const dnaVolume = Math.PI * Math.pow(dnaDiameterM / 2, 2) * dnaLengthM;
  const nucleusVolume = (4 / 3) * Math.PI * Math.pow(nucleusDiameterM / 2, 3);
  return {
    factor,
    lengthM: dnaLengthM * factor,
    nucleusM: nucleusDiameterM * factor,
    volumeShare: dnaVolume / nucleusVolume,
  };
}

// ───────────────────────── Knihovna: kolik stran a knih ─────────────────────────

export interface PrintResult {
  pages: number;
  books: number;
}

export function printGenome(letters: number, charsPerPage: number, pagesPerBook: number): PrintResult {
  const pages = letters / charsPerPage;
  return { pages, books: pages / pagesPerBook };
}
