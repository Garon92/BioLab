import * as THREE from 'three';
import { organic } from './materials.js';
import { noise3, rng } from './random.js';
import { V, ball, clamp, group, mesh, mix, sculpt, smooth, tube } from './shapes.js';

const gauss = (p, x, y, z, r) => Math.exp(-((p.x - x) ** 2 + (p.y - y) ** 2 + (p.z - z) ** 2) / (r * r));
const vec = (c) => new THREE.Color(c);

/** Tvar hlavy: z jednotkové koule udělá tváře, bradu a čelo (1 = vzdálenost od středu k temeni) */
function headPoint(d, w) {
  const p = V(d.x * 0.93 * w, d.y, d.z * 0.9);
  const down = smooth(0.05, 1, -d.y);
  p.x *= 1 - 0.03 * down; p.y *= 1 - 0.05 * down;
  const puff = 0.085 * (gauss(d, 0.6, -0.42, 0.68, 0.46) + gauss(d, -0.6, -0.42, 0.68, 0.46)) + 0.035 * gauss(d, 0, -0.86, 0.5, 0.3) - 0.045 * (gauss(d, 0.34, 0.08, 0.93, 0.24) + gauss(d, -0.34, 0.08, 0.93, 0.24));
  return p.addScaledVector(d, puff);
}

/** Bod na povrchu obličeje pro dané x, y (na nos, pusu, obočí) */
function face(x, y, w, lift = 0) {
  let z = 0.8;
  const d = V();
  for (let i = 0; i < 12; i++) { d.set(x, y, z).normalize(); const s = headPoint(d, w); z += (s.z - z) + 0; const k = V(s.x, s.y, s.z); d.copy(k); if (Math.abs(k.x - x) + Math.abs(k.y - y) < 1e-3) break; z = Math.sqrt(Math.max(0.05, 0.81 * (1 - (x / (0.93 * w * (1 - 0.03 * smooth(0.05, 1, -y)))) ** 2 - y * y))) + 0.03; }
  return V(x, y, z + lift);
}

