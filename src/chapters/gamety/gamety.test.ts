import { describe, expect, it } from 'vitest';
import { FACTS, germlineDivisions } from '@/content/facts';
import { zoomFlight } from './camera';
import {
  AGE_STOP_COUNT,
  FETAL_AGE,
  MENOPAUSE,
  PUBERTY_F,
  ageAtStop,
  ageLabel,
  approxCountText,
  divisionsAt,
  oocyteCount,
  oocyteText,
  ovulationsSoFar,
  stopForAge,
} from './model';

const NB = ' ';

describe('osa věku', () => {
  it('posuvník vede od plodu přes narození až do 60 let', () => {
    expect(ageAtStop(0)).toBe(FETAL_AGE);
    expect(ageAtStop(1)).toBe(0);
    expect(ageAtStop(AGE_STOP_COUNT - 1)).toBe(60);
    for (let st = 0; st < AGE_STOP_COUNT; st++) expect(stopForAge(ageAtStop(st))).toBe(st);
  });

  it('popisky věku skloňují rok', () => {
    expect(ageLabel(1)).toBe(`1${NB}rok`);
    expect(ageLabel(3)).toBe(`3${NB}roky`);
    expect(ageLabel(30)).toBe(`30${NB}let`);
  });
});

describe('zásoba oocytů', () => {
  it('prochází kotvami z FACTS', () => {
    expect(oocyteCount(FETAL_AGE)).toBeCloseTo(FACTS.oocytesFetalPeak.value);
    expect(oocyteCount(0)).toBeCloseTo(FACTS.oocytesAtBirth.value);
    expect(oocyteCount(PUBERTY_F)).toBeCloseTo(FACTS.oocytesAtPuberty.value);
    expect(oocyteCount(MENOPAUSE)).toBeCloseTo(1000);
  });

  it('od plodu do 60 let jen ubývá', () => {
    let prev = Infinity;
    for (let a = FETAL_AGE; a <= 60; a += 0.25) {
      const n = oocyteCount(a);
      expect(n).toBeLessThan(prev);
      prev = n;
    }
  });

  it('v kotvách ukazuje přesně text z FACTS', () => {
    expect(oocyteText(-0.4)).toContain('6–');
    expect(oocyteText(0)).toContain('miliony');
    expect(oocyteText(PUBERTY_F)).toContain('tisíc');
    expect(oocyteText(60)).toBe('skoro žádné');
  });
});

describe('approxCountText', () => {
  it('nejdřív zaokrouhlí, pak zvolí zápis', () => {
    expect(approxCountText(9900)).toBe(`10${NB}tisíc`);
    expect(approxCountText(15200)).toBe(`15${NB}tisíc`);
    expect(approxCountText(1_300_000)).toBe(`1,3${NB}milionu`);
    expect(approxCountText(996_000)).toBe(`1${NB}milion`);
    expect(approxCountText(2480)).toBe(`2${NB}500`);
    expect(approxCountText(60)).toBe('pár desítek');
  });
});

describe('ovulace a dělení zárodečné linie', () => {
  it('za život proběhne asi 400–500 ovulací', () => {
    const n = ovulationsSoFar(60);
    expect(n).toBeGreaterThanOrEqual(400);
    expect(n).toBeLessThanOrEqual(500);
    expect(ovulationsSoFar(PUBERTY_F)).toBe(0);
  });

  it('počty dělení odpovídají FACTS', () => {
    expect(divisionsAt(30).male).toBe(germlineDivisions('M', 30));
    expect(Math.round(divisionsAt(30).male / 10) * 10).toBe(FACTS.germlineDivisionsMale30.value);
    expect(divisionsAt(45).female).toBe(FACTS.germlineDivisionsFemale.value);
    expect(divisionsAt(10).maleActive).toBe(false);
    expect(divisionsAt(20).maleActive).toBe(true);
  });
});

describe('přelet kamery', () => {
  const a = { x: -64, y: 26, w: 70 };
  const b = { x: 117, y: 2, w: 6 };

  it('začíná a končí přesně v zadaných pohledech', () => {
    const f = zoomFlight(a, b);
    const p0 = f.at(0);
    const p1 = f.at(1);
    expect(p0.x).toBeCloseTo(a.x);
    expect(p0.w).toBeCloseTo(a.w);
    expect(p1.x).toBeCloseTo(b.x);
    expect(p1.y).toBeCloseTo(b.y);
    expect(p1.w).toBeCloseTo(b.w);
  });

  it('mezi vzdálenými místy se cestou oddálí, ať jsou vidět obě', () => {
    const f = zoomFlight(a, b);
    const widest = Math.max(...Array.from({ length: 21 }, (_, i) => f.at(i / 20).w));
    expect(widest).toBeGreaterThan(a.w);
  });

  it('bez posunu jen plynule mění přiblížení', () => {
    const f = zoomFlight({ x: 5, y: 5, w: 100 }, { x: 5, y: 5, w: 10 });
    expect(f.at(0.5).w).toBeCloseTo(Math.sqrt(1000));
    expect(f.at(0.5).x).toBe(5);
  });
});
