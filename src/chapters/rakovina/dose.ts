/**
 * Kolik mutací přidá kouření v jedné buňce. Průměry z genomů nádorů kuřáků: kdo rok kouří krabičku (20 cigaret) denně,
 * tomu v každé buňce orgánu přibude tolik mutací (Alexandrov a kol., Science 2016).
 */
export const ORGANS = [
  { name: 'plíce', perYear: 150 },
  { name: 'hrtan', perYear: 97 },
  { name: 'hltan', perYear: 39 },
  { name: 'ústa', perYear: 23 },
  { name: 'močový měchýř', perYear: 18 },
  { name: 'játra', perYear: 6 },
] as const;

export const PACK = 20;

/** Mutace navíc, zaokrouhlené na dvě platné číslice (přesnější číslo by lhalo). */
export function extraMutations(perYear: number, cigarettes: number, years: number): number {
  const n = (perYear * cigarettes * years) / PACK;
  if (n < 10) return Math.round(n);
  const unit = 10 ** (Math.floor(Math.log10(n)) - 1);
  return Math.round(n / unit) * unit;
}
