import * as THREE from 'three';
import { film } from '../film.js';
import { mito, xchrom } from '../kit/bio.js';
import { egg } from '../kit/cell.js';
import { traveller } from '../kit/division.js';
import { pop, stream } from '../kit/fx.js';
import { cat, donut } from '../kit/more.js';
import { FAMILY, person } from '../kit/person.js';
import { dye, lens } from '../kit/props.js';
import { V, ball, clamp, mix, smooth } from '../kit/shapes.js';
import { alive, bell, stage } from '../kit/stage.js';
import { dna, letters } from '../kit/strand.js';
import { arrow, bulb, glyph, orb } from '../kit/things.js';
import { bubble, gloss, many } from '../kit/toys.js';
import text from './zajimavosti.text.json';

const PINK = '#f0468f', BLUE = '#4f7df6', FIRE = '#f58a25', DARK = '#4a3f55';
const GREAT = { ...FAMILY.babicka, hair: '#ffffff', top: '#7a5cf0', eyes: '#4a7fc0', glasses: false }, ELDER = { ...FAMILY.deda, hair: '#ffffff', moustache: '#ffffff', top: '#7a5cf0', brows: '#f1f1f6', glasses: true };
const X = (o = {}) => traveller({ kin: 'mamaDeda', length: 1.1, seed: 3, ...o }, { radius: 0.2, detail: 0.6 });

