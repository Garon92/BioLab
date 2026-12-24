import * as THREE from 'three';
import { membrane, organic } from './materials.js';
import { noise3, rng } from './random.js';
import { V, ball, group, mesh, mix, popcorn, sculpt, tube } from './shapes.js';

/** Klikatá stužka kolem jádra (endoplazmatické retikulum) */
function folds({ inner, layers, step, a, b, tilt, lift, color, seed }) {
  const path = [];
  for (let i = 0; i < layers; i++) {
    const r = inner + i * step, n = 26;
    for (let k = 0; k <= n; k++) {
      const u = i % 2 ? 1 - k / n : k / n, th = mix(a, b, u), R = r + 0.05 * Math.sin(th * 9 + i * 1.3 + seed);
      path.push(V(Math.cos(th) * R, Math.sin(th) * R, lift + 0.12 * Math.sin(th * 3 + seed) - (r - inner) * 0.35));
    }
  }
  const m = mesh(tube(new THREE.CatmullRomCurve3(path), 0.052, { steps: 360, sides: 12, flat: 2.6 }), organic({ color, deep: '#3a1577', glow: '#e3bcff', vary: '#c45cf0', varyAmount: 0.7, bump: 0.03, scale: 6, pattern: 2, cavity: 0, rim: 0.8, roughness: 0.25 }));
  m.rotation.set(...tilt);
  return m;
}

function mitochondrion(seed) {
  const curve = (t) => V(Math.sin(t * Math.PI) * 0.07, mix(-0.27, 0.27, t), 0);
  const body = mesh(tube(curve, 0.165, { steps: 30, sides: 28 }), organic({ color: '#ff8427', deep: '#a83708', glow: '#ffd08a', vary: '#ff5a36', bump: 0.02, scale: 9, cavity: 0.2, rim: 0.9, roughness: 0.25 }));
  const wave = (t) => { const y = mix(-0.29, 0.29, t); return V(Math.sin(t * Math.PI) * 0.07 + 0.105 * Math.sin(t * Math.PI * 7), y, 0.158 - 3 * (0.105 * Math.sin(t * Math.PI * 7)) ** 2); };
  return group(body, mesh(tube(wave, 0.021, { steps: 90, sides: 7, cap: 3 }), organic({ color: '#ffd98a', bump: 0, pattern: 2, cavity: 0, rim: 0.4 })), seed);
}

/**
 * Živočišná buňka z náhledovky „Od člověka k DNA“: skleněná blána, modré jádro, fialové záhyby, mitochondrie a váčky.
 */
