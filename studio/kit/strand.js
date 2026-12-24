import * as THREE from 'three';
import { BASES } from './dna.js';
import { organic } from './materials.js';
import { rng } from './random.js';
import { V, clamp, mix, smooth } from './shapes.js';

/** Hadice, která se smí každý snímek překreslit: set(body, tloušťka). Bez švu, s oblými konci. */
export class Hose {
  constructor(material, { max = 200, sides = 12, cap = 4 } = {}) {
    const rings = max + 2 * cap, g = new THREE.BufferGeometry(), index = [];
    Object.assign(this, { sides, cap, max, pos: new Float32Array(rings * sides * 3), nor: new Float32Array(rings * sides * 3) });
    for (let i = 0; i < rings - 1; i++) for (let k = 0; k < sides; k++) { const a = i * sides + k, b = i * sides + ((k + 1) % sides); index.push(a, b, a + sides, b, b + sides, a + sides); }
    g.setIndex(index);
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(this.nor, 3));
    this.mesh = new THREE.Mesh(g, material);
    this.mesh.castShadow = this.mesh.receiveShadow = true; this.mesh.frustumCulled = false;
  }

  /** p = pole THREE.Vector3, r = číslo nebo funkce polohy 0…1; flat > 1 = stužka */
  set(p, r, flat = 1) {
    const { sides, cap, pos, nor } = this, n = Math.min(p.length, this.max), m = this.mesh;
    m.visible = n > 1; if (n < 2) return;
    const T = V(), N = V(0, 0, 1), B = V(); let w = 0;
    const ring = (c, rad, shift, tilt) => {
      for (let k = 0; k < sides; k++) {
        const a = (k / sides) * Math.PI * 2, x = Math.cos(a), y = Math.sin(a);
        const nx = N.x * x + B.x * y, ny = N.y * x + B.y * y, nz = N.z * x + B.z * y, X = rad * x * flat, Y = rad * y;
        pos[w] = c.x + N.x * X + B.x * Y + T.x * shift; pos[w + 1] = c.y + N.y * X + B.y * Y + T.y * shift; pos[w + 2] = c.z + N.z * X + B.z * Y + T.z * shift;
        const l = Math.sqrt(1 - tilt * tilt); nor[w] = nx * l + T.x * tilt; nor[w + 1] = ny * l + T.y * tilt; nor[w + 2] = nz * l + T.z * tilt; w += 3;
      }
    };
    for (let i = 0; i < n; i++) {
      T.copy(p[Math.min(n - 1, i + 1)]).sub(p[Math.max(0, i - 1)]).normalize();
      if (!i && Math.abs(T.dot(N)) > 0.9) N.set(0, 1, 0);
      N.addScaledVector(T, -N.dot(T)).normalize(); B.crossVectors(T, N);
      const rad = typeof r === 'function' ? r(i / (n - 1)) : r;
      if (!i) for (let c = 0; c < cap; c++) { const a = ((c + 0.02) / cap) * Math.PI / 2; ring(p[0], rad * Math.sin(a), -rad * Math.cos(a), -Math.cos(a)); }
      ring(p[i], rad, 0, 0);
      if (i === n - 1) for (let c = cap - 1; c >= 0; c--) { const a = ((c + 0.02) / cap) * Math.PI / 2; ring(p[i], rad * Math.sin(a), rad * Math.cos(a), Math.cos(a)); }
    }
    const g = m.geometry; g.setDrawRange(0, (n + 2 * cap - 1) * sides * 6);
    g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = true;
  }
}

