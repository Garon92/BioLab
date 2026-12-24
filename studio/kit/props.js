import * as THREE from 'three';
import { glow } from './materials.js';
import { V, ball, group, mesh, mix, sculpt, smooth } from './shapes.js';
import { box, clay, glassy, glyph, lathe, orb, rod, steel, wire } from './things.js';

const C = (c) => new THREE.Color(c), TAU = Math.PI * 2;
const mat = (c, extra) => (c.isMaterial ? c : clay(c, extra));
/** Přebarví plastelínu za běhu */
export const dye = (m, color) => { const u = m.userData.u; m.color.set(color); u.uVary.value.set(color).lerp(C('#ffffff'), 0.18); u.uGlow.value.set(color).lerp(C('#ffffff'), 0.3); };
/** Nafouknutý plochý tvar podle obrysu */
export const puffy = (draw, depth, color, { puff = 0.05, seg = 20, ...o } = {}) => { const s = new THREE.Shape(); draw(s); const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelSize: puff, bevelThickness: puff, bevelSegments: 5, curveSegments: seg }); g.translate(0, 0, -depth / 2); return mesh(g, mat(color), o); };

/** Ozubené kolo; otáčí se kolem osy z */
export function gear(r = 0.6, color = '#ffb21f', n = 10) {
  const body = clay(color), g = new THREE.Group(), disc = lathe([[0, -0.12], [r, -0.12], [r + 0.02, 0], [r, 0.12], [0, 0.12]], body, 40); disc.rotation.x = Math.PI / 2;
  g.add(disc, orb(r * 0.28, '#fff6ea', { at: [0, 0, 0.1], scale: [1, 1, 0.5] }, 10));
  for (let i = 0; i < n; i++) { const a = (i / n) * TAU, t = box(r * 0.34, r * 0.34, 0.24, body, 0.04, { at: [Math.cos(a) * r * 1.08, Math.sin(a) * r * 1.08, 0] }); t.rotation.z = a; g.add(t); }
  g.userData = { body, r, dye: (c) => dye(body, c) }; return g;
}

/** Květina: bloom(0…1) rozevře okvětní lístky; hlava je v počátku, stonek dolů */
export function flower({ color = '#f0455a', size = 1, stem = 2.2, petals = 8 } = {}) {
  const g = new THREE.Group(), head = new THREE.Group(), body = clay(color), green = clay('#35a85a'), list = [];
  for (let i = 0; i < petals; i++) { const a = (i / petals) * TAU, p = mesh(sculpt(ball(0.42, 16), (q) => 0.05 * Math.cos(q.x * 9)), body, { scale: [0.72, 1.15, 0.36] }), h = new THREE.Group(); p.position.y = 0.55; h.rotation.z = a; h.add(p); head.add(h); list.push(h); }
  head.add(orb(0.34, '#ffd23f', { at: [0, 0, 0.12], scale: [1, 1, 0.6] }), ...Array.from({ length: 14 }, (_, i) => orb(0.045, '#e8941a', { at: [Math.cos(i * 2.4) * 0.26 * Math.sqrt(i / 14), Math.sin(i * 2.4) * 0.26 * Math.sqrt(i / 14), 0.32] }, 5)));
  const leaf = (s, y) => orb(0.42, green, { at: [s * 0.42, y, 0], scale: [1.15, 0.38, 0.2], turn: [0, 0, s * 0.55] }, 12);
  g.add(wire([[0, -0.1, -0.08], [0.05, -stem * 0.5, -0.05], [0, -stem, 0]], 0.075, green), leaf(1, -stem * 0.55), leaf(-1, -stem * 0.72), head); g.scale.setScalar(size);
  g.userData = { head, body, dye: (c) => dye(body, c), bloom(k) { list.forEach((h) => { h.scale.setScalar(mix(0.35, 1, k)); h.children[0].rotation.x = mix(-1.1, 0, k); }); } }; return g;
}

