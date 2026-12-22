import { describe, expect, it } from 'vitest';
import { createRng } from '@/lib/random';
import { STORIES, allTexts, arrived, carries, childOf, moved, narrate, randomTrip, type Strand, type Trip } from './tripModel';

const stories = Object.values(STORIES);
const strands: Strand[] = [0, 1, 2, 3];

describe('cesta jedné alely', () => {
  it('po každé výměně nesou sledovanou alelu právě dvě vlákna ze čtyř', () => {
    for (const story of stories)
      for (const cut of [0.15, 0.25, 0.6, 0.8]) {
        const trip: Trip = { cut, egg: 0, sperm: 0 };
        expect(strands.filter((k) => carries(story, trip, k))).toHaveLength(2);
        expect(moved(story, trip)).toBe(cut > story.centromere);
      }
  });

  it('k vnoučeti dorazí zhruba v polovině případů', () => {
    for (const story of stories) {
      const rng = createRng(7);
      const n = 4000;
      let hits = 0;
      for (let i = 0; i < n; i++) if (arrived(story, randomTrip(story, rng))) hits++;
      expect(hits / n).toBeGreaterThan(0.47);
      expect(hits / n).toBeLessThan(0.53);
    }
  });

  it('výměna neproběhne v centromeře ani za genem', () => {
    for (const story of stories) {
      const rng = createRng(3);
      for (let i = 0; i < 500; i++) {
        const { cut } = randomTrip(story, rng);
        expect(cut).toBeGreaterThanOrEqual(0.08);
        expect(cut).toBeLessThan(story.pos);
        expect(Math.abs(cut - story.centromere)).toBeGreaterThanOrEqual(0.099);
      }
    }
  });

  it('první cesta dorazí a na vnoučeti je vidět', () => {
    expect(childOf(STORIES.vlasy, STORIES.vlasy.first).trait).toBe('zrzavé vlasy');
    expect(childOf(STORIES.krev, STORIES.krev.first).trait).toBe('skupina B');
    expect(childOf(STORIES.barvoslepost, STORIES.barvoslepost.first).trait).toBe('barvoslepý');
    for (const story of stories) expect(arrived(story, story.first)).toBe(true);
  });

  it('text každé cesty je mezi předem vyhrazenými', () => {
    for (const story of stories) {
      const all = allTexts(story);
      const rng = createRng(11);
      for (let i = 0; i < 60; i++) narrate(story, randomTrip(story, rng)).forEach((st, k) => expect(all[k]).toContain(st.text));
    }
  });
});
