import * as THREE from 'three';
import { film } from '../film.js';
import { egg, sperm } from '../kit/cell.js';
import { chromosome } from '../kit/chromosome.js';
import { SET, duo, traveller } from '../kit/division.js';
import { pop, stream } from '../kit/fx.js';
import { glow } from '../kit/materials.js';
import { rng } from '../kit/random.js';
import { V, clamp, mix, smooth } from '../kit/shapes.js';
import { bell, stage } from '../kit/stage.js';
import { Hose } from '../kit/strand.js';
import { clay, rod } from '../kit/things.js';
import { bubble } from '../kit/toys.js';
import text from './meioza.text.json';

const CELL = { color: '#c9b4ff', edge: '#f7f2ff' };
const whole = (k) => [{ to: 0.62, kin: k }, { to: 1, kin: k }], part = (a, b) => [{ to: 0.62, kin: a }, { to: 1, kin: b }];
/** Po výměně: vnitřní poloviny mají spodní kousek od druhého */
const SWAPPED = [
  { ...SET[0], pieces: [whole('mamaBabicka'), part('mamaBabicka', 'tataDeda')] }, { ...SET[1], pieces: [part('tataDeda', 'mamaBabicka'), whole('tataDeda')] },
  { ...SET[2], pieces: [whole('mamaDeda'), part('mamaDeda', 'tataBabicka')] }, { ...SET[3], pieces: [part('tataBabicka', 'mamaDeda'), whole('tataBabicka')] },
];
/** Vlákna, která táhnou chromozomy k pólům */
const threads = (s, n) => { const list = Array.from({ length: n }, () => { const h = new Hose(clay('#fff3ff', { rim: 0.8 }), { max: 14, sides: 6 }); s.add(h.mesh); return h; }); return (i, a, b, k) => { list[i].mesh.visible = k > 0.02; if (k <= 0.02) return; const m = a.clone().lerp(b, 0.5).add(V(0, (b.y - a.y) * 0.18, 0.15)); list[i].set(Array.from({ length: 12 }, (_, j) => { const u = (j / 11) * k; return a.clone().multiplyScalar((1 - u) ** 2).addScaledVector(m, 2 * u * (1 - u)).addScaledVector(b, u * u); }), 0.028); }; };

