import * as THREE from 'three';
import { membrane, organic } from './materials.js';
import { noise3, rng } from './random.js';
import { V, ball, clamp, group, mesh, mix, popcorn, sculpt, smooth, tube } from './shapes.js';
import { Hose } from './strand.js';
import { box, clay, glassy, glyph, lathe, orb, rod, steel, wire } from './things.js';

const C = (c) => new THREE.Color(c);

/** Průběh po klíčích: track([čas, [čísla]], …)(t) → čísla s měkkým rozjezdem a dojezdem */
export const track = (...keys) => (t) => {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) if (t < keys[i][0]) { const k = smooth(keys[i - 1][0], keys[i][0], t); return keys[i][1].map((v, j) => mix(keys[i - 1][1][j], v, k)); }
  return keys[keys.length - 1][1];
};

/** Mnoho stejných věcí naráz: set(i, [x, y, z], velikost, otočení), tint(i, barva) */
export function many(geometry, material, n) {
  const m = new THREE.InstancedMesh(geometry, material, n), M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = V(), s = V(), c = new THREE.Color();
  m.castShadow = m.receiveShadow = true; m.frustumCulled = false;
  m.userData = { n, set(i, at, size = 1, turn) { q.setFromEuler(e.set(...(turn ?? [0, 0, 0]))); if (typeof size === 'number') s.setScalar(Math.max(1e-4, size)); else s.set(...size); M.compose(p.set(...at), q, s); m.setMatrixAt(i, M); m.instanceMatrix.needsUpdate = true; }, tint(i, x, k = 1) { m.setColorAt(i, c.set(x).multiplyScalar(k)); m.instanceColor.needsUpdate = true; } };
  for (let i = 0; i < n; i++) { m.userData.set(i, [0, 0, 0], 0); m.userData.tint(i, '#ffffff'); }
  return m;
}
/** Lesklý plast pro instance; barvu nad 1 rozsvítí */
export const gloss = (extra = {}) => { const m = new THREE.MeshPhysicalMaterial({ roughness: 0.28, clearcoat: 0.9, clearcoatRoughness: 0.16, ...extra }); m.onBeforeCompile = (x) => { x.fragmentShader = x.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += diffuseColor.rgb * (.06 + .5 * pow(1. - abs(dot(normalize(vViewPosition), normal)), 2.) + 1.1 * max(0., max(diffuseColor.r, max(diffuseColor.g, diffuseColor.b)) - 1.));'); }; return m; };

/** Hejno malých průhledných buněk s jádrem: place(i, [x,y,z], velikost) */
export function cells(n, { color = '#7fe0d2', edge = '#e9fffb', nucleus = '#2f7de8', detail = 9 } = {}) {
  const inst = (m) => { const f = m.vertexShader; m.vertexShader = f; return m; };
  const g = new THREE.Group(), core = many(ball(0.36, 8), gloss(), n), skin = many(ball(1, detail), glassy(color, 0.2, { emissive: C(edge).multiplyScalar(0.12) }), n);
  inst(skin.material); skin.castShadow = false; skin.renderOrder = 5; for (let i = 0; i < n; i++) core.userData.tint(i, nucleus);
  g.add(core, skin);
  g.userData = { n, core, skin, place(i, at, size, nuc = 1) { core.userData.set(i, at, size * nuc); skin.userData.set(i, at, size); }, tint(i, c, k) { core.userData.tint(i, c, k); } };
  return g;
}

/** Domeček: u.roof(barva) přebarví střechu */
export function house({ wall = '#fff1dc', roof = '#f0455a', size = 1, chimney = true } = {}) {
  const roofMat = clay(roof), shape = new THREE.Shape(); shape.moveTo(-0.72, 0); shape.lineTo(0.72, 0); shape.lineTo(0, 0.68); shape.closePath();
  const r = new THREE.ExtrudeGeometry(shape, { depth: 1, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 5 }); r.translate(0, 0, -0.5);
  const g = group(box(1.05, 0.86, 0.86, wall, 0.06, { at: [0, 0.43, 0] }), mesh(r, roofMat, { at: [0, 0.83, 0] }), box(0.26, 0.44, 0.08, '#a8623a', 0.035, { at: [-0.2, 0.24, 0.43] }), box(0.27, 0.27, 0.07, '#ffe07a', 0.03, { at: [0.22, 0.5, 0.43] }), chimney && box(0.17, 0.42, 0.17, '#e9dccb', 0.03, { at: [0.36, 1.26, 0] }));
  g.scale.setScalar(size); g.userData.roof = (c) => { roofMat.color.set(c); roofMat.userData.u.uVary.value.set(c).lerp(C('#ffffff'), 0.18); roofMat.userData.u.uGlow.value.set(c).lerp(C('#ffffff'), 0.3); }; g.userData.shine = (k) => { roofMat.userData.u.uPulse.value = k; };
  return g;
}

/** Kniha: open(0) = zavřená, 1 = otevřená; na stránkách barevné čtverečky písmen */
export function book({ cover = '#d9486a', size = 1, marks = true } = {}) {
  const g = new THREE.Group(), side = (s) => { const h = new THREE.Group(); h.add(box(1.5, 0.09, 2.1, cover, 0.04, { at: [s * 0.77, -0.13, 0] }), box(1.4, 0.2, 1.98, '#fff7e6', 0.05, { at: [s * 0.72, 0.0, 0] })); return h; };
  const L = side(-1), R = side(1), pal = ['#35c46a', '#f0455a', '#ffb21f', '#2f8cf5'], r = rng(4), pages = [];
  if (marks) [[L, -1], [R, 1]].forEach(([h, s]) => { const list = []; for (let y = 0; y < 5; y++) for (let x = 0; x < 5; x++) { const m = box(0.17, 0.05, 0.2, pal[Math.floor(r() * 4)], 0.02, { at: [s * 0.72 + (x - 2) * 0.23, 0.115, (y - 2) * 0.34] }); h.add(m); list.push(m); } pages.push(list); });
  g.add(L, R); g.scale.setScalar(size);
  g.userData = { L, R, pages, open(k) { L.rotation.z = -mix(Math.PI / 2 - 0.0, 0.06, k); R.rotation.z = mix(Math.PI / 2 - 0.0, 0.06, k); }, shine: (i, k) => pages[i]?.forEach((m) => { m.material.userData.u.uPulse.value = k; }) };
  g.userData.open(1);
  return g;
}

/** Dveře v zárubni, výška 4 (= 2 metry na výšku scény) */
export function door({ color = '#3f9fd6', height = 4 } = {}) {
  const g = group(box(1.95, 4, 0.16, color, 0.05, { at: [0, 2, 0] }), box(1.5, 1.45, 0.08, C(color).lerp(C('#ffffff'), 0.14), 0.05, { at: [0, 2.95, 0.08] }), box(1.5, 1.45, 0.08, C(color).lerp(C('#ffffff'), 0.14), 0.05, { at: [0, 1.05, 0.08] }), orb(0.1, steel('#e6c05a'), { at: [0.74, 1.95, 0.2] }), ...[-1, 1].map((s) => box(0.2, 4.22, 0.34, '#fff6ea', 0.05, { at: [s * 1.09, 2.1, 0] })), box(2.38, 0.2, 0.34, '#fff6ea', 0.05, { at: [0, 4.12, 0] }));
  g.scale.setScalar(height / 4); return g;
}

/** Metr na zdi: výška h, dílky po celé délce */
export function ruler({ height = 4, color = '#ffd23f' } = {}) {
  const g = group(box(0.52, height, 0.12, color, 0.05, { at: [0, height / 2, 0] })), n = Math.round(height * 5);
  for (let i = 1; i < n; i++) g.add(box(i % 5 ? 0.16 : 0.3, 0.035, 0.05, '#5b4636', 0.012, { at: [0.26 - (i % 5 ? 0.08 : 0.15) - 0.03, (i / n) * height, 0.06] }));
  return g;
}

/** Nůžky z náhledovky „CRISPR“: ocelové čepele, barevná ucha. snip(0) = zavřené, 1 = otevřené. Hrot míří dolů. */
export function scissors({ size = 1, grip = '#2f8cf5' } = {}) {
  const metal = steel('#dfe6ef', { roughness: 0.18 }), g = new THREE.Group();
  const half = (s) => {
    const blade = new THREE.Shape(); blade.moveTo(-0.15, 0.12); blade.quadraticCurveTo(-0.24, -1.0, 0.0, -2.05); blade.quadraticCurveTo(0.1, -1.1, 0.12, 0.12); blade.closePath();
    const b = new THREE.ExtrudeGeometry(blade, { depth: 0.05, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 4, curveSegments: 24 });
    const h = group(mesh(b, metal, { scale: [s, 1, 1], at: [0, 0, s * 0.055 - 0.025] }), rod([0, 0.05, s * 0.055], [-s * 0.3, 0.72, s * 0.03], 0.1, metal), wire(Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * Math.PI * 2; return [-s * 0.5 + Math.cos(a) * 0.36, 1.18 + Math.sin(a) * 0.48, s * 0.02]; }), 0.105, grip, { closed: true, steps: 70, sides: 18 }));
    return h;
  };
  const a = half(1), b = half(-1); g.add(a, b, orb(0.1, steel('#b9c2cf'), { at: [0, 0.02, 0.12], scale: [1, 1, 0.6] }, 10)); g.scale.setScalar(size);
  g.userData.snip = (k) => { a.rotation.z = -0.42 * k - 0.02; b.rotation.z = 0.42 * k + 0.02; };
  g.userData.snip(0.6);
  return g;
}

