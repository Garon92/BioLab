import { describe, expect, it } from 'vitest';
import {
  CZ_GENOTYPE_SHARE,
  GEOM_NARROW,
  GEOM_WIDE,
  LCT_ADULT_U,
  LCT_GENOTYPES,
  LCT_LOW_U,
  REG_PRESETS,
  TX,
  copyActivity,
  copyState,
  digestion,
  dnaPath,
  lactaseActivity,
  levelOf,
  polPose,
  presetOf,
  reasonOf,
  sameScene,
  sceneValid,
  stepToward,
  targetScene,
  transcribedFraction,
  txSnapshot,
  txStep,
  type PolMode,
  type RegInputs,
  type RegScene,
} from './regModel';

const BOOLS = [false, true] as const;
const ALL_INPUTS: RegInputs[] = BOOLS.flatMap((open) => BOOLS.flatMap((activator) => BOOLS.map((repressor) => ({ open, activator, repressor }))));
const MODES: PolMode[] = ['none', 'occasional', 'busy'];

/** všechny fyzikálně možné scény (i rozpracované mezistavy) */
const ALL_SCENES: RegScene[] = [];
for (const closed of BOOLS)
  for (const activatorPresent of BOOLS)
    for (const activatorBound of BOOLS)
      for (const repressorPresent of BOOLS)
        for (const repressorBound of BOOLS)
          for (const looped of BOOLS)
            for (const pol of MODES) {
              const s = { closed, activatorPresent, activatorBound, repressorPresent, repressorBound, looped, pol };
              if (sceneValid(s)) ALL_SCENES.push(s);
            }

function walk(from: RegScene, to: RegScene): RegScene[] {
  const path = [from];
  let cur = from;
  for (let i = 0; i < 10 && !sameScene(cur, to); i++) {
    cur = stepToward(cur, to);
    path.push(cur);
  }
  return path;
}

describe('genový vypínač – cílový stav', () => {
  it('každé nastavení dává platnou scénu', () => {
    for (const i of ALL_INPUTS) expect(sceneValid(targetScene(i))).toBe(true);
  });

  it('zavřený chromatin gen vypne, i když je aktivátor v jádře', () => {
    const s = targetScene({ open: false, activator: true, repressor: false });
    expect(s.activatorPresent).toBe(true);
    expect(s.activatorBound).toBe(false);
    expect(s.pol).toBe('none');
  });

  it('bez aktivátoru polymeráza nasedá jen občas, s ním naplno a DNA se ohne', () => {
    expect(targetScene({ open: true, activator: false, repressor: false }).pol).toBe('occasional');
    const on = targetScene({ open: true, activator: true, repressor: false });
    expect(on.pol).toBe('busy');
    expect(on.looped).toBe(true);
  });

  it('represor vyhraje nad aktivátorem', () => {
    const s = targetScene({ open: true, activator: true, repressor: true });
    expect(s.pol).toBe('none');
    expect(levelOf(s.pol)).toBe('off');
    expect(reasonOf({ open: true, activator: true, repressor: true })).toBe('repressed');
  });

  it('důvody a úrovně', () => {
    expect(reasonOf({ open: false, activator: true, repressor: true })).toBe('closed');
    expect(reasonOf({ open: true, activator: false, repressor: false })).toBe('basal');
    expect(reasonOf({ open: true, activator: true, repressor: false })).toBe('active');
    expect(levelOf('busy')).toBe('full');
    expect(levelOf('occasional')).toBe('trickle');
  });

  it('předvolby odpovídají samy sobě a nic jiného', () => {
    for (const p of REG_PRESETS) expect(presetOf(p.inputs)).toBe(p.id);
    expect(presetOf({ open: false, activator: false, repressor: true })).toBeNull();
    expect(new Set(REG_PRESETS.map((p) => p.id)).size).toBe(REG_PRESETS.length);
  });
});

