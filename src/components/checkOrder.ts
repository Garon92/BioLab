import type { ReactNode } from 'react';

const SALT = 2;

/**
 * Stálé zamíchání možností v „Ověř si“. Autoři otázek dávají správnou odpověď často doprostřed
 * (mezi „moc málo“ a „moc“) – kdo by tipoval prostřední možnost, trefil by se nápadně často.
 * Pořadí plyne z textu otázky a možností, takže je při každé návštěvě stejné.
 * Vrací původní indexy možností v pořadí, v jakém se mají ukázat.
 */
export function optionOrder(q: ReactNode, options: readonly ReactNode[]): number[] {
  const text = [q, ...options].map((x) => (typeof x === 'string' ? x : '·')).join('|');
  // FNV-1a z textu, pak Fisher–Yates s jednoduchým míchacím generátorem. Sůl je vybraná tak, aby
  // u dnešních 60 otázek stála správná odpověď na každém místě stejně často (20/20/20); u nových
  // otázek to hlídá test (checkOrder.test.ts)
  let h = 2166136261 ^ SALT;
  for (let c = 0; c < text.length; c++) h = Math.imul(h ^ text.charCodeAt(c), 16777619);
  const order = options.map((_, k) => k);
  for (let k = order.length - 1; k > 0; k--) {
    h ^= h >>> 15;
    h = Math.imul(h, 2246822507);
    h ^= h >>> 13;
    const j = (h >>> 0) % (k + 1);
    [order[k], order[j]] = [order[j], order[k]];
  }
  return order;
}