export default film(text, {
  /** Od každého dvojice: jeden od mámy, druhý od táty */
  zacatek(cue, len) {
    const s = stage('lilac', { reach: 9, blur: 0.11 }), sp = sperm({ size: 1.5 }), e = egg({ radius: 1.35 }), c = duo({ radius: 2.35, ...CELL }), set = SET.map((o) => traveller({ ...o, length: o.length * 1.25 }, { radius: 0.19, detail: 0.6 })), begin = cue('zacatku'), m = cue('jeden'), d = cue('druhy'); s.add(sp, e, c, ...set);
    const at = [[-0.95, 0.55, 0.25], [-0.35, 0.6, 0.05], [0.45, -0.62, -0.1], [0.95, -0.55, -0.3]]; s.hear(cue('spermie'), 'svist', -0.4, 0.7).hear(cue('vajicko'), 'zblunk', 0.4).hear(begin - 0.3, 'lup').hear(m, 'cink', -0.3).hear(d, 'cink', 0.3);
    return s.shot((t) => {
      const out = smooth(begin - 0.75, begin - 0.1, t); sp.userData.swim(t); sp.position.set(mix(-8, -1.7, smooth(0, cue('spermie') + 0.4, t)) - 7 * out, 0.1 * Math.sin(t * 2), 0); e.position.set(2.1 + 6 * out, 0.05 * Math.sin(t), 0); e.scale.setScalar(pop(t, cue('vajicko') - 0.3, 0.8)); e.rotation.y = t * 0.3;
      c.scale.setScalar(pop(t, begin - 0.35, 0.9)); c.visible = out > 0.01; set.forEach((x, i) => { const w = pop(t, begin - 0.1 + i * 0.09, 0.8); x.visible = out > 0.01; x.userData.pose({ x: at[i][0], y: at[i][1] + 0.05 * Math.sin(t * 1.5 + i), z: 0.15 * (i % 2), turn: at[i][2] + 0.05 * Math.sin(t + i), open: 0, size: w }); x.userData.pulse(0.8 * bell(t, (x.userData.mum ? m : d) + 0.3, 0.4)); });
      return [mix(11.6, 9.8, t / len), mix(-6, 6, t / len), 3, [0, 0, 0]];
    });
  },

  /** Kopie: z tyčky je X */
  kopie(cue, len) {
    const s = stage('lilac', { reach: 8, blur: 0.12, seed: 2 }), set = SET.map((o) => traveller({ ...o, length: o.length * 1.55 }, { radius: 0.26, detail: 0.9 })), c = duo({ radius: 3.1, ...CELL }), copy = cue('zkopiruje'), at = [[-1.45, 0.75, 0.2], [0.75, 0.85, -0.15], [-0.75, -1.15, 0.3], [1.35, -1.05, -0.35]]; s.add(c, ...set); set.forEach((_, i) => s.hear(copy - 0.15 + i * 0.13, 'lup', (i - 1.5) / 3));
    return s.shot((t) => { set.forEach((x, i) => { const k = smooth(copy - 0.3 + i * 0.13, copy + 0.45 + i * 0.13, t); x.userData.pose({ x: at[i][0], y: at[i][1] + 0.05 * Math.sin(t * 1.5 + i), z: 0.1 * i, turn: at[i][2], open: k, size: 1 + 0.07 * bell(t, copy + 0.2 + i * 0.13, 0.15) }); x.userData.pulse(0.6 * bell(t, copy + 0.15 + i * 0.13, 0.25)); }); return [mix(11.2, 10.2, t / len), mix(-7, 6, t / len), 3, [0, -0.05, 0]]; });
  },

  /** Prohodí si kousky */
  vymena(cue, len) {
    const s = stage('lilac', { reach: 8, blur: 0.1, seed: 3 }), two = [0, 1].map((i) => traveller({ kin: '', length: 3.1, waist: 0.42, seed: 2, pieces: [whole(i ? 'tataDeda' : 'mamaBabicka'), whole(i ? 'tataDeda' : 'mamaBabicka')] }, { radius: 0.42, detail: 1 })), press = cue('pritiskne'), swap = cue('prohodi') + 0.25, flash = glow('#fff6d8', 1.2); s.add(...two, flash);
    const sparks = [stream(V(-0.6, -1, 0.6), V(0.7, -0.9, 0.7), '#ff9cc8', { lift: 0.35, n: 22 }), stream(V(0.6, -1, 0.6), V(-0.7, -0.9, 0.7), '#b9adff', { lift: -0.35, n: 22, seed: 5 })]; s.add(...sparks); let done = false; s.hear(press, 'zblunk').hear(swap - 0.1, 'jiskry').hear(swap + 0.35, 'cink');
    return s.shot((t) => {
      const k = smooth(press - 0.7, press + 0.1, t), away = smooth(swap + 0.35, swap + 1.2, t), x = mix(2.1, 0.98, k) + 0.75 * away, twist = 0.13 * bell(t, swap, 0.35);
      two.forEach((c, i) => c.userData.pose({ x: (i ? 1 : -1) * x, y: 0.04 * Math.sin(t * 2 + i), turn: (i ? 1 : -1) * (0.02 + twist), open: 1, tilt: 0 })); const now = t > swap; if (now !== done) { two[0].userData.paint(1, 1, now ? 'tataDeda' : 'mamaBabicka'); two[1].userData.paint(0, 1, now ? 'mamaBabicka' : 'tataDeda'); done = now; }
      const b = bell(t, swap, 0.2); two.forEach((c, i) => { const u = c.userData.halves[i ? 0 : 1].userData.pieces[1].material.userData.u; u.uPulse.value = 2.4 * b + 0.5 * bell(t, swap + 0.7, 0.5); }); flash.position.set(0, -0.95, 0.9); flash.scale.setScalar(Math.max(0.001, 3.4 * b)); flash.visible = b > 0.02; sparks.forEach((q) => q.userData.run(clamp((t - swap + 0.35) / 1.1)));
      return [mix(10.6, 9.1, k), mix(-7, 7, t / len), 2, [0, -0.1, 0]];
    });
  },

  /** Na čáru; strany rozhodne náhoda */
  cara(cue, len) {
    const s = stage('lilac', { reach: 9, blur: 0.1, seed: 4 }), rows = [1.5, 0.45, -0.52, -1.42], lens = [1.2, 1.05, 0.85, 0.72], pairs = rows.map((y, i) => { const g = new THREE.Group(), two = [0, 1].map((j) => { const c = traveller({ kin: j ? ['tataDeda', 'tataBabicka'][i % 2] : ['mamaBabicka', 'mamaDeda'][i % 2], length: lens[i], seed: i + 1 }, { radius: 0.165, detail: 0.55 }); g.add(c); return c; }); g.position.y = y; s.add(g); return { g, two }; }), line = cue('caru'), luck = cue('nahoda'), turns = [3, 2, 5, 4], bar = rod([0, -2.7, -0.55], [0, 2.7, -0.55], 0.035, '#ffffff'); s.add(bar);
    s.hear(line - 0.2, 'svist', 0, 0.7).hear(cue('vlevo') - 0.1, 'kostka', -0.3).hear(luck - 0.5, 'kostka', 0.3).hear(luck + 0.25, 'cink');
    return s.shot((t) => {
      const k = smooth(line - 0.9, line + 0.15, t), r = smooth(cue('vlevo') - 0.4, luck + 0.25, t); bar.scale.y = Math.max(0.001, k); bar.material.opacity = 1;
      pairs.forEach(({ g, two }, i) => { g.position.set(mix([-1.6, 1.8, -1.9, 1.3][i], 0, k), mix([0.9, 1.1, -0.9, -1.0][i], rows[i], k), 0); g.rotation.y = r * Math.PI * turns[i] + 0.1 * Math.sin(t + i) * (1 - k); g.rotation.z = (1 - k) * [0.4, -0.3, 0.5, -0.6][i]; two.forEach((c, j) => { c.userData.pose({ x: (j ? 1 : -1) * 0.62, turn: 0.05 * Math.sin(t * 1.6 + i + j), open: 1 }); c.userData.pulse(0.45 * bell(t, luck + 0.3, 0.4)); }); });
      return [mix(11.6, 11, t / len), mix(-5, 5, t / len), 3, [0, 0, 0]];
    });
  },

  /** První dělení: rozejdou se páry */
  prvni(cue, len) {
    const s = stage('lilac', { reach: 9, blur: 0.1, seed: 5 }), R = 2.2, c = duo({ radius: R, ...CELL }), set = SWAPPED.map((o) => traveller({ ...o, length: o.length * 1.15 }, { radius: 0.18, detail: 0.65 })), go = cue('oddeli'), pull = threads(s, 4); s.add(c, ...set); s.hear(go - 0.2, 'svist', 0, 0.8).hear(go + 0.6, 'zblunk');
    return s.shot((t) => {
      const k = smooth(go - 0.45, go + 0.85, t), sp = smooth(go - 0.55, go + 0.85, t); c.userData.split(sp);
      set.forEach((x, i) => { const left = x.userData.mum === (x.userData.pair === 0) ? -1 : 1, y = x.userData.pair ? -0.72 : 0.52, px = left * mix(0.44, R * 1.12 - 0.25, k); x.userData.pose({ x: px, y: y * mix(1, 0.8, k), z: 0.1 * (i % 2), turn: 0.05 * Math.sin(t * 1.6 + i), open: 1 }); pull(i, V(left * mix(R * 0.9, R * 1.85, sp), 0, 0), V(px, y * mix(1, 0.8, k), 0), smooth(0.1, 0.8, t)); });
      return [mix(10.4, 12.6, k), mix(-6, 6, t / len), 3, [0, 0, 0]];
    });
  },

  /** Druhé dělení: čtyři buňky s půlkou chromozomů */
  druhe(cue, len) {
    const s = stage('lilac', { reach: 9, blur: 0.1, seed: 6 }), R = 1.55, d = 2.35, two = [0, 1].map((i) => { const c = duo({ radius: R, ...CELL }); c.rotation.z = Math.PI / 2; c.position.x = i ? d : -d; s.add(c); return c; }), set = SWAPPED.map((o) => traveller({ ...o, length: o.length * 0.95 }, { radius: 0.155, detail: 0.6 })), go = cue('kopie'), four = cue('ctyri'), half = cue('pulku'); s.add(...set);
    s.hear(go - 0.2, 'svist', 0, 0.8).hear(go + 0.5, 'zblunk', -0.4).hear(go + 0.62, 'zblunk', 0.4).hear(four, 'lup').hear(half, 'cink');
    return s.shot((t) => {
      const k = smooth(go - 0.35, go + 0.9, t); two.forEach((c, i) => { c.userData.split(smooth(go - 0.45, go + 0.85, t)); c.position.y = 0.04 * Math.sin(t * 1.4 + i); });
      set.forEach((x, i) => { const left = x.userData.mum === (x.userData.pair === 0) ? -1 : 1, p = x.userData.pair; x.userData.pose({ x: left * d + (p ? 0.45 : -0.32) * (1 - 0.0 * k), y: (p ? -0.12 : 0.1) * 1, z: 0.12 * (i % 2), turn: Math.PI / 2 * k + 0.05 * Math.sin(t * 1.6 + i), open: 1 - k, apart: k * R * 0.89 * 1.02, axis: Math.PI / 2, lead: smooth(0, 0.4, k) * (1 - 0.8 * smooth(0.6, 1, k)) }); x.userData.pulse(0.45 * bell(t, half + 0.25, 0.4)); });
      set.forEach((x) => { const p = x.userData.pair, left = x.userData.mum === (p === 0) ? -1 : 1; x.position.x = left * d + mix(p ? 0.45 : -0.32, 0, k); x.position.y = mix(p ? -0.12 : 0.1, p ? -0.24 : 0.2, k); });
      return [mix(11, 14.2, k), mix(-6, 6, t / len), 3, [0, 0, 0]];
    });
  },

  /** Miliony možností, každá originál */
  original(cue, len) {
    const s = stage('lilac', { reach: 11, blur: 0.1, seed: 7 }), r = rng(21), N = 45, list = Array.from({ length: N }, (_, i) => { const g = new THREE.Group(), c1 = [0.2 + 0.4 * r(), 0.55 + 0.35 * r(), 1], q = Math.floor(r() * 4), mk = (l, x, a, two, k) => { const c = chromosome({ length: l, radius: 0.115, waist: 0.42, bend: 0.14, seed: 1 + (i % 4), pieces: [c1[0] * (k ? 1.2 : 1), mix(c1[0] * 1.2, 1, 0.3 + 0.5 * r()), 1].map((to, j) => ({ to, kin: two[(q + j + k) % 2] })), detail: 0.36 }); c.position.set(x, 0, 0); c.rotation.z = a; g.add(c); }; mk(0.72, -0.16, 0.3, ['mamaBabicka', 'tataDeda'], 0); mk(0.5, 0.2, -0.35, ['mamaDeda', 'tataBabicka'], q > 1 ? 1 : 0); g.add(bubble(0.56, CELL.color, CELL.edge, 16)); const cx = i % 9, cy = Math.floor(i / 9); g.position.set((cx - 4) * 1.32 + (cy % 2 ? 0.33 : -0.33), (2 - cy) * 1.18, -0.5 * r()); g.userData = { p: g.position.clone(), ring: Math.hypot(cx - 4, cy - 2), a: r() * 6 }; s.add(g); return g; }), many = cue('miliony'), orig = cue('original'); s.hear(0.25, 'lup').hear(many - 0.5, 'kousky', -0.4).hear(many, 'kousky', 0.4).hear(orig, 'rozkvet');
    return s.shot((t) => { list.forEach((g, i) => { const { p, ring, a } = g.userData; g.scale.setScalar(pop(t, 0.05 + ring * (many - 0.1) / 5.2, 0.7) * (1 + 0.08 * bell(t, orig + 0.15 + ring * 0.06, 0.15))); g.position.set(p.x, p.y + 0.06 * Math.sin(t * 1.4 + a), p.z); g.rotation.set(0, 0.5 * Math.sin(t * 0.7 + a), 0.25 * Math.sin(t * 0.5 + a)); }); return [mix(6.2, 13.2, smooth(0.1, many + 0.4, t)), mix(-7, 7, t / len), 3, [0, 0, 0]]; });
  },
});
