import * as THREE from 'three';
import { film } from '../film.js';
import { duo, machine } from '../kit/bio.js';
import { pop, stream } from '../kit/fx.js';
import { V, ball, clamp, mix, smooth } from '../kit/shapes.js';
import { bell, stage } from '../kit/stage.js';
import { RISE, dna } from '../kit/strand.js';
import { clock, tile } from '../kit/things.js';
import { gloss, many } from '../kit/toys.js';
import text from './replikace.text.json';

const BLUE = ['#2f7de8', '#35b8ee'], GOLD = '#ffb21f', K = 0.62;
const enzyme = (color, size, seed) => machine(color, { size, seed });

export default film(text, {
  /** Buňka před dělením opíše celou DNA */
  opis(cue, len) {
    const s = stage('sky', { reach: 8, blur: 0.12 }), c = duo({ radius: 2.35, color: '#8fd0ff', edge: '#f0faff' }), two = [0, 1].map((i) => dna({ n: 14, colors: i ? [GOLD, '#ff8f1f'] : BLUE, seed: 3 })), copy = cue('opsat');
    two.forEach((d) => d.scale.setScalar(0.4)); s.add(c, ...two); s.hear(copy - 0.2, 'svist').hear(copy + 0.5, 'cink');
    return s.shot((t) => {
      const k = smooth(copy - 0.35, copy + 0.75, t), part = smooth(copy + 0.35, len + 0.3, t); c.userData.split(0.34 * part); c.rotation.z = 0.05 * Math.sin(t);
      two.forEach((d, i) => { d.userData.pose({ phase: t * 0.8 + i }); d.rotation.z = Math.PI / 2 + 0.12 * Math.sin(t * 0.9 + i); d.position.set((i ? 1 : -1) * (0.62 * k + 0.55 * part), 0.05 * Math.sin(t * 1.3 + i), i ? 0.02 : 0); d.visible = !i || k > 0.02; if (i) d.scale.setScalar(0.4 * Math.max(0.01, k)); });
      return [mix(10.2, 9.6, t / len) + 1.3 * part, mix(-7, 6, t / len), 4, [0, 0, 0]];
    });
  },

  /** Rozepne ji jako zip */
  zip(cue, len) {
    const s = stage('sky', { reach: 10, blur: 0.12, seed: 2 }), d = dna({ n: 40, colors: BLUE, seed: 4 }), m = enzyme(GOLD, 1.25, 3), go = cue('rozepne') - 0.25;
    d.scale.setScalar(K); m.scale.setScalar(K); s.add(d, m); s.hear(go, 'zip').hear(go + 0.75, 'zip', 0.3).hear(go - 0.35, 'lup', -0.4);
    return s.shot((t) => {
      const f = mix(3, 31, smooth(go - 0.6, len + 0.5, t)); d.userData.fork({ fork: f, spread: 1.75 }); m.position.copy(d.userData.at(f)).multiplyScalar(K); m.rotation.set(t * 2.2, 0.3, 0.2 * Math.sin(t * 3)); m.scale.setScalar(K * (1 + 0.05 * Math.sin(t * 17)));
      const at = m.position.x * 0.55; return [mix(12.4, 11, t / len), mix(-13, 9, t / len), 7, [at, 0, 0]];
    });
  },

  /** Písmena dosedají: A k T, G k C */
  pismena(cue, len) {
    const s = stage('sky', { reach: 10, blur: 0.1, seed: 3 }), d = dna({ n: 34, colors: BLUE, copy: true, parts: 1, fresh: GOLD, seed: 6 }), fill = cue('pribudou'), pairs = [['A', 'T', cue('te')], ['G', 'C', cue('ce')]].map(([a, b, at], i) => { const g = [tile(a), tile(b)]; s.add(...g); s.hear(at, 'cvak', i ? 0.4 : -0.4); return { g, at }; });
    d.scale.setScalar(K); s.add(d); for (let i = 0; i < 16; i++) s.hear(fill - 0.5 + i * 0.09, 'tik', (i - 8) / 10, 0.45);
    return s.shot((t) => {
      const n = clamp((t - fill + 0.7) / 0.075, 0, 33), up = smooth(pairs[0].at - 1.1, pairs[0].at - 0.5, t);
      d.userData.fork({ fork: 60, reach: 1, spread: 1.55, lag: 0, twist2: smooth(fill + 1.4, len + 0.4, t) * 0.0, a2: n > 0.3 ? [0, n] : undefined, b2: n > 0.3 ? [[0, n]] : [], showA2: (i) => pop(t, fill - 0.7 + i * 0.075, 0.45), showB2: (i) => pop(t, fill - 0.7 + i * 0.075, 0.45) });
      d.position.set(0, 0.3 * up, -2.6 * up); d.rotation.x = 0.06 * Math.sin(t);
      pairs.forEach(({ g, at }, j) => { const join = smooth(at - 0.3, at + 0.12, t), x = j ? 1.9 : -1.9; g.forEach((m, i) => { const side = i ? 1 : -1; m.scale.setScalar(1.12 * pop(t, at - (i ? 0.75 : 1.0), 0.6)); m.position.set(x + side * mix(1.15, 0.5, join), 0.05 * Math.sin(t * 2 + j), 2.1); m.rotation.y = -side * 0.35 * (1 - join); m.userData.shine(0.6 * bell(t, at + 0.2, 0.25)); }); });
      return [mix(13, 11.4, t / len), mix(8, -7, t / len), 5, [0, 0, 0], mix(13, 9.6, up)];
    });
  },

  /** Jedna strana plynule, druhá po kouscích */
  smer(cue, len) {
    const s = stage('sky', { reach: 11, blur: 0.1, seed: 4 }), P = 4, d = dna({ n: 44, colors: BLUE, copy: true, parts: P, fresh: GOLD, seed: 8 }), zip = enzyme(GOLD, 1.2, 3), top = enzyme('#f0468f', 0.95, 5), low = enzyme('#8a63e8', 0.95, 7), smooth1 = cue('plynule'), bits = cue('kouscich'), glue = cue('slepi');
    d.scale.setScalar(K); [zip, top, low].forEach((m) => m.scale.setScalar(K)); s.add(d, zip, top, low);
    const sparks = [0, 1, 2].map((i) => { const x = stream(V(0, 0, 0), V(0, 0.9, 0.6), '#ffe27a', { lift: 0.3, n: 14, seed: i + 2, size: 0.045 }); s.add(x); s.hear(glue + i * 0.16, 'cvak', i / 3 - 0.3); return x; });
    s.hear(0.2, 'zip', 0, 0.7).hear(smooth1, 'svist', 0.2, 0.7); for (let i = 0; i < 4; i++) s.hear(bits - 0.5 + i * 0.28, 'lup', (i - 2) / 4);
    const T = 8; // písmen na kousek
    return s.shot((t) => {
      const f = mix(9, 37, smooth(0, glue, t)), a2 = Math.max(0.2, f - 4), done = f - 7, b2 = [];
      for (let i = 0; i < P; i++) { const from = i * T, to = from + T - 1, start = from + T + 1.5; const k = clamp((f - 5 - start + 6) / 6); if (k > 0) { const join = smooth(glue + i * 0.16 - 0.15, glue + i * 0.16 + 0.1, t); b2.push([mix(to, from, k) - (i ? join : 0), to]); } }
      d.userData.fork({ fork: f, spread: 1.75, lag: 7, reach: 7, a2: [0, a2], b2 });
      const P0 = d.userData.at(f).multiplyScalar(K); zip.position.copy(P0); zip.rotation.x = t * 3;
      const open = (x) => smooth(0, 7, f - x) * 1.75; top.position.copy(d.userData.at(a2)).multiplyScalar(K); top.position.y += open(a2) * K; top.position.z = 0.2; top.rotation.set(t * 2, t, 0);
      const cur = b2[b2.length - 1], x = cur ? cur[0] : 1, busy = cur ? 1 - smooth(0.0, 0.4, 0.4 - (x - (b2.length - 1) * T)) : 0; low.visible = !!cur; low.position.copy(d.userData.at(Math.max(0, x))).multiplyScalar(K); low.position.y -= open(x) * K; low.position.z = 0.25; low.rotation.set(-t * 2, t, 0); low.scale.setScalar(K * (1 - smooth(glue + 0.3, glue + 0.7, t)));
      sparks.forEach((q, i) => { q.position.copy(d.userData.at((i + 1) * T - 0.5)).multiplyScalar(K); q.position.y -= 1.75 * K - 0.2; q.userData.run(clamp((t - glue - i * 0.16) / 0.9)); });
      return [mix(13.6, 12.4, t / len), mix(-6, 6, t / len), 6, [mix(-3.2, 1.0, smooth(0, glue, t)), 0, 0]];
    });
  },

  /** Dvě stejné: půlka stará, půlka nová */
  dve(cue, len) {
    const s = stage('sky', { reach: 9, blur: 0.12, seed: 5 }), two = [[BLUE[0], GOLD], [GOLD, BLUE[1]]].map((colors) => dna({ n: 26, colors, seed: 9 })), old = cue('starou'), fresh = cue('novou'), same = cue('dve');
    two.forEach((d) => { d.scale.setScalar(0.68); s.add(d); }); s.hear(same - 0.2, 'svist').hear(old, 'lup', -0.3).hear(fresh, 'cink', 0.3);
    return s.shot((t) => {
      const k = smooth(same - 0.5, same + 0.4, t); two.forEach((d, i) => { const u = d.userData; u.pose({ phase: 0.9 * t }); d.position.set(0, (i ? -1 : 1) * mix(0.35, 1.28, k), 0); d.rotation.z = (i ? -1 : 1) * 0.04 * Math.sin(t); const [o, n] = i ? [u.B, u.A] : [u.A, u.B]; o.userData.hose.mesh.material.userData.u.uPulse.value = 0.75 * bell(t, old + 0.3, 0.4); n.userData.hose.mesh.material.userData.u.uPulse.value = 0.75 * bell(t, fresh + 0.3, 0.4); });
      return [mix(12.6, 10.8, t / len), mix(-9, 8, t / len), 4, [0, 0, 0]];
    });
  },

  /** Kontrola: jedna chyba na miliardu */
  kontrola(cue, len) {
    const s = stage('sky', { reach: 10, blur: 0.12, seed: 6 }), d = dna({ n: 30, colors: [BLUE[0], GOLD], seed: 12 }), m = enzyme(GOLD, 1.25, 3), check = cue('kontroluje'), one = cue('jedna'), N = 2600, dots = many(ball(0.075, 4), gloss(), N), bad = 15, field = new THREE.Group(); d.scale.setScalar(0.78); m.scale.setScalar(0.7); field.add(dots); s.add(d, m, field); for (let i = 0; i < N; i++) dots.userData.tint(i, i % 3 ? '#4d9cf2' : '#6fb4f8');
    const cols = 80, rows = Math.ceil(N / cols), hot = 15 * cols + 47, letter = d.userData.other[bad]; s.hear(0.9, 'chyba', -0.1, 0.7).hear(check + 0.25, 'cvak').hear(check + 0.4, 'cink').hear(one, 'lup', 0.2).hear(one + 0.1, 'jiskry', 0.2, 0.6);
    return s.shot((t) => {
      const go = smooth(one - 1.15, one - 0.4, t), x = mix(4, bad, smooth(0.2, check + 0.2, t)) + 16 * smooth(check + 0.75, check + 2, t), fixed = t > check + 0.3; d.visible = m.visible = go < 0.98; field.visible = go > 0.01;
      if (d.visible) { d.userData.pose({ phase: 0.55 + 0.1 * Math.sin(t) }); d.position.set(0, 5.5 * go, 0); d.userData.B.userData.paint(bad, fixed ? letter : '#3a3f55', fixed ? 1.2 * bell(t, check + 0.6, 0.35) : 0); m.position.set((x - 14.5) * RISE * 0.78, 5.5 * go, 0.35); m.rotation.set(t * 2, 0.4, 0); m.scale.setScalar(0.7 * (1 + 0.07 * Math.sin(t * 20) * bell(t, check + 0.15, 0.3))); }
      if (field.visible) { const wave = one - 0.9; for (let i = 0; i < N; i++) { const c = i % cols, r = Math.floor(i / cols), h = i === hot; dots.userData.set(i, [(c - cols / 2) * 0.24, (rows / 2 - r) * 0.24, 0.12 * Math.sin(t * 1.6 + c * 0.2 + r * 0.3) + (h ? 0.25 : 0)], smooth(0, 0.35, t - wave - Math.hypot(c - 40, r - 16) * 0.012) * (h ? 1 + 1.6 * pop(t, one - 0.1, 0.6) : 1)); if (h) dots.userData.tint(i, t > one - 0.1 ? '#f0304a' : '#4d9cf2', t > one - 0.1 ? 1.4 : 1); } field.scale.setScalar(1); }
      return [mix(11, 12, go) - 2.2 * smooth(one, len + 0.3, t), mix(-7, 6, t / len), mix(4, 9, go), [1.5 * smooth(one, len, t), 0.3 * smooth(one, len, t), 0]];
    });
  },

  /** Tisíce míst najednou, za osm hodin hotovo */
  mista(cue, len) {
    const s = stage('sky', { reach: 11, blur: 0.12, seed: 7 }), n = 92, d = dna({ n, colors: BLUE, fresh: GOLD, seed: 14 }), c = clock({ size: 0.95, color: '#ff9a1f' }), begin = cue('tisicich') - 0.3, eight = cue('osm'), done = cue('hotovo'), spots = [5, 21, 37, 53, 69, 85];
    d.scale.setScalar(0.36); c.position.set(0, 1.62, 0.6); s.add(d, c); spots.forEach((x, i) => s.hear(begin + i * 0.09, 'lup', (x - 46) / 50)); s.hear(eight - 0.5, 'tikot').hear(done, 'rozkvet');
    return s.shot((t) => {
      const grow = 12.4 * smooth(begin - 0.2, done - 0.15, t), end = smooth(done - 0.45, len + 0.1, t);
      d.userData.bubbles(spots.map((at, i) => ({ at, w: Math.max(0, grow - 0.3 * ((i * 5) % 6) * (1 - end)) })), { apart: mix(1.45, 2.0, end), curl: end, phase: 0.12 * Math.sin(t) }); d.position.y = -0.95;
      c.scale.setScalar(0.95 * pop(t, begin + 0.5, 0.8)); c.userData.time(8 * smooth(begin + 0.6, eight + 0.35, t)); c.rotation.y = 0.2 * Math.sin(t);
      return [mix(12.8, 11.6, t / len), mix(-10, 8, t / len), 5, [0, 0.35, 0]];
    });
  },
});
