import { describe, expect, it } from 'vitest';
import { GLOSSARY } from '@/content/glossary';
import { getChapter, type ChapterId } from '@/content/chapters';
import {
  correctTypos,
  editDistance,
  findToken,
  fold,
  groupByLetter,
  groupLetter,
  highlightRanges,
  matches,
  queryTokens,
  rankByMatch,
  searchTokens,
  shownAliases,
  splitHighlights,
  stem,
} from './search';

describe('fold', () => {
  it('ignoruje diakritiku a velikost písmen', () => {
    expect(fold('Meióza')).toBe('meioza');
    expect(fold('Přenašečka ŽŮŘ')).toBe('prenasecka zur');
  });
});

describe('matches', () => {
  const meioza = GLOSSARY.find((e) => e.id === 'meioza')!;
  const prenasec = GLOSSARY.find((e) => e.id === 'prenasec')!;
  it('najde pojem bez diakritiky', () => {
    expect(matches(meioza, queryTokens('meioza'))).toBe(true);
    expect(matches(meioza, queryTokens('MEIÓZA'))).toBe(true);
  });
  it('hledá i v aliasech a definici', () => {
    expect(matches(prenasec, queryTokens('nosic'))).toBe(true);
    expect(matches(prenasec, queryTokens('zdravy'))).toBe(true);
  });
  it('všechna slova dotazu musí sedět', () => {
    expect(matches(meioza, queryTokens('meioza ribozom'))).toBe(false);
    expect(matches(meioza, queryTokens('meioza 23'))).toBe(true);
  });
});

describe('highlightRanges', () => {
  it('mapuje nalezený text zpět na znaky s diakritikou', () => {
    const text = 'Meióza (redukční dělení)';
    const [r] = highlightRanges(text, queryTokens('meioza'));
    expect(text.slice(r[0], r[1])).toBe('Meióza');
  });
  it('slučuje překryvy a vrací kousky v pořadí', () => {
    const parts = splitHighlights('Alela alela', queryTokens('alel lela'));
    expect(parts.map((p) => p.hit)).toEqual([true, false, true]);
    expect(parts.map((p) => p.text).join('')).toBe('Alela alela');
  });
});

describe('české řazení', () => {
  it('ch je samostatné písmeno za h', () => {
    expect(groupLetter('Chromatin')).toBe('Ch');
    expect(groupLetter('Crossing-over')).toBe('C');
    expect(groupLetter('Čtecí rámec')).toBe('Č');
    expect(groupLetter('Ústí')).toBe('U');
    expect(groupLetter('mRNA (mediátorová RNA)')).toBe('M');
  });
  it('skupiny jdou podle české abecedy', () => {
    const letters = groupByLetter(GLOSSARY).map((g) => g.letter);
    expect(letters.indexOf('Ch')).toBe(letters.indexOf('H') + 1);
    const demo = groupByLetter(['Ž', 'Zygota', 'Chiasma', 'Čas', 'Cesta', 'Hmota', 'Iris', 'Řeka', 'Rodokmen'].map((term) => ({ term })));
    expect(demo.map((g) => g.letter)).toEqual(['C', 'Č', 'H', 'Ch', 'I', 'R', 'Ř', 'Z', 'Ž']);
    const all = groupByLetter(GLOSSARY).flatMap((g) => g.items);
    expect(all).toHaveLength(GLOSSARY.length);
  });
});

describe('české tvary slov', () => {
  it('kmen utne koncovou samohlásku jen delším slovům', () => {
    expect(stem('meioza')).toBe('meioz');
    expect(stem('alela')).toBe('alel');
    expect(stem('dna')).toBe('dna');
    expect(stem('chromozom')).toBe('chromozom');
  });
  it('najde jiný pád, ale kmen jen na začátku slova', () => {
    expect(findToken(fold('v meióze'), 'meioza')).toHaveLength(1);
    expect(findToken(fold('antiparalelní'), 'alela')).toHaveLength(0);
    const [r] = highlightRanges('Probíhá v meióze.', queryTokens('meioza'));
    expect('Probíhá v meióze.'.slice(r[0], r[1])).toBe('meióze');
  });
  it('zvládne vložné a pohyblivé e i k → c', () => {
    const hit = (text: string, q: string) => findToken(fold(text), queryTokens(q)[0]).length > 0;
    expect(hit('pět vajíček', 'vajíčko')).toBe(true);
    expect(hit('miliony buněk', 'buňka')).toBe(true);
    expect(hit('v každé buňce', 'buňka')).toBe(true);
    expect(hit('tři vlákna a dvě stě vláken', 'vlákno')).toBe(true);
    expect(hit('jaderný obal', 'jádro')).toBe(true);
    expect(hit('vajíčko', 'vajíček')).toBe(true);
    expect(hit('ve zárodku', 'zárodek')).toBe(true);
    expect(hit('od otce', 'otec')).toBe(true);
    expect(hit('bratranci', 'bratranec')).toBe(true);
    // kmen se dál hledá jen na začátku slova
    expect(hit('antiparalelní', 'alela')).toBe(false);
    const text = 'Pět vajíček.';
    const [r] = highlightRanges(text, queryTokens('vajicko'));
    expect(text.slice(r[0], r[1])).toBe('vajíček');
  });
});