const bar = new THREE.LatheGeometry([[0, 0], [1, 0], [1, 0.93], [0.82, 0.985], [0, 1]].map(([x, y]) => new THREE.Vector2(x, y)), 14);
const barMaterial = () => {
  const m = new THREE.MeshPhysicalMaterial({ roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.12 });
  m.onBeforeCompile = (x) => { x.fragmentShader = x.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += diffuseColor.rgb * (.1 + .8 * pow(1. - abs(dot(normalize(vViewPosition), normal)), 2.) + 1.2 * max(0., max(diffuseColor.r, max(diffuseColor.g, diffuseColor.b)) - 1.));'); };
  return m;
};
const PAIR = { A: 'T', T: 'A', G: 'C', C: 'G' };
export const complement = (seq) => [...seq].map((x) => PAIR[x] ?? x).join('');
export const letters = (n, seed = 3) => { const r = rng(seed); return Array.from({ length: n }, () => 'ATGC'[Math.floor(r() * 4)]).join(''); };
const dye = new THREE.Color();

/** Jedno vlákno: hadice a půlky příček. */
export function strand({ seq, color, vary, thick = 0.17, per = 4, sides = 11, bars = 0.105 }) {
  const n = seq.length, g = new THREE.Group();
  const hose = new Hose(organic({ color, vary: vary ?? new THREE.Color(color).lerp(new THREE.Color('#ffffff'), 0.25), varyAmount: 0.6, bump: 0.03, scale: 3, pattern: 2, cavity: 0, rim: 1, inner: 0.05, roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.1 }), { max: (n - 1) * per + 2, sides });
  const rods = new THREE.InstancedMesh(bar, barMaterial(), n), up = V(0, 1, 0), q = new THREE.Quaternion(), m = new THREE.Matrix4(), dir = V();
  rods.castShadow = rods.receiveShadow = true; rods.frustumCulled = false;
  const u = { hose, rods, n, seq: [...seq], paint(i, c, shine = 0) { dye.set(BASES[c] ?? c); if (shine) dye.multiplyScalar(1 + shine); rods.setColorAt(i, dye); rods.instanceColor.needsUpdate = true; } };
  u.seq.forEach((c, i) => u.paint(i, c));
  /** at(x) → [bod na hadici, vektor příčky]; from–to = kolik vlákna je vidět; show(i) = velikost příčky 0…1 */
  u.draw = (at, from = 0, to = n - 1, show, size) => {
    g.visible = to - from > 0.02; if (!g.visible) return;
    const pts = [], a = Math.ceil(from * per + 1e-6), b = Math.floor(to * per - 1e-6);
    pts.push(at(from)[0]); for (let i = a; i <= b; i++) pts.push(at(i / per)[0]); pts.push(at(to)[0]);
    hose.set(pts, size ? (k) => thick * size(from + (to - from) * k) : thick);
    for (let i = 0; i < n; i++) {
      const k = i < from - 0.01 || i > to + 0.01 ? 0 : show ? show(i) : 1, [p, d] = k ? at(i) : [];
      if (!k) { m.makeScale(0, 0, 0); rods.setMatrixAt(i, m); continue; }
      const len = d.length(); q.setFromUnitVectors(up, dir.copy(d).divideScalar(len || 1)); const w = bars * Math.min(1, k * 1.4) * (size ? size(i) : 1); m.compose(p, q, V(w, len * 0.985 * k, w)); rods.setMatrixAt(i, m);
    }
    rods.instanceMatrix.needsUpdate = true;
  };
  g.add(hose.mesh, rods); g.userData = u;
  return g;
}

export const RISE = 0.55;
const TURN = Math.PI / 4, GROOVE = 2.45, X = V(1, 0, 0), Y = V(0, 1, 0), Z = V(0, 0, 1);

/**
 * Dvoušroubovice, která umí všechno: narovnat se na žebřík (twist 0), jít po libovolné křivce (path), rozepnout se a zkopírovat (fork).
 * Leží podél osy x, poloměr 1. copy = přidá nová vlákna: jedno plynulé a parts kousků.
 */
export function dna({ n = 24, seq = letters(n), colors = ['#7a4cf0', '#2f8cf5'], fresh = '#ffb21f', copy = false, parts = 3, ...shape } = {}) {
  const other = complement(seq), g = new THREE.Group();
  const A = strand({ seq, color: colors[0], ...shape }), B = strand({ seq: other, color: colors[1], ...shape });
  g.add(A, B);
  const A2 = copy && strand({ seq: other, color: fresh, ...shape }), B2 = copy ? Array.from({ length: parts }, () => strand({ seq, color: fresh, ...shape })) : [];
  if (copy) g.add(A2, ...B2);
  const straight = (x) => [V((x - (n - 1) / 2) * RISE, 0, 0), Y, Z];
  /** Kolmice podél křivky přenášené bez zkrutu; spočítá se jednou za snímek */
  const along = (path) => {
    const S = 6, N = (n - 1) * S, c = [], f = []; let nor = V(0, 0, 1);
    for (let i = 0; i <= N; i++) c.push(path(i / S));
    for (let i = 0; i <= N; i++) { const T = c[Math.min(N, i + 1)].clone().sub(c[Math.max(0, i - 1)]).normalize(); if (!i && Math.abs(T.dot(nor)) > 0.9) nor = V(0, 1, 0); nor = nor.clone().addScaledVector(T, -nor.dot(T)).normalize(); f.push([nor, T.clone().cross(nor)]); }
    return (x) => { const k = clamp(x * S, 0, N - 1e-6), i = Math.floor(k), h = k - i; return [c[i].clone().lerp(c[i + 1], h), f[i][0].clone().lerp(f[i + 1][0], h), f[i][1].clone().lerp(f[i + 1][1], h)]; };
  };
  /** Bod vlákna: střed, úhel, žlábek k protějšku; len = jak dlouhá příčka (1 = do poloviny) */
  const put = (frame, ang, groove, single = 0, R = 1) => (x) => {
    const [c, y, z] = frame(x), a = ang(x), w = groove(x), Q = typeof R === 'function' ? R(x) : R, dirAt = (k) => y.clone().multiplyScalar(Math.cos(k) * Q).addScaledVector(z, Math.sin(k) * Q);
    const r = dirAt(a), p = c.clone().add(r), mid = dirAt(a + w).add(r).multiplyScalar(0.5).sub(r);
    return [p, mid.lerp(r.clone().multiplyScalar(-0.96), typeof single === 'function' ? single(x) : single)];
  };
  const u = { A, B, A2, B2, n, seq, other };
  /** Obyčejná šroubovice; gap(x) = o kolik se vlákna rozestoupí (bublina, střih) */
  u.pose = ({ path, twist = 1, phase = 0, from = 0, to = n - 1, fromB = from, toB = to, gap, show, showB = show, R = 1, pivot = (n - 1) / 2 } = {}) => {
    const frame = path ? along(path) : straight, a = (x) => phase + TURN * twist * (x - pivot), w = mix(Math.PI, GROOVE, clamp(twist));
    const apart = (side) => (gap ? (x) => { const [c, y, z] = frame(x), k = a(x) + (side > 0 ? 0 : w), h = gap(x); return [c.addScaledVector(y, Math.cos(k) * h).addScaledVector(z, Math.sin(k) * h), y, z]; } : frame);
    const size = typeof R === 'function' ? R : undefined;
    A.userData.draw(put(apart(1), a, () => w, 0, R), from, to, show, size); B.userData.draw(put(apart(-1), (x) => a(x) + w, () => -w, 0, R), fromB, toB, showB, size);
    if (copy) [A2, ...B2].forEach((x) => { x.visible = false; });
  };
  /**
   * Zip: vlevo od fork je DNA rozepnutá, vpravo ještě stočená. spread = jak daleko od sebe jsou půlky,
   * lag = kolik písmen za zipem je ještě holých, twist2 = jak moc se nové dvojice stáčejí, a2 = [od, do] nové plynulé vlákno, b2 = [[od, do], …] kousky.
   */
  u.fork = ({ fork, spread = 1.7, lag = 5, twist2 = 1, a2, b2 = [], from = 0, to = n - 1, reach = 7, showA2, showB2, tilt = 0 }) => {
    const open = (x) => smooth(0, reach, fork - x), far = (x) => Math.max(0, fork - lag - x), curl = (x) => -TURN * twist2 * far(x) * smooth(0, 4, far(x)) ** 0.5;
    const main = (x) => TURN * Math.max(0, x - fork), g1 = (x) => (x > fork ? mix(Math.PI, GROOVE, smooth(0, 3, x - fork)) : mix(Math.PI, GROOVE, twist2 * smooth(0, 5, far(x))));
    const off = (side) => (x) => { const [c, y, z] = straight(x), o = open(x); c.y += side * spread * o; c.z += side * tilt * o; return [c, y, z]; };
    const aA = (x) => (x > fork ? main(x) : curl(x)), single = (x) => open(x);
    // v rozepnuté části má každá půlka vlastní osu, v níž leží naproti ní nové vlákno
    A.userData.draw((x) => put(off(1), aA, g1, (a2 && x <= a2[1] + 0.01 && x >= a2[0] - 0.01) || x > fork ? 0 : single(x))(x), from, to);
    B.userData.draw((x) => put(off(-1), (k) => (k > fork ? main(k) + g1(k) : Math.PI + curl(k)), (k) => (k > fork ? -g1(k) : g1(k)), b2.some(([p, q]) => x >= p - 0.01 && x <= q + 0.01) || x > fork ? 0 : single(x))(x), from, to);
    if (!copy) return;
    if (a2) A2.userData.draw(put(off(1), (x) => curl(x) + g1(x), (x) => -g1(x)), a2[0], a2[1], showA2); else A2.visible = false;
    B2.forEach((s, i) => { if (b2[i]) s.userData.draw(put(off(-1), (x) => Math.PI + curl(x) + g1(x), (x) => -g1(x)), b2[i][0], b2[i][1], showB2); else s.visible = false; });
  };
  /**
   * Bubliny: DNA se rozepíná na mnoha místech naráz a v nich hned rostou nová vlákna. list = [{ at, w }] (střed a půlšířka),
   * apart = rozestup, curl = jak moc se hotové dcery stáčejí.
   */
  const extra = [];
  u.bubbles = (list, { phase = 0, apart = 1.35, curl = 0 } = {}) => {
    const S = 4, N = (n - 1) * S, open = (x) => list.reduce((m, { at, w }) => Math.max(m, smooth(0, 2.6, w - Math.abs(x - at))), 0), table = [0];
    for (let i = 0; i < N; i++) table.push(table[i] + (TURN * (1 - open((i + 0.5) / S))) / S);
    const mid = table[N] / 2, a = (x) => { const k = clamp(x * S, 0, N - 1e-6), i = Math.floor(k); return phase - mid + mix(table[i], table[i + 1], k - i); }, w = (x) => mix(GROOVE, Math.PI, open(x)), spin = (x) => TURN * curl * (x - (n - 1) / 2);
    const axis = (side) => (x) => { const [c, y, z] = straight(x), k = a(x) + (side > 0 ? 0 : w(x)), g = open(x) * apart; return [c.addScaledVector(y, Math.cos(k) * g).addScaledVector(z, Math.sin(k) * g), y, z]; };
    A.userData.draw(put(axis(1), (x) => a(x) + spin(x), w), 0, n - 1); B.userData.draw(put(axis(-1), (x) => a(x) + w(x) + spin(x), (x) => -w(x)), 0, n - 1);
    list.forEach((b, i) => [1, -1].forEach((side, j) => {
      const k = i * 2 + j; if (!extra[k]) { extra[k] = strand({ seq: j ? seq : other, color: fresh, ...shape }); g.add(extra[k]); }
      const from = Math.max(0, b.at - b.w + 2.2), to = Math.min(n - 1, b.at + b.w - 2.2); if (to - from < 0.3) { extra[k].visible = false; return; }
      extra[k].userData.draw(put(axis(side), (x) => a(x) + (j ? w(x) : 0) + Math.PI + spin(x), () => Math.PI), from, to);
    }));
  };
  /** Střed šroubovice v místě x (a kde jsou půlky za zipem) */
  u.at = (x) => V((x - (n - 1) / 2) * RISE, 0, 0);
  g.userData = u;
  u.pose();
  return g;
}
