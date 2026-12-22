import { describe, expect, it } from 'vitest';
import { CHAPTERS } from './chapters';
import { CHAPTER_FACTS, chapterSources } from './sources';

const files = import.meta.glob<string>(['../chapters/**/*.{ts,tsx}', '!**/*.test.ts'], { query: '?raw', import: 'default', eager: true });

/** Čísla, která zdroj nepotřebují. */
const OBVIOUS = ['chromosomes', 'chromosomePairs'];

function usedFacts(id: string): string[] {
  const keys = new Set<string>();
  for (const [path, code] of Object.entries(files))
    if (path.startsWith(`../chapters/${id}/`)) for (const m of code.matchAll(/FACTS\.(\w+)/g)) keys.add(m[1]);
  return [...keys].filter((k) => !OBVIOUS.includes(k)).sort();
}

describe('zdroje kapitol', () => {
  it('každá kapitola má u zdrojů právě ta čísla, která používá', () => {
    expect(Object.keys(files).length).toBeGreaterThan(100);
    for (const { id } of CHAPTERS) expect([...(CHAPTER_FACTS[id] ?? [])].sort(), id).toEqual(usedFacts(id));
  });

  it('žádné číslo nezůstane bez zdroje a odkazy jsou https', () => {
    for (const { id } of CHAPTERS) {
      const groups = chapterSources(id);
      expect(groups.flatMap((g) => g.items).length, id).toBeGreaterThanOrEqual((CHAPTER_FACTS[id] ?? []).length);
      expect(new Set(groups.map((g) => g.label)).size, id).toBe(groups.length);
      for (const g of groups) if (g.url) expect(g.url).toMatch(/^https:\/\//);
    }
  });
});
