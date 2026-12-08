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

describe('možnosti v Ověř si', () => {
  // kdo neví, sáhne po nejdelší a nejpodrobnější možnosti – správná odpověď proto nesmí být nejdelší
  // nápadně často a nikdy o hodně delší než všechny ostatní
  const measured = all.filter((item) => item.options.every((o) => typeof o === 'string'));
  const ratio = (item: CheckQuestion) => {
    const len = item.options.map((o) => String(o).length);
    return len[item.correct] / Math.max(...len.filter((_, k) => k !== item.correct));
  };
  it('správná odpověď není nápadně často nejdelší', () => {
    expect(measured.length).toBeGreaterThan(40);
    expect(measured.filter((item) => ratio(item) > 1).length / measured.length).toBeLessThan(0.45);
  });
  it('správná odpověď není o polovinu delší než ostatní', () => {
    const wide = measured.filter((item) => ratio(item) >= 1.5).map((item) => String(item.q));
    expect(wide.length, wide.join('\n')).toBeLessThanOrEqual(2);
  });
});
