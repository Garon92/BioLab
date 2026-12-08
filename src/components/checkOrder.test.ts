import { describe, expect, it } from 'vitest';
import type { CheckQuestion } from './SelfCheck';
import { optionOrder } from './checkOrder';

const modules = import.meta.glob<{ CHECK: readonly CheckQuestion[] }>('../chapters/*/check.ts', { eager: true });
const all = Object.values(modules).flatMap((m) => m.CHECK);

describe('zamíchání možností v Ověř si', () => {
  it('je to permutace a pokaždé stejná', () => {
    for (const item of all) {
      const order = optionOrder(item.q, item.options);
      expect([...order].sort((a, b) => a - b)).toEqual(item.options.map((_, k) => k));
      expect(optionOrder(item.q, item.options)).toEqual(order);
    }
  });
  it('správná odpověď nestojí nápadně často na jednom místě', () => {
    expect(all.length).toBeGreaterThan(40);
    const at = [0, 0, 0, 0];
    for (const item of all) at[optionOrder(item.q, item.options).indexOf(item.correct)]++;
    const three = all.every((item) => item.options.length === 3);
    // u tří možností čekáme kolem třetiny na každém místě
    for (const n of three ? at.slice(0, 3) : at.filter((x) => x > 0)) {
      expect(n / all.length).toBeGreaterThan(0.2);
      expect(n / all.length).toBeLessThan(0.45);
    }
  });
});