describe('genový vypínač – krokování animace', () => {
  it('z každého možného stavu dojde do každého cíle nejvýš za 5 kroků a jen přes platné stavy', () => {
    expect(ALL_SCENES.length).toBeGreaterThan(20);
    for (const from of ALL_SCENES)
      for (const i of ALL_INPUTS) {
        const to = targetScene(i);
        const path = walk(from, to);
        expect(sameScene(path[path.length - 1], to)).toBe(true);
        expect(path.length - 1).toBeLessThanOrEqual(5);
        for (const s of path.slice(1)) expect(sceneValid(s)).toBe(true);
      }
  });

  it('zapnutí ze zabaleného genu: otevřít → aktivátor sedne → smyčka → polymerázy', () => {
    const path = walk(targetScene({ open: false, activator: true, repressor: false }), targetScene({ open: true, activator: true, repressor: false }));
    expect(path.map((s) => [s.closed, s.activatorBound, s.looped, s.pol])).toEqual([
      [true, false, false, 'none'],
      [false, false, false, 'none'],
      [false, true, false, 'none'],
      [false, true, true, 'none'],
      [false, true, true, 'busy'],
    ]);
  });

  it('zabalení běžícího genu: nejdřív všechno odejde, pak nasednou nukleozomy', () => {
    const path = walk(targetScene({ open: true, activator: true, repressor: false }), targetScene({ open: false, activator: true, repressor: false }));
    expect(path).toHaveLength(3);
    expect(path[1]).toMatchObject({ closed: false, activatorBound: false, looped: false, pol: 'none' });
    expect(path[2].closed).toBe(true);
  });

  it('represor zastaví běžící gen jedním krokem a smyčka zůstane', () => {
    const path = walk(targetScene({ open: true, activator: true, repressor: false }), targetScene({ open: true, activator: true, repressor: true }));
    expect(path).toHaveLength(2);
    expect(path[1]).toMatchObject({ repressorBound: true, pol: 'none', looped: true });
  });

  it('přítomnost bílkoviny v jádře se změní hned v prvním kroku', () => {
    const from = targetScene({ open: true, activator: false, repressor: false });
    const next = stepToward(from, targetScene({ open: true, activator: true, repressor: false }));
    expect(next.activatorPresent).toBe(true);
  });
});

describe('RNA polymerázy na genu', () => {
  const run = (mode: PolMode, seconds: number) => {
    let st = txSnapshot(mode);
    const start = st.released;
    for (let t = 0; t < seconds; t += 1 / 60) st = txStep(st, mode, 1 / 60);
    return { st, made: st.released - start };
  };

  it('naplno vzniká mRNA zhruba každou sekundu, občas jen výjimečně, vypnutý gen nic', () => {
    expect(run('busy', 60).made).toBeGreaterThan(55);
    expect(run('busy', 60).made).toBeLessThan(68);
    const occ = run('occasional', 60).made;
    expect(occ).toBeGreaterThan(10);
    expect(occ).toBeLessThan(17);
    expect(run('none', 60).made).toBe(0);
  });

  it('polymerázy se na genu nepřekrývají', () => {
    let st = txSnapshot('busy');
    for (let k = 0; k < 600; k++) {
      st = txStep(st, 'busy', 1 / 60);
      // obrysy polymeráz (elipsy s poloosami 18 × 13) se nesmí překrýt
      const ps = st.pols.map((p) => polPose(GEOM_WIDE, p.s));
      for (let i = 0; i < ps.length; i++)
        for (let j = i + 1; j < ps.length; j++) {
          const dx = (ps[i].x - ps[j].x) / 36;
          const dy = (ps[i].y - ps[j].y) / 26;
          expect(dx * dx + dy * dy).toBeGreaterThanOrEqual(1);
        }
    }
  });

  it('když represor obsadí promotor, přistávající polymeráza zmizí a ty na genu dojedou', () => {
    const st = txSnapshot('busy');
    expect(st.pols.some((p) => p.s < 0)).toBe(true);
    const next = txStep(st, 'none', 0.01);
    expect(next.pols.every((p) => p.s >= 0)).toBe(true);
    expect(next.pols.length).toBe(st.pols.filter((p) => p.s >= 0).length);
  });

  it('snímky jsou hotové hned: naplno víc polymeráz než občas, vypnuto žádná', () => {
    expect(txSnapshot('busy').pols.length).toBeGreaterThanOrEqual(4);
    expect(txSnapshot('occasional').pols).toHaveLength(1);
    expect(txSnapshot('none').pols).toHaveLength(0);
  });

  it('dráha polymerázy navazuje: z čekárny na promotor a po genu až na konec', () => {
    for (const g of [GEOM_WIDE, GEOM_NARROW]) {
      expect(polPose(g, -TX.land)).toEqual(g.polHome);
      const dock = polPose(g, -0.0001);
      const start = polPose(g, 0);
      expect(Math.abs(dock.x - start.x)).toBeLessThan(0.5);
      expect(polPose(g, 1).x).toBeCloseTo(g.geneX1, 5);
      expect(transcribedFraction(g, 0)).toBe(0);
      expect(transcribedFraction(g, 1)).toBeCloseTo(1, 5);
    }
  });
});

