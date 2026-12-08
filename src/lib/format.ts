/** Formátování čísel a slov po česku. */

const integerFormat = new Intl.NumberFormat('cs-CZ', { maximumFractionDigits: 0 });

/** 3100000000 → „3 100 000 000“ (s nezlomitelnými mezerami) */
export function formatInt(n: number): string {
  return integerFormat.format(Math.round(n));
}

/** obecné číslo s daným počtem desetinných míst, desetinná čárka */
export function formatNumber(n: number, maxFractionDigits = 1, minFractionDigits = 0): string {
  return new Intl.NumberFormat('cs-CZ', {
    maximumFractionDigits: maxFractionDigits,
    minimumFractionDigits: minFractionDigits,
  }).format(n);
}

/** 0.25 → „25 %“ (česky je mezi číslem a % mezera) */
export function formatPercent(fraction: number, digits = 0): string {
  return `${formatNumber(fraction * 100, digits, digits)}\u00a0%`;
}

/** 1/350 → „1 z 350“ */
export function formatOneIn(probability: number): string {
  if (probability <= 0) return '0';
  return `1 z ${formatInt(1 / probability)}`;
}

/**
 * Česká množná čísla: plural(1, 'mutace', 'mutace', 'mutací') → „mutace“,
 * plural(3, 'dítě', 'děti', 'dětí') → „děti“, plural(5, …) → „dětí“.
 * Desetinná čísla berou tvar „few/many“ podle zvyku („1,5 milionu“ → použij many).
 */
export function plural(n: number, one: string, few: string, many: string): string {
  if (!Number.isInteger(n)) return many;
  const abs = Math.abs(n);
  if (abs === 1) return one;
  if (abs >= 2 && abs <= 4) return few;
  return many;
}

/** „3 děti“, „5 dětí“ */
export function countLabel(n: number, one: string, few: string, many: string): string {
  return `${formatInt(n)}\u00a0${plural(n, one, few, many)}`;
}

/**
 * Délka DNA v párech bází čitelně: 16569 → „16 569 bp“, 248956422 → „249 milionů bp“,
 * 3.1e9 → „3,1 miliardy bp“.
 */
export function formatBp(bp: number): string {
  if (bp >= 1e9) {
    const v = Number((bp / 1e9).toFixed(1));
    // celé číslo: 1 miliarda, 2–4 miliardy, 5+ miliard; desetinné: „3,1 miliardy“
    const word = Number.isInteger(v) ? plural(v, 'miliarda', 'miliardy', 'miliard') : 'miliardy';
    return `${formatNumber(v, 1)}\u00a0${word} bp`;
  }
  if (bp >= 1e6) {
    const v = Math.round(bp / 1e6);
    return `${formatInt(v)}\u00a0${plural(v, 'milion', 'miliony', 'milionů')} bp`;
  }
  return `${formatInt(bp)}\u00a0bp`;
}

/** 248.96 → „249 Mb“ (megabáze = milion párů bází) */
export function formatMb(mb: number): string {
  return `${formatNumber(mb, mb < 10 ? 1 : 0)}\u00a0Mb`;
}

/**
 * Česká typografie v hotovém textu: nezlomitelné mezery uvnitř čísel („20 000“), mezi číslem
 * a slovem či jednotkou („25 %“, „2 nm“, „46 chromozomů“), v poměrech („3 : 1“), za řadovou
 * číslovkou („3. kroku“), za jednopísmennými předložkami a spojkami („v jádře“) a před pomlčkou
 * uprostřed věty. Rozsah „60–70“ se nerozdělí za pomlčkou.
 * Opakované volání nic dalšího nezmění.
 */
export function nbsp(text: string): string {
  const NB = '\u00a0';
  const WJ = '\u2060';
  const prepositions = /(^|[\s(„])([vkszouaiVKSZOUAI]) /g;
  return text
    .replace(/(\d) (?=\d{3}(?!\d))/g, `$1${NB}`)
    .replace(/(\d) (?=[%\p{L}])/gu, `$1${NB}`)
    .replace(/(\d)–(?=\d)/g, `$1–${WJ}`)
    // poměry („3 : 1“, „9 : 3 : 3 : 1“) a řadové číslovky („3. kroku“) se nerozdělí
    .replace(/(\d) : (?=\d)/g, `$1${NB}:${NB}`)
    .replace(/(\d\.) (?=\p{Ll})/gu, `$1${NB}`)
    .replace(/ – /g, `${NB}– `)
    .replace(prepositions, `$1$2${NB}`)
    // druhý průchod pro dvě předložky za sebou („a i k tomu“)
    .replace(prepositions, `$1$2${NB}`);
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}