describe('související slova pod pojmem', () => {
  const byId = (id: string) => GLOSSARY.find((e) => e.id === id)!;
  it('vynechá jiné tvary názvu a zkratky, které už v názvu jsou', () => {
    expect(shownAliases(byId('alela'))).toEqual([]);
    expect(shownAliases(byId('homozygot'))).toEqual([]);
    expect(shownAliases(byId('par-bazi'))).toEqual(['Mb', 'kb']);
    expect(shownAliases(byId('chromatida'))).toEqual(['sesterské chromatidy']);
    // tvary krátkého slova (gen → geny, genů) nejsou „související“ pojmy
    expect(shownAliases(byId('gen'))).toEqual([]);
    expect(shownAliases(byId('downuv-syndrom'))).toEqual([]);
    expect(shownAliases(byId('spojovaci-dna'))).toEqual(['linker DNA', 'spojovací úsek']);
  });
  it('při hledání ukáže alias, ve kterém je jediná shoda', () => {
    expect(shownAliases(byId('homozygot'), queryTokens('homozygotni'))).toEqual(['homozygotní']);
  });
  it('každý pojem s aliasy dál jde najít podle každého z nich', () => {
    for (const e of GLOSSARY) for (const a of e.aliases ?? []) expect(matches(e, queryTokens(a)), `${e.id}: ${a}`).toBe(true);
  });
});

describe('pořadí výsledků hledání', () => {
  it('pojem s dotazem v názvu jde před zmínky v popisu', () => {
    const r = rankByMatch(GLOSSARY, queryTokens('chromozom'));
    expect(r[0].entry.id).toBe('chromozom');
    const firstText = r.findIndex((x) => x.tier === 3);
    expect(r.slice(0, firstText).every((x) => fold(x.entry.term + (x.entry.aliases ?? []).join(' ')).includes('chromozom'))).toBe(true);
    expect(r.map((x) => x.tier)).toEqual([...r.map((x) => x.tier)].sort((a, b) => a - b));
  });
  it('„gen“ dá nahoru pojmy, které genem začínají', () => {
    const top = rankByMatch(GLOSSARY, queryTokens('gen'))
      .filter((x) => x.tier === 0)
      .map((x) => x.entry.id);
    expect(top).toEqual(expect.arrayContaining(['gen', 'genom', 'genotyp', 'geneticky-kod']));
    expect(top).not.toContain('alela');
  });
  it('přesná shoda se souvisejícím slovem jde nahoru („anti-D“, „transfuze“)', () => {
    expect(rankByMatch(GLOSSARY, queryTokens('anti-D'))[0].entry.id).toBe('rh-faktor');
    expect(rankByMatch(GLOSSARY, queryTokens('transfuze'))[0].entry.id).toBe('krevni-skupina');
    expect(rankByMatch(GLOSSARY, queryTokens('Casgevy'))[0].entry.id).toBe('crispr');
  });
  it('najde i běžná slova, kterými lidé hledají (barvoslepost, rakovina)', () => {
    expect(rankByMatch(GLOSSARY, queryTokens('barvoslepost'))[0].entry.id).toBe('x-vazana');
    expect(rankByMatch(GLOSSARY, queryTokens('hemofilie'))[0].entry.id).toBe('x-vazana');
    expect(rankByMatch(GLOSSARY, queryTokens('rakovina'))[0].entry.id).toBe('rakovina');
    expect(rankByMatch(GLOSSARY, queryTokens('rakoviny'))[0].entry.id).toBe('rakovina');
    expect(rankByMatch(GLOSSARY, queryTokens('kouření'))[0].entry.id).toBe('mutagen');
    expect(rankByMatch(GLOSSARY, queryTokens('věk otce'))[0].entry.id).toBe('de-novo');
    expect(rankByMatch(GLOSSARY, queryTokens('želvovinová kočka'))[0].entry.id).toBe('x-inaktivace');
    expect(rankByMatch(GLOSSARY, queryTokens('předci'))[0].entry.id).toBe('haploskupina');
  });
  it('krátké slovo hledá jen na začátku slov („UV“ ≠ „Downův“, „lék“ ≠ „mléko“)', () => {
    const ids = (q: string) => rankByMatch(GLOSSARY, queryTokens(q)).map((x) => x.entry.id);
    expect(ids('UV')).toContain('thyminovy-dimer');
    expect(ids('UV')).not.toContain('downuv-syndrom');
    expect(ids('lék')).not.toContain('laktaza');
    expect(ids('Rh')[0]).toBe('rh-faktor');
  });
  it('vrátí stejné pojmy jako filtr', () => {
    const t = queryTokens('x');
    expect(rankByMatch(GLOSSARY, t)).toHaveLength(GLOSSARY.filter((e) => matches(e, t)).length);
  });
});

