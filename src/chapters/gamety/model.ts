/**
 * Čísla a modely pro kapitolu Spermie a vajíčko: osa věku, zásoba oocytů, počty dělení zárodečné linie.
 * Hlavní kotvy bereme z FACTS; mezilehlé body křivky jsou přibližné (viz komentáře se zdroji).
 */
import { FACTS, germlineDivisions } from '@/content/facts';
import { formatInt, formatNumber, plural } from '@/lib/format';

// ───────────────────────── osa věku ─────────────────────────

/** Věk v letech; záporný = před narozením. Pozice posuvníku: 0 = plod (20. týden), 1 = narození, 2… = 1…60 let. */
export const FETAL_AGE = -0.4;
export const AGE_STOP_COUNT = 62;

export function ageAtStop(stop: number): number {
  if (stop <= 0) return FETAL_AGE;
  if (stop === 1) return 0;
  return stop - 1;
}

export function stopForAge(age: number): number {
  if (age < 0) return 0;
  if (age < 1) return 1;
  return Math.min(AGE_STOP_COUNT - 1, Math.round(age) + 1);
}

export function ageLabel(age: number): string {
  if (age < 0) return 'plod, 20.\u00a0týden';
  if (age === 0) return 'narození';
  return `${formatInt(age)}\u00a0${plural(age, 'rok', 'roky', 'let')}`;
}

/** Puberta (zhruba): u dívek první menstruace kolem 12–13 let, u chlapců první spermie kolem 13–14 let. */
export const PUBERTY_F = 12;
export const PUBERTY_M = 13;
/** Menopauza – průměrně kolem 50 let (v Evropě asi 51). */
export const MENOPAUSE = 51;

// ───────────────────────── zásoba oocytů ─────────────────────────

/**
 * Body křivky (oba vaječníky). První tři kotvy jsou z FACTS; 37 let ≈ 25 000 (Faddy a kol. 1992 – kolem
 * 37,5 roku se úbytek zrychlí), 51 let ≈ 1 000 (Richardson a kol. 1987 – zásoba v menopauze).
 * Mezi body se prokládá logaritmicky (úbytek je zhruba exponenciální).
 */
export const OOCYTE_ANCHORS: readonly { age: number; count: number }[] = [
  { age: FETAL_AGE, count: FACTS.oocytesFetalPeak.value },
  { age: 0, count: FACTS.oocytesAtBirth.value },
  { age: PUBERTY_F, count: FACTS.oocytesAtPuberty.value },
  { age: 37, count: 25000 },
  { age: MENOPAUSE, count: 1000 },
  { age: 60, count: 40 },
];

export function oocyteCount(age: number): number {
  const a = OOCYTE_ANCHORS;
  if (age <= a[0].age) return a[0].count;
  for (let i = 1; i < a.length; i++) {
    if (age <= a[i].age) {
      const t = (age - a[i - 1].age) / (a[i].age - a[i - 1].age);
      return Math.exp(Math.log(a[i - 1].count) + t * (Math.log(a[i].count) - Math.log(a[i - 1].count)));
    }
  }
  return a[a.length - 1].count;
}

/**
 * Přibližné číslo slovy: „1,5 milionu“, „150 tisíc“, „2 500“. Nejdřív se zaokrouhlí, pak se podle
 * výsledku zvolí zápis – ať se 9 900 nezobrazí jako „10 000“ hned vedle „15 tisíc“.
 */
export function approxCountText(n: number): string {
  const step = n >= 1e6 ? 1e5 : n >= 1e5 ? 1e4 : n >= 1e4 ? 5000 : n >= 1000 ? 500 : 50;
  const r = Math.round(n / step) * step;
  if (r >= 1e6) {
    const v = r / 1e6;
    const word = Number.isInteger(v) ? plural(v, 'milion', 'miliony', 'milionů') : 'milionu';
    return `${formatNumber(v, 1)}\u00a0${word}`;
  }
  if (r >= 10000) return `${formatInt(r / 1000)}\u00a0tisíc`;
  if (r >= 100) return formatInt(r);
  return 'pár desítek';
}

/** Text zásoby pro daný věk – v kotvách z FACTS přesně jejich zaokrouhlený text. */
export function oocyteText(age: number): string {
  if (age < 0) return nb(FACTS.oocytesFetalPeak.text);
  if (age === 0) return nb(FACTS.oocytesAtBirth.text);
  if (age === PUBERTY_F) return nb(FACTS.oocytesAtPuberty.text);
  if (age > MENOPAUSE + 1) return 'skoro žádné';
  return `asi ${approxCountText(oocyteCount(age))}`;
}

/** Kolik vajíček zhruba už ovulovalo (asi 12 cyklů ročně mezi pubertou a menopauzou; bez těhotenství). */
export function ovulationsSoFar(age: number): number {
  const years = Math.max(0, Math.min(age, MENOPAUSE) - (PUBERTY_F + 0.5));
  return Math.round((years * 12) / 10) * 10;
}

// ───────────────────────── dělení zárodečné linie ─────────────────────────

export interface DivisionInfo {
  male: number;
  female: number;
  /** muž už tvoří spermie */
  maleActive: boolean;
}

export function divisionsAt(age: number): DivisionInfo {
  const a = Math.max(0, age);
  return { male: germlineDivisions('M', a), female: germlineDivisions('F', a), maleActive: a >= PUBERTY_M };
}

export type FemalePhase = 'fetal' | 'child' | 'fertile' | 'menopause';
export type MalePhase = 'boy' | 'adult';

export function femalePhase(age: number): FemalePhase {
  if (age < 0) return 'fetal';
  if (age < PUBERTY_F) return 'child';
  if (age < MENOPAUSE) return 'fertile';
  return 'menopause';
}

export function malePhase(age: number): MalePhase {
  return age < PUBERTY_M ? 'boy' : 'adult';
}

/**
 * Nezlomitelná mezera za číslicí („64–74 dní“, „0,1 mm“), aby se číslo nerozdělilo od jednotky,
 * a „word joiner“ za pomlčkou v rozsahu čísel, aby se rozsah nezalomil.
 */
export function nb(text: string): string {
  return text.replace(/(\d)–(?=\d)/g, '$1–\u2060').replace(/(\d) (?=\S)/g, '$1 ');
}
