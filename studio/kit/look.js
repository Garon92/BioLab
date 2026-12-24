import * as THREE from 'three';
import { Set3D } from '../engine.js';
import { chromosome } from './chromosome.js';
import { helix } from './dna.js';
import { V, mix } from './shapes.js';

export function chromozom() {
  const s = new Set3D({ tint: '#f7b7a4', back: ['#ffeadf', '#f9c3ad', '#f3a78f'], fov: 26 });
  const a = chromosome({ pieces: [{ to: 1, kin: 'mamaBabicka' }], seed: 2 }), b = chromosome({ pieces: [{ to: 0.62, kin: 'mamaDeda' }, { to: 1, kin: 'mamaBabicka' }], seed: 2 });
  a.position.x = -0.75; b.position.x = 0.75;
  a.rotation.z = 0.12; b.rotation.z = -0.1;
  const c = chromosome({ pieces: [{ to: 1, kin: 'tataDeda' }], seed: 5 });
  c.position.set(3.2, 1, -5);
  const d = chromosome({ pieces: [{ to: 1, kin: 'tataBabicka' }], seed: 7 });
  d.position.set(-3.6, -1, -5);
  s.scene.add(a, b, c, d);
  s.aperture = 0.16;
  s.onUpdate = (t) => { s.aim(8, 6 * Math.sin(t * 0.4), 6); a.rotation.y = t * 0.3; b.rotation.y = 1 - t * 0.3; };
  return s;
}
export function dna() {
  const s = new Set3D({ tint: '#b9a4f2', back: ['#efe6ff', '#cbb8f7', '#a68df0'], fov: 28 });
  const h = helix({ curve: (t) => V(mix(-6, 6, t), mix(-1.6, 1.6, t) + Math.sin(t * 6) * 0.25, Math.cos(t * 5) * 1.2), size: 0.95 });
  s.scene.add(h);
  s.aperture = 0.2;
  s.onUpdate = (t) => { s.aim(8.5, 10 * Math.sin(t * 0.3), 8); };
  return s;
}
export { THREE };
import { cell, egg, sperm } from './cell.js';
export function bunka() {
  const s = new Set3D({ tint: '#9fe6d6', back: ['#e6fbf4', '#a9ecdc', '#6fd3c9'], fov: 28 });
  const c = cell();
  s.scene.add(c);
  [[-6.5, 1.8, -7, 5], [6.8, -1.6, -6, 8], [5.5, 3.4, -9, 9]].forEach(([x, y, z, seed]) => { const o = cell({ radius: 1.5, seed, full: false }); o.position.set(x, y, z); s.scene.add(o); });
  s.aperture = 0.2;
  s.onUpdate = (t) => { s.aim(14, 8 * Math.sin(t * 0.3), 6); };
  return s;
}
export function vajicko() {
  const s = new Set3D({ tint: '#f6b79c', back: ['#ffe9db', '#fbc4a8', '#f09c86'], fov: 28 });
  const e = egg({ radius: 2 });
  e.position.x = 1.9;
  s.scene.add(e);
  const sp = [[-1.6, 0.9, 0.4, -0.25], [-2.2, -0.15, 0.9, 0.05], [-1.7, -1.35, 0.2, 0.3]].map(([x, y, z, r], i) => { const q = sperm({ size: 0.95, seed: i * 2 }); q.position.set(x, y, z); q.rotation.z = r; s.scene.add(q); return q; });
  s.aperture = 0.14;
  s.onUpdate = (t) => { sp.forEach((q) => q.userData.swim(t)); s.aim(9.5, 6 * Math.sin(t * 0.3), 4); };
  return s;
}
import { FAMILY, blinks, person } from './person.js';
export function rodina() {
  const s = new Set3D({ tint: '#ffd9b8', back: ['#fff3e4', '#ffd7b0', '#f7b79a'], fov: 26, reach: 6 });
  const m = person(FAMILY.mama), d = person(FAMILY.tata), k = person(FAMILY.dite);
  m.position.set(-1.55, 0.6, -0.6); m.rotation.y = 0.25; d.position.set(1.6, 0.95, -0.8); d.rotation.y = -0.25; k.position.set(0, -0.95, 0.9); k.scale.setScalar(0.88);
  s.scene.add(m, d, k);
  s.aperture = 0.12;
  s.onUpdate = (t) => { [m, d, k].forEach((p, i) => p.userData.look({ x: 0.1 * Math.sin(t + i), blink: blinks(t, i) })); s.aim(11.6, 5 * Math.sin(t * 0.3), 3, [0, -0.15, 0]); };
  return s;
}
export function prarodice() {
  const s = new Set3D({ tint: '#ffd9b8', back: ['#fff3e4', '#ffd7b0', '#f7b79a'], fov: 26, reach: 6 });
  [['babicka', -2.6], ['deda', 0], ['sestra', 2.6]].forEach(([n, x]) => { const p = person(FAMILY[n]); p.position.set(x, 0.4, 0); s.scene.add(p); });
  s.aperture = 0.1;
  s.onUpdate = () => s.aim(13.5, 0, 3, [0, -0.2, 0]);
  return s;
}
