import * as THREE from 'three';
import { film } from '../film.js';
import { pop } from '../kit/fx.js';
import { glow } from '../kit/materials.js';
import { lens, pedigree } from '../kit/props.js';
import { V, clamp, mix, smooth } from '../kit/shapes.js';
import { bell, stage } from '../kit/stage.js';
import { arrow, glyph, orb } from '../kit/things.js';
import text from './rodokmen.text.json';

const RED = '#e01f3d';
const seed = (r = 0.13) => { const g = new THREE.Group(), h = glow('#ff6a7c', 0.8); h.scale.setScalar(5); const m = orb(r, RED, {}, 14); m.material.userData.u.uPulse.value = 0.6; m.add(h); g.add(m); return g; };
/** Kulička jede po lomené čáře, na začátku se rozsvítí a na konci zhasne */
const along = (m, pts, k) => { const n = pts.length - 1, u = clamp(k) * n, i = Math.min(n - 1, Math.floor(u)), f = u - i, [a, b] = [pts[i], pts[i + 1]]; m.position.set(mix(a[0], b[0], f), mix(a[1], b[1], f), 0.32); m.visible = k > 0.001 && k < 0.999; const e = smooth(0, 0.1, k) * (1 - smooth(0.88, 1, k)); m.scale.setScalar(0.3 + 0.7 * e); m.children[0].children[0].scale.setScalar(0.001 + 5 * e); };
/** Rodiče a děti: x rodičů, x dětí, výšky */
const family = (P, C, y0, y1, a = 0.1, b = 0.6) => ({ people: [...P.map(([x, sex], i) => ({ x, y: y0, sex, at: a + i * 0.12 })), ...C.map(([x, sex], i) => ({ x, y: y1, sex, at: b + 0.25 + i * 0.12 }))], lines: (() => { const mid = (P[0][0] + P[1][0]) / 2, h = (y0 + y1) / 2, xs = C.map((c) => c[0]), L = Math.min(mid, ...xs), R = Math.max(mid, ...xs); return [[P[0][0], y0, P[1][0], y0, a + 0.1], [mid, y0, mid, h, b - 0.1], ...(R - L > 0.01 ? [[mid, h, L, h, b], [mid, h, R, h, b]] : []), ...xs.map((x) => [x, h, x, y1, b + 0.2])]; })() });
/** Tři generace: prarodiče, rodiče, děti */
const three = () => ({ people: [{ x: -2.6, y: 1.8, sex: 'm', at: 0.05 }, { x: -0.6, y: 1.8, sex: 'f', at: 0.15 }, { x: -3.3, y: 0, sex: 'm', at: 0.55 }, { x: -0.6, y: 0, sex: 'f', at: 0.65 }, { x: 1.8, y: 0, sex: 'm', at: 0.8 }, { x: -1.0, y: -1.8, sex: 'f', at: 1.15 }, { x: 0.6, y: -1.8, sex: 'm', at: 1.25 }, { x: 2.2, y: -1.8, sex: 'f', at: 1.35 }], lines: [[-2.6, 1.8, -0.6, 1.8, 0.1], [-1.6, 1.8, -1.6, 0.95, 0.35], [-1.6, 0.95, -3.3, 0.95, 0.45], [-1.6, 0.95, -0.6, 0.95, 0.45], [-3.3, 0.95, -3.3, 0, 0.55], [-0.6, 0.95, -0.6, 0, 0.55], [-0.6, 0, 1.8, 0, 0.75], [0.6, 0, 0.6, -0.9, 0.9], [0.6, -0.9, -1.0, -0.9, 1.0], [0.6, -0.9, 2.2, -0.9, 1.0], [-1.0, -0.9, -1.0, -1.8, 1.1], [0.6, -0.9, 0.6, -1.8, 1.1], [2.2, -0.9, 2.2, -1.8, 1.1]] });
/** Hádanka i její řešení: zdraví rodiče, tři děti, prostřední nemocné */
const riddle = (at = 0) => family([[-1.4, 'm'], [1.4, 'f']], [[-2.4, 'm'], [0, 'f'], [2.4, 'm']], 1.15, -1.25, at + 0.05, at + 0.45);