describe('geometrie scény', () => {
  const nums = (d: string) => d.match(/-?\d+(\.\d+)?/g) ?? [];
  const cmds = (d: string) => d.replace(/[^MLC]/g, '');

  it('natažená a ohnutá DNA mají stejnou stavbu cesty (aby šla prolnout)', () => {
    for (const g of [GEOM_WIDE, GEOM_NARROW]) {
      const a = dnaPath(g, false);
      const b = dnaPath(g, true);
      expect(cmds(a)).toBe(cmds(b));
      expect(nums(a)).toHaveLength(nums(b).length);
      expect(a.startsWith(`M ${g.left} ${g.y0}`)).toBe(true);
      expect(b.endsWith(`L ${g.right} ${g.y0}`)).toBe(true);
    }
  });

  it('prvky se vejdou do scény a nepřekrývají se', () => {
    for (const g of [GEOM_WIDE, GEOM_NARROW]) {
      expect(g.enhStraight + g.enhLen).toBeLessThan(g.promX0);
      expect(g.enhLooped + g.enhLen).toBeLessThan(g.promX0);
      expect(g.promX1).toBeLessThanOrEqual(g.geneX0);
      expect(g.geneX1).toBeLessThan(g.right);
      expect(g.y0 + g.loopDepth).toBeLessThan(g.H);
      // stálé nukleozomy leží mimo pohyblivý úsek DNA (vlevo od zesilovače nebo za genem)
      for (const x of g.nucOpen) expect(x + g.nucR < g.enhStraight || x - g.nucR > g.geneX1).toBe(true);
      for (const x of [...g.nucOpen, ...g.nucClosed]) expect(x + g.nucR).toBeLessThanOrEqual(g.W);
      // zavřený chromatin zakryje zesilovač i místo, kam sedá polymeráza
      const covers = (x: number) => g.nucClosed.some((n) => Math.abs(n - x) <= g.nucR);
      expect(covers(g.enhStraight + g.enhLen / 2)).toBe(true);
      expect(covers(g.dockX)).toBe(true);
      // a nezasáhne gen, po kterém ještě dojíždějí polymerázy
      for (const x of g.nucClosed) expect(x + g.nucR).toBeLessThanOrEqual(g.geneX0);
    }
  });

  it('čekající aktivátor, represor a volná polymeráza (i s popisky) stojí každý jinde', () => {
    for (const g of [GEOM_WIDE, GEOM_NARROW]) {
      const actHover = g.enhStraight + g.enhLen / 2;
      // popisek „aktivátor“ i „represor“ je široký asi 4,5 × velikost písma
      expect(Math.abs(g.repHoverX - actHover)).toBeGreaterThan(4.5 * g.fs + 20);
      expect(Math.abs(g.repHoverX - g.polHome.x)).toBeGreaterThanOrEqual(50);
      // represor i s křížkem „nemá kam sednout“ zůstane ve scéně
      expect(g.repHoverX + 30).toBeLessThan(g.W);
    }
  });
});