/** Motýl čelem k nám; flap(0…1) sklopí křídla */
export function butterfly({ a = '#ff9a1f', b = '#f0455a', size = 1 } = {}) {
  const g = new THREE.Group(), top = clay(a), low = clay(b), side = (s) => { const w = new THREE.Group(); w.add(puffy((p) => { p.moveTo(0, 0); p.bezierCurveTo(0.2, 0.7, 0.75, 1.15, 1.25, 1.0); p.bezierCurveTo(1.55, 0.75, 1.2, 0.05, 0, -0.08); }, 0.06, top, { puff: 0.05 }), puffy((p) => { p.moveTo(0, -0.05); p.bezierCurveTo(0.7, -0.05, 1.05, -0.35, 0.85, -0.75); p.bezierCurveTo(0.6, -1.05, 0.15, -0.7, 0, -0.1); }, 0.06, low, { puff: 0.05 }), orb(0.15, '#fff6ea', { at: [0.88, 0.62, 0.08], scale: [1, 1, 0.4] }, 10), orb(0.1, '#fff6ea', { at: [0.58, -0.48, 0.08], scale: [1, 1, 0.4] }, 8)); w.scale.x = s; const h = new THREE.Group(); h.add(w); g.add(h); return h; }, L = side(-1), R = side(1);
  g.add(orb(0.13, '#4a3a55', { scale: [0.9, 3.2, 0.9] }, 14), orb(0.16, '#4a3a55', { at: [0, 0.5, 0.02] }, 12), ...[-1, 1].map((s) => wire([[s * 0.04, 0.6, 0], [s * 0.14, 0.86, 0.02], [s * 0.3, 0.98, 0.02]], 0.022, '#4a3a55', { steps: 14, sides: 8 }))); g.scale.setScalar(size);
  g.userData = { top, low, dye: (x, y) => { dye(top, x); dye(low, y); }, flap(k) { L.rotation.y = 1.15 * k; R.rotation.y = -1.15 * k; } }; return g;
}

/** Mince se dvěma stranami jiné barvy; líc míří k nám (+z) */
export function coin({ size = 1, front = '#f0468f', back = '#fff1d6', rim = '#ffc93a', mark } = {}) {
  const g = new THREE.Group(), edge = lathe([[0.86, -0.11], [0.98, -0.11], [1.03, -0.05], [1.03, 0.05], [0.98, 0.11], [0.86, 0.11]], steel(rim, { roughness: 0.3 }), 56), F = clay(front), B = clay(back), f = lathe([[0, -0.02], [0.88, -0.02], [0.88, 0.05], [0, 0.07]], F, 48), b = lathe([[0, -0.07], [0.88, -0.05], [0.88, 0.02], [0, 0.02]], B, 48);
  F.side = B.side = THREE.DoubleSide; [edge, f, b].forEach((m) => { m.rotation.x = Math.PI / 2; g.add(m); });
  if (mark) mark.forEach((c, i) => { if (!c) return; const s = glyph(c, i ? '#8a6b3a' : '#fff6ea', { size: 0.85, depth: 0.06, puff: 0.04 }); s.position.z = i ? -0.1 : 0.1; if (i) s.rotation.y = Math.PI; g.add(s); });
  g.scale.setScalar(size); g.userData = { F, B }; return g;
}

/** Slunce s paprsky */
export function sun(size = 1) { const g = new THREE.Group(), rays = new THREE.Group(), body = clay('#ffc21f', { inner: 0.25, rim: 0.7 }), halo = glow('#ffdf7a', 0.7); for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU, r = orb(0.2, '#ff9a1f', { at: [Math.cos(a) * 1.32, Math.sin(a) * 1.32, 0], scale: [i % 2 ? 1.5 : 1.0, 0.55, 0.5], turn: [0, 0, a] }, 10); rays.add(r); } halo.scale.setScalar(4.4); g.add(rays, orb(0.95, body, {}, 26), halo); g.scale.setScalar(size); g.userData = { rays, body, halo }; return g; }

/** Zlatá koruna */
export function crown(size = 1) { const gold = steel('#ffc62e', { roughness: 0.22, side: THREE.DoubleSide }), g = group(lathe([[0.72, 0], [0.8, 0], [0.84, 0.06], [0.86, 0.42], [0.8, 0.44], [0.76, 0.1], [0.72, 0]], gold, 56)); for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU, x = Math.cos(a) * 0.82, z = Math.sin(a) * 0.82; const c = mesh(new THREE.ConeGeometry(0.24, 0.52, 18), gold, { at: [x, 0.62, z] }); g.add(c, orb(0.09, i % 2 ? '#f0455a' : '#2f8cf5', { at: [x, 0.92, z] }, 10), orb(0.07, i % 2 ? '#35c46a' : '#f0468f', { at: [x * 1.04, 0.2, z * 1.04] }, 8)); } g.scale.setScalar(size); return g; }

