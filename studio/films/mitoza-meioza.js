import * as THREE from 'three';
import { film } from '../film.js';
import { egg, sperm } from '../kit/cell.js';
import { chromosome } from '../kit/chromosome.js';
import { SET, duo, traveller } from '../kit/division.js';
import { pop } from '../kit/fx.js';
import { organic } from '../kit/materials.js';
import { FAMILY, person } from '../kit/person.js';
import { rng } from '../kit/random.js';
import { V, ball, clamp, mesh, mix, smooth } from '../kit/shapes.js';
import { alive, bell, stage } from '../kit/stage.js';
import { orb } from '../kit/things.js';
import { floor, gloss, many, plaster, ruler } from '../kit/toys.js';
import text from './mitoza-meioza.text.json';

/** Klidná poloha chromozomů v buňce */
const REST = [[-0.62, 0.38, 0.5], [0.5, 0.55, -0.6], [-0.35, -0.72, 1.2], [0.7, -0.45, 0.4]];
const LINE = [0.8, 0.27, -0.25, -0.7];

/** Celá mitóza: k 0–1 kopie, 1–2 nástup na čáru, 2–3 rozchod kopií, 3–4 dvě buňky */
function mitosis(set, k, t, R) {
  const copy = smooth(0, 1, k), line = smooth(1, 2, k), go = smooth(2, 3.3, k), done = smooth(3, 4, k);
  set.forEach((c, i) => { const [x, y, a] = REST[i]; c.userData.pose({ x: mix(x, 0, line) * R, y: mix(y, LINE[i], line) * R * mix(1, 0.8, go) + 0.02 * Math.sin(t * 2 + i), z: 0.1 * (i - 1.5), turn: mix(a, Math.PI / 2, line) + 0.06 * Math.sin(t * 1.4 + i), open: copy * (1 - go), apart: go * R * 1.12, axis: 0, lead: smooth(0, 0.35, go) * (1 - 0.75 * done) }); });
}

