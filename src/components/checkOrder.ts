import type { ReactNode } from 'react';

const SALT = 322;

/**
 * Stálé zamíchání možností v „Ověř si“. Autoři otázek dávají správnou odpověď často doprostřed
 * (mezi „moc málo“ a „moc“) – kdo by tipoval prostřední možnost, trefil by se nápadně často.
 * Pořadí plyne z textu otázky, takže je při každé návštěvě stejné – a úprava možností ho nezmění.
 * Vrací původní indexy možností v pořadí, v jakém se mají ukázat.
 */
export function optionOrder(q: ReactNode, options: readonly ReactNode[]): number[] {
  const text = typeof q === 'string' ? q : [q, ...options].map((x) => (typeof x === 'string' ? x : '·')).join('|');
  // FNV-1a z textu, pak Fisher–Yates s jednoduchým míchacím generátorem. Sůl je vybraná tak, aby
  // u dnešních 60 otázek stála správná odpověď na každém místě stejně často (20/20/20) a žádná
  // kapitola neměla všechny tři na stejném místě. Nové nebo přepsané otázky hlídá test
  // (checkOrder.test.ts); když neprojde, stačí zkusit jinou sůl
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