/** Kuchařská čepice */
export function chefHat({ size = 1 } = {}) {
  const white = clay('#fffdf6', { roughness: 0.6, clearcoat: 0.15 }), g = group(lathe([[0, 0], [0.62, 0], [0.66, 0.04], [0.68, 0.5], [0.62, 0.56], [0, 0.56]], white));
  for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; g.add(orb(0.42, white, { at: [Math.cos(a) * 0.46, 0.84, Math.sin(a) * 0.46] })); } g.add(orb(0.6, white, { at: [0, 1.0, 0] }));
  g.scale.setScalar(size); return g;
}
/** Stavební helma */
export function helmet({ size = 1, color = '#ffc21f' } = {}) {
  const m = clay(color, { side: THREE.DoubleSide, clearcoat: 1 }), g = group(lathe([[1.28, -0.02], [1.32, 0.02], [1.26, 0.07], [1.02, 0.1], [0.96, 0.42], [0.76, 0.76], [0.42, 0.95], [0, 1.0]], m, 60), wire([[0, 0.14, 1.05], [0, 0.62, 0.92], [0, 1.0, 0.4], [0, 1.08, 0], [0, 1.0, -0.4], [0, 0.62, -0.92], [0, 0.14, -1.05]], 0.1, m));
  g.scale.setScalar(size); return g;
}
/** Visací zámek: lock(0) = otevřený, 1 = zamčený */
export function padlock({ size = 1, color = '#ffc21f' } = {}) {
  const hook = wire([[-0.3, 0, 0], [-0.3, 0.42, 0], [-0.18, 0.66, 0], [0, 0.73, 0], [0.18, 0.66, 0], [0.3, 0.42, 0], [0.3, 0, 0]], 0.075, steel('#cfd7e2')), g = group(hook, box(1.0, 0.82, 0.36, color, 0.13, { at: [0, -0.3, 0] }), orb(0.1, '#5b4636', { at: [0, -0.24, 0.18], scale: [1, 1, 0.4] }, 10), box(0.08, 0.24, 0.05, '#5b4636', 0.02, { at: [0, -0.4, 0.17] }));
  g.scale.setScalar(size); g.userData.lock = (k) => { hook.position.y = mix(0.24, 0.02, k); }; g.userData.lock(1); return g;
}
/** Náplast */
export const plaster = (size = 1) => { const g = group(box(2.1, 0.7, 0.1, '#f2b98a', 0.05), box(0.72, 0.6, 0.13, '#ffe3c8', 0.05)); for (let i = 0; i < 8; i++) g.add(orb(0.035, '#c98a5c', { at: [(i % 4 < 2 ? -1 : 1) * (0.62 + 0.18 * (i % 2)), i < 4 ? 0.14 : -0.14, 0.05] }, 5)); g.scale.setScalar(size); return g; };

