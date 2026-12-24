import * as THREE from 'three';
import { FontLoader } from 'three/examples/jsm/loaders/FontLoader.js';
import { TextGeometry } from 'three/examples/jsm/geometries/TextGeometry.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import bold from 'three/examples/fonts/helvetiker_bold.typeface.json';
import { BASES } from './dna.js';
import { glow, organic } from './materials.js';
import { V, ball, group, mesh, mix, sculpt, tube } from './shapes.js';

const C = (c) => new THREE.Color(c);
/** Hladká lesklá hmota: hračky, písmena, nábytek */
export const clay = (color, extra = {}) => organic({ color, vary: C(color).lerp(C('#ffffff'), 0.18), varyAmount: 0.5, bump: 0, pattern: 2, cavity: 0, scale: 1.3, rim: 0.42, inner: 0.035, roughness: 0.34, clearcoat: 0.75, clearcoatRoughness: 0.22, ...extra });
/** Kov */
export const steel = (color = '#c9d2de', extra = {}) => new THREE.MeshPhysicalMaterial({ color, metalness: 0.92, roughness: 0.24, clearcoat: 0.5, clearcoatRoughness: 0.2, ...extra });
/** Čirý plast nebo sklo bez lomu světla */
export const glassy = (color = '#e8f6ff', opacity = 0.28, extra = {}) => { const m = new THREE.MeshPhysicalMaterial({ color, roughness: 0.06, clearcoat: 1, clearcoatRoughness: 0.04, transparent: true, opacity, depthWrite: false, ...extra }); m.onBeforeCompile = (x) => { x.fragmentShader = x.fragmentShader.replace('#include <opaque_fragment>', 'diffuseColor.a = clamp(diffuseColor.a + .75 * pow(1. - abs(dot(normalize(vViewPosition), normal)), 2.4) + .5 * max(0., max(outgoingLight.r, outgoingLight.b) - 1.), 0., 1.);\n#include <opaque_fragment>'); }; return m; };

export const box = (w, h, d, color, r = Math.min(w, h, d) * 0.3, o = {}) => mesh(new RoundedBoxGeometry(w, h, d, 5, r), typeof color === 'object' && color.isMaterial ? color : clay(color), o);
export const orb = (r, color, o = {}, detail = 18) => mesh(ball(r, detail), typeof color === 'object' && color.isMaterial ? color : clay(color), o);
export const rod = (a, b, r, color, o = {}) => mesh(tube(new THREE.LineCurve3(V(...a), V(...b)), r, { steps: 8, sides: 20, cap: 6 }), typeof color === 'object' && color.isMaterial ? color : clay(color), o);
export const lathe = (pts, color, seg = 48, o = {}) => mesh(new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), seg), typeof color === 'object' && color.isMaterial ? color : clay(color), o);
export const wire = (pts, r, color, { steps = 60, sides = 14, closed = false, flat = 1, ...o } = {}) => mesh(tube(new THREE.CatmullRomCurve3(pts.map((p) => V(...p)), closed, 'centripetal'), r, { steps, sides, cap: closed ? 1 : 5, flat }), typeof color === 'object' && color.isMaterial ? color : clay(color), o);

/** Nafouknuté 3D písmeno, číslo nebo znaménko, vystředěné */
const font = new FontLoader().parse(bold), glyphs = new Map();
export function glyph(text, color = '#fff6ea', { size = 0.6, depth = 0.14, puff = 0.045 } = {}) {
  const key = [text, size, depth, puff].join();
  if (!glyphs.has(key)) { const g = new TextGeometry(text, { font, size, depth, curveSegments: 10, bevelEnabled: true, bevelThickness: puff, bevelSize: puff * 0.8, bevelSegments: 6 }); g.center(); glyphs.set(key, g); }
  return mesh(glyphs.get(key), typeof color === 'object' && color.isMaterial ? color : clay(color, { rim: 0.3 }));
}