export function cell({ radius = 3, seed = 4, color = '#7fe0d2', edge = '#e9fffb', nucleus = '#2f7de8', full = true } = {}) {
  const g = new THREE.Group(), rand = rng(seed), k = radius / 3;
  const wobble = (amount, f, s) => (p) => amount * noise3(p.x * f + s, p.y * f, p.z * f - s);
  const fine = full ? 1 : 0.62, shell = sculpt(ball(radius, Math.round(30 * fine)), wobble(0.09 * k, 0.9 / k, seed));
  const outer = membrane({ color, edge, base: 0.03, strength: 1.05, power: 1.9, scale: 0.75 / k, ripple: 0.42 });
  const back = membrane({ color, edge, base: 0.16, strength: 0.5, power: 1.6, scale: 0.9 / k, ripple: 0.26, side: THREE.BackSide, gloss: 0.15 });
  const skin = [mesh(shell, back, { cast: false, receive: false }), mesh(shell, outer, { cast: false, receive: false })];
  skin[0].renderOrder = 1; skin[1].renderOrder = 6;
  const inner = mesh(ball(radius * 0.93, Math.round(20 * fine)), membrane({ color: new THREE.Color(color).lerp(new THREE.Color('#ffffff'), 0.5), edge: color, base: 0.0, strength: 0.42, power: 2.8, scale: 1.2 / k, ripple: 0.36, gloss: 0.35 }), { cast: false, receive: false });
  inner.renderOrder = 5;
  g.add(...skin, inner);
  const core = new THREE.Group();
  const nuc = mesh(sculpt(ball(1.02 * k, Math.round(48 * fine)), popcorn(5 / k, 0.055 * k, seed)), organic({ color: nucleus, deep: '#0d2a86', glow: '#8fd6ff', vary: '#19b4e0', heights: true, cavity: 0.55, bump: 0.03, scale: 7 / k, rim: 1.1, inner: 0.05, varyAmount: 0.7, roughness: 0.3 }));
  core.add(nuc);
  g.add(core);
  g.userData = { nucleus: nuc, core, skin, inner, outer, back, parts: [] };
  if (full) {
    const P = g.userData.parts;
    P.push(folds({ inner: 1.2, layers: 5, step: 0.13, a: 1.9, b: 4.3, tilt: [0.1, 0.1, 0], lift: 0.25, color: '#7b45d8', seed: 1 }));
    P.push(folds({ inner: 1.22, layers: 4, step: 0.13, a: -1.1, b: 0.9, tilt: [-0.1, -0.15, 0.1], lift: 0.2, color: '#6a4be0', seed: 3 }));
    const golgi = new THREE.Group();
    for (let i = 0; i < 5; i++) golgi.add(mesh(tube((t) => { const a = mix(-0.75, 0.75, t); const R = 0.75 + i * 0.12; return V(Math.sin(a) * R, -Math.cos(a) * R + 0.75, 0.03 * Math.sin(a * 5 + i)); }, (t) => 0.042 + 0.03 * Math.abs(t - 0.5) ** 2 * 4, { steps: 50, sides: 16, flat: 2.2 }), organic({ color: '#ffc12e', deep: '#b35f05', glow: '#fff0a8', vary: '#ff9a1f', bump: 0.02, pattern: 2, cavity: 0, rim: 0.8 })));
    golgi.position.set(-1.55, -1.35, 0.85); golgi.rotation.set(0.2, -0.3, -0.75); P.push(golgi);
    [[-1.75, 1.25, 0.9, 0.9], [2.05, 0.95, 0.7, -0.7], [1.45, -1.65, 0.95, 1.3], [-2.25, -0.15, 0.8, 0.15], [0.45, 2.15, 0.7, 1.45], [2.2, -0.45, 0.4, 0.4]].forEach(([x, y, z, a], i) => { const m = mitochondrion(); m.position.set(x, y, z); m.rotation.set(0.2 * Math.sin(i * 2), 0.3 * Math.cos(i), a); m.scale.setScalar(1.05 + 0.2 * Math.sin(i * 3)); P.push(m); });
    const N = 150, balls = new THREE.InstancedMesh(ball(1, 5), new THREE.MeshPhysicalMaterial({ roughness: 0.2, clearcoat: 1 }), N), m4 = new THREE.Matrix4(), c = new THREE.Color(), pal = ['#ff7ab0', '#ffb347', '#67d98b', '#b38bff', '#4fc3e8', '#ff8a65', '#ffe07a'];
    for (let i = 0; i < N; i++) {
      const a = rand() * Math.PI * 2, y = rand() * 2 - 1, r = mix(1.35, 2.62, Math.sqrt(rand())), s = 0.022 + 0.085 * rand() ** 2.6, q = Math.sqrt(1 - y * y * 0.8);
      m4.makeScale(s, s, s).setPosition(Math.cos(a) * q * r, y * r * 0.92, (0.1 + 0.55 * rand()) * Math.sqrt(Math.max(0.05, 1 - (r / 2.75) ** 2)) * 2.3);
      balls.setMatrixAt(i, m4); balls.setColorAt(i, c.set(pal[Math.floor(rand() * pal.length)]));
    }
    balls.castShadow = balls.receiveShadow = true; P.push(balls);
    P.forEach((x) => { x.scale.multiplyScalar(k); x.position.multiplyScalar(k); g.add(x); });
  }
  return g;
}

/** Vajíčko z náhledovky „Spermie a vajíčko“: žhavý hrbolatý žloutek v průsvitném obalu */
export function egg({ radius = 1.6, seed = 2, clear = false, detail = 1 } = {}) {
  const g = new THREE.Group();
  if (clear) return clearEgg(radius, seed, detail);
  const yolk = mesh(sculpt(ball(radius * 0.86, 80), popcorn(5.2 / radius, 0.05 * radius, seed)), organic({ color: '#ff7a2b', deep: '#b92d06', glow: '#ffd36b', vary: '#ff4f3a', heights: true, cavity: 0.6, bump: 0.03, scale: 8 / radius, rim: 1.25, inner: 0.12, varyAmount: 0.8, roughness: 0.32 }));
  const shell = sculpt(ball(radius, 48), (p) => 0.025 * radius * noise3(p.x * 2.2 / radius, p.y * 2.2 / radius, p.z * 2.2 / radius + seed));
  const coat = membrane({ color: '#ffd9c9', edge: '#fff6ee', base: 0.07, strength: 0.75, power: 1.6, scale: 2.6 / radius, ripple: 0.32 });
  const m = mesh(shell, coat, { cast: false, receive: false });
  m.renderOrder = 6;
  g.add(yolk, m);
  g.userData = { yolk, shell: m, coat };
  return g;
}