/**
 * DNA navinutá na cívky jako na náhledovce „Zapínání genů“. pose(wrap, fold): wrap 0 = rovná nit, 1 = navinutá; fold 0 = korálky v řadě, 1 = smyčky.
 */
export function wound({ n = 6, spoolColor = '#ff7f96', colors = ['#8b3df0', '#4f6df6'], radius = 0.62, gap = 1.95, thick = 0.075, turns = 1.7, make } = {}) {
  const g = new THREE.Group(), STEP = 46, N = (n + 1) * STEP, two = colors.map((c) => new Hose(organic({ color: c, vary: C(c).lerp(C('#ffffff'), 0.25), varyAmount: 0.6, bump: 0, pattern: 2, cavity: 0, rim: 0.9, inner: 0.05, roughness: 0.2, clearcoat: 1 }), { max: N + 2, sides: 9 }));
  const spools = Array.from({ length: n }, (_, i) => { const m = make(radius, spoolColor, i + 2); g.add(m); return m; });
  g.add(...two.map((h) => h.mesh));
  const u = { spools, pose(wrap = 1, { path, tight = 0, phase = 0, shift = 0 } = {}) {
    const centre = path ?? ((i) => [V((i - (n - 1) / 2) * gap, 0.16 * (i % 2 ? 1 : -1), 0), 0]), R = radius * 1.12 + thick, pts = [], ups = [];
    const c = Array.from({ length: n }, (_, i) => centre(i));
    spools.forEach((m, i) => { m.position.copy(c[i][0]); m.rotation.z = c[i][1]; m.scale.setScalar(Math.max(1e-4, smooth(0, 0.35, wrap - 0.12 * (i / n)))); });
    for (let k = 0; k <= N; k++) {
      const s = k / STEP - 0.5, i = Math.round(s), local = s - i; // −0,5…0,5 uvnitř cívky
      const inside = i >= 0 && i < n, w = clamp((wrap - 0.35) / 0.65), a0 = local * 2; // průchod kolem cívky
      const straight = lerpPath(c, s, gap), p = straight.clone();
      if (inside && w > 0) {
        const core = clamp(a0 / 0.62, -1, 1), ang = core * Math.PI * turns, ease = smooth(1, 0.62, Math.abs(a0)), r = R * w * ease + (1 - w * ease) * 0.02, [cc, rz] = c[i];
        const q = V(core * thick * 3.1, -Math.cos(ang) * r, Math.sin(ang) * r).applyAxisAngle(V(0, 0, 1), rz).add(cc); p.lerp(q, w * ease);
      }
      pts.push(p);
    }
    two.forEach((h, j) => h.set(pts.map((p, k) => { const a = k * 0.5 + phase + j * Math.PI, T = pts[Math.min(N, k + 1)].clone().sub(pts[Math.max(0, k - 1)]).normalize(), x = Math.abs(T.z) < 0.9 ? V(0, 0, 1) : V(1, 0, 0), nx = x.addScaledVector(T, -x.dot(T)).normalize(), b = T.clone().cross(nx); return p.clone().addScaledVector(nx, Math.cos(a) * thick * 0.95).addScaledVector(b, Math.sin(a) * thick * 0.95); }), thick));
  } };
  g.userData = u; u.pose(1);
  return g;
}
function lerpPath(c, s, gap) { const n = c.length; if (s < 0) return c[0][0].clone().add(V(s * gap, 0, 0)); if (s >= n - 1) return c[n - 1][0].clone().add(V((s - n + 1) * gap, 0, 0)); const i = Math.floor(s); return c[i][0].clone().lerp(c[i + 1][0], s - i); }

