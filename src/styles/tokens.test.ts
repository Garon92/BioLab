import { describe, expect, it } from 'vitest';
import css from './tokens.css?raw';

/** Poměr kontrastu podle WCAG; běžný text potřebuje aspoň 4,5 : 1. */
function contrast(a: string, b: string): number {
  const luminance = (hex: string) => {
    const [r, g, bl] = [1, 3, 5].map((i) => {
      const v = parseInt(hex.slice(i, i + 2), 16) / 255;
      return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
  };
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

// tmavý režim je v souboru dvakrát: podle systému a podle přepínače na stránce
const [light, ...dark] = css.split(/(?=\n[^\n]*(?:prefers-color-scheme: dark|data-theme=['"]dark['"]))/);
const themes = [light, ...dark]
  .map((block) => Object.fromEntries([...block.matchAll(/--([\w-]+):\s*(#[0-9a-f]{6})\b/gi)].map(([, name, hex]) => [name, hex])))
  .filter((tokens) => tokens['base-a']);

describe('barvy', () => {
  it('jsou definované pro světlý i pro oba zápisy tmavého režimu', () => {
    expect(themes).toHaveLength(3);
    expect(themes[2]).toEqual(themes[1]);
  });

  it.each(['světlý', 'tmavý'].map((name, i) => [name, themes[i]] as const))('%s režim: písmena bází a alel jsou čitelná', (_, t) => {
    for (const base of ['a', 'c', 'g', 't', 'u']) {
      expect(contrast(t[`base-${base}`], t[`base-${base}-ink`]), `písmeno na bázi ${base}`).toBeGreaterThanOrEqual(4.5);
      expect(contrast(t[`base-${base}-text`], t.surface), `báze ${base} jako text`).toBeGreaterThanOrEqual(4.5);
    }
    for (const origin of ['mom', 'dad', 'mgf', 'pgm']) {
      expect(contrast(t[`origin-${origin}`], t[`origin-${origin}-ink`]), `písmeno na alele ${origin}`).toBeGreaterThanOrEqual(4.5);
    }
  });
});
