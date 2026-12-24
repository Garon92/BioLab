import * as THREE from 'three';
import { organic } from './materials.js';
import { V, mix, mesh, tube } from './shapes.js';
import { rng } from './random.js';

export const BASES = { A: '#35c46a', T: '#f0455a', G: '#ffb21f', C: '#2f8cf5' };
const PAIR = { A: 'T', T: 'A', G: 'C', C: 'G' };

/**
 * Dvoušroubovice podél libovolné křivky; size(t) smí růst, takže jeden konec může být nit a druhý detail.
 * @param twist jak hustě se šroubovice točí (radiánů na délku jednoho poloměru)
 * @param perTurn příček na závit
 */
export function helix({ curve, size = 0.5, twist = 1.42, perTurn = 8, strand = 0.17, detail = 34, colors = ['#7a4cf0', '#2f8cf5'], seed = 3, phase = 0, sides = 18 }) {
  const R = typeof size === 'function' ? size : () => size;
  // osy podél křivky přenášené bez zkrutu
  const N = 900, pts = [], nor = [];
  let n = V(0, 0, 1);
  for (let i = 0; i <= N; i++) {
    const t = i / N, c = curve(t), T = curve(Math.min(1, t + 1e-3)).sub(curve(Math.max(0, t - 1e-3))).normalize();
    if (i === 0 && Math.abs(T.dot(n)) > 0.9) n = V(0, 1, 0);
    n = n.clone().addScaledVector(T, -n.dot(T)).normalize();
    pts.push(c); nor.push([n, T.clone().cross(n)]);
  }
  // úhel roste tak, aby závity držely tvar i tam, kde se vlákno zužuje
  const ang = [0];
  for (let i = 1; i <= N; i++) ang.push(ang[i - 1] + pts[i].distanceTo(pts[i - 1]) / R((i - 0.5) / N));
  const k = twist, turns = (ang[N] * k) / (Math.PI * 2), rungs = Math.round(turns * perTurn), steps = Math.ceil(turns * detail);
  const at = (t, side) => {
    const x = Math.min(N - 1e-6, Math.max(0, t * N)), i = Math.floor(x), f = x - i;
    const c = pts[i].clone().lerp(pts[i + 1], f), a = mix(ang[i], ang[i + 1], f) * k + phase + side;
    const [n0, b0] = nor[i], [n1, b1] = nor[i + 1];
    return c.addScaledVector(n0.clone().lerp(n1, f), Math.cos(a) * R(t)).addScaledVector(b0.clone().lerp(b1, f), Math.sin(a) * R(t));
  };
  const g = new THREE.Group();
  const OTHER = 2.45; // menší a větší žlábek
  colors.forEach((c, i) => {
    const geo = tube((t) => at(t, i * OTHER), (t) => R(t) * strand, { steps, sides, cap: 6 });
    g.add(mesh(geo, organic({ color: c, vary: new THREE.Color(c).lerp(new THREE.Color(i ? '#59e1ff' : '#e04df0'), 0.7), varyAmount: 0.8, bump: 0.03, scale: 5, pattern: 2, cavity: 0, rim: 1, inner: 0.05, roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.08 })));
  });
  const rand = rng(seed), rod = new THREE.CylinderGeometry(1, 1, 1, 14, 1);
  const mat = new THREE.MeshPhysicalMaterial({ roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.1 });
  mat.onBeforeCompile = (x) => { x.fragmentShader = x.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += diffuseColor.rgb * (.1 + .8 * pow(1. - abs(dot(normalize(vViewPosition), normal)), 2.));'); };
  const bars = new THREE.InstancedMesh(rod, mat, rungs * 2);
  const q = new THREE.Quaternion(), up = V(0, 1, 0), mtx = new THREE.Matrix4(), c = new THREE.Color();
  // příčky stejně hustě vůči tloušťce
  for (let i = 0; i < rungs; i++) {
    const want = ((i + 0.5) / rungs) * ang[N];
    let j = 0; while (j < N - 1 && ang[j + 1] < want) j++;
    const t = (j + (want - ang[j]) / (ang[j + 1] - ang[j])) / N, a = at(t, 0), b = at(t, OTHER), base = 'ATGC'[Math.floor(rand() * 4)], m = a.clone().lerp(b, 0.5);
    [[a, m, base], [b, m, PAIR[base]]].forEach(([p, e, letter], s) => {
      const d = e.clone().sub(p), len = d.length();
      q.setFromUnitVectors(up, d.normalize());
      mtx.compose(p.clone().lerp(e, 0.5), q, V(R(t) * strand * 0.62, len * 0.985, R(t) * strand * 0.62));
      bars.setMatrixAt(i * 2 + s, mtx); bars.setColorAt(i * 2 + s, c.set(BASES[letter]));
    });
  }
  bars.castShadow = bars.receiveShadow = true;
  bars.frustumCulled = false;
  g.add(bars);
  g.userData = { at, bars, turns };
  return g;
}