describe('překlepy a slova se stejným významem', () => {
  const ids = (tokens: readonly string[]) => rankByMatch(GLOSSARY, tokens).map((r) => r.entry.id);

  it('vzdálenost slov počítá výměnu, přidání i prohození sousedních písmen', () => {
    expect(editDistance('chromozon', 'chromozom', 2)).toBe(1);
    expect(editDistance('mitzoa', 'mitoza', 2)).toBe(1);
    expect(editDistance('punet', 'punnet', 2)).toBe(1);
    expect(editDistance('alela', 'alela', 1)).toBe(0);
    expect(editDistance('gen', 'genotyp', 1)).toBe(2);
  });

  it('opraví překlep, když dotaz nic nenajde', () => {
    const fix = correctTypos(GLOSSARY, 'chromozon');
    expect(fix?.tokens).toEqual(['chromozom']);
    expect(fix?.shown.toLowerCase()).toBe('chromozom');
    expect(ids(fix!.tokens).length).toBeGreaterThan(0);
    const punnett = correctTypos(GLOSSARY, 'punet');
    expect(punnett?.shown).toMatch(/^Punnett/);
    // druhé slovo bez překlepu zůstane, jak ho čtenář napsal
    expect(correctTypos(GLOSSARY, 'srpkovita anemye')?.shown).toBe('srpkovita anémie');
  });

  it('dotaz, který něco najde, ani nesmysl neopravuje', () => {
    expect(correctTypos(GLOSSARY, 'chromozom')).toBeNull();
    expect(correctTypos(GLOSSARY, 'dna')).toBeNull();
    expect(correctTypos(GLOSSARY, 'xyzxyzxyz')).toBeNull();
    expect(correctTypos(GLOSSARY, '')).toBeNull();
  });

  it('„choroby“ najde pojmy, které píšou „nemoc“', () => {
    expect(matches(GLOSSARY.find((e) => e.id === 'hemolyticka-nemoc')!, queryTokens('choroba'))).toBe(true);
    expect(ids(queryTokens('dedicne choroby')).length).toBeGreaterThan(0);
    expect(findToken(fold('Vážné onemocnění'), 'choroby')).toEqual([[6, 16]]);
  });

  it('základní slova najdou obecné heslo („dědičnost“, „znak“, „léčba“)', () => {
    expect(ids(queryTokens('dedicnost'))[0]).toBe('dedicnost');
    expect(ids(queryTokens('znak')).length).toBeGreaterThan(0);
    expect(ids(queryTokens('lecba'))).toContain('crispr');
  });

  it('otázka celou větou hledá podle slov, na kterých záleží („proč mám modré oči“)', () => {
    expect(ids(searchTokens('proč mám modré oči'))[0]).toBe('barva-oci');
    expect(ids(searchTokens('jak se dědí barva očí'))).toContain('barva-oci');
    expect(ids(searchTokens('po kom mám krevní skupinu'))[0]).toBe('krevni-skupina');
    expect(ids(searchTokens('kolik máme chromozomů')).length).toBeGreaterThan(0);
    // dotaz, který celý něco najde, zůstane celý; dotaz jen ze slov otázky se nezahodí
    expect(searchTokens('meioza 23')).toEqual(['meioza', '23']);
    expect(searchTokens('co je')).toEqual(['co', 'je']);
    // překlep se opravuje jen ve slovech, na kterých záleží
    expect(correctTypos(GLOSSARY, 'proč mám chromozon')?.shown.toLowerCase()).toBe('chromozom');
    // „jsou“ v popisu jiného pojmu nesmí zúžit výsledky
    expect(ids(searchTokens('jsou dvojčata stejná'))).toContain('dvojcata');
  });

  it('dlouhá otázka, která celá nic nenajde, ukáže nejbližší pojmy bez obecných slov', () => {
    const fix = correctTypos(GLOSSARY, 'může mít dítě jinou krevní skupinu než rodiče');
    expect(fix).not.toBeNull();
    expect(fix!.tokens).toEqual(expect.arrayContaining(['dite', 'krevni', 'skupinu']));
    expect(ids(fix!.tokens).length).toBeGreaterThan(0);
    expect(correctTypos(GLOSSARY, 'kdo určuje pohlaví dítěte')?.tokens).toEqual(['pohlavi', 'ditete']);
  });

  it('krevní skupina podle toho, jak se jí říká („0 negativní“, „Rh pozitivní“)', () => {
    expect(ids(queryTokens('0 negativni'))[0]).toBe('krevni-skupina');
    expect(ids(queryTokens('rh pozitivni'))[0]).toBe('rh-faktor');
  });
});

describe('celý slovníček', () => {
  it('každý pojem má platnou kapitolu a skončí pod písmenem české abecedy', () => {
    for (const e of GLOSSARY) {
      if (e.chapter) expect(() => getChapter(e.chapter as ChapterId), e.id).not.toThrow();
      expect(groupLetter(e.term), e.term).toMatch(/^(Ch|[A-ZČŘŠŽ])$/);
    }
    expect(new Set(GLOSSARY.map((e) => e.id)).size).toBe(GLOSSARY.length);
  });
});
