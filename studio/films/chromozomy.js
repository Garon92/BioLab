import * as THREE from 'three';
import { film } from '../film.js';
import { ORANGE, xchrom } from '../kit/bio.js';
import { KIN, chromosome, pulse } from '../kit/chromosome.js';
import { pop, stream } from '../kit/fx.js';
import { organic } from '../kit/materials.js';
import { FAMILY, person } from '../kit/person.js';
import { rng } from '../kit/random.js';
import { V, clamp, mix, smooth } from '../kit/shapes.js';
import { alive, bell, stage } from '../kit/stage.js';
import { Hose, dna } from '../kit/strand.js';
import { glyph } from '../kit/things.js';
import { house } from '../kit/toys.js';
import text from './chromozomy.text.json';

const kins = Object.keys(KIN), LONG = [1.5, 1.42, 1.25, 1.18, 1.14, 1.08, 1.0, 0.94, 0.9, 0.88, 0.88, 0.86, 0.74, 0.7, 0.66, 0.6, 0.56, 0.54, 0.44, 0.46, 0.36, 0.38, 1.0];
const small = (len, kin, seed, radius = 0.15, detail = 0.42) => chromosome({ length: len, radius, waist: 0.32 + 0.15 * ((seed * 7) % 3) / 2, bend: 0.16, seed: seed % 5, pieces: [{ to: 1, kin }], detail });