/** Jablko */
export function apple(size = 1, color = '#e8353f') { const g = group(mesh(sculpt(ball(0.7, 26), (p) => { const r = Math.hypot(p.x, p.z); return -0.28 * Math.exp(-((r / 0.24) ** 2)) * Math.sign(p.y) * Math.sign(p.y) + 0.03 * Math.cos(Math.atan2(p.x, p.z) * 5); }), clay(color, { vary: C('#ffb84a'), varyAmount: 0.5 })), wire([[0, 0.38, 0], [0.03, 0.66, 0], [0.14, 0.9, 0]], 0.045, '#7a4a28', { steps: 14, sides: 10 }), orb(0.24, '#4cc46a', { at: [0.3, 0.78, 0], scale: [1.2, 0.45, 0.25], turn: [0, 0, 0.5] }, 10)); g.scale.setScalar(size); return g; }

/** Figurka jako z Člověče, nezlob se: jedna geometrie pro mnoho kusů */
export const pawnGeo = (seg = 20) => { const p = [[0, 0], [0.4, 0], [0.46, 0.05], [0.44, 0.14], [0.34, 0.24], [0.2, 0.52], [0.15, 0.78], [0.22, 0.84]]; for (let i = 0; i <= 12; i++) { const a = mix(-1.05, Math.PI / 2, i / 12); p.push([Math.max(0, Math.cos(a) * 0.3), 1.1 + Math.sin(a) * 0.3]); } return new THREE.LatheGeometry(p.map(([x, y]) => new THREE.Vector2(x, y)), seg); };
export const pawn = (color, size = 1) => { const body = clay(color), g = group(mesh(pawnGeo(32), body)); g.scale.setScalar(size); g.userData = { body, dye: (c) => dye(body, c) }; return g; };