/** Dřevěná kostka s písmenem DNA; u.say(písmeno) ji přebarví a přepíše, u.shine svítí */
export function tile(letter, { size = 1 } = {}) {
  const g = new THREE.Group(), body = box(0.86, 0.98, 0.36, BASES[letter] ?? '#b9c2d0', 0.13), sign = {};
  g.add(body); g.scale.setScalar(size);
  const u = { body, letter: null, say(x, color) { u.letter = x; body.material.color.set(color ?? BASES[x] ?? '#b9c2d0'); body.material.userData.u.uGlow.value.set(color ?? BASES[x] ?? '#b9c2d0').lerp(C('#ffffff'), 0.35); body.material.userData.u.uVary.value.copy(body.material.color).lerp(C('#ffffff'), 0.18); Object.values(sign).forEach((s) => { s.visible = false; }); if (x) { sign[x] ??= g.add(glyph(x)) && g.children[g.children.length - 1]; sign[x].position.z = 0.2; sign[x].visible = true; } }, shine: (k) => { body.material.userData.u.uPulse.value = k; } };
  g.userData = u; u.say(letter);
  return g;
}

/** Autíčko na hraní, jede ve směru +x */
export function car(color = '#f0455a') {
  const g = group(box(1.5, 0.42, 0.8, color, 0.18, { at: [0, 0.32, 0] }), box(0.82, 0.4, 0.68, C(color).lerp(C('#ffffff'), 0.12), 0.17, { at: [-0.08, 0.66, 0] }), box(0.5, 0.24, 0.7, '#cfeaff', 0.08, { at: [-0.06, 0.68, 0] }), orb(0.08, '#fff3b8', { at: [0.72, 0.36, 0.24] }, 8), orb(0.08, '#fff3b8', { at: [0.72, 0.36, -0.24] }, 8));
  g.userData.wheels = [[0.45, 0.4], [-0.45, 0.4], [0.45, -0.4], [-0.45, -0.4]].map(([x, z]) => { const w = group(lathe([[0, -0.09], [0.15, -0.09], [0.2, -0.05], [0.2, 0.05], [0.15, 0.09], [0, 0.09]], '#39404e', 24), orb(0.09, '#e9eef5', { scale: [1, 1.25, 1] }, 8), ...[0, 1, 2, 3, 4].flatMap((k) => [1, -1].map((side) => orb(0.024, '#aab6c6', { at: [0.137 * Math.cos(k * 1.2566), 0.086 * side, 0.137 * Math.sin(k * 1.2566)] }, 6)))); w.rotation.x = Math.PI / 2; w.position.set(x, 0.18, z); g.add(w); return w; });
  return g;
}

/** Šipka z plastelíny ve směru +x */
export const arrow = (length = 1.2, color = '#ffffff', r = 0.09) => { const cone = lathe([[0, 0], [r * 2.5, 0], [r * 2.65, r * 0.35], [r * 0.4, r * 4.1], [0, r * 4.4]], color, 28); cone.rotation.z = -Math.PI / 2; cone.position.x = length - r * 4; return group(rod([0, 0, 0], [length - r * 3.6, 0, 0], r, color), cone); };

/** Žárovka: u.on(0…1) */
export function bulb({ color = '#ffd23f', size = 1 } = {}) {
  const lamp = organic({ color: '#e8edf5', glow: color, bump: 0, pattern: 2, cavity: 0, rim: 0.6, roughness: 0.08, clearcoat: 1, clearcoatRoughness: 0.05 }), halo = glow(color, 0.9), dark = C('#aeb7c6'), lit = C(color);
  const glass = mesh(sculpt(ball(0.42, 20), (p) => (p.y < 0 ? -0.35 * p.y * p.y * 1.1 : 0)), lamp, { at: [0, 0.62, 0], scale: [1, 1.1, 1] });
  const g = group(glass, lathe([[0, 0], [0.13, 0], [0.19, 0.05], [0.17, 0.09], [0.2, 0.13], [0.18, 0.17], [0.21, 0.21], [0.2, 0.28], [0, 0.28]], steel('#b9c2cf'), 28), halo);
  halo.position.y = 0.65; g.scale.setScalar(size);
  g.userData.on = (k) => { lamp.color.copy(dark).lerp(lit, k); lamp.userData.u.uPulse.value = 0.85 * k; lamp.userData.u.uVary.value.copy(lamp.color); halo.scale.setScalar(Math.max(0.001, 2.7 * k)); halo.visible = k > 0.01; };
  g.userData.on(0);
  return g;
}