export default film(text, {
  /** Jedna nit se rozpadne na 46 kousků */
  kusy(cue, len) {
    const s = stage('peach', { reach: 9, blur: 0.12 }), r = rng(5), split = cue('rozdelena') - 0.2, num = cue('ctyricet');
    const thread = new Hose(organic({ ...ORANGE, varyAmount: 0.6, bump: 0.02, scale: 4, pattern: 2, cavity: 0, rim: 1, inner: 0.06, roughness: 0.2, clearcoat: 1 }), { max: 420, sides: 12 }); s.add(thread.mesh);
    const path = (k) => { const a = k * Math.PI * 9; return V(mix(-6.6, 6.6, k) - 1.25 * Math.sin(a), 0.25 * Math.sin(k * 7) + 1.35 * Math.cos(a), 0.7 * Math.sin(a * 0.5 + 0.6)); };
    const list = Array.from({ length: 46 }, (_, i) => { const m = small(LONG[i >> 1] * 1.05, kins[(i % 2 ? 2 : 0) + ((i >> 1) % 2)], i, 0.17); const a = i * 2.399, R = 1.75 + 2.7 * Math.sqrt((i + 0.5) / 46); m.userData.to = V(Math.cos(a) * R * 1.32, Math.sin(a) * R * 0.66, -1.2 + 1.6 * r()); m.userData.from = path((i + 0.5) / 46); m.userData.spin = r() * 6; s.add(m); return m; });
    const n = glyph('46', '#d9306e', { size: 1.5, depth: 0.32, puff: 0.1 }); n.position.z = 1.1; s.add(n);
    s.hear(split, 'kousky').hear(split + 0.25, 'jiskry').hear(num, 'cink');
    return s.shot((t) => {
      const go = smooth(split, split + 1.1, t), cut = smooth(split - 0.1, split + 0.35, t);
      thread.mesh.visible = cut < 0.99; if (cut < 0.99) { const p = []; for (let i = 0; i <= 400; i++) p.push(path(i / 400).add(V(0, 0.07 * Math.sin(t * 2 + i * 0.05), 0))); thread.set(p, (k) => 0.17 * (1 - cut * (0.4 + 0.6 * (0.5 + 0.5 * Math.cos(k * 46 * Math.PI * 2))))); }
      list.forEach((m, i) => { const u = m.userData, w = smooth(split + 0.004 * i, split + 0.75 + 0.012 * i, t); m.visible = t > split - 0.05; m.position.copy(u.from).lerp(u.to, w); m.position.y += 0.09 * Math.sin(t * 1.3 + i); m.rotation.set(0.25 * Math.sin(t * 0.7 + i), 0.5 * Math.sin(t * 0.6 + i * 2), u.spin + 0.25 * Math.sin(t * 0.5 + i)); m.scale.setScalar(Math.max(0.001, smooth(split - 0.05, split + 0.25, t))); });
      n.scale.setScalar(pop(t, num, 0.8)); n.rotation.set(0.05 * Math.sin(t * 1.2), 0.18 * Math.sin(t * 0.9), 0);
      return [mix(13.8, 12.6, go), mix(-5, 5, t / len), 3, [0, 0, 0], 12.4];
    });
  },

  /** 23 párů: jeden od mámy, druhý od táty */
  pary(cue, len) {
    const s = stage('peach', { reach: 9, blur: 0.09, seed: 2 }), mum = person(FAMILY.mama), dad = person(FAMILY.tata), a = cue('jeden'), b = cue('jeden', 2), pairs = cue('dvacet');
    mum.position.set(-4.8, -0.55, 0.1); dad.position.set(4.8, -0.55, 0.1); mum.rotation.y = 0.45; dad.rotation.y = -0.45; [mum, dad].forEach((p) => p.scale.setScalar(0.92)); s.add(mum, dad);
    const spot = (i) => { const row = i < 8 ? 0 : i < 16 ? 1 : 2, n = row === 2 ? 7 : 8, x = row === 2 ? i - 16 : i % 8; return V((x - (n - 1) / 2) * 0.82, [1.62, -0.05, -1.5][row], 0); };
    const list = LONG.map((l, i) => [0, 1].map((j) => { const last = i === 22, m = small(last && j ? 0.42 : l * 0.92, j ? 'tataBabicka' : 'mamaBabicka', i + 1, 0.125); s.add(m); return m; }));
    for (let i = 0; i < 23; i += 2) s.hear(pairs - 0.5 + i * 0.035, 'tik', (i - 11) / 14, 0.5); s.hear(a, 'jiskry', -0.7).hear(b, 'jiskry', 0.7);
    return s.shot((t) => {
      list.forEach((two, i) => two.forEach((m, j) => { const at = spot(i), w = smooth(pairs - 0.75 + i * 0.03, pairs + 0.1 + i * 0.03, t), side = j ? 1 : -1; m.position.set(mix(side * 3 + at.x * 1.6, at.x + side * 0.165, w), mix(at.y * 1.7 + (i % 3) - 1, at.y - 0.02, w), mix(-3, 0, w)); m.rotation.set(0, 0.3 * Math.sin(t + i), (1 - w) * (i + j) + side * 0.05); pulse(m, 0.75 * bell(t, (j ? b : a) + 0.25 + 0.02 * i, 0.32)); }));
      alive(mum, t, 1, { x: 0.7, y: 0.1, lift: bell(t, a + 0.3, 0.5), tilt: 0.04 }); alive(dad, t, 2, { x: -0.7, y: 0.1, lift: bell(t, b + 0.3, 0.5), tilt: -0.04 });
      return [mix(13.4, 12.6, t / len), mix(-3, 3, t / len), 2, [0, 0, 0], 12.8];
    });
  },

  /** Z chromozomu se odvíjí jediná nit DNA */
  molekula(cue, len) {
    const s = stage('peach', { reach: 9, blur: 0.12, seed: 3 }), c = chromosome({ length: 3.4, radius: 0.52, waist: 0.4, bend: 0.08, seed: 2, pieces: [{ to: 1, kin: 'mamaDeda' }] }), d = dna({ n: 56, colors: ['#ff8a1f', '#f0468f'], seed: 6, thick: 0.17 }), nit = cue('nit');
    c.position.set(-3.1, 0.5, -0.6); c.rotation.z = 0.12; s.add(c, d);
    const from = V(-3.0, -1.35, -0.5);
    const path = (x) => { const k = x / 55, a = -1.7 + k * 5.6, R = mix(0.05, 2.2, smooth(0, 0.6, k)); return from.clone().add(V(k * 7.4 + 0.55 * R * Math.cos(a) * (1 - k), 0.9 * R * Math.sin(a) * (1 - 0.45 * k) + k * 1.5, mix(0, 2.3, k) + 0.5 * R * Math.cos(a + 1) * (1 - k))); };
    s.hear(nit - 0.9, 'svist').hear(cue('smotana'), 'jiskry', -0.4);
    return s.shot((t) => {
      const grow = smooth(0.35, nit + 0.35, t);
      d.userData.pose({ path, phase: t * 0.9, R: (x) => mix(0.05, 0.62, smooth(2, 50, x)), to: Math.max(1, 55 * grow), pivot: 0 });
      c.rotation.y = t * 0.8; c.position.y = 0.5 + 0.05 * Math.sin(t * 1.5); pulse(c, 0.5 * bell(t, cue('smotana') + 0.3, 0.5));
      return [mix(10.8, 12.4, smooth(0, nit, t)), mix(-12, 6, t / len), 3, [0.2, 0, 0.2], 11.4];
    });
  },

  /** Kopie se drží spolu: písmeno X */
  kopie(cue, len) {
    const s = stage('peach', { reach: 8, blur: 0.11, seed: 4 }), big = xchrom({ colors: ORANGE, length: 3.3, radius: 0.46, seed: 2, detail: 1.1 }), side = [[-3.9, 0.2, -1.6, 'mamaBabicka', 0.72], [3.9, 0.35, -1.9, 'tataDeda', 0.78], [-2.6, 1.0, -4, 'tataBabicka', 0.7], [2.9, -0.7, -3.8, 'mamaDeda', 0.66]].map(([x, y, z, kin, k], i) => { const m = xchrom({ kin, length: 3.1, radius: 0.44, seed: i + 3, detail: 0.7 }); m.position.set(x, y, z); m.scale.setScalar(k); s.add(m); return m; });
    const copy = cue('zkopiruje'), ix = cue('iks'), letter = glyph('X', '#d9306e', { size: 1.25, depth: 0.28, puff: 0.1 }); s.add(big, letter);
    s.hear(copy, 'lup').hear(copy + 0.5, 'kousky').hear(ix, 'cink', 0.4);
    return s.shot((t) => {
      const k = smooth(copy - 0.15, copy + 0.95, t), go = smooth(ix - 0.35, ix + 0.15, t);
      big.userData.open(k); big.rotation.set(0, 0.32 * Math.sin(t * 0.8 - 0.4), 0.05 * Math.sin(t * 0.9)); big.position.set(-1.15 * go, 0, 0); big.userData.pulse(0.55 * bell(t, copy + 0.35, 0.3));
      side.forEach((m, i) => { m.userData.open(smooth(copy + 0.15 + i * 0.12, copy + 1.1 + i * 0.12, t)); m.rotation.set(0.1 * Math.sin(t + i), 0.5 * Math.sin(t * 0.6 + i), 0.2 * Math.sin(i * 2 + t * 0.4)); });
      letter.scale.setScalar(pop(t, ix - 0.05, 0.7)); letter.position.set(1.75, 0, 0.9); letter.rotation.set(0, -0.2 + 0.15 * Math.sin(t * 1.4), 0.04 * Math.sin(t));
      return [mix(10.4, 9.4, t / len), mix(-6, 5, t / len), 2, [0, 0, 0], 9.7];
    });
  },

  /** Geny jako domy v ulici */
  gen(cue, len) {
    const s = stage('peach', { reach: 8, blur: 0.1, seed: 5 }), c = chromosome({ length: 9.4, radius: 0.62, waist: 0.4, bend: 0.02, seed: 2, pieces: [{ to: 1, kin: 'mamaDeda' }], detail: 1.2 }), g = new THREE.Group(), xs = [-3.7, -2.45, -0.35, 1.05, 2.4, 3.65], cols = ['#f0455a', '#2f8cf5', '#35c46a', '#8a63e8', '#23b5d8', '#f0468f'], domy = cue('domy'), geny = cue('geny');
    c.rotation.z = Math.PI / 2; g.add(c); g.position.y = -0.95; g.rotation.x = 0.1; s.add(g);
    const homes = xs.map((x, i) => { const h = house({ roof: cols[i], size: 0.98 + 0.12 * (i % 3), wall: ['#fff1dc', '#ffe3ea', '#e9f4ff'][i % 3] }); h.position.set(x, 0.56 + 0.03 * (i % 2), 0); h.rotation.y = 0.25 * (i % 2 ? -1 : 1); g.add(h); s.hear(domy - 0.25 + i * 0.13, 'lup', x / 5); return h; });
    const marks = xs.map((x, i) => { const m = new THREE.Mesh(new THREE.TorusGeometry(0.655, 0.075, 14, 48), organic({ color: cols[i], bump: 0, pattern: 2, cavity: 0, rim: 0.8, inner: 0.1, roughness: 0.2, clearcoat: 1 })); m.rotation.y = Math.PI / 2; m.position.set(x, 0, 0); m.castShadow = true; g.add(m); s.hear(geny + i * 0.12, 'tik', x / 5, 0.6); return m; });
    return s.shot((t) => {
      marks.forEach((m, i) => { m.scale.setScalar(pop(t, geny - 0.1 + i * 0.12, 0.6)); m.material.userData.u.uPulse.value = 0.8 * bell(t, geny + 0.2 + i * 0.12, 0.3); });
      homes.forEach((h, i) => { const k = pop(t, domy - 0.3 + i * 0.13, 0.75), z = 0.98 + 0.12 * (i % 3); h.scale.set(z * k, z * k * (1 + 0.12 * bell(t, domy - 0.05 + i * 0.13, 0.12)), z * k); });
      return [mix(12.6, 11.2, smooth(0, domy, t)), mix(-14, 12, t / len), 9, [0, 0.1, 0], 11.4];
    });
  },

  /** Stejné místo, jiná střecha */
  verze(cue, len) {
    const s = stage('peach', { reach: 8, blur: 0.1, seed: 6 }), rows = [['mamaBabicka', 0.75, -1.5], ['tataBabicka', -1.75, 0.7]].map(([kin, y, z]) => { const g = new THREE.Group(), c = chromosome({ length: 9.2, radius: 0.52, waist: 0.4, bend: 0.02, seed: 2, pieces: [{ to: 1, kin }], detail: 1 }); c.rotation.z = Math.PI / 2; g.add(c); g.position.set(0, y, z); g.rotation.x = 0.12; s.add(g); return g; });
    const same = cue('stejnem'), gen = cue('gen'), other = cue('jinou'), others = [-3.6, -2.2, 2.2, 3.5];
    const homes = rows.map((g, j) => { others.forEach((x, i) => { const h = house({ roof: ['#ffb21f', '#35c46a', '#8a63e8', '#ff8a5c'][i], size: 0.72 }); h.position.set(x, 0.46, 0); g.add(h); }); const h = house({ roof: '#f0455a', size: 1.18 }); h.position.set(0, 0.46, 0); g.add(h); return h; });
    const link = stream(V(0, 1.7, -1), V(0, -0.6, 1.6), '#fff3b8', { lift: 0.2, n: 34, size: 0.05 }); s.add(link);
    s.hear(same + 0.2, 'cink').hear(gen, 'cink').hear(other, 'zblunk').hear(other + 0.2, 'jiskry');
    return s.shot((t) => {
      const turn = smooth(other - 0.15, other + 0.3, t);
      homes[0].userData.shine(0.8 * bell(t, same + 0.4, 0.35)); homes[1].userData.shine(0.8 * bell(t, gen + 0.2, 0.35) + 0.5 * bell(t, other + 0.25, 0.4));
      homes[1].userData.roof(new THREE.Color('#f0455a').lerp(new THREE.Color('#2f8cf5'), turn)); homes[1].rotation.y = 0.2 * Math.sin(t) + turn * Math.PI * 2; homes[0].rotation.y = 0.2 * Math.sin(t);
      const hop = bell(t, other + 0.15, 0.16); homes[1].position.y = 0.46 + 0.45 * hop; homes[0].scale.setScalar(1.18 * (1 + 0.1 * bell(t, same + 0.35, 0.2))); homes[1].scale.setScalar(1.18 * (1 + 0.1 * bell(t, gen + 0.15, 0.2)));
      link.userData.run(clamp((t - same - 0.5) / 1.6));
      return [mix(13, 11.7, smooth(0, other, t)), mix(9, -9, t / len), 8, [0, 0.32, 0], mix(12.8, 11.1, smooth(0, other, t))];
    });
  },

  /** Verze od mámy a od táty rozhodnou společně */
  vysledek(cue, len) {
    const s = stage('peach', { reach: 9, blur: 0.09, seed: 7 }), mum = person(FAMILY.mama), dad = person(FAMILY.tata), kid = person(FAMILY.dite), m = cue('mamy'), d = cue('taty'), both = cue('obe'), see = cue('videt');
    mum.position.set(-3.75, 0.45, -1.3); dad.position.set(3.75, 0.45, -1.3); mum.rotation.y = 0.5; dad.rotation.y = -0.5; kid.position.set(0, -0.5, 0.7); s.add(mum, dad, kid);
    const hs = ['#f0455a', '#2f8cf5'].map((c) => { const h = house({ roof: c, size: 0.72 }); s.add(h); return h; }), sp = [stream(V(-3.2, 0.2, 0.4), V(-0.5, 1.0, 1.4), '#ff9cc8', { lift: 0.8 }), stream(V(3.2, 0.2, 0.4), V(0.5, 1.0, 1.4), '#9af1ff', { lift: 0.8, seed: 5 })]; s.add(...sp);
    s.hear(m, 'svist', -0.6, 0.6).hear(d, 'svist', 0.6, 0.6).hear(both, 'cink').hear(see, 'rozkvet');
    return s.shot((t) => {
      [[m, -1], [d, 1]].forEach(([at, side], i) => { const k = smooth(at - 0.1, at + 0.95, t), join = smooth(both - 0.2, both + 0.35, t), into = smooth(see - 0.75, see - 0.1, t), h = hs[i]; h.position.set(mix(side * 2.35, side * mix(1.55, 0.52, join), k) * (1 - into * 0.9), mix(-1.5, 1.2, k) + 0.25 * Math.sin(Math.PI * k) - 1.2 * into + 0.05 * Math.sin(t * 2 + i), mix(1.0, 1.6, k)); h.scale.setScalar(0.72 * pop(t, at - 0.15, 0.6) * (1 - 0.98 * into)); h.rotation.y = side * -0.3 + 0.2 * Math.sin(t * 1.2 + i); sp[i].userData.run(clamp((t - at) / 1.4)); });
      alive(mum, t, 1, { x: 0.6, y: -0.1, lift: bell(t, m + 0.3, 0.5) }); alive(dad, t, 2, { x: -0.6, y: -0.1, lift: bell(t, d + 0.3, 0.5) }); alive(kid, t, 0, { y: mix(0.7, 0, smooth(see - 0.6, see, t)), lift: 0.6 * smooth(both, both + 0.3, t) }); kid.userData.glowEyes(1.6 * bell(t, see + 0.35, 0.45)); kid.scale.setScalar(1 + 0.05 * bell(t, see + 0.1, 0.18));
      return [mix(12.8, 11, smooth(0, len, t)), mix(-4, 4, t / len), 2, [0, 0.15, 0], mix(11.4, 10, smooth(0, len, t))];
    });
  },
});