function eyeball(iris, r) {
  const m = new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.12, envMapIntensity: 0.3 });
  const u = { uIris: { value: vec(iris) }, uDark: { value: vec(iris).multiplyScalar(0.28) }, uLight: { value: vec(iris).lerp(vec('#ffffff'), 0.45) }, uGlow: { value: 0 } };
  m.userData.u = u;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vObj;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvObj = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vObj; uniform vec3 uIris, uDark, uLight; uniform float uGlow; float gIris;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        { vec3 p = normalize(vObj); float a = length(p.xy) + step(p.z, 0.) * 2.; float th = atan(p.y, p.x); float ray = .5 + .5 * sin(th * 23. + 2. * sin(th * 7.)) * sin(th * 11. + 1.3);
          vec3 c = mix(uIris, uLight, ray * .22 * smoothstep(.7, .3, a) + .3 * smoothstep(.15, -.6, p.y)); c = mix(c, uDark, smoothstep(.56, .7, a)); c = mix(vec3(.012, .01, .02), c, smoothstep(.4, .435, a));
          gIris = 1. - smoothstep(.71, .745, a); diffuseColor.rgb = mix(vec3(.95, .95, .97) * mix(.85, 1., smoothstep(1., .6, a)), c, gIris); }`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb * (gIris * (.12 + uGlow) + .04);');
  };
  m.customProgramCacheKey = () => 'oko';
  return mesh(ball(r, 14), m, { cast: false });
}

const hairMat = (color, f = 1) => organic({ color, deep: vec(color).multiplyScalar(0.4), glow: vec(color).lerp(vec('#ffe2c2'), 0.35), vary: vec(color).lerp(vec('#ffffff'), 0.16), varyAmount: 0.6, heights: true, cavity: 0.5, bump: 0.035 * f, scale: 7, rim: 0.4, roughness: 0.58, clearcoat: 0.12, clearcoatRoughness: 0.6, envMapIntensity: 0.45 });

/** Vlasy jako vymodelované z hlíny: čepice s hranou podle střihu a rýhami od pěšinky */
function scalp({ w, line, thick, top = 9, part = 0.25, color, grooves = 26, seed = 1, puff = 1 }) {
  const g = ball(1, 46), p = g.attributes.position, h = new Float32Array(p.count), d = V();
  for (let i = 0; i < p.count; i++) {
    d.fromBufferAttribute(p, i).normalize();
    const az = Math.abs(Math.atan2(d.x, d.z)), s = Math.min(d.y - line(az, Math.sign(d.x), d), top - d.y), on = smooth(-0.02, 0.2, s);
    const crown = V(part, 0.92, -0.25).normalize(), q = d.clone().sub(crown), a = Math.atan2(q.x, q.z), dist = Math.acos(clamp(d.dot(crown), -1, 1));
    const comb = 0.5 + 0.5 * Math.sin(a * grooves + 2.2 * noise3(d.x * 2.2 + seed, d.y * 2.2, d.z * 2.2) + dist * 1.6);
    const lift = s < -0.02 ? -0.09 : thick(d, az) * puff * Math.sqrt(on) + 0.035 * on * (comb ** 0.7) * smooth(0.05, 0.4, dist);
    const e = headPoint(d, w).addScaledVector(d, lift);
    p.setXYZ(i, e.x, e.y, e.z); h[i] = s < 0 ? 0 : 0.25 + 0.75 * comb;
  }
  g.setAttribute('aH', new THREE.BufferAttribute(h, 1));
  g.computeVertexNormals();
  return mesh(g, hairMat(color));
}
/** Pramen: zploštělý kužel s rýhou */
const lock = (pts, r, color, { flat = 0.6, tip = 0.15 } = {}) => {
  const c = new THREE.CatmullRomCurve3(pts.map((q) => V(...q)));
  return mesh(sculpt(tube(c, (t) => r * mix(0.55, 1, smooth(0, 0.3, t)) * mix(1, tip, smooth(0.45, 1, t)), { steps: 34, sides: 26, cap: 5, flat }), (p, n) => 0.05 * r * Math.sin(Math.atan2(n.z, n.x) * 7 + p.y * 3)), hairMat(color));
};

const STYLES = {
  /** delší vlasy na ramena, pěšinka na straně */
  mama: (o) => [
    scalp({ ...o, part: 0.3, line: (az, sx) => mix(0.5, -0.1, smooth(0.45, 1.35, az)) - 0.55 * smooth(1.4, 2.6, az) + 0.1 * sx * smooth(0.9, 0, az), thick: (d, az) => 0.17 + 0.07 * smooth(0.2, 1, d.y) + 0.05 * smooth(1.2, 2.6, az) }),
    mesh(sculpt(ball(1, 34), (p, n) => 0.05 * Math.sin(Math.atan2(p.x, -p.z) * 17 + 2 * noise3(p.x * 2, p.y * 2, p.z * 2)) - 0.1 * smooth(-0.2, -1, p.y)), hairMat(o.color), { at: [0, -0.72, -0.42], scale: [1.1, 1.18, 0.62] }),
    ...[-1, 1].flatMap((s) => [
      lock([[s * 0.55, 0.62, 0.62], [s * 0.93, 0.25, 0.42], [s * 1.06, -0.45, 0.32], [s * 1.0, -1.15, 0.38], [s * 0.78, -1.62, 0.46]], 0.24, o.color, { flat: 0.8 }),
      lock([[s * 0.75, 0.55, 0.2], [s * 1.06, 0.05, 0.12], [s * 1.18, -0.7, 0.02], [s * 1.08, -1.4, 0.1], [s * 0.86, -1.78, 0.2]], 0.29, o.color),
    ]),
    lock([[0.36, 0.88, 0.5], [-0.05, 0.78, 0.76], [-0.5, 0.5, 0.78], [-0.86, 0.12, 0.55]], 0.2, o.color, { flat: 0.55, tip: 0.35 }),
    lock([[0.4, 0.9, 0.46], [0.62, 0.62, 0.66], [0.86, 0.22, 0.5]], 0.18, o.color, { flat: 0.55, tip: 0.35 }),
  ],
  /** krátké vlasy sčesané do strany */
  tata: (o) => [
    scalp({ ...o, part: -0.35, line: (az, sx) => mix(0.6, 0.12, smooth(0.6, 1.4, az)) - 0.45 * smooth(1.5, 2.6, az) + 0.06 * sx * smooth(0.9, 0, az), thick: (d, az) => 0.1 + 0.16 * smooth(0.45, 1, d.y) }),
    lock([[-0.5, 0.86, 0.46], [-0.1, 0.99, 0.66], [0.35, 0.92, 0.7], [0.72, 0.66, 0.5]], 0.23, o.color, { flat: 0.7, tip: 0.3 }),
    lock([[-0.56, 0.84, 0.36], [-0.25, 1.1, 0.5], [0.2, 1.13, 0.5], [0.62, 0.92, 0.36]], 0.25, o.color, { flat: 0.8, tip: 0.3 }),
  ],
  /** rozcuchaný kluk */
  kluk: (o) => [
    scalp({ ...o, part: 0.1, grooves: 20, line: (az) => mix(0.5, 0.05, smooth(0.5, 1.35, az)) - 0.45 * smooth(1.45, 2.6, az), thick: (d) => 0.13 + 0.12 * smooth(0.3, 1, d.y) }),
    ...[[-0.5, 0.2], [-0.24, 0.05], [0.04, -0.05], [0.32, 0.03], [0.56, 0.2]].map(([x, k], i) => lock([[x * 0.5 + 0.08, 0.98, 0.35], [x * 0.9, 0.93, 0.7], [x * 1.12, 0.62 - k * 0.4, 0.86 - k * 0.55]], 0.17, o.color, { flat: 0.6, tip: 0.12 })),
    lock([[0.1, 1.02, -0.1], [0.14, 1.3, -0.12], [0.3, 1.42, -0.05]], 0.13, o.color, { flat: 0.6, tip: 0.05 }),
    lock([[0.0, 1.02, -0.18], [-0.05, 1.26, -0.25], [-0.2, 1.34, -0.25]], 0.11, o.color, { flat: 0.6, tip: 0.05 }),
  ],
  /** holka se dvěma culíky */
  holka: (o) => [
    scalp({ ...o, part: 0, line: (az) => mix(0.52, 0.0, smooth(0.5, 1.35, az)) - 0.5 * smooth(1.45, 2.6, az), thick: (d) => 0.13 + 0.06 * smooth(0.3, 1, d.y) }),
    ...[-1, 1].flatMap((s) => [
      lock([[s * 0.04, 0.96, 0.5], [s * 0.4, 0.8, 0.74], [s * 0.78, 0.36, 0.6]], 0.2, o.color, { flat: 0.55, tip: 0.35 }),
      lock([[s * 0.98, 0.28, -0.12], [s * 1.36, 0.22, -0.1], [s * 1.52, -0.3, -0.05], [s * 1.36, -0.82, 0.02]], 0.27, o.color, { flat: 0.9 }),
      mesh(ball(0.12, 12), organic({ color: '#ff5fa2', bump: 0, pattern: 2, cavity: 0 }), { at: [s * 1.02, 0.3, -0.12] }),
    ]),
  ],
  /** babička: šedé vlasy s drdolem */
  babicka: (o) => [
    scalp({ ...o, part: 0, line: (az) => mix(0.46, -0.02, smooth(0.5, 1.35, az)) - 0.5 * smooth(1.45, 2.6, az), thick: (d) => 0.19 + 0.05 * smooth(0.3, 1, d.y) }),
    mesh(sculpt(ball(0.4, 24), (p) => 0.03 * Math.sin(Math.atan2(p.x, p.z) * 9 + p.y * 9)), hairMat(o.color), { at: [0, 1.36, -0.15] }),
  ],
  /** miminko: chomáček na temeni */
  mimi: (o) => [
    lock([[0.02, 0.98, 0.22], [0.1, 1.2, 0.3], [0.02, 1.32, 0.46], [-0.12, 1.24, 0.52]], 0.1, o.color, { flat: 0.6, tip: 0.1 }),
    lock([[-0.05, 0.98, 0.18], [-0.16, 1.16, 0.2], [-0.3, 1.2, 0.3]], 0.08, o.color, { flat: 0.6, tip: 0.1 }),
    lock([[0.1, 0.98, 0.16], [0.24, 1.12, 0.18], [0.36, 1.12, 0.28]], 0.07, o.color, { flat: 0.6, tip: 0.1 }),
  ],
  /** děda: vlasy jen kolem uší */
  deda: (o) => [
    scalp({ ...o, part: 0, grooves: 30, top: 0.52, line: (az) => mix(0.7, -0.08, smooth(0.85, 1.45, az)) - 0.4 * smooth(1.5, 2.6, az), thick: () => 0.2 }),
  ],
};

/**
 * Postavička z hlíny. Hlava má poloměr 1 a střed v počátku; tělo je pod ní.
 * @param look { style, hair, skin, eyes, nose, top, w } – nose = velikost nosu, w = šířka obličeje
 */
export function person({ style, hair = '#5a3420', skin = '#f3b896', eyes = '#3d8f6a', nose = 1, top = '#4aa3df', w = 1, brows, glasses = false, moustache, smile = 1, body = 1, seed = 1, eyeSize = 1, lips = '#a4473f' }) {
  const root = new THREE.Group(), head = new THREE.Group();
  root.add(head);
  const blush = [[0.52, -0.3, 0.72], [-0.52, -0.3, 0.72]].map((at) => ({ at, r: 0.27, color: '#ff6b5e', amount: 0.5 }));
  const skinMat = (extra = {}) => organic({ color: skin, deep: vec(skin).multiply(vec('#c9604a')), glow: vec(skin).lerp(vec('#ff7a55'), 0.35), vary: vec(skin).lerp(vec('#ff9b80'), 0.25), varyAmount: 0.4, bump: 0.006, scale: 9, cavity: 0.05, rim: 0.45, inner: 0.04, roughness: 0.5, clearcoat: 0.18, clearcoatRoughness: 0.5, ...extra });
  const g = ball(1, 30), p = g.attributes.position, d = V();
  for (let i = 0; i < p.count; i++) { d.fromBufferAttribute(p, i).normalize(); const e = headPoint(d, w); p.setXYZ(i, e.x, e.y, e.z); }
  g.computeVertexNormals();
  head.add(mesh(g, skinMat({ spots: blush })));
  head.add(mesh(sculpt(ball(1, 14), (q) => 0.12 * gauss(q, 0, -0.5, 0.8, 0.7)), skinMat({ spots: [{ at: [0, -0.1, 1], r: 0.9, color: '#ff7d6a', amount: 0.32 }] }), { at: face(0, -0.16, w, 0.02 + 0.03 * nose).toArray(), scale: [0.115 * nose, 0.105 * nose, 0.12 * nose] }));
  [-1, 1].forEach((s) => head.add(mesh(sculpt(ball(1, 12), (q) => -0.3 * gauss(q, s * 0.9, 0.05, 0.35, 0.5)), skinMat({ spots: [{ at: [s * 0.8, 0, 0.4], r: 0.7, color: '#e8705c', amount: 0.45 }] }), { at: [s * 0.93 * w, -0.06, -0.04], scale: [0.13, 0.23, 0.16], turn: [0, 0, -s * 0.18] })));

  // oči s víčky; pohled a mrkání nastavuje look()
  const R = 0.232 * eyeSize, eyeGroups = [-1, 1].map((s) => {
    const at = face(s * 0.335, 0.05, w, -0.085), e = new THREE.Group();
    e.position.copy(at); e.scale.set(1, 1.12, 0.8);
    const bulb = eyeball(eyes, R);
    const spark = mesh(ball(0.042, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, 2.6, 2.6) }), { cast: false, receive: false, at: [-0.075, 0.085, R * 0.9] });
    const lidGeo = new THREE.SphereGeometry(R * 1.07, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2);
    const lid = mesh(lidGeo, skinMat({ side: THREE.DoubleSide }));
    const lash = mesh(tube((t) => { const a = mix(-0.08, Math.PI + 0.08, t); return V(Math.cos(a) * R * 1.085, 0, Math.sin(a) * R * 1.085); }, (t) => 0.021 * (0.5 + 0.5 * Math.sin(t * Math.PI)) + 0.004, { steps: 40, sides: 10 }), organic({ color: vec(brows ?? hair).multiplyScalar(0.45), bump: 0, pattern: 2, cavity: 0, rim: 0.1 }), { cast: false });
    const cover = group(lid, lash);
    e.add(bulb, spark, cover);
    head.add(e);
    return { s, e, bulb, spark, cover };
  });
  const browMat = organic({ color: brows ?? vec(hair).multiplyScalar(0.8), bump: 0.03, scale: 14, rim: 0.2, roughness: 0.6, clearcoat: 0.1 });
  const browRig = [-1, 1].map((s) => {
    const c = new THREE.CatmullRomCurve3([-0.17, -0.06, 0.06, 0.17].map((x, i) => { const q = face(s * (0.35 - x), 0.415 + [-0.035, 0.012, 0.03, 0][i], w, 0.035); return q; }));
    const b = mesh(tube(c, (t) => 0.036 * mix(0.55, 1, Math.sin(clamp(t, 0.05, 0.95) * Math.PI)), { steps: 30, sides: 14, flat: 0.8 }), browMat);
    head.add(b);
    return b;
  });
  const lip = organic({ color: lips, deep: vec(lips).multiplyScalar(0.5), bump: 0, pattern: 2, cavity: 0, rim: 0.3, roughness: 0.35 });
  const mouth = mesh(tube(new THREE.CatmullRomCurve3([-1, -0.6, -0.2, 0.2, 0.6, 1].map((x) => face(x * 0.25 * smile, -0.43 - 0.085 * smile * (1 - x * x), w, 0.012))), (t) => 0.03 * mix(0.6, 1, Math.sin(clamp(t, 0.04, 0.96) * Math.PI)), { steps: 40, sides: 14 }), lip);
  head.add(mouth);
  if (moustache) [-1, 1].forEach((s) => head.add(lock([[s * 0.02, -0.29, face(0, -0.29, w, 0.06).z], [s * 0.16, -0.32, face(0.16, -0.32, w, 0.07).z], [s * 0.33, -0.36, face(0.33, -0.36, w, 0.03).z]], 0.085, moustache, { flat: 0.8, tip: 0.2 })));
  if (glasses) {
    const wire = new THREE.MeshPhysicalMaterial({ color: '#5b4636', metalness: 0.3, roughness: 0.25, clearcoat: 1 });
    [-1, 1].forEach((s) => head.add(mesh(new THREE.TorusGeometry(0.275, 0.022, 14, 48), wire, { at: [s * 0.335, 0.05, 1.0], turn: [0, s * 0.12, 0] }), mesh(tube(new THREE.LineCurve3(V(s * 0.6, 0.1, 0.97), V(s * 0.98, 0.08, 0.02)), 0.017, { steps: 4, sides: 10, cap: 3 }), wire)));
    head.add(mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.14, 10), wire, { at: [0, 0.09, 1.02], turn: [0, 0, Math.PI / 2] }));
  }
  STYLES[style]({ w, color: hair, seed }).forEach((x) => head.add(x));

  // tělo: krk, ramena, svetr s žebrováním
  const knit = organic({ color: top, deep: vec(top).multiplyScalar(0.45), glow: vec(top).lerp(vec('#ffffff'), 0.4), bump: 0.035, scale: 16, cavity: 0.22, rim: 0.5, roughness: 0.8, clearcoat: 0, sheen: 0.6, sheenRoughness: 0.6 });
  const shoulder = (t) => body * mix(0.44, 1.02, Math.sqrt(1 - (1 - clamp(t / 0.34)) ** 2.4)) * mix(1, 0.96, smooth(0.4, 1, t));
  const torso = mesh(tube((t) => V(0, mix(-1.2, -3.9, t), mix(-0.1, 0, smooth(0, 0.3, t))), shoulder, { steps: 40, sides: 40, flat: 0.66 }), knit);
  const neck = mesh(tube((t) => V(0, mix(-0.7, -1.4, t), -0.08), (t) => mix(0.36, 0.42, t), { steps: 14, sides: 32 }), skinMat());
  const collar = mesh(new THREE.TorusGeometry(0.42 * mix(1, body, 0.6), 0.105, 20, 56), knit, { at: [0, -1.15, -0.08], turn: [Math.PI / 2 - 0.1, 0, 0] });
  const arms = [-1, 1].map((s) => mesh(tube(new THREE.CatmullRomCurve3([V(s * 0.78 * body, -1.56, -0.02), V(s * 1.13 * body, -2.0, 0.02), V(s * 1.2 * body, -2.8, 0.1), V(s * 1.1 * body, -3.7, 0.3)]), (t) => mix(0.31, 0.26, t) * mix(1, body, 0.5), { steps: 26, sides: 22 }), knit));
  root.add(torso, neck, collar, ...arms);

  root.userData = {
    head, eyes: eyeGroups, brows: browRig, mouth, torso, arms,
    /** x, y = kam se dívá (−1…1), blink 0…1, lift = zvednuté obočí, sad = smutná pusa 0…1 */
    look({ x = 0, y = 0, blink = 0, lift = 0, sad = 0 } = {}) {
      const lipY = -0.43 - 0.043 * smile, turn = mix(1, -0.85, sad); mouth.scale.y = turn; mouth.position.set(0, lipY * (1 - turn) - 0.015 * sad, 0.035 * sad);
      eyeGroups.forEach(({ bulb, cover }) => { bulb.rotation.set(-y * 0.4, x * 0.45, 0); cover.rotation.x = mix(-0.86 - y * 0.12, 0.42, blink); });
      browRig.forEach((b) => { b.position.y = lift * 0.07 - blink * 0.02; });
    },
    glowEyes(v) { eyeGroups.forEach(({ bulb }) => { bulb.material.userData.u.uGlow.value = v; }); },
  };
  root.userData.look();
  return root;
}

/** Mrkání: občas, nepravidelně, 0,16 s */
export function blinks(t, seed = 0) {
  const r = rng(Math.floor(seed * 1000) + 7);
  let at = 0.8 + r() * 1.8;
  while (at < t + 1) { const d = Math.abs(t - at); if (d < 0.1) return 1 - (d / 0.1) ** 2; at += 1.9 + r() * 2.6; }
  return 0;
}

export const FAMILY = {
  mama: { style: 'mama', hair: '#a4481f', skin: '#f6bd9e', eyes: '#17a563', nose: 0.95, top: '#f0628f', w: 0.95, body: 0.92, lips: '#d2485a' },
  tata: { style: 'tata', hair: '#33211a', skin: '#e9a883', eyes: '#8a4310', nose: 1.95, top: '#3f7fd6', w: 1.04, body: 1.12 },
  dite: { style: 'kluk', hair: '#7a3b1c', skin: '#f3b492', eyes: '#17a563', nose: 1.55, top: '#ffb42e', w: 1.02, body: 0.8, eyeSize: 1.12 },
  sestra: { style: 'holka', hair: '#c4622a', skin: '#f6bd9e', eyes: '#8a4310', nose: 0.95, top: '#8a63e8', w: 1.0, body: 0.76, eyeSize: 1.12 },
  mimi: { style: 'mimi', hair: '#a8652c', skin: '#fac7ab', eyes: '#3f7fd6', nose: 0.85, top: '#9fd8ff', w: 1.08, body: 0.62, eyeSize: 1.22, brows: '#c98f63' },
  babicka: { style: 'babicka', hair: '#d9d6de', skin: '#f4bea2', eyes: '#1fa06a', nose: 1.1, top: '#f0468f', w: 0.97, body: 0.92, glasses: true, brows: '#a8a2ae' },
  deda: { style: 'deda', hair: '#e4e2e8', skin: '#efb18f', eyes: '#4a7fc0', nose: 1.7, top: '#ff9a1f', w: 1.04, body: 1.05, moustache: '#e4e2e8', brows: '#c9c5cf' },
};