/** Proužek papíru s písmeny (opis receptu): kostičky na stužce; place(bod(i), otočení(i), velikost(i)) */
export function strip(letters, { size = 0.5, colors = { A: '#35c46a', U: '#f0455a', T: '#f0455a', G: '#ffb21f', C: '#2f8cf5', x: '#a9b3c2' }, ribbon = '#ffe9c9' } = {}) {
  const g = new THREE.Group(), list = [...letters].map((c) => { const m = box(size * 0.84, size * 1.1, size * 0.3, colors[c] ?? '#a9b3c2', size * 0.12); m.userData.letter = c; if (c !== 'x') { const s = glyph(c === 'T' ? 'U' : c, '#fff6ea', { size: size * 0.62, depth: 0.05, puff: 0.02 }); s.position.z = size * 0.17; m.add(s); } g.add(m); return m; });
  const band = new Hose(clay(ribbon), { max: letters.length * 4 + 4, sides: 10 }); g.add(band.mesh);
  const says = [...letters];
  g.userData = { list, band, size, say(i, c) { if (says[i] === c) return; says[i] = c; const m = list[i]; m.material.color.set(colors[c]); m.material.userData.u.uVary.value.set(colors[c]).lerp(C('#ffffff'), 0.18); m.material.userData.u.uGlow.value.set(colors[c]).lerp(C('#ffffff'), 0.3); m.children.forEach((k) => { k.visible = false; }); (m.userData.signs ??= { [m.userData.letter]: m.children[0] })[c] ??= (() => { const k = glyph(c, '#fff6ea', { size: size * 0.62, depth: 0.05, puff: 0.02 }); k.position.z = size * 0.17; m.add(k); return k; })(); m.userData.signs[c].visible = true; }, place(at, turn, scale = () => 1) {
    const pts = [];
    list.forEach((m, i) => { const p = at(i), k = scale(i); m.position.copy(p); m.rotation.z = turn ? turn(i) : 0; m.scale.setScalar(Math.max(1e-4, k)); m.visible = k > 0.01; });
    const vis = list.map((m, i) => i).filter((i) => scale(i) > 0.5); if (vis.length > 1) { const [a, b] = [vis[0], vis[vis.length - 1]]; for (let i = a; i <= b; i += 0.25) { const p = at(i); pts.push(p.clone().add(V(0, 0, -size * 0.12))); } band.set(pts, size * 0.1, 1); band.mesh.visible = true; } else band.mesh.visible = false;
  }, paint(i, c) { list[i].material.color.set(colors[c] ?? c); list[i].material.userData.u.uVary.value.set(colors[c] ?? c).lerp(C('#ffffff'), 0.18); }, shine: (i, k) => { list[i].material.userData.u.uPulse.value = k; } };
  return g;
}