export default film(text, {
  /** Mitochondrie jde po ženské linii */
  mitochondrie(cue, len) {
    const s = stage('sky', { reach: 10, blur: 0.09 }), looks = [FAMILY.dite, FAMILY.mama, FAMILY.babicka, GREAT], ps = looks.map((o) => { const p = person(o); s.add(p); return p; }), ms = looks.map((_, i) => { const m = mito({ size: 0.46, open: true }); m.rotation.set(0.5, 0.3 * (i % 2 ? 1 : -1), 0.25); s.add(m); return m; }), X0 = (i) => 3.2 - i * 3.1, start = [0.02, cue('mame'), cue('mame', 2), cue('porad')], runs = [1, 2, 3].map((i) => { const r = stream(V(X0(i) + 0.5, -1.05, 0.95), V(X0(i - 1) - 0.35, -1.25, 0.95), '#19c9b0', { lift: 1.5, n: 22, seed: i }); s.add(r); return r; });
    s.hear(cue('mitochondrie') + 0.1, 'bublani', 0.3, 0.6); [1, 2, 3].forEach((i) => s.hear(start[i] - 0.1, 'lup', 0.3 - i * 0.25).hear(start[i] + 0.35, 'jiskry', 0.3 - i * 0.2, 0.7));
    return s.shot((t) => {
      ps.forEach((p, i) => { const S = i ? 1.02 : 0.88; p.position.set(X0(i), i ? -0.1 : -0.6, -0.2 * i); p.rotation.y = i ? 0.28 : -0.2; p.scale.setScalar(Math.max(1e-4, S * pop(t, start[i] - 0.35, 0.7))); p.visible = t > start[i] - 0.36; alive(p, t, i, { x: i ? 0.7 : -0.6, y: i ? -0.15 : 0.1, lift: 0.4 }); });
      ms.forEach((m, i) => { const at = i ? start[i] - 0.05 : 0.35; m.position.set(X0(i) + (i ? 0 : 0.02), (i ? -1.62 : -1.88) + 0.03 * Math.sin(t * 2.2 + i), 1.0 - 0.2 * i); m.scale.setScalar(Math.max(1e-4, 0.4 * pop(t, at, 0.7) * (1 + 0.25 * bell(t, (start[i + 1] ?? 99) + 0.75, 0.2)))); m.visible = t > at; m.rotation.y = 0.35 * Math.sin(t * 1.4 + i); });
      runs.forEach((r, i) => r.userData.run((t - start[i + 1] - 0.15) / 1.0)); const far = smooth(start[2] - 0.6, start[2] + 0.4, t) * 0.55 + smooth(start[3] - 0.5, start[3] + 0.6, t) * 0.45, mum = smooth(start[1] - 0.6, start[1] + 0.2, t); return [mix(mix(8.8, 10.6, mum), 14.4, far), mix(-4, 4, t / len), 3, [mix(mix(3.2, 1.65, mum), -1.45, far), mix(-0.55, -0.35, far), 0]];
    });
  },

  /** Y z otce na syna, dcera ho nedostane */
  ypsilon(cue, len) {
    const s = stage('sky', { reach: 9, blur: 0.09, seed: 2 }), looks = [FAMILY.deda, FAMILY.tata, FAMILY.dite], ps = looks.map((o) => { const p = person(o); s.add(p); return p; }), ys = looks.map(() => { const g = glyph('Y', BLUE, { size: 0.72, depth: 0.2, puff: 0.07 }); s.add(g); return g; }), go = [0, cue('jde') + 0.25, cue('syna') + 0.05], P = [[-3.3, -0.15], [0, -0.1], [3.2, -0.6]], runs = [0, 1].map((i) => { const r = stream(V(P[i][0] + 0.3, 1.75, 0.6), V(P[i + 1][0] - 0.2, P[i + 1][1] + 1.75, 0.6), BLUE, { lift: 0.5, n: 20, seed: i + 2 }); s.add(r); return r; });
    s.hear(cue('ypsilon'), 'cink', -0.4).hear(go[1] - 0.4, 'svist').hear(go[1], 'zblunk').hear(go[2] - 0.4, 'svist', 0.3).hear(go[2], 'rozkvet', 0.4);
    return s.shot((t) => { ps.forEach((p, i) => { p.position.set(P[i][0], P[i][1] - 0.25, -0.1); p.rotation.y = [0.3, 0, -0.3][i]; p.scale.setScalar((i === 2 ? 0.86 : 0.98) * pop(t, 0.02 + i * 0.1, 0.7)); alive(p, t, i + 1, { x: [0.6, 0.5, -0.5][i], y: 0.25, lift: 0.9 * smooth(go[i] - 0.1, go[i] + 0.3, t) }); }); ys.forEach((g, i) => { const at = i ? go[i] - 0.15 : 0.35; g.position.set(P[i][0], P[i][1] + 1.72 + 0.05 * Math.sin(t * 2 + i), 0.3); g.scale.setScalar(Math.max(1e-4, pop(t, at, 0.6))); g.visible = t > at; g.rotation.y = 0.4 * Math.sin(t * 1.5 + i); }); runs.forEach((r, i) => r.userData.run((t - go[i + 1] + 0.7) / 0.9)); return [mix(12.2, 11.8, t / len), mix(-6, 6, t / len), 3, [0, 0.12, 0]]; });
  },

  /** Kočka a dvě její buňky: v každé vypnutý jiný X */
  kocka(cue, len) {
    const s = stage('sky', { reach: 9, blur: 0.09, seed: 3 }), c = cat({ size: 0.92 }), cell2 = cue('bunka'), off = cue('vypnula'), Q = glyph('?', '#ff9a1f', { size: 1.1, depth: 0.28, puff: 0.1 }), two = [0, 1].map((i) => { const g = new THREE.Group(), b = bubble(1.3, i ? '#8d7aa8' : '#ffb27a', i ? '#efe6ff' : '#fff0e0'), a = X(), d = X({ seed: 5 }); [a, d].forEach((m, j) => { dyeAll(m, j ? DARK : FIRE); }); g.add(b, a, d); g.userData = { on: i ? d : a, off: i ? a : d }; s.add(g); return g; }), links = [0, 1].map((i) => { const r = stream(i ? V(-1.5, 1.35, 0.6) : V(-1.35, -0.85, 0.7), V(1.0, i ? 1.2 : -1.35, 0.4), i ? DARK : FIRE, { lift: 0.3, n: 18, seed: i + 4 }); s.add(r); return r; });
    s.add(c, Q); s.hear(0.2, 'lup').hear(cue('rezave'), 'cink', -0.2, 0.6).hear(cue('cerne'), 'cink', 0.2, 0.6).hear(cell2 - 0.4, 'svist').hear(cell2, 'zblunk', 0.4).hear(cell2 + 0.2, 'zblunk', 0.4).hear(off + 0.15, 'cvak', 0.4).hear(off + 0.4, 'cvak', 0.5);
    return s.shot((t) => {
      const k = smooth(cell2 - 0.7, cell2 + 0.1, t); c.position.set(mix(0, -2.75, k), 0.72, 0); c.scale.setScalar(0.92 * pop(t, 0.02, 0.8)); c.rotation.y = mix(0, 0.25, k); c.userData.tail(t); c.userData.wink(bell(t, 1.1, 0.07) + bell(t, cell2 + 0.6, 0.07)); c.userData.head.rotation.z = 0.1 * Math.sin(t * 1.4); Q.position.set(2.2, 1.2 + 0.08 * Math.sin(t * 2), 0); Q.scale.setScalar(Math.max(1e-4, pop(t, 0.4, 0.7) * (1 - k))); Q.visible = k < 0.98; Q.rotation.y = 0.5 * Math.sin(t * 1.6);
      two.forEach((g, i) => { const at = cell2 - 0.15 + i * 0.2, q = smooth(off - 0.05 + i * 0.25, off + 0.5 + i * 0.25, t), { on, off: dead } = g.userData, side = i ? 1 : -1; g.position.set(2.35, i ? 1.32 : -1.32, 0); g.scale.setScalar(Math.max(1e-4, 0.98 * pop(t, at, 0.8))); g.visible = t > at; on.userData.pose({ x: mix(side * 0.42, side * 0.3, q), y: 0.02 * Math.sin(t * 2), turn: 0.08 * Math.sin(t * 1.7 + i), open: 1, size: mix(0.92, 1.12, q) }); on.userData.pulse(0.45 * q * (0.7 + 0.3 * Math.sin(t * 4))); dead.userData.pose({ x: mix(-side * 0.42, -side * 0.72, q), y: -0.3 * q, turn: 0.9 * q, open: 1 - 0.75 * q, size: mix(0.92, 0.42, q) }); dyeAll(dead, new THREE.Color(i ? FIRE : DARK).lerp(new THREE.Color('#aab4c4'), q)); });
      links.forEach((r, i) => r.userData.run((t - cell2 + 0.45 - i * 0.2) / 1.0)); return [mix(9.6, 11.6, k), mix(-5, 5, t / len), 3, [mix(0.35, 0.1, k), 0, 0]];
    });
  },

  /** Lupa ukáže mozaiku buněk na tváři */
  mozaika(cue, len) {
    const s = stage('sky', { reach: 8, blur: 0.09, seed: 4 }), w = person(FAMILY.mama), g = new THREE.Group(), glass = lens(1.35), R = 0.93, pts = []; for (let y = -7; y <= 7; y++) for (let x = -7; x <= 7; x++) { const px = (x + (y & 1 ? 0.5 : 0)) * 0.172, py = y * 0.15; if (Math.hypot(px, py) < R - 0.05) pts.push([px, py]); }
    const dots = many(ball(0.1, 10), gloss(), pts.length), back = orb(0.94, '#ffe3d6', { at: [0, 0, -0.12], scale: [1, 1, 0.1] }, 26), hide = cue('neni'); pts.forEach(([x, y], i) => { const n = Math.sin(x * 4.1 + 1.3) + Math.sin(y * 4.7 - x * 2.2) + 0.5 * Math.sin((x + y) * 7); dots.userData.tint(i, n > 0.1 ? '#f0468f' : '#8a63e8'); }); g.add(back, dots, glass); s.add(w, g); s.hear(cue('mozaika'), 'kousky').hear(cue('zena'), 'cink').hear(hide - 0.1, 'svist', 0.4);
    return s.shot((t) => { w.position.set(-0.6, -0.35, 0); w.scale.setScalar(1.28 * pop(t, 0.02, 0.7)); const k = smooth(0.15, 0.8, t), out = smooth(hide - 0.15, hide + 0.6, t); alive(w, t, 1, { x: mix(0.5, 0, out), y: 0, lift: 0.7 * out }); const wob = 0.55 * Math.sin((t - 0.8) * 1.5); g.position.set(mix(mix(5.5, 0.25 + wob * 0.7, k), 5.8, out), mix(-0.25 + 0.35 * Math.cos((t - 0.8) * 1.1), 0.7, out), 1.9); g.rotation.z = 0.06 * Math.sin(t * 2); pts.forEach(([x, y], i) => { dots.userData.set(i, [x, y, 0.02], 1 + 0.12 * Math.sin(t * 4 + x * 5 + y * 4)); }); return [mix(9.6, 8.8, t / len), mix(-4, 4, t / len), 3, [mix(0.2, -0.3, out), -0.05, 0]]; });
  },

  /** Jedno vajíčko → stejní, dvě → jako sourozenci */
  dvojcata(cue, len) {
    const s = stage('sky', { reach: 10, blur: 0.08, seed: 5 }), two = cue('dvou'), same = cue('stejnou'), sib = cue('jini'), split = cue('jednoho') + 0.35, E = [0, 1, 2, 3].map((i) => { const e = egg({ radius: 0.62, seed: i < 2 ? 2 : i + 3 }); s.add(e); return e; }), looks = [FAMILY.dite, FAMILY.dite, { ...FAMILY.dite, hair: '#d9a441', top: '#35b0c9', eyes: '#4a7fc0' }, FAMILY.sestra], ps = looks.map((o) => { const p = person(o); s.add(p); return p; }), ds = [0, 1, 2, 3].map((i) => { const d = dna({ n: 9, seq: letters(9, i < 2 ? 7 : 11 + i * 4), colors: [['#f0468f', '#4f7df6'], ['#f0468f', '#4f7df6'], ['#ff9a1f', '#23b5d8'], ['#8a63e8', '#35c46a']][i] }); s.add(d); return d; });
    s.hear(0.15, 'lup').hear(split, 'zblunk', -0.2).hear(same - 0.2, 'cink', -0.3).hear(same, 'cink', -0.1).hear(two, 'lup', 0.2).hear(two + 0.15, 'lup', 0.4).hear(sib, 'cink', 0.4);
    return s.shot((t) => {
      const c = smooth(two - 0.75, two + 0.05, t), sp = smooth(split - 0.2, split + 0.45, t), S = mix(1.18, 0.86, c), base = mix(0, -2.65, c);
      [0, 1].forEach((i) => { const side = i ? 1 : -1, x = base + side * mix(0, mix(1.55, 1.12, c), sp); E[i].position.set(x, mix(0.1, 1.65, smooth(split + 0.1, split + 0.7, t)), 0.2); E[i].scale.setScalar(Math.max(1e-4, S * pop(t, 0.02, 0.8) * mix(1.5, 0.8, sp))); E[i].visible = i === 0 || sp > 0.02; const at = split + 0.45 + i * 0.1, p = ps[i]; p.position.set(base + side * mix(1.55, 1.12, c), mix(-0.85, -0.75, c), 0); p.scale.setScalar(Math.max(1e-4, 0.86 * S * pop(t, at, 0.7))); p.visible = t > at; alive(p, t, 0, { x: -side * 0.5, y: 0, lift: 0.6 }); });
      [2, 3].forEach((i) => { const side = i === 3 ? 1 : -1, x = 2.65 + side * 1.12, at = two - 0.1 + (i - 2) * 0.15, p = ps[i], q = at + 0.55; E[i].position.set(x, mix(0.1, 1.65, smooth(at + 0.25, at + 0.8, t)), 0.2); E[i].scale.setScalar(Math.max(1e-4, 0.69 * pop(t, at, 0.7))); E[i].visible = t > at; p.position.set(x, -0.75, 0); p.scale.setScalar(Math.max(1e-4, 0.74 * pop(t, q, 0.7))); p.visible = t > q; alive(p, t, i, { x: -side * 0.5, y: 0, lift: 0.6 }); });
      ds.forEach((d, i) => { const at = i < 2 ? same - 0.35 + i * 0.12 : sib - 0.35 + (i - 2) * 0.12, side = i % 2 ? 1 : -1, x = i < 2 ? base + side * mix(1.55, 1.12, c) : 2.65 + side * 1.12; d.position.set(x, mix(-2.05, -1.95, c) + 0.02 * Math.sin(t * 2), 1.15); d.scale.setScalar(Math.max(1e-4, 0.28 * S * pop(t, at, 0.6))); d.visible = t > at; d.userData.pose({ phase: 0.8 * t }); }); return [mix(10.6, 12.2, c), mix(-4, 4, t / len), 3, [0, 0, 0]];
    });
  },

  /** Polovina, čtvrtina, osmina */
  puleni(cue, len) {
    const s = stage('sky', { reach: 10, blur: 0.08, seed: 6 }), looks = [FAMILY.dite, FAMILY.tata, FAMILY.deda, ELDER], ps = looks.map((o) => { const p = person(o); s.add(p); return p; }), at = [0.15, cue('puli') - 0.35, cue('deda') - 0.05, cue('pradeda')], part = [1, 1 / 2, 1 / 4, 1 / 8], rings = looks.map(() => { const d = donut(['#ff9a1f', '#f2f6fd'], { R: 0.62, r: 0.2 }); s.add(d); return d; }), labels = ['', '1/2', '1/4', '1/8'].map((x) => { if (!x) return null; const g = glyph(x, '#ff7a1f', { size: 0.34, depth: 0.08, puff: 0.03 }); s.add(g); return g; }), gos = [0, 1, 2].map(() => { const a = arrow(0.62, '#ffffff', 0.065); s.add(a); return a; }), X0 = (i) => -3.9 + i * 2.6;
    at.forEach((q, i) => s.hear(q, i ? 'zblunk' : 'lup', (i - 1.5) / 2));
    return s.shot((t) => { ps.forEach((p, i) => { p.position.set(X0(i), i ? -1.0 : -1.35, 0); p.scale.setScalar(Math.max(1e-4, (i ? 0.86 : 0.76) * pop(t, i ? at[i] - 0.3 : 0.02, 0.7))); p.visible = t > (i ? at[i] - 0.3 : 0); p.rotation.y = -0.12 * (i - 1.5); alive(p, t, i, { x: (1.5 - i) * 0.25, y: 0.35, lift: 0.5 }); rings[i].position.set(X0(i), 1.45 + 0.04 * Math.sin(t * 1.8 + i), 0.1); rings[i].scale.setScalar(Math.max(1e-4, pop(t, at[i] - 0.05, 0.6))); rings[i].visible = t > at[i] - 0.05; const f = part[i], k = smooth(at[i], at[i] + 0.6, t), v = i ? mix(part[i - 1], f, k) : 1; rings[i].userData.set([v, 1 - v + 1e-4]); rings[i].rotation.y = 0.18 * Math.sin(t * 1.3 + i); if (labels[i]) { labels[i].position.set(X0(i), 1.45 + 0.04 * Math.sin(t * 1.8 + i), 0.22); labels[i].scale.setScalar(Math.max(1e-4, pop(t, at[i] + 0.25, 0.6))); labels[i].visible = t > at[i] + 0.22; } }); gos.forEach((a, i) => { const q = at[i + 1] - 0.2; a.position.set(X0(i) + 0.98, 1.45, 0); a.scale.setScalar(Math.max(1e-4, pop(t, q, 0.5))); a.visible = t > q; }); return [mix(13.4, 13, t / len), mix(-4, 4, t / len), 3, [0, 0, 0]]; });
  },

  /** Jeden gen svítí jen od mámy, druhý jen od táty */
  otisk(cue, len) {
    const s = stage('sky', { reach: 9, blur: 0.08, seed: 7 }), M = person(FAMILY.mama), D = person(FAMILY.tata), mum = cue('mamy'), dad = cue('taty'), from = cue('prisly'), lamps = [0, 1, 2, 3].map((i) => { const b = bulb({ color: i % 2 ? '#7fa2ff' : '#ff86bd', size: 1.25 }); s.add(b); return b; }), tags = [0, 1, 2, 3].map((i) => { const g = new THREE.Group(), m = orb(0.26, i % 2 ? BLUE : PINK, { scale: [1, 1, 0.5] }, 16); const e = [-1, 1].map((q) => orb(0.045, '#ffffff', { at: [q * 0.09, 0.05, 0.13] }, 8)); g.add(m, ...e); s.add(g); return g; }), gene = [0, 1].map((r) => { const d = dna({ n: 11, seq: letters(11, 4 + r * 5), colors: r ? ['#23b5d8', '#19c9b0'] : ['#ffb21f', '#ff7a3c'] }); s.add(d); return d; });
    s.add(M, D); s.hear(cue('pamatuje'), 'cink').hear(from, 'cvak', -0.3).hear(from + 0.15, 'cvak', 0.3).hear(mum, 'rozkvet', -0.3).hear(dad, 'rozkvet', 0.3);
    return s.shot((t) => {
      [M, D].forEach((p, i) => { const S = i ? 1 : -1; p.position.set(S * 3.75, -0.45, -0.3); p.rotation.y = -S * 0.35; p.scale.setScalar(0.98 * pop(t, 0.02 + i * 0.1, 0.7)); alive(p, t, i + 1, { x: -S * 0.6, y: 0.1, lift: 0.8 * bell(t, (i ? dad : mum) + 0.4, 0.6) }); });
      lamps.forEach((b, i) => { const row = i < 2 ? 0 : 1, side = i % 2 ? 1 : -1, y = row ? -1.75 : 0.45, on = row === 0 ? (i === 0 ? smooth(mum - 0.1, mum + 0.2, t) : 0) : i === 3 ? smooth(dad - 0.1, dad + 0.2, t) : 0; b.position.set(side * 1.05, y, 0.3); b.scale.setScalar(1.25 * pop(t, 0.15 + i * 0.08, 0.6)); b.userData.on(on * (0.92 + 0.08 * Math.sin(t * 7))); tags[i].position.set(side * 1.05, y - 0.12, 0.72); tags[i].scale.setScalar(Math.max(1e-4, pop(t, from - 0.15 + (i % 2) * 0.15, 0.5))); tags[i].visible = t > from - 0.16 + (i % 2) * 0.15; tags[i].position.x += 0; });
      gene.forEach((d, i) => { d.position.set(0, i ? -0.2 - 1.55 - 0.36 : 0.09, -0.35); d.scale.setScalar(0.42 * pop(t, 0.1, 0.7)); d.userData.pose({ phase: 0.5 * t + i }); }); return [mix(11.8, 11.4, t / len), mix(-5, 5, t / len), 3, [0, 0, 0]];
    });
  },
});
function dyeAll(m, c) { m.traverse((o) => { if (o.material?.userData?.u?.uVary) dye(o.material, c); }); }
