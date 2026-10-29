/**
 * Čistá logika kapitoly Kopírování DNA: chybovost po vrstvách kontroly, čas replikace podle
 * počtu počátků, semikonzervativní dělení a české formátování velkých čísel a časů.
 */
import { FACTS } from '@/content/facts';
import { chromosome } from '@/lib/genetics/chromosomes';
import { formatInt, formatNumber, plural } from '@/lib/format';

// ───────────────────────── chyby a jejich opravy ─────────────────────────

export interface Layers {
  /** výběr správného nukleotidu polymerázou */
  select: boolean;
  /** kontrolní čtení (proofreading) */
  proof: boolean;
  /** oprava chybného párování (mismatch repair) */
  mmr: boolean;
}

/** myšlenkový pokus: polymeráza bere nukleotidy naslepo → 3 ze 4 nepasují */
export const RANDOM_ERROR = 0.75;
/** kontrolní čtení: z 10⁻⁵ na 10⁻⁷ (≈ 100× méně chyb); zaokrouhleno, ať 0,01 není 0,00999… */
export const PROOF_FACTOR = 1 / Math.round(FACTS.polymeraseErrorRaw.value / FACTS.afterProofreading.value);
/** oprava párování: z 10⁻⁷ na 10⁻⁹ (≈ 100× méně, odhady 100–1000×) */
export const MMR_FACTOR = 1 / Math.round(FACTS.afterProofreading.value / FACTS.afterMismatchRepair.value);

/**
 * Chybovost po jednotlivých vrstvách: [po výběru, po kontrolním čtení, po opravě párování].
 * Bez výběru (myšlenkový pokus „naslepo“) další vrstvy nenásobíme: jsou stavěné na vzácné chyby
 * a záplavu, kdy nesedí 3 báze ze 4, by nezvládly – výsledkem zůstává zhruba 3 ze 4.
 */
export function errorRates(l: Layers): [number, number, number] {
  if (!l.select) return [RANDOM_ERROR, RANDOM_ERROR, RANDOM_ERROR];
  const r1 = FACTS.polymeraseErrorRaw.value;
  const r2 = r1 * (l.proof ? PROOF_FACTOR : 1);
  const r3 = r2 * (l.mmr ? MMR_FACTOR : 1);
  return [r1, r2, r3];
}

export function finalRate(l: Layers): number {
  return errorRates(l)[2];
}

/** očekávaný počet chyb při zkopírování dané délky DNA (výchozí: celý diploidní genom) */
export function expectedErrors(rate: number, bp: number = FACTS.genomeDiploidBp.value): number {
  return rate * bp;
}

// ───────────────────────── počátky replikace ─────────────────────────

export const FORK_SPEED = FACTS.forkSpeedNtPerSecond.value;
export const CHR1_BP = chromosome('1').lengthMb * 1e6;
export const S_PHASE_SECONDS = FACTS.sPhaseHours.value * 3600;

/** čas zkopírování úseku, když počátky jsou rovnoměrně rozmístěné a z každého jedou 2 vidličky */
export function replicationSeconds(lengthBp: number, origins: number, ntPerSecond: number = FORK_SPEED): number {
  return lengthBp / (2 * Math.max(1, origins) * ntPerSecond);
}

/** jaký podíl úseku je zkopírovaný po daném čase */
export function copiedFraction(lengthBp: number, origins: number, seconds: number, ntPerSecond: number = FORK_SPEED): number {
  return Math.min(1, (2 * Math.max(1, origins) * ntPerSecond * Math.max(0, seconds)) / lengthBp);
}

/** kolik z ~40 000 počátků celého genomu připadá na jednu kopii chromozomu 1 */
export const CHR1_ORIGINS_SHARE = (FACTS.replicationOrigins.value * CHR1_BP) / FACTS.genomeDiploidBp.value;

/** ideální čas pro celý genom, kdyby všechny počátky začaly naráz */
export const GENOME_IDEAL_SECONDS = replicationSeconds(FACTS.genomeDiploidBp.value, FACTS.replicationOrigins.value);

/** nejmenší počet počátků na chromozomu 1, aby to stihl za S fázi (kdyby začaly naráz) */
export const CHR1_MIN_ORIGINS_FOR_S = Math.ceil(CHR1_BP / (2 * FORK_SPEED * S_PHASE_SECONDS));

// ───────────────────────── semikonzervativní replikace ─────────────────────────

export interface StrandInfo {
  id: string;
  /** 0 = původní vlákno, jinak generace, ve které vlákno vzniklo */
  gen: number;
}

