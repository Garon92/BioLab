import * as THREE from 'three';
import { glow } from './materials.js';
import { rng } from './random.js';
import { V, ball, clamp, mix, smooth, spring } from './shapes.js';

/** Vyskočení na scénu: 0 → 1 s lehkým zhoupnutím */
export const pop = (t, at, d = 0.7) => Math.max(0.0001, spring(at, at + d, t));

/** Proud jiskřiček od někoho k někomu; run(u) 0…1 */
export function stream(from, to, color, { n = 26, lift = 0.9, size = 0.05, seed = 1 } = {}) {
  const g = new THREE.Group(), r = rng(seed), c = new THREE.Color(color).multiplyScalar(1.7);
  const dots = Array.from({ length: n }, () => {
    const m = new THREE.Mesh(ball(1, 5), new THREE.MeshBasicMaterial({ color: c.clone().lerp(new THREE.Color(2, 2, 2), r() * 0.35) }));
    const halo = glow(color, 0.55);
    halo.scale.setScalar(9);
    m.add(halo);
    m.userData = { d: r() * 0.45, off: V(r() - 0.5, r() - 0.5, r() - 0.5).multiplyScalar(0.5), s: size * (0.35 + r() * 0.8) };
    g.add(m);
    return m;
  });
  const mid = from.clone().lerp(to, 0.5).add(V(0, lift, lift * 0.8));
  g.userData.run = (u) => dots.forEach((m) => {
    const k = clamp((u - m.userData.d * 0.7) / 0.62), e = k * k * (3 - 2 * k);
    m.position.copy(from).multiplyScalar((1 - e) ** 2).addScaledVector(mid, 2 * e * (1 - e)).addScaledVector(to, e * e).addScaledVector(m.userData.off, Math.sin(Math.PI * e));
    m.scale.setScalar(Math.max(0.0001, m.userData.s * Math.sin(Math.PI * clamp(k)) ** 0.6));
    m.visible = k > 0.001 && k < 0.999;
  });
  g.userData.run(0);
  return g;
}

/** Poletující prach a bublinky v popředí i pozadí: dodá hloubku */
export function motes({ n = 46, color = '#ffffff', box = [9, 5, 6], size = 0.05, seed = 9, center = [0, 0, 0] } = {}) {
  const r = rng(seed), g = new THREE.Group();
  const mat = new THREE.MeshPhysicalMaterial({ color, roughness: 0.15, clearcoat: 1, transparent: true, opacity: 0.55, emissive: new THREE.Color(color).multiplyScalar(0.35) });
  const m = new THREE.InstancedMesh(ball(1, 6), mat, n), list = Array.from({ length: n }, () => ({ p: V((r() - 0.5) * 2 * box[0], (r() - 0.5) * 2 * box[1], (r() - 0.5) * 2 * box[2]), s: size * (0.25 + 1.3 * r() ** 2), a: r() * 9, v: 0.05 + 0.12 * r() })), q = new THREE.Matrix4();
  m.frustumCulled = false;
  g.add(m);
  g.position.set(...center);
  g.userData.drift = (t) => { list.forEach((o, i) => { q.makeScale(o.s, o.s, o.s).setPosition(o.p.x + 0.4 * Math.sin(t * o.v * 2 + o.a), o.p.y + t * o.v * 0.7, o.p.z + 0.3 * Math.cos(t * o.v + o.a)); m.setMatrixAt(i, q); }); m.instanceMatrix.needsUpdate = true; };
  g.userData.drift(0);
  return g;
}
export { mix, smooth };
