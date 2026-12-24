import { film } from '../film.js';
import { machine } from '../kit/bio.js';
import { motes, pop, stream } from '../kit/fx.js';
import { FAMILY, person } from '../kit/person.js';
import { V, clamp, mix, smooth } from '../kit/shapes.js';
import { alive, bell, stage } from '../kit/stage.js';
import { RISE, dna } from '../kit/strand.js';
import { car, plug, tile } from '../kit/things.js';
import text from './dvousroubovice.text.json';

const PURPLE = ['#8b3df0', '#4f6df6'];

export default film(text, {
  /** Žebřík, který někdo zatočil */
  zebrik(cue, len) {
    const s = stage('lilac', { fov: 26, blur: 0.12, reach: 8 }), d = dna({ n: 22, colors: PURPLE }), k = person(FAMILY.dite);
    d.rotation.z = Math.PI / 2 - 0.1; d.position.set(1.7, 0.2, -0.4); d.scale.setScalar(0.92);
    k.position.set(-2.55, -1.1, 1.2); k.rotation.y = 0.35; s.add(d, k);
    const turn = cue('zatocil');
    s.hear(cue('zebrik'), 'cink', 0.3).hear(turn - 0.1, 'svist');
    return s.shot((t) => {
      const w = smooth(turn - 0.35, turn + 1.5, t);
      d.userData.pose({ twist: w, phase: 0.45 * Math.sin(t * 0.5) * (1 - w) + w * (0.5 + (t - turn) * 0.45) });
      alive(k, t, 0, { x: 0.75, y: mix(0.55, 0.15, w), lift: smooth(turn, turn + 0.4, t), tilt: 0.05 });
      return [mix(13.4, 12.2, t / len), mix(-7, 5, t / len), 2, [0.1, 0, 0]];
    });
  },

  /** Čtyři druhy dílků */
  pismena(cue, len) {
    const s = stage('lilac', { fov: 26, blur: 0.14, seed: 2 }), d = dna({ n: 20, colors: PURPLE, seq: 'GATCAGTCCATGACTGTACG' }), four = ['A', 'T', 'G', 'C'].map((c) => tile(c, { size: 1.18 }));
    d.scale.setScalar(1.05); d.position.set(0, 1.15, -1.2); four.forEach((x, i) => { x.position.set((i - 1.5) * 1.62, -1.35, 1.1); s.add(x); }); s.add(d);
    const at = ['a', 'te', 'ge', 'ce'].map((w) => cue(w));
    at.forEach((x, i) => s.hear(x, 'lup', (i - 1.5) / 2));
    return s.shot((t) => {
      d.userData.pose({ twist: 0.12, phase: 0.22 * Math.sin(t * 0.7), pivot: 9.5 });
      [d.userData.A, d.userData.B].forEach((v, j) => v.userData.seq.forEach((c, i) => { const n = 'ATGC'.indexOf(c), all = smooth(0.3 + i * 0.05, 0.6 + i * 0.05, t) * (1 - smooth(1.6, 2.2, t)); v.userData.paint(i, c, 0.9 * bell(t, at[n] + 0.25, 0.4) + 0.35 * all * (j ? 0.5 : 1)); }));
      four.forEach((x, i) => { x.scale.setScalar(1.18 * pop(t, at[i] - 0.08)); x.position.y = -1.35 + 0.06 * Math.sin(t * 2 + i); x.rotation.set(0.05 * Math.sin(t + i), 0.22 * Math.sin(t * 1.1 + i), 0.04 * Math.sin(t * 0.9 + i)); x.userData.shine(0.5 * bell(t, at[i] + 0.2, 0.35)); });
      return [mix(12.2, 11.2, t / len), mix(5, -5, t / len), 4, [0, 0, 0]];
    });
  },

  /** A jen k T, G jen k C */
  pary(cue, len) {
    const s = stage('lilac', { fov: 26, seed: 3 }), P = ['A', 'T', 'G', 'C'].map(plug), d = dna({ n: 24, colors: PURPLE });
    const te = cue('te'), ce = cue('ce'), proto = cue('proto'), k1 = cue('a'), k2 = cue('ge');
    d.position.z = -1; s.add(d, ...P);
    s.hear(te + 0.12, 'cvak').hear(ce + 0.12, 'cvak').hear(proto, 'svist', 0, 0.6);
    return s.shot((t) => {
      const go = smooth(proto - 0.25, proto + 0.55, t);
      [[0, 1, k1, te, 0.85], [2, 3, k2, ce, -0.85]].forEach(([a, b, from, click, y]) => {
        const join = smooth(click - 0.28, click + 0.14, t), wa = P[a].userData.w, wb = P[b].userData.w, gap = mix(1.35, 0, join), kick = 0.05 * bell(t, click + 0.2, 0.09), all = (wa - wb) / 2;
        P[a].position.set(-wb / 2 - gap - kick, y, 1.2); P[b].position.set(wa / 2 + gap + kick, y, 1.2);
        [P[a], P[b]].forEach((p, i) => { p.position.x -= all * 0; p.scale.setScalar(Math.max(0.0001, pop(t, (i ? click - 0.55 : from - 0.25), 0.6) * (1 - go))); p.rotation.y = (i ? -1 : 1) * 0.25 * (1 - join); p.children[0].material.userData.u.uPulse.value = 0.5 * bell(t, click + 0.2, 0.25); });
      });
      d.visible = go > 0.01; d.scale.setScalar(mix(0.2, 0.86, go));
      if (d.visible) { d.userData.pose({ twist: 0, phase: 0.25 * Math.sin(t * 0.8) }); const run = (t - proto - 0.5) * 16; [d.userData.A, d.userData.B].forEach((v) => v.userData.seq.forEach((c, i) => v.userData.paint(i, c, 1.1 * bell(i, run, 2.2)))); }
      return [mix(11.4, 12.4, go), mix(-6, 6, t / len), 4, [0, 0, 0]];
    });
  },

  /** Dva jízdní pruhy proti sobě */
  smer(cue, len) {
    const s = stage('lilac', { fov: 28, blur: 0.12, seed: 4, reach: 9 }), d = dna({ n: 40, colors: PURPLE, thick: 0.24 }), road = d, a = car('#ffb21f'), b = car('#f0468f');
    const flat = s.add(new road.constructor()); flat.add(d, a, b); flat.rotation.x = -1.12; flat.position.y = -0.2;
    a.scale.setScalar(0.72); b.scale.setScalar(0.72); a.rotation.x = b.rotation.x = Math.PI / 2; b.rotation.y = Math.PI; b.rotation.order = a.rotation.order = 'XYZ';
    const pruhy = cue('jako');
    s.hear(pruhy - 0.3, 'auto', -0.4).hear(pruhy + 0.2, 'auto', 0.4);
    return s.shot((t) => {
      d.userData.pose({ twist: 0 });
      const go = Math.max(0, t - pruhy + 0.75), hop = 0.03 * Math.abs(Math.sin(t * 9));
      a.position.set(-7.4 + go * 4.4, 1, 0.23 + hop); b.position.set(7.4 - go * 4.4, -1, 0.23 + hop);
      [a, b].forEach((c) => c.userData.wheels.forEach((w) => { w.rotation.y = go * 14; }));
      const run = (t - 0.3) * 20; d.userData.A.userData.seq.forEach((c, i) => { d.userData.A.userData.paint(i, c, 1.2 * bell(i, run, 2.5)); d.userData.B.userData.paint(39 - i, d.userData.other[39 - i], 1.2 * bell(i, run, 2.5)); });
      return [mix(12.2, 10.8, t / len), mix(-16, 14, t / len), 10, [0, 0, 0]];
    });
  },

  /** Z jedné půlky dopočítáš druhou */
  druhe(cue, len) {
    const s = stage('lilac', { seed: 5 }), d = dna({ n: 16, colors: PURPLE });
    d.scale.setScalar(1.02); s.add(d);
    const fill = cue('dopocitas') - 0.1, twice = cue('dvakrat');
    for (let i = 0; i < 16; i++) s.hear(fill + i * 0.085, 'tik', (i - 8) / 10, 0.7);
    s.hear(twice, 'cink');
    return s.shot((t) => {
      const n = clamp((t - fill) / 0.085, 0, 15), two = smooth(twice - 0.45, twice + 0.1, t);
      d.userData.pose({ twist: 0, phase: 0.18 * Math.sin(t * 0.8), toB: n, showB: (i) => pop(t, fill + i * 0.085 - 0.05, 0.4), gap: () => 0.5 * two });
      [d.userData.A, d.userData.B].forEach((v, j) => v.userData.seq.forEach((c, i) => v.userData.paint(i, c, 0.9 * bell(t, twice + 0.15 + j * 0.25, 0.25) + (j ? 1 : 0.6) * bell(t, fill + i * 0.085, 0.16))));
      return [mix(11.8, 10.9, t / len), mix(7, -6, t / len), 5, [0, 0, 0]];
    });
  },

  /** Oprava podle druhé strany */
  oprava(cue, len) {
    const s = stage('lilac', { seed: 6, blur: 0.13 }), d = dna({ n: 22, colors: PURPLE, seed: 8 }), m = machine('#f3b41f', { size: 0.95 }), hit = 11;
    const spark = stream(V(0.2, 1.4, 1.2), V(0.4, -1.4, 1.4), '#ffd23f', { lift: 0.2, seed: 4 });
    s.add(d, m, spark);
    const bad = cue('poskodi') - 0.1, fix = cue('opravi'), letter = d.userData.other[hit];
    s.hear(bad, 'chyba').hear(fix - 0.7, 'svist', 0.4, 0.6).hear(fix + 0.35, 'cink');
    return s.shot((t) => {
      const broken = smooth(bad - 0.05, bad + 0.1, t) * (1 - smooth(fix + 0.2, fix + 0.35, t)), come = smooth(fix - 0.9, fix, t), go = smooth(fix + 0.55, len + 0.2, t);
      d.userData.pose({ phase: 1.35 + 0.1 * Math.sin(t * 0.8), show: undefined, showB: (i) => (i === hit ? 1 - 0.45 * broken : 1) });
      d.userData.B.userData.paint(hit, broken > 0.5 ? '#2c2c38' : letter, broken > 0.5 ? 0 : 1.2 * bell(t, fix + 0.5, 0.35));
      const p = d.userData.at(hit); m.position.set(mix(6.5, p.x, come) - 7.5 * go, mix(2.4, -0.45, come) + 1.6 * go, 0.55 + 1.1 * Math.sin(Math.PI * come) * 0.4); m.rotation.set(t * 0.6, t * 0.9, 0); m.scale.setScalar(1 + 0.07 * Math.sin(t * 16) * bell(t, fix + 0.15, 0.3));
      spark.userData.run(clamp((t - fix - 0.3) / 1.2));
      return [mix(10.6, 8.6, smooth(0, fix, t)) + 1.6 * go, mix(-8, 6, t / len), 5, [mix(0, p.x, 0.7), 0, 0]];
    });
  },

  /** Návod na tebe */
  navod(cue, len) {
    const s = stage('lilac', { seed: 7, blur: 0.12, reach: 8 }), d = dna({ n: 40, colors: PURPLE, seed: 9 }), k = person(FAMILY.dite), row = [...'GATTACAGTCATCG'].map((c) => tile(c, { size: 0.86 }));
    d.scale.setScalar(0.8); d.position.set(0, 2.05, -2.4); d.rotation.z = 0.05; k.position.set(0, -0.1, -0.4); s.add(d, k, ...row);
    const poradi = cue('poradi'), tebe = cue('tebe'), navod = cue('navod');
    s.hear(poradi - 0.3, 'svist', -0.4, 0.6).hear(navod, 'rozkvet');
    row.forEach((_, i) => s.hear(poradi + i * 0.07, 'tik', (i - 7) / 8, 0.5));
    return s.shot((t) => {
      d.userData.pose({ phase: t * 0.6 }); const run = (t - poradi) * 26; d.userData.A.userData.seq.forEach((c, i) => d.userData.A.userData.paint(i, c, 1.2 * bell(i, run, 3)));
      row.forEach((x, i) => { x.scale.setScalar(0.86 * pop(t, poradi - 0.1 + i * 0.07, 0.6)); x.position.set((i - 6.5) * 0.92 - (t - poradi) * 0.22, -1.62 + 0.05 * Math.sin(t * 2 + i), 1.9); x.rotation.y = 0.12 * Math.sin(t + i); x.userData.shine(0.7 * bell(t, navod + i * 0.03, 0.2)); });
      k.scale.setScalar(1.02 * pop(t, navod - 0.1, 0.9)); alive(k, t, 0, { y: -0.35 * (1 - smooth(tebe - 0.1, tebe + 0.2, t)), lift: smooth(tebe, tebe + 0.3, t) });
      return [mix(13.4, 11.6, smooth(0, len, t)), mix(4, -3, t / len), 3, [0, -0.15, 0]];
    });
  },
});