/** Obláček kouře nebo páry: puff(u) 0…1 */
export function smoke(color = '#8b93a5', n = 7, size = 0.28) { const g = new THREE.Group(), m = glassy(color, 0.55, { roughness: 0.7, clearcoat: 0 }), list = Array.from({ length: n }, (_, i) => { const b = mesh(ball(1, 10), m, { cast: false }); b.userData = { d: (i / n) * 0.5, x: Math.sin(i * 2.4) * 0.4, s: 0.6 + 0.5 * Math.abs(Math.sin(i * 1.7)) }; g.add(b); return b; }); g.userData.puff = (u) => list.forEach((b) => { const k = Math.min(1, Math.max(0, (u - b.userData.d) / 0.5)); b.visible = k > 0.01 && k < 0.99; b.position.set(b.userData.x * k, 1.5 * k, 0); b.scale.setScalar(Math.max(1e-3, size * b.userData.s * Math.sin(Math.PI * k) ** 0.7)); }); g.userData.puff(0); return g; }
/** Značka v rodokmenu: f = kolečko, m = čtvereček; fill(k) vybarví, dot(k) ukáže skrytou chybu */
export function member({ sex = 'f', size = 1 } = {}) {
  const g = new THREE.Group(), color = sex === 'f' ? '#ff6457' : '#3483f2', plate = clay('#fffaf2'), rim = clay(color), disc = (r, a, b, m) => { const d = lathe([[0, a], [r - 0.04, a], [r, a + 0.04], [r, b - 0.04], [r - 0.04, b], [0, b]], m, 48); d.rotation.x = Math.PI / 2; return d; };
  g.add(...(sex === 'f' ? [disc(0.6, -0.12, 0.08, rim), disc(0.47, 0, 0.13, plate)] : [box(1.12, 1.12, 0.2, rim, 0.09), box(0.86, 0.86, 0.12, plate, 0.05, { at: [0, 0, 0.08] })]));
  const eyes = [-1, 1].map((k) => { const e = new THREE.Group(); e.add(orb(0.12, '#ffffff', { scale: [1, 1.15, 0.55] }, 12), orb(0.062, '#2b2740', { at: [0.01, 0, 0.055], scale: [1, 1.2, 0.6] }, 8), orb(0.02, new THREE.MeshBasicMaterial({ color: new THREE.Color(2, 2, 2) }), { at: [-0.012, 0.03, 0.1] }, 5)); e.position.set(k * 0.15, 0.1, 0.16); g.add(e); return e; }), dot = orb(0.12, '#e01f3d', { at: [0, -0.21, 0.15], scale: [1, 1, 0.6] }, 12); dot.visible = false; g.add(dot);
  g.scale.setScalar(size); g.userData = { color, sex, eyes, dotAt: V(0, -0.21, 0.2), body: rim, plate, fill(k) { dye(plate, C('#fffaf2').lerp(C(color), k)); }, pulse(k) { rim.userData.u.uPulse.value = k; plate.userData.u.uPulse.value = 0.4 * k; }, dot(k) { dot.visible = k > 0.01; dot.scale.set(Math.max(1e-3, k), Math.max(1e-3, k), 0.6 * Math.max(1e-3, k)); dot.material.userData.u.uPulse.value = 0.4; }, wink(t, seed = 0) { const y = (t + seed * 0.77) % 2.9 < 0.12 ? 0.1 : 1; eyes.forEach((e) => { e.scale.y = y; }); } };
  return g;
}
/** Rodokmen: people = [{ x, y, sex, at }], lines = [[x1, y1, x2, y2, at]]; play(t) nechá vyrůst čáry a naskákat členy */
export function pedigree(people, lines, { size = 0.9 } = {}) {
  const g = new THREE.Group(), list = people.map((p) => { const m = member({ sex: p.sex, size }); m.position.set(p.x, p.y, 0); m.userData.p = p; g.add(m); return m; }), bars = lines.map(([a, b, c, d, at = 0]) => { const L = Math.hypot(c - a, d - b), h = new THREE.Group(); h.add(rod([0, 0, 0], [L, 0, 0], 0.05, steel('#d3dbe6'))); h.position.set(a, b, -0.12); h.rotation.z = Math.atan2(d - b, c - a); h.userData = { at }; g.add(h); return h; });
  g.userData = { list, bars, play(t, spring) { bars.forEach((h) => { const k = smooth(h.userData.at, h.userData.at + 0.35, t); h.scale.x = Math.max(1e-3, k); h.visible = k > 0.001; }); list.forEach((m, i) => { m.scale.setScalar(size * spring(t, m.userData.p.at ?? 0, 0.6)); m.userData.wink(t, i); m.position.y = m.userData.p.y + 0.02 * Math.sin(t * 1.7 + i); }); } };
  return g;
}
/** Cigareta podél osy x, žhavý konec vpravo */
export function cigarette(size = 1) { const ember = clay('#ff5a1f', { inner: 0.5 }), g = group(rod([-0.95, 0, 0], [0.75, 0, 0], 0.17, '#fffdf8'), rod([-1.5, 0, 0], [-0.9, 0, 0], 0.178, '#f0a04b'), orb(0.165, ember, { at: [0.8, 0, 0], scale: [0.7, 1, 1] }, 12), orb(0.16, '#8f95a3', { at: [0.7, 0, 0], scale: [0.9, 1.02, 1.02] }, 12)); g.scale.setScalar(size); g.userData = { ember }; return g; }
/** Slunečník */
export function parasol(size = 1, stick = 1.9, a = '#f0455a', b = '#fff6ea') { const g = new THREE.Group(); for (let i = 0; i < 12; i++) { const w = mesh(new THREE.SphereGeometry(1.3, 8, 14, (i / 12) * TAU, TAU / 12, 0, Math.PI * 0.42), clay(i % 2 ? b : a, { side: THREE.DoubleSide }), { scale: [1, 0.72, 1] }); g.add(w); } g.add(rod([0, -stick, 0], [0, 0.95, 0], 0.05, '#c98a4c'), orb(0.09, '#ffc21f', { at: [0, 1.0, 0] }, 8)); g.scale.setScalar(size); return g; }
/** Lupa, střed skla v počátku */
export function lens(size = 1) { const g = group(mesh(new THREE.TorusGeometry(0.72, 0.09, 16, 56), steel('#cfd7e2')), mesh(new THREE.CircleGeometry(0.7, 48), glassy('#dff1ff', 0.18), { cast: false }), rod([0.55, -0.55, 0], [1.25, -1.25, 0], 0.13, '#8a5a3a')); g.scale.setScalar(size); return g; }
export { V, smooth };