export default film(text, {
  /** Mapa rodiny */
  mapa(cue, len) {
    const s = stage('sky', { reach: 9, blur: 0.07 }), T = three(), g = pedigree(T.people, T.lines); g.position.x = 0.55; s.add(g); const L = g.userData.list, w = cue('kolecko'), m = cue('ctverecek'), f = cue('vybarveny'), sick = 6; T.people.slice(0, 8).forEach((p) => s.hear(p.at, 'lup', p.x / 4, 0.7)); s.hear(w, 'cink', -0.3).hear(m, 'cink', 0.3).hear(f, 'zblunk');
    return s.shot((t) => { g.userData.play(t, pop); L.forEach((o, i) => { const at = o.userData.sex === 'f' ? w : m, b = bell(t, at + 0.25, 0.25); o.userData.pulse(0.9 * b + (i === sick ? 0.5 * bell(t, f + 0.4, 0.4) : 0)); o.scale.multiplyScalar(1 + 0.2 * b + (i === sick ? 0.22 * bell(t, f + 0.35, 0.3) : 0)); o.userData.fill(i === sick ? smooth(f - 0.1, f + 0.35, t) : 0); }); return [mix(12.4, 11.8, t / len), mix(-7, 7, t / len), 3, [0, 0, 0]]; });
  },

  /** Zdravý, ale chybu předá */
  prenasec(cue, len) {
    const s = stage('sky', { reach: 8, blur: 0.08, seed: 2 }), T = family([[-1.5, 'm'], [1.5, 'f']], [[-1.9, 'f'], [1.9, 'm']], 1.2, -1.3, -0.6, -0.4), g = pedigree(T.people, T.lines, { size: 1.15 }), L = g.userData.list, look = lens(1.25), bug = cue('chybu'), pass = cue('predat'), dot = seed(0.15); s.add(g, look, dot); s.hear(cue('videt'), 'lup', -0.3).hear(bug, 'chyba', -0.3).hear(pass - 0.1, 'svist').hear(pass + 0.75, 'zblunk', -0.4);
    return s.shot((t) => {
      g.userData.play(t + 0.4, pop); const see = smooth(bug - 0.35, bug + 0.15, t), k = smooth(pass - 0.15, pass + 0.75, t); L[0].userData.dot(see); L[0].userData.pulse(0.6 * bell(t, bug + 0.2, 0.3)); L[2].userData.dot(smooth(0.96, 1, k) * (1 + 0.5 * bell(t, pass + 0.9, 0.2))); const lx = mix(-6, -1.5, smooth(0.25, 1.0, t)); look.position.set(lx + 0.12 * Math.sin(t * 2.2), 1.2 + 0.1 * Math.cos(t * 1.9) + 4 * smooth(pass - 0.4, pass + 0.1, t), 0.9); look.rotation.z = 0.1 * Math.sin(t * 1.5);
      along(dot, [[-1.5, 0.95], [-1.5, 1.2], [0, 1.2], [0, -0.05], [-1.9, -0.05], [-1.9, -1.5]], k); return [mix(10.8, 10.2, t / len), mix(-6, 6, t / len), 3, [0, -0.05, 0]];
    });
  },

  /** Přeskočená generace */
  preskok(cue, len) {
    const s = stage('sky', { reach: 9, blur: 0.07, seed: 3 }), T = three(), g = pedigree(T.people, T.lines); g.position.x = 0.55; const L = g.userData.list, hop = cue('preskocila'), name = cue('recesivni'), ball = seed(0.2), sick = [0, 6]; s.add(g, ball); s.hear(hop - 0.3, 'svist', -0.3).hear(hop + 0.6, 'zblunk', 0.2).hear(name - 0.05, 'cink').hear(name + 0.12, 'cink', 0.3);
    return s.shot((t) => {
      g.userData.play(t + 1.6, pop); const k = smooth(hop - 0.45, hop + 0.65, t); L.forEach((o, i) => { const f = i === 0 ? 1 : i === 6 ? smooth(0.93, 1, k) : 0; o.userData.fill(f); o.userData.pulse(sick.includes(i) ? 0.6 * bell(t, i ? hop + 0.75 : hop - 0.4, 0.3) : 0); if (i === 3 || i === 4) { o.userData.dot(pop(t, name - 0.1 + (i - 3) * 0.15, 0.5) * (t > name - 0.12 ? 1 : 0)); } });
      const a = V(-2.6, 1.8, 0.5), b = V(0.6, -1.8, 0.5); ball.position.set(0.55 + mix(a.x, b.x, k), mix(a.y, b.y, k) + 0.5 * Math.sin(Math.PI * k), 0.5 + 2.1 * Math.sin(Math.PI * k)); ball.visible = k > 0.01 && k < 0.97; ball.scale.setScalar(1 + 0.6 * Math.sin(Math.PI * k)); return [mix(12, 11.6, t / len), mix(-7, 7, t / len), 3, [0, 0, 0]];
    });
  },

  /** V každé generaci někdo */
  kazda(cue, len) {
    const s = stage('sky', { reach: 9, blur: 0.07, seed: 4 }), T = three(), g = pedigree(T.people, T.lines); g.position.x = 0.55; const L = g.userData.list, e = cue('kazde'), name = cue('dominantni'), gen = [[1], [2, 3], [5, 7]]; s.add(g); gen.forEach((_, i) => s.hear(e - 0.3 + i * 0.32, 'zblunk', (i - 1) / 3)); s.hear(name, 'cink');
    return s.shot((t) => { g.userData.play(t + 1.6, pop); L.forEach((o, i) => { const r = gen.findIndex((x) => x.includes(i)), at = e - 0.35 + r * 0.32; o.userData.fill(r < 0 ? 0 : smooth(at, at + 0.3, t)); const b = r < 0 ? 0 : bell(t, at + 0.25, 0.2) + 0.8 * bell(t, name + 0.3 + r * 0.12, 0.2); o.userData.pulse(0.7 * b); o.scale.multiplyScalar(1 + 0.16 * b); }); return [mix(12, 11.6, t / len), mix(-7, 7, t / len), 3, [0, 0, 0]]; });
  },

  /** Hlavně kluci, přes mámu: chromozom X */
  kluci(cue, len) {
    const s = stage('sky', { reach: 9, blur: 0.07, seed: 5 }), T = family([[-1.3, 'm'], [1.3, 'f']], [[-3.3, 'f'], [-1.1, 'm'], [1.1, 'f'], [3.3, 'm']], 1.35, -1.35, -0.6, -0.4), g = pedigree(T.people, T.lines, { size: 1.08 }), L = g.userData.list, boys = cue('kluci'), mum = cue('mamu'), x = cue('iks'), X = glyph('X', '#f0468f', { size: 1.05, depth: 0.24, puff: 0.09 }), go = [seed(0.14), seed(0.14)]; s.add(g, X, ...go); s.hear(boys, 'zblunk', -0.3).hear(boys + 0.18, 'zblunk', 0.4).hear(mum - 0.4, 'svist', 0.2).hear(x, 'rozkvet', 0.3);
    return s.shot((t) => {
      g.userData.play(t + 0.5, pop); L.forEach((o, i) => { const j = [3, 5].indexOf(i), at = boys - 0.15 + 0.18 * j; o.userData.fill(j < 0 ? 0 : smooth(at, at + 0.3, t)); o.userData.pulse(j < 0 ? 0 : 0.6 * bell(t, at + 0.3, 0.3) + 0.5 * bell(t, mum + 0.6, 0.3)); }); L[1].userData.dot(smooth(mum - 0.45, mum - 0.1, t)); L[1].userData.pulse(0.7 * bell(t, mum, 0.35) + 0.5 * bell(t, x + 0.2, 0.35));
      go.forEach((m, i) => along(m, [[1.3, 1.1], [1.3, 1.35], [0, 1.35], [0, 0], [i ? 3.3 : -1.1, 0], [i ? 3.3 : -1.1, -1.3]], smooth(mum - 0.35 + i * 0.1, mum + 0.6 + i * 0.1, t))); X.position.set(3.15, 1.4 + 0.05 * Math.sin(t * 2), 0.5); X.scale.setScalar(pop(t, x - 0.15, 0.7)); X.rotation.y = 0.3 * Math.sin(t * 1.5); X.visible = t > x - 0.2; return [mix(12, 11.6, t / len), mix(-6, 6, t / len), 3, [0, 0, 0]];
    });
  },

  /** Bratranec a sestřenice se stejnou skrytou chybou */
  pribuzni(cue, len) {
    const s = stage('sky', { reach: 9, blur: 0.06, seed: 6 }), y = [2.15, 0.75, -0.65, -2.05], P = [{ x: -0.8, y: y[0], sex: 'm' }, { x: 0.8, y: y[0], sex: 'f' }, { x: -1.7, y: y[1], sex: 'm' }, { x: 1.7, y: y[1], sex: 'f' }, { x: -1.7, y: y[2], sex: 'f' }, { x: 1.7, y: y[2], sex: 'm' }, { x: 0, y: y[3], sex: 'm' }].map((p, i) => ({ ...p, at: [0, 0.08, 0.3, 0.38, 0.6, 0.68, 1.0][i] })), h = 1.45, g = pedigree(P, [[-0.8, y[0], 0.8, y[0], 0.05], [0, y[0], 0, h, 0.2], [0, h, -1.7, h, 0.25], [0, h, 1.7, h, 0.25], [-1.7, h, -1.7, y[1], 0.3], [1.7, h, 1.7, y[1], 0.3], [-1.7, y[1], -1.7, y[2], 0.5], [1.7, y[1], 1.7, y[2], 0.5], [-1.7, y[2] + 0.09, 1.7, y[2] + 0.09, 0.8], [-1.7, y[2] - 0.09, 1.7, y[2] - 0.09, 0.8], [0, y[2], 0, y[3], 0.95]], { size: 0.8 }), L = g.userData.list, same = cue('stejne'), kids = cue('deti'), risk = cue('riziko'), a = [0, 1].map(() => seed(0.12)), b = [0, 1].map(() => seed(0.12)); s.add(g, ...a, ...b); s.hear(same - 0.5, 'svist').hear(same + 0.4, 'lup', -0.3).hear(same + 0.5, 'lup', 0.3).hear(kids - 0.1, 'svist').hear(risk, 'zblunk');
    return s.shot((t) => {
      g.userData.play(t + 0.6, pop); const k = smooth(same - 0.6, same + 0.5, t), q = smooth(kids - 0.35, risk - 0.05, t), f = smooth(risk - 0.1, risk + 0.3, t); [0, 1].forEach((i) => { const S = i ? 1 : -1; along(a[i], [[0.8, y[0] - 0.1], [0.8, y[0]], [0, y[0]], [0, h], [S * 1.7, h], [S * 1.7, y[1]], [S * 1.7, y[2] - 0.15]], k); along(b[i], [[S * 1.7, y[2]], [0, y[2]], [0, y[3] - 0.1]], q); }); L[1].userData.dot(smooth(same - 1.0, same - 0.7, t)); [2, 3].forEach((i) => L[i].userData.dot(smooth(0.8, 0.86, k))); [4, 5].forEach((i) => { L[i].userData.dot(smooth(0.96, 1, k)); L[i].userData.pulse(0.6 * bell(t, same + 0.6, 0.3)); });
      L[6].userData.fill(f); L[6].userData.pulse(0.8 * bell(t, risk + 0.3, 0.35)); L[6].scale.multiplyScalar(1 + 0.25 * bell(t, risk + 0.3, 0.3)); return [mix(12.4, 12, t / len), mix(-6, 6, t / len), 2, [0, 0.05, 0]];
    });
  },

  /** Hádanka s pauzou na přemýšlení */
  detektiv(cue, len) {
    const s = stage('sky', { reach: 9, blur: 0.07, seed: 7 }), T = riddle(), g = pedigree(T.people, T.lines, { size: 1.08 }), L = g.userData.list, look = lens(1.05), end = cue('konec'), Q = glyph('?', '#ff9a1f', { size: 1.25, depth: 0.32, puff: 0.11 }), dots = [0, 1, 2].map((i) => { const m = orb(0.17, '#ffc21f', {}, 14); m.position.set(3.55, 0.35 - i * 0.55, 0.4); s.add(m); return m; }), hint = arrow(0.7, '#ff9a1f', 0.08); g.position.x = -0.75; s.add(g, look, Q, hint); hint.visible = false; [0, 1, 2].forEach((i) => s.hear(end + 0.25 + i * 0.95, 'tikot', 0.3, 0.8)); s.hear(cue('tobe'), 'lup', 0.4);
    return s.shot((t) => {
      g.userData.play(t + 0.2, pop); L[3].userData.fill(smooth(0.9, 1.3, t)); L[3].userData.pulse(0.35 + 0.35 * Math.sin(t * 4)); Q.position.set(3.55, 1.35 + 0.1 * Math.sin(t * 2.2), 0.4); Q.scale.setScalar(pop(t, cue('tobe') - 0.2, 0.8)); Q.rotation.set(0, 0.45 * Math.sin(t * 1.6), 0.08 * Math.sin(t * 2.4)); dots.forEach((m, i) => { m.scale.setScalar(Math.max(1e-4, pop(t, end - 0.2 + i * 0.08, 0.5) * (1 - smooth(end + 0.9 + i * 0.95, end + 1.15 + i * 0.95, t)))); m.visible = t > end - 0.25; });
      const u = (t - 0.6) * 0.8, path = [[-2.15, 1.15], [0.65, 1.15], [1.65, -1.25], [-0.75, -1.25], [-3.15, -1.25]], n = path.length, i = Math.floor(Math.max(0, u)) % n, f = smooth(0.45, 1, Math.max(0, u) % 1), p = path[i], q = path[(i + 1) % n]; look.position.set(mix(p[0], q[0], f) + 0.05 * Math.sin(t * 3), mix(p[1], q[1], f) + 0.05 * Math.cos(t * 2.7), 0.95); look.scale.setScalar(1.05 * pop(t, 0.4, 0.7)); return [mix(12, 11.7, t / len), mix(-4, 4, t / len), 3, [0.1, -0.05, 0]];
    });
  },

  /** Řešení: oba rodiče nesou skrytou chybu */
  odpoved(cue, len) {
    const s = stage('sky', { reach: 9, blur: 0.07, seed: 7 }), T = riddle(-3), g = pedigree(T.people, T.lines, { size: 1.08 }), L = g.userData.list, well = cue('zdravi'), ill = cue('nemocne'), name = cue('recesivne'), go = [0, 1].map(() => seed(0.14)), two = [0, 1].map((i) => { const m = orb(0.13, RED, { at: [i ? 0.17 : -0.17, -0.24, 0.24], scale: [1, 1, 0.6] }, 12); m.material.userData.u.uPulse.value = 0.4; L[3].add(m); return m; }), halo = glow('#ffd98a', 0.9); s.add(g, halo, ...go); s.hear(well, 'cink', -0.2).hear(ill, 'zblunk').hear(name - 0.6, 'svist').hear(name + 0.35, 'rozkvet');
    return s.shot((t) => {
      const c = smooth(0, 0.6, t); g.position.x = mix(-0.75, 0, c); g.userData.play(t, pop); L[3].userData.fill(1); [0, 1].forEach((i) => { L[i].userData.pulse(0.8 * bell(t, well + 0.25, 0.3)); L[i].scale.multiplyScalar(1 + 0.14 * bell(t, well + 0.25, 0.25)); L[i].userData.dot(smooth(name - 1.0, name - 0.65, t)); const S = i ? 1 : -1; along(go[i], [[S * 1.4, 0.95], [S * 1.4, 1.15], [0, 1.15], [0, -1.35]], smooth(name - 0.7, name + 0.3, t)); }); const b = bell(t, ill + 0.25, 0.28) + bell(t, name + 0.55, 0.35); L[3].userData.pulse(0.7 * b); L[3].scale.multiplyScalar(1 + 0.2 * b);
      two.forEach((m, i) => { const k = pop(t, name + 0.25 + i * 0.1, 0.5); m.visible = t > name + 0.22; m.scale.set(k, k, 0.6 * k); }); const h = smooth(name + 0.2, name + 0.6, t); halo.position.set(0, -1.25, -0.6); halo.scale.setScalar(Math.max(0.001, 5 * h * (1 + 0.05 * Math.sin(t * 4)))); halo.visible = h > 0.01; return [mix(11.7, 10.8, t / len), mix(4, -3, t / len), 3, [mix(0.1, 0, c), -0.05, 0]];
    });
  },
});
