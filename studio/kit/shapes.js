import * as THREE from 'three';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { lumps, noise3 } from './random.js';

export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const mix = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
/** Rozjezd a dojezd s lehkým přesahem */
export const spring = (a, b, x) => { const t = clamp((x - a) / (b - a)); return 1 - Math.exp(-6.5 * t) * Math.cos(9 * t) * (1 - t * t * t); };

/** Hadice podél křivky s oblými konci a proměnnou tloušťkou; beze švu, takže jde dál tvarovat. aT = poloha po délce. */
export function tube(curve, radius, { from = 0, to = 1, steps = 120, sides = 28, cap = 9, flat = 1 } = {}) {
  const r = typeof radius === 'function' ? radius : () => radius;
  const C = (t) => (typeof curve === 'function' ? curve(t) : curve.getPoint(clamp(t)));
  const rings = [];
  const e = 1e-3;
  const tangent = (t) => C(Math.min(1, t + e)).sub(C(Math.max(0, t - e))).normalize();
  const [Ta, Tb] = [tangent(from), tangent(to)];
  for (let k = 0; k < cap; k++) { const a = ((k + 0.02) / cap) * Math.PI / 2; rings.push({ c: C(from).addScaledVector(Ta, -r(from) * Math.cos(a)), r: r(from) * Math.sin(a), T: Ta, t: from }); }
  for (let i = 0; i <= steps; i++) { const t = mix(from, to, i / steps); rings.push({ c: C(t), r: r(t), T: tangent(t), t }); }
  for (let k = cap - 1; k >= 0; k--) { const a = ((k + 0.02) / cap) * Math.PI / 2; rings.push({ c: C(to).addScaledVector(Tb, r(to) * Math.cos(a)), r: r(to) * Math.sin(a), T: Tb, t: to }); }
  const pos = new Float32Array(rings.length * sides * 3), nor = new Float32Array(pos.length), aT = new Float32Array(rings.length * sides), idx = [];
  let N = Math.abs(rings[0].T.y) < 0.9 ? V(0, 1, 0) : V(1, 0, 0);
  rings.forEach((g, i) => {
    N = N.clone().addScaledVector(g.T, -N.dot(g.T)).normalize();
    const B = g.T.clone().cross(N);
    for (let j = 0; j < sides; j++) {
      const a = (j / sides) * Math.PI * 2, d = N.clone().multiplyScalar(Math.cos(a)).addScaledVector(B, Math.sin(a) * flat);
      const k = i * sides + j, p = g.c.clone().addScaledVector(d, g.r);
      pos.set([p.x, p.y, p.z], k * 3); nor.set([d.x, d.y, d.z], k * 3); aT[k] = g.t;
      if (i) { const a0 = (i - 1) * sides + j, a1 = (i - 1) * sides + ((j + 1) % sides), b0 = k, b1 = i * sides + ((j + 1) % sides); idx.push(a0, a1, b0, a1, b1, b0); }
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  g.setAttribute('aT', new THREE.BufferAttribute(aT, 1));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** Koule bez švu */
export function ball(radius = 1, detail = 24) {
  const g = new THREE.IcosahedronGeometry(1, detail);
  g.deleteAttribute('uv'); g.deleteAttribute('normal');
  const m = mergeVertices(g, 1e-5);
  m.scale(radius, radius, radius);
  m.computeVertexNormals();
  return m;
}

/** Posune body po normále o fn(bod, normála, i) a přepočítá normály */
export function sculpt(g, fn) {
  const p = g.attributes.position, n = g.attributes.normal, a = V(), b = V(), h = new Float32Array(p.count);
  for (let i = 0; i < p.count; i++) { a.fromBufferAttribute(p, i); b.fromBufferAttribute(n, i); const d = fn(a, b, i); h[i] = d; p.setXYZ(i, a.x + b.x * d, a.y + b.y * d, a.z + b.z * d); }
  p.needsUpdate = true;
  let lo = Infinity, hi = -Infinity;
  for (const d of h) { lo = Math.min(lo, d); hi = Math.max(hi, d); }
  g.setAttribute('aH', new THREE.BufferAttribute(h.map((d) => (d - lo) / (hi - lo || 1)), 1));
  g.computeVertexNormals();
  return g;
}

/** Hrbolky jako na povrchu chromozomu nebo jádra */
export const popcorn = (freq, amount, seed = 0) => (p) => {
  const x = p.x * freq + seed, y = p.y * freq + seed * 1.7, z = p.z * freq - seed;
  return amount * ((lumps(x, y, z) - 0.72) * 2.1 + (lumps(x * 2.1 + 5, y * 2.1, z * 2.1) - 0.72) * 0.5 + 0.12 * noise3(x * 0.6, y * 0.6, z * 0.6));
};

export function mesh(geometry, material, { cast = true, receive = true, at, scale, turn } = {}) {
  const m = new THREE.Mesh(geometry, material);
  m.castShadow = cast; m.receiveShadow = receive;
  if (at) m.position.set(...at);
  if (scale) typeof scale === 'number' ? m.scale.setScalar(scale) : m.scale.set(...scale);
  if (turn) m.rotation.set(...turn);
  return m;
}
export const group = (...items) => { const g = new THREE.Group(); g.add(...items.filter(Boolean)); return g; };