/** Podlaha nebo stůl, na který padá stín */
export const floor = (y, color, { w = 30, d = 16, z = -2 } = {}) => mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshPhysicalMaterial({ color, roughness: 0.85 }), { at: [0, y, z], turn: [-Math.PI / 2, 0, 0], cast: false });
/** Skleněná bublina (jádro, malá buňka) */
export const bubble = (r = 1, color = '#ffb3cf', edge = '#fff0f6', detail = 36) => { const m = mesh(ball(r, detail), membrane({ color, edge, base: 0.08, strength: 0.95, power: 1.8, scale: 2.4 / r, ripple: 0.35 }), { cast: false, receive: false }); m.renderOrder = 6; return m; };
/** Dvě veselá očka na věc: vrátí skupiny, scale.y = mrknutí */
export const eyesOn = (g, y = 0, z = 1, k = 1) => [-1, 1].map((s) => { const e = new THREE.Group(); e.add(orb(0.2 * k, '#ffffff', { scale: [1, 1.15, 0.6] }), orb(0.1 * k, '#2b2740', { at: [0.02, 0, 0.1 * k], scale: [1, 1.2, 0.6] }, 10), orb(0.035 * k, new THREE.MeshBasicMaterial({ color: new THREE.Color(2, 2, 2) }), { at: [-0.02 * k, 0.05 * k, 0.17 * k] }, 6)); e.position.set(s * 0.26 * k, y, z); g.add(e); return e; });
/** Zlatý hrbolatý opravář s očima */
export const worker = (size = 0.46, seed = 3, color = '#f3b41f') => { const g = new THREE.Group(); g.add(mesh(sculpt(ball(size, 30), popcorn(2.1 / size, 0.2 * size, seed)), organic({ color, deep: '#9c5c06', glow: '#ffe39a', vary: '#ff9f1f', heights: true, cavity: 0.55, bump: 0.05, scale: 6, rim: 0.9, roughness: 0.28, clearcoat: 1 }))); g.userData.eyes = eyesOn(g, 0.26 * size, 0.92 * size, 1.63 * size); return g; };
export { group, mesh, noise3, membrane, sculpt, tube };