export default film(text, {
  /** Dva způsoby dělení */
  dva(cue, len) {
    const s = stage('mint', { reach: 9, blur: 0.12 }), a = duo({ radius: 1.15 }), b = duo({ radius: 1.15, color: '#b9a4f2', edge: '#f4eeff' }), c = [0, 1].map(() => duo({ radius: 1.15 * 0.794, color: '#b9a4f2', edge: '#f4eeff' })), cores = Array.from({ length: 6 }, (_, i) => { const m = orb(0.3, i < 2 ? '#2f7de8' : '#8a4cf0', {}, 14); s.add(m); return m; }), go = cue('delit'); a.position.x = -3; s.add(a, b, ...c);
    s.hear(go, 'lup', -0.4).hear(go + 0.15, 'lup', 0.3).hear(go + 0.75, 'kousky', 0.4);
    return s.shot((t) => {
      const k = smooth(go - 0.45, go + 0.55, t), k2 = smooth(go + 0.55, go + 1.35, t); a.userData.split(k); b.userData.split(k); a.position.set(-3.1, 0.05 * Math.sin(t * 1.4), 0); b.position.set(3.0, 0, 0); b.visible = k2 < 0.001;
      cores[0].position.copy(a.userData.centers[0]).add(a.position); cores[1].position.copy(a.userData.centers[1]).add(a.position);
      c.forEach((d, i) => { const p = b.userData.centers[i]; d.visible = k2 > 0.001; d.userData.split(k2); d.rotation.z = Math.PI / 2; d.position.set(3.0 + p.x, 0, 0); [0, 1].forEach((j) => { const y = d.userData.centers[j].x; cores[2 + i * 2 + j].position.set(3.0 + p.x, y, 0); cores[2 + i * 2 + j].scale.setScalar(mix(1, 0.72, k2)); }); });
      return [mix(12.4, 13.4, t / len), mix(-5, 5, t / len), 3, [0, 0, 0]];
    });
  },

  /** Mitóza: dvě stejné */
  mitoza(cue, len) {
    const s = stage('mint', { reach: 8, blur: 0.1, seed: 2 }), R = 1.95, c = duo({ radius: R }), set = SET.map((o) => traveller(o)), two = cue('dve'), same = cue('stejne'); s.add(c, ...set);
    s.hear(0.75, 'lup').hear(two - 0.75, 'svist', 0, 0.7).hear(two + 0.3, 'zblunk').hear(same, 'cink');
    return s.shot((t) => {
      const k = t < two - 0.9 ? 2 * smooth(0.35, two - 0.9, t) ** 1 : 2 + 2 * clamp((t - two + 0.9) / 1.7); mitosis(set, k, t, R * 0.8); const sp = smooth(2, 3.7, k); c.userData.split(sp);
      set.forEach((m) => m.userData.pulse(0.55 * bell(t, same + 0.3, 0.4))); return [mix(9.8, 12, sp), mix(-6, 6, t / len), 3, [0, 0, 0]];
    });
  },

  /** Roste a hojí se */
  koleno(cue, len) {
    const s = stage('mint', { reach: 9, blur: 0.1, seed: 3 }), k = person(FAMILY.dite), r = ruler({ height: 4.6 }), base = -2.4, grow = cue('rostes'), heal = cue('hoji'), N = 260, skin = many(ball(0.27, 12), gloss({ roughness: 0.42 }), N), band = plaster(1.45), rand = rng(5), shade = Array.from({ length: N }, () => rand());
    r.position.set(-2.4, base, -0.6); s.add(floor(base, '#8fdccd'), k, r, skin, band); s.hear(grow - 0.3, 'svist', -0.4, 0.7).hear(grow + 0.35, 'lup', -0.4).hear(heal, 'strih', 0.4, 0.6).hear(heal + 0.5, 'bublani', 0.4).hear(heal + 1.3, 'cink', 0.4);
    return s.shot((t) => {
      const g = smooth(grow - 0.55, grow + 0.55, t), z = mix(0.5, 0.86, g); k.scale.setScalar(z * (1 + 0.03 * bell(t, grow + 0.45, 0.15))); k.position.set(-4.0, base + 3.9 * z, 0.1); k.rotation.y = 0.35; alive(k, t, 0, { x: 0.35, y: 0.35 * (1 - g), lift: g });
      const show = pop(t, 0.2, 0.8), off = smooth(heal - 0.2, heal + 0.55, t), fill = smooth(heal + 0.2, heal + 1.6, t);
      for (let i = 0; i < N; i++) { const c = i % 20, q = Math.floor(i / 20), x = (c - 9.5) * 0.43 + (q % 2) * 0.215, y = (q - 6) * 0.38, e = Math.hypot(x * 0.62, y * 1.25), hurt = e < 0.82, k2 = hurt ? smooth(1 - e / 0.82 - 0.05, 1 - e / 0.82 + 0.35, fill * 1.35) : 1, dome = 0.9 - 0.075 * (x * x + y * y * 1.2); skin.userData.set(i, [2.05 + x * 0.6, -0.15 + y * 0.72, dome - (hurt ? 0.35 * (1 - k2) : 0)], show * (hurt ? k2 : 1) * (Math.hypot(x / 4.3, y / 2.45) < 1 ? 1 : 0)); skin.userData.tint(i, hurt && k2 < 0.98 ? '#ff9d86' : ['#f6bd9e', '#f3b089', '#f9c9ac'][Math.floor(shade[i] * 3)], 1 + (hurt ? 0.5 * bell(k2, 0.5, 0.3) : 0)); }
      band.scale.setScalar(1.45 * show); band.position.set(2.05 + 2.6 * off, -0.15 + 1.9 * off - 0.2 * 0, 1.42 + 1.2 * off); band.rotation.set(-0.8 * off, 0.9 * off, 0.35 + 1.1 * off); band.visible = off < 0.99;
      return [mix(12.4, 11.8, t / len), mix(-4, 5, t / len), 3, [-0.35, -0.05, 0]];
    });
  },

  /** Meióza: dvakrát po sobě, polovina chromozomů */
  meioza(cue, len) {
    const s = stage('mint', { reach: 9, blur: 0.1, seed: 4 }), R = 1.75, big = duo({ radius: R }), small = [0, 1].map(() => duo({ radius: R * 0.794 })), set = SET.map((o) => traveller(o)), twice = cue('dvakrat'), po = cue('sobe'), half = cue('polovina'); s.add(big, ...small, ...set);
    s.hear(0.9, 'lup').hear(twice, 'zblunk', -0.2).hear(po + 0.2, 'zblunk', 0.2).hear(half, 'cink');
    return s.shot((t) => {
      const copy = smooth(0.3, 1.2, t), line = smooth(1.0, twice - 0.35, t), k = smooth(twice - 0.35, twice + 0.55, t), k2 = smooth(po - 0.1, po + 0.95, t), d = R * 1.12;
      big.userData.split(smooth(twice - 0.55, twice + 0.45, t)); big.visible = k2 < 0.001; small.forEach((m, i) => { m.visible = k2 > 0.001; m.userData.split(k2); m.rotation.z = Math.PI / 2; m.position.x = (i ? 1 : -1) * d; });
      set.forEach((c, i) => { const [x, y, a] = REST[i], left = c.userData.mum ? -1 : 1, py = c.userData.pair ? -0.62 : 0.5, q = c.userData.pair ? 0.42 : -0.3; const Y = mix(mix(y * R * 0.72, py, line), c.userData.pair ? 0.1 : 0.1, 0) * (1 - k2); c.userData.pose({ x: mix(x * R * 0.72, left * mix(0.36, d + q * left * 0.9 * (1 - k2), k), line), y: Y + (c.userData.pair ? -0.22 : 0.2) * k2, z: 0.1 * (i - 1.5), turn: mix(mix(a, 0, line), Math.PI / 2 * (c.userData.pair ? 1 : 1), k) + 0.05 * Math.sin(t * 1.6 + i), open: copy * (1 - k2), apart: k2 * R * 0.89, axis: Math.PI / 2, lead: smooth(0, 0.4, k2) * (1 - 0.8 * smooth(0.6, 1, k2)) }); c.userData.pulse(0.5 * bell(t, half + 0.3, 0.4)); });
      return [mix(9.4, 13.4, smooth(twice - 0.3, po + 0.8, t)), mix(-6, 6, t / len), 3, [0, 0, 0]];
    });
  },

  /** Nejdřív páry, potom kopie */
  poradi(cue, len) {
    const s = stage('mint', { reach: 8, blur: 0.1, seed: 5 }), set = SET.slice(0, 2).map((o) => traveller({ ...o, length: 2.0 }, { radius: 0.27, detail: 0.8 })), pairs = cue('pary'), part = cue('rozdeli'), kop = cue('kopie'); s.add(...set);
    s.hear(pairs, 'svist', 0, 0.8).hear(part + 0.1, 'kousky', -0.4).hear(kop, 'kousky', 0.4);
    return s.shot((t) => {
      const k = smooth(cue('rozejdou') - 0.3, pairs + 0.45, t), k2 = smooth(part - 0.2, kop + 0.4, t); set.forEach((c, i) => { const side = i ? 1 : -1; c.userData.pose({ x: side * mix(0.92, 2.75, k), y: 0.05 * Math.sin(t * 1.6 + i), turn: 0.05 * Math.sin(t + i), open: pop(t, 0.05, 0.6) * (1 - k2), apart: k2 * 1.0, axis: 0, lead: smooth(0, 0.4, k2) }); c.userData.pulse(0.5 * bell(t, pairs + 0.1, 0.35) + 0.5 * bell(t, kop + 0.1, 0.35)); });
      return [mix(9.6, 12, k), mix(-7, 7, t / len), 3, [0, 0, 0]];
    });
  },

  /** Čtyři spermie proti jednomu vajíčku a drobkům */
  vysledek(cue, len) {
    const s = stage('mint', { reach: 9, blur: 0.1, seed: 6 }), four = [0, 1, 2, 3].map((i) => { const m = sperm({ size: 1.0, seed: i * 1.7 }); m.rotation.z = 0.12; s.add(m); return m; }), e = egg({ radius: 1.55, detail: 1 }), crumbs = [0, 1, 2].map((i) => { const m = egg({ radius: 0.33, seed: i + 5 }); s.add(m); return m; }), drob = cue('drobku'), gone = cue('zmizi'), men = cue('ctyri'), start = [0, 1].map((i) => { const g = new THREE.Group(); g.add(duo({ radius: 1.05 }), orb(0.34, '#2f7de8', {}, 16)); s.add(g); return g; }); s.add(e);
    [0, 1, 2, 3].forEach((i) => s.hear(men + i * 0.13, 'lup', -0.6 + i * 0.1)); s.hear(cue('jedno'), 'zblunk', 0.4).hear(drob, 'kousky', 0.7).hear(gone, 'jiskry', 0.7, 0.6);
    return s.shot((t) => {
      start.forEach((g, i) => { const at = i ? cue('jedno') : men; g.position.set(i ? 2.5 : -2.4, 0.05 * Math.sin(t * 1.5 + i), 0); g.scale.setScalar(Math.max(1e-4, pop(t, i ? cue('zeny') - 0.45 : 0.05, 0.8) * (1 - smooth(at - 0.25, at + 0.05, t)))); });
      four.forEach((m, i) => { const k = pop(t, men - 0.2 + i * 0.13, 0.7); m.userData.swim(t + i); m.scale.setScalar(k); m.position.set(-2.55 + 0.35 * (i % 2) + 0.12 * Math.sin(t * 2 + i), 1.55 - i * 1.02 + 0.08 * Math.sin(t * 1.7 + i * 2), 0.2 * (i % 2)); });
      e.scale.setScalar(pop(t, cue('jedno') - 0.3, 0.9)); e.position.set(2.5, 0.05 * Math.sin(t * 1.2), 0); e.rotation.y = 0.3 * t; crumbs.forEach((m, i) => { const a = 0.55 - i * 0.62, k = pop(t, drob - 0.2 + i * 0.12, 0.6), g = smooth(gone - 0.15 + i * 0.12, gone + 0.55 + i * 0.12, t); m.position.set(2.5 + Math.cos(a) * (2.05 + 0.3 * g), Math.sin(a) * (2.05 + 0.3 * g) + 0.1, 0.5); m.scale.setScalar(Math.max(1e-4, k * (1 - g))); });
      return [mix(12.4, 12, t / len), mix(-5, 5, t / len), 3, [0.25, 0, 0]];
    });
  },

  /** Pokaždé jiná směs */
  smes(cue, len) {
    const s = stage('mint', { reach: 9, blur: 0.11, seed: 7 }), r = rng(12), n = 8, list = Array.from({ length: n }, (_, i) => { const g = sperm({ size: 1.0, seed: i * 1.3, clear: true, glowColor: '#cfd6ff' }), cuts = [0.2 + 0.25 * r(), 0.55 + 0.3 * r(), 1], start = Math.floor(r() * 4), c = chromosome({ length: 0.74, radius: 0.115, waist: 0.42, bend: 0.1, seed: 1 + (i % 4), pieces: cuts.map((to, j) => ({ to, kin: ['mamaBabicka', 'tataBabicka'][(start + j) % 2] })), detail: 0.55 }); c.rotation.z = Math.PI / 2; c.position.set(0.5, 0, 0); g.add(c); g.userData.home = V([-1.4, 1.9, -3.3, 3.8, -0.4, 2.7, -2.9, 0.9][i], [1.55, 1.15, 0.45, -0.1, -0.35, -1.45, -1.25, -1.95][i], [0.2, -0.6, -1.2, -1.4, 0.8, 0.4, 0.1, -0.8][i]); s.add(g); return g; }), mix1 = cue('smes'), diff = cue('stejne');
    s.hear(0.2, 'svist', -0.5).hear(mix1, 'jiskry').hear(diff, 'cink');
    return s.shot((t) => {
      list.forEach((g, i) => { const h = g.userData.home, k = smooth(-0.3 + i * 0.12, 1.0 + i * 0.12, t); g.userData.swim(t + i * 0.7); g.position.set(mix(-9, h.x, k) + 0.25 * (t / len) + 0.1 * Math.sin(t * 1.6 + i), h.y + 0.12 * Math.sin(t * 1.3 + i * 2), h.z); g.rotation.z = 0.1 * Math.sin(t * 1.1 + i); g.scale.setScalar(1.28 * (1 + 0.06 * bell(t, mix1 + 0.2 + i * 0.08, 0.2))); g.children[3].userData.pieces.forEach((p) => { p.material.userData.u.uPulse.value = 0.25 + 0.7 * bell(t, mix1 + 0.25 + i * 0.08, 0.3) + 0.5 * bell(t, diff + 0.2, 0.4); }); });
      return [mix(12.4, 11.2, t / len), mix(-7, 7, t / len), 3, [0.2, -0.1, 0]];
    });
  },
});