export interface Molecule {
  id: string;
  a: StrandInfo;
  b: StrandInfo;
}

export type ReplicationModel = 'semi' | 'cons';

export function initialMolecules(): Molecule[] {
  return [{ id: 'm', a: { id: 's0', gen: 0 }, b: { id: 's1', gen: 0 } }];
}

/** jedno dělení: semikonzervativně (každá dcera = 1 staré + 1 nové) nebo konzervativně (hypotéza) */
export function divide(mols: readonly Molecule[], model: ReplicationModel, gen: number): Molecule[] {
  const out: Molecule[] = [];
  for (const m of mols) {
    if (model === 'semi') {
      out.push({ id: `${m.id}0`, a: m.a, b: { id: `${m.a.id}-${gen}`, gen } });
      out.push({ id: `${m.id}1`, a: { id: `${m.b.id}-${gen}`, gen }, b: m.b });
    } else {
      out.push({ id: `${m.id}0`, a: m.a, b: m.b });
      out.push({ id: `${m.id}1`, a: { id: `${m.id}a${gen}`, gen }, b: { id: `${m.id}b${gen}`, gen } });
    }
  }
  return out;
}

export function moleculesAfter(generations: number, model: ReplicationModel): Molecule[] {
  let mols = initialMolecules();
  for (let g = 1; g <= generations; g++) mols = divide(mols, model, g);
  return mols;
}

export interface Bands {
  /** obě vlákna původní (v pokusu „těžká“ DNA s ¹⁵N) */
  heavy: number;
  /** jedno původní a jedno nové */
  hybrid: number;
  /** obě nová („lehká“ s ¹⁴N) */
  light: number;
}

export function densityBands(mols: readonly Molecule[]): Bands {
  const out = { heavy: 0, hybrid: 0, light: 0 };
  for (const m of mols) {
    const old = (m.a.gen === 0 ? 1 : 0) + (m.b.gen === 0 ? 1 : 0);
    if (old === 2) out.heavy++;
    else if (old === 1) out.hybrid++;
    else out.light++;
  }
  const n = Math.max(1, mols.length);
  return { heavy: out.heavy / n, hybrid: out.hybrid / n, light: out.light / n };
}

// ───────────────────────── české formátování ─────────────────────────

function unit(value: number, one: string, few: string, many: string, decimal: string): string {
  const v = value >= 10 ? Math.round(value) : Number(value.toFixed(1));
  const word = Number.isInteger(v) ? plural(v, one, few, many) : decimal;
  return `${formatNumber(v, 1)} ${word}`;
}

/** 4,15 milionu sekund → „48 dní“, 2583 → „43 minut“, 41 400 → „11,5 hodiny“ */
export function formatDuration(seconds: number): string {
  const days = seconds / 86400;
  if (days >= 2) return unit(days, 'den', 'dny', 'dní', 'dne');
  const hours = seconds / 3600;
  if (hours >= 2) return unit(hours, 'hodina', 'hodiny', 'hodin', 'hodiny');
  const minutes = seconds / 60;
  if (minutes >= 2) return unit(minutes, 'minuta', 'minuty', 'minut', 'minuty');
  return unit(Math.max(0, seconds), 'sekunda', 'sekundy', 'sekund', 'sekundy');
}

/** velké počty slovy: 4,65 × 10⁹ → „4,7 miliardy“, 4,65 × 10⁷ → „47 milionů“, 62 000 → „62 000“ */
export function formatBigCount(n: number): string {
  if (n >= 1e9) {
    const v = Number((n / 1e9).toFixed(1));
    return `${formatNumber(v, 1)} ${Number.isInteger(v) ? plural(v, 'miliarda', 'miliardy', 'miliard') : 'miliardy'}`;
  }
  if (n >= 1e6) {
    const v = n / 1e6 >= 10 ? Math.round(n / 1e6) : Number((n / 1e6).toFixed(1));
    return `${formatNumber(v, 1)} ${Number.isInteger(v) ? plural(v, 'milion', 'miliony', 'milionů') : 'milionu'}`;
  }
  if (n >= 100) return formatInt(n);
  if (n >= 10) return formatInt(n);
  return formatNumber(n, 1);
}

/** 1e-5 → „1 na 100 000“; 0,75 → „3 ze 4“ */
export function formatRate(rate: number): string {
  if (rate >= 0.5) return '3 ze 4';
  return `1 na ${formatInt(Math.round(1 / rate))}`;
}
