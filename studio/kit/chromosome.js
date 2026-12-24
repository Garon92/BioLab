import * as THREE from 'three';
import { organic } from './materials.js';
import { V, group, mesh, mix, popcorn, sculpt, tube } from './shapes.js';

/** Barvy rodu: po babičce z máminy strany růžová, po dědovi jantarová; z tátovy strany nebeská a fialová */
export const KIN = {
  mamaBabicka: { color: '#f0468f', deep: '#8a1149', glow: '#ff9cc8', vary: '#ff7a5c' },
  mamaDeda: { color: '#ff9a1f', deep: '#a8420a', glow: '#ffd75a', vary: '#ffc62e' },
  tataBabicka: { color: '#23b5d8', deep: '#0b5a86', glow: '#9af1ff', vary: '#35e0c4' },
  tataDeda: { color: '#6d5cf0', deep: '#2d1f97', glow: '#b9adff', vary: '#a04df0' },
};

const cache = new Map();

/**
 * Chromozom = jedna sbalená DNA: hrbolatý váleček se zúžením (centromera).
 * pieces: [{ to, kin }] shora dolů, takže výměna kousků = jiné barvy úseků.
 */
export function chromosome({ length = 2.6, radius = 0.36, waist = 0.4, bend = 0.12, seed = 1, pieces, detail = 1 }) {
  const curve = (t) => V(Math.sin(t * Math.PI) * bend * length * 0.5 - bend * length * 0.25, mix(0.5, -0.5, t) * length, Math.cos(t * 5 + seed) * 0.02 * length);
  const r = (t) => radius * (1 - 0.42 * Math.exp(-(((t - waist) / 0.05) ** 2))) * (0.94 + 0.06 * Math.sin(t * 9 + seed));
  const g = new THREE.Group();
  let from = 0;
  g.userData.pieces = pieces.map(({ to, kin }) => {
    const key = [length, radius, waist, bend, seed, from, to, detail].join();
    if (!cache.has(key)) cache.set(key, sculpt(tube(curve, r, { from, to, steps: Math.ceil((to - from) * 150 * detail), sides: Math.ceil(56 * detail), cap: Math.ceil(13 * detail) }), popcorn(1.45 / radius, radius * 0.22, seed)));
    const m = mesh(cache.get(key), organic({ ...KIN[kin], heights: true, cavity: 0.6, scale: 3.2 / radius, bump: 0.05 * radius / 0.36, rim: 0.95, inner: 0.07, varyAmount: 0.55, roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.18 }));
    m.userData = { from, to, kin, mid: curve((from + to) / 2) };
    g.add(m);
    from = to;
    return m;
  });
  g.userData.curve = curve;
  return g;
}

/**
 * Dvojice, která si umí vyměnit krajní kousky. place(i) → { at, turn, scale } je poloha i-tého chromozomu,
 * swap(u, v) = průběh výměny spodního a horního kousku. Po výměně drží kousky pevně u nového chromozomu.
 */
export function pair(kinA, kinB, { cuts = [0.2, 0.62], ...shape }) {
  const [c0, c1] = cuts, all = (k) => [{ to: c0, kin: k }, { to: c1, kin: k }, { to: 1, kin: k }];
  const two = [chromosome({ ...shape, pieces: all(kinA) }), chromosome({ ...shape, pieces: all(kinB) })];
  const g = new THREE.Group(), tmp = new THREE.Vector3(), a = new THREE.Matrix4(), b = new THREE.Matrix4(), q = new THREE.Quaternion(), q2 = new THREE.Quaternion(), s = new THREE.Vector3(), s2 = new THREE.Vector3(), p2 = new THREE.Vector3(), turn = new THREE.Quaternion();
  const pieces = two.map((c) => c.userData.pieces);
  pieces.flat().forEach((p) => g.add(p));
  g.userData = { pieces, pose(places, lower = 0, upper = 0, { arc = 0.75, spread = 0.5 } = {}) {
    const M = places.map(({ at, turn: [x, y, z] = [0, 0, 0], scale = 1 }) => new THREE.Matrix4().compose(at, new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z)), new THREE.Vector3(scale, scale, scale)));
    pieces.forEach((three, i) => three.forEach((p, j) => {
      const u = j === 0 ? upper : j === 2 ? lower : 0, side = i ? 1 : -1, lift = Math.sin(Math.PI * u);
      a.copy(M[i]).decompose(tmp, q, s); b.copy(M[1 - i]).decompose(p2, q2, s2);
      p.position.copy(tmp).lerp(p2, u).add(new THREE.Vector3(0, (j === 2 ? -spread : spread * 0.8) * lift * s.x, side * arc * lift * s.x));
      p.quaternion.copy(q).slerp(q2, u).multiply(turn.setFromEuler(new THREE.Euler(0, side * lift * 0.9, 0)));
      p.scale.copy(s).lerp(s2, u);
      p.userData.lift = lift; p.userData.owner = u > 0.5 ? 1 - i : i;
    }));
  }, light(f) { pieces.flat().forEach((p) => { p.material.userData.u.uPulse.value = f(p.userData.owner, p.userData.lift); }); } };
  return g;
}

/** Rozsvítí celý chromozom (losování) */
export function pulse(chrom, amount) { chrom.userData.pieces.forEach((p) => { p.material.userData.u.uPulse.value = amount; }); }
export { group };