/** Vypínač s páčkou: u.flip(0…1) */
export function toggle({ plate = '#fff6ea', knob = '#f0455a', size = 1 } = {}) {
  const lever = group(rod([0, 0, 0], [0, 0.42, 0.12], 0.085, '#e3e8f0'), orb(0.15, knob, { at: [0, 0.46, 0.13] }, 12)), g = group(box(0.8, 1.15, 0.2, plate, 0.09), box(0.3, 0.5, 0.12, '#8f98a8', 0.05, { at: [0, 0, 0.07] }), lever);
  lever.position.z = 0.12; g.scale.setScalar(size);
  g.userData.flip = (k) => { lever.rotation.x = mix(1.15, 0.12, k) * 1; lever.rotation.z = 0; lever.scale.y = 1; lever.rotation.x = mix(2.6, 0.35, k); };
  g.userData.flip(0);
  return g;
}

/** Hodiny: u.time(hodiny) */
export function clock({ size = 1, color = '#3f7fd6' } = {}) {
  const g = group(lathe([[0, -0.16], [0.9, -0.16], [1.02, -0.1], [1.06, 0], [1.02, 0.12], [0.92, 0.14], [0.9, 0.06], [0, 0.06]], color, 64), lathe([[0, 0.05], [0.9, 0.05], [0.9, 0.07], [0, 0.07]], '#fffaf0', 64));
  g.children.forEach((c) => { c.rotation.x = Math.PI / 2; });
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; g.add(orb(i % 3 ? 0.035 : 0.06, '#6b7690', { at: [Math.sin(a) * 0.74, Math.cos(a) * 0.74, 0.1] }, 6)); }
  const hand = (len, r, c) => { const h = group(rod([0, -0.08, 0], [0, len, 0], r, c)); h.position.z = 0.14; g.add(h); return h; }, big = hand(0.62, 0.035, '#39404e'), small = hand(0.42, 0.05, '#39404e');
  g.add(orb(0.08, '#f0455a', { at: [0, 0, 0.16] }, 10)); g.scale.setScalar(size);
  g.userData.time = (h) => { big.rotation.z = -(h % 1) * Math.PI * 2; small.rotation.z = -((h % 12) / 12) * Math.PI * 2; };
  g.userData.time(0);
  return g;
}

/** Dílek příčky se zuby nebo dírkami: A a G jsou dlouhé, T a C krátké, takže dvojice je vždy stejně široká. side 1 = zuby míří doprava */
export function plug(letter) {
  const long = 'AG'.includes(letter), pins = 'AT'.includes(letter) ? 2 : 3, w = long ? 1.7 : 1.15, side = long ? 1 : -1, g = group(box(w, 1.05, 0.5, BASES[letter], 0.16));
  for (let i = 0; i < pins; i++) { const y = (i - (pins - 1) / 2) * 0.3; g.add(long ? rod([w / 2 - 0.1, y, 0], [w / 2 + 0.24, y, 0], 0.075, '#fff6ea') : orb(0.095, '#39404e', { at: [-w / 2 + 0.005, y, 0], scale: [0.25, 1, 1] }, 10)); }
  const sign = glyph(letter); sign.position.z = 0.27; g.add(sign); g.userData = { w, side };
  return g;
}