describe('laktáza', () => {
  it('podíly genotypů v Česku dávají dohromady 100 % a nositelů T je asi tři čtvrtiny', () => {
    const sum = LCT_GENOTYPES.reduce((a, g) => a + CZ_GENOTYPE_SHARE[g], 0);
    expect(sum).toBeCloseTo(1, 3);
    expect(CZ_GENOTYPE_SHARE.CT + CZ_GENOTYPE_SHARE.TT).toBeCloseTo(0.764, 3);
  });

  it('kojenec má laktázu vysokou bez ohledu na genotyp', () => {
    for (const g of LCT_GENOTYPES) expect(lactaseActivity(g, 0)).toBeCloseTo(LCT_ADULT_U.TT, 5);
  });

  it('v dospělosti odpovídá průměrům z biopsií (Enattah 2007)', () => {
    for (const g of LCT_GENOTYPES) expect(lactaseActivity(g, 20)).toBeCloseTo(LCT_ADULT_U[g], 5);
  });

  it('s věkem jen klesá a heterozygot zůstává mezi homozygoty', () => {
    for (const g of LCT_GENOTYPES)
      for (let a = 0; a < 20; a += 0.5) expect(lactaseActivity(g, a + 0.5)).toBeLessThanOrEqual(lactaseActivity(g, a) + 1e-9);
    for (let a = 0; a <= 20; a++) {
      expect(lactaseActivity('CT', a)).toBeGreaterThanOrEqual(lactaseActivity('CC', a));
      expect(lactaseActivity('CT', a)).toBeLessThanOrEqual(lactaseActivity('TT', a));
    }
  });

  it('u C/C sedí na finská data: před 5. rokem ještě vysoká, kolem 8 let u hranice, ve 12 pod ní', () => {
    expect(lactaseActivity('CC', 4.9)).toBeGreaterThan(3 * LCT_LOW_U);
    expect(lactaseActivity('CC', 8)).toBeGreaterThan(LCT_LOW_U * 0.8);
    expect(lactaseActivity('CC', 8)).toBeLessThan(LCT_LOW_U * 1.5);
    expect(lactaseActivity('CC', 12)).toBeLessThan(LCT_LOW_U);
  });

  it('kopie s T zůstane zapnutá, kopie s C se po dětství utlumí', () => {
    for (let a = 0; a <= 20; a++) expect(copyState('T', a)).toBe('on');
    expect(copyState('C', 0)).toBe('on');
    expect(copyState('C', 6)).toBe('fading');
    expect(copyState('C', 20)).toBe('off');
    expect(copyActivity('C', 20)).toBeCloseTo(LCT_ADULT_U.CC / LCT_ADULT_U.TT, 5);
  });

  it('hrnek mléka: T/T i C/T bez potíží, dospělý C/C část laktózy nestráví', () => {
    for (const dose of ['cup', 'half'] as const) {
      expect(digestion('TT', 30, dose).outcome).toBe('ok');
      expect(digestion('CT', 30, dose).outcome).toBe('ok');
      expect(digestion('CC', 0, dose).outcome).toBe('ok');
    }
    const cup = digestion('CC', 30, 'cup');
    expect(cup.outcome).toBe('mild');
    expect(cup.digested).toBeLessThan(cup.total);
    expect(cup.digested).toBeGreaterThan(0);
    const half = digestion('CC', 30, 'half');
    expect(half.outcome).toBe('likely');
    expect(half.undigestedG).toBeGreaterThan(cup.undigestedG);
  });
});
