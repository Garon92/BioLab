/** Přehlídka stavebních dílů (jen na zkoušku) */
import { compose } from '../film.js';
import { beads, duo, machine, mito, nucleus, redcell, ribosome, spiky, spool, xchrom, ORANGE } from '../kit/bio.js';
import { V } from '../kit/shapes.js';
import { dna } from '../kit/strand.js';
import { arrow, bulb, car, clock, glyph, tile, toggle } from '../kit/things.js';
import { stage } from '../kit/stage.js';

const row = (s, items, gap, y = 0) => items.forEach((m, i) => { m.position.set((i - (items.length - 1) / 2) * gap, y, 0); s.add(m); });
const shots = {
  a() { const s = stage('lilac', { reach: 9 }), d = dna({ n: 24 }), l = dna({ n: 16, seed: 5 }); d.scale.setScalar(0.8); d.position.y = 1.4; l.position.y = -1.6; l.scale.setScalar(0.8); s.add(d, l); return s.shot((t) => { d.userData.pose({ phase: t }); l.userData.pose({ twist: t / 4 }); return [15, 0, 6]; }); },
  b() { const s = stage('sky', { reach: 9 }), d = dna({ n: 34, colors: ['#2f8cf5', '#23b5e8'], copy: true, parts: 3 }), m = machine('#f3b41f', { size: 1.3 }); d.scale.setScalar(0.62); m.scale.setScalar(0.62); s.add(d, m); return s.shot((t) => { const f = 6 + t * 5; d.userData.fork({ fork: f, spread: 1.7, a2: [0, Math.max(0.1, f - 5)], b2: [[0, Math.max(0.1, f - 12)], [Math.max(0.2, f - 11), Math.max(0.3, f - 6)]] }); m.position.copy(d.userData.at(f)).multiplyScalar(0.62); return [15, 0, 8]; }); },
  c() { const s = stage('peach', { reach: 7 }), x = xchrom({ colors: ORANGE }), y = xchrom({ kin: 'mamaBabicka' }), z = xchrom({ pieces: [[{ to: 0.7, kin: 'tataDeda' }, { to: 1, kin: 'mamaBabicka' }], [{ to: 1, kin: 'tataDeda' }]] }); row(s, [x, y, z], 3); return s.shot((t) => { x.userData.open(t / 3); [x, y, z].forEach((c, i) => { c.rotation.y = 0.4 * Math.sin(t + i); }); return [11.5, 0, 4]; }); },
  d() { const s = stage('mint', { reach: 7 }), c = duo({ radius: 1.9 }), n = [nucleus(0.7), nucleus(0.7)]; s.add(c, ...n); return s.shot((t) => { c.userData.split(t / 3.4); n.forEach((m, i) => { m.position.copy(c.userData.centers[i]); }); return [13, 0, 5]; }); },
  e() { const s = stage('blood', { reach: 7 }), r = [0, 0.35, 0.7, 1].map((k, i) => { const c = redcell({ seed: i }); c.userData.sickle(k); c.rotation.set(0.9, 0, 0.2); return c; }); row(s, r, 2.7); return s.shot((t) => { r.forEach((c, i) => { c.rotation.set(0.9 + 0.2 * Math.sin(t + i), 0, 0.3 * Math.sin(t * 0.7 + i)); }); return [12.5, 0, 0]; }); },
  f() { const s = stage('lilac', { reach: 8 }), b = beads({ n: 9 }), r = ribosome({ size: 0.85 }), w = [spool(0.85), mito({ size: 0.8 }), spiky({ radius: 0.95 }), mito({ open: false, size: 1.1 })]; r.position.set(-4, -0.8, 0); b.position.set(1.6, -1.6, 0); w.forEach((m, i) => { m.position.set(-1.2 + i * 2.35, 1.2, 0); }); s.add(b, r, ...w); return s.shot((t) => { b.userData.place(Array.from({ length: 9 }, (_, i) => V((i - 4) * 0.62, 0.25 * Math.sin(i + t), 0)), 3 + t * 3); r.userData.work(0.5 + 0.5 * Math.sin(t * 6)); return [15, 0, 3]; }); },
  g() { const s = stage('lemon', { reach: 8 }), k = [...'ATGC'].map((c) => tile(c)), w = [bulb(), toggle(), clock({ size: 0.8 }), car(), arrow(1.6, '#3f7fd6'), glyph('X', '#f0468f', { size: 1.1, depth: 0.25, puff: 0.09 }), glyph('Y', '#2f8cf5', { size: 1.1, depth: 0.25, puff: 0.09 })]; row(s, k, 1.3, 1.5); row(s, w, 2, -1); return s.shot((t) => { w[0].userData.on(t > 2 ? 1 : 0); w[1].userData.flip(t > 2 ? 1 : 0); w[2].userData.time(t * 2); k[0].userData.shine(t > 2 ? 0.6 : 0); return [15, -4 + 2 * t, 6]; }); },
};
const scenes = Object.keys(shots).map((id, i) => ({ id, start: i * 4 + 0.32, end: i * 4 + 4, words: [['a', i * 4 + 1, i * 4 + 2]] }));
export default async () => compose({ timing: { scenes, total: 28 }, shots });