/** Vajíčko, do kterého je vidět: vzadu žhavá hrbolatá miska, vpředu jen sklo, uprostřed místo pro chromozomy */
function clearEgg(radius, seed, detail) {
  const g = new THREE.Group();
  const bowl = mesh(sculpt(ball(radius * 0.86, Math.round(50 * detail)), popcorn(4.6 / radius, 0.055 * radius, seed)), organic({ color: '#ff7f2c', deep: '#c93d0c', glow: '#ffd06a', vary: '#ffae3a', heights: true, cavity: 0.55, bump: 0.03, scale: 7 / radius, rim: 1.1, inner: 0.2, varyAmount: 0.8, roughness: 0.4, side: THREE.BackSide }), { cast: false });
  const front = mesh(sculpt(ball(radius * 0.88, Math.round(28 * detail)), (p) => 0.02 * radius * noise3(p.x * 3 / radius, p.y * 3 / radius, p.z * 3 / radius)), membrane({ color: '#ffb066', edge: '#fff0c4', base: 0.05, strength: 0.75, power: 1.9, scale: 1.8 / radius, ripple: 0.22, gloss: 0.8 }), { cast: false, receive: false });
  const coat = membrane({ color: '#ffe0cf', edge: '#ffffff', base: 0.02, strength: 0.8, power: 2.2, scale: 2 / radius, ripple: 0.26 });
  const m = mesh(sculpt(ball(radius, Math.round(30 * detail)), (p) => 0.025 * radius * noise3(p.x * 2.2 / radius, p.y * 2.2 / radius, p.z * 2.2 / radius + seed)), coat, { cast: false, receive: false });
  front.renderOrder = 5; m.renderOrder = 6;
  g.add(bowl, front, m);
  g.userData = { shell: m, coat, front, bowl };
  return g;
}

/** Spermie: perleťová hlavička a bičík, který se vlní. swim(t) nastaví vlnu. */
export function sperm({ size = 1, seed = 0, glowColor = '#cfd6ff', clear = false } = {}) {
  const g = new THREE.Group();
  const skin = () => organic({ color: '#e9e6ff', deep: '#9b93d8', glow: glowColor, vary: '#cfe3ff', bump: 0.02, scale: 5, pattern: 2, cavity: 0.1, rim: 1, inner: 0.06, roughness: 0.2, clearcoat: 1 });
  const head = mesh(sculpt(ball(1, 18), (p) => 0.06 * p.x), skin(), { scale: [0.34, 0.215, 0.2], at: [0.2, 0, 0] });
  if (clear) { // do hlavičky je vidět na chromozom
    head.material = membrane({ color: '#cfd0ff', edge: '#ffffff', base: 0.12, strength: 0.9, power: 1.5, scale: 3, ripple: 0.12 });
    head.renderOrder = 6; head.castShadow = false; head.scale.set(0.62, 0.42, 0.4); head.position.x = 0.5;
  }
  const neck = mesh(tube((t) => V(mix(-0.06, -0.42, t), 0, 0), (t) => mix(0.085, 0.055, t), { steps: 20, sides: 16 }), skin());
  const steps = 90, tail = mesh(tube((t) => V(-0.4 - t * 2.5, 0, 0), (t) => mix(0.05, 0.012, t ** 0.8), { steps, sides: 10, cap: 4 }), skin());
  const rest = tail.geometry.attributes.position.array.slice();
  g.add(head, neck, tail);
  g.scale.setScalar(size);
  g.userData = { head, swim(t) {
    const p = tail.geometry.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = rest[i * 3], u = (-0.4 - x) / 2.5, a = 0.36 * Math.min(1, Math.max(0, u) * 1.6); p.setXYZ(i, x, rest[i * 3 + 1] + a * Math.sin(u * 9 - t * 11 + seed), rest[i * 3 + 2] + a * 0.35 * Math.cos(u * 7 - t * 11 + seed)); }
    p.needsUpdate = true; tail.geometry.computeVertexNormals(); tail.geometry.boundingSphere = null;
  } };
  g.userData.swim(0);
  return g;
}
