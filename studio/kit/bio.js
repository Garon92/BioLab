import * as THREE from 'three';
import { KIN } from './chromosome.js';
import { membrane, organic } from './materials.js';
import { noise3, rng } from './random.js';
import { V, ball, clamp, group, mesh, mix, popcorn, sculpt, smooth, tube } from './shapes.js';
import { Hose } from './strand.js';

/**
 * Zkopírovaný chromozom: dvě stejné poloviny. u.open(0) = leží na sobě, 1 = písmeno X; u.paint(polovina, kousek, rod) přebarví kousek.
 * pieces = barvy úseků shora dolů pro obě poloviny, nebo pro každou zvlášť.
 */
export function xchrom({ kin = 'mamaBabicka', length = 2.6, radius = 0.33, waist = 0.42, seed = 2, detail = 0.8, pieces, colors } = {}) {
  const list = (i) => (pieces ? (Array.isArray(pieces[0]) ? pieces[i] : pieces) : [{ to: 1, kin }]), g = new THREE.Group();
  const r = (t) => radius * (1 - 0.4 * Math.exp(-(((t - waist) / 0.055) ** 2))) * (0.95 + 0.05 * Math.sin(t * 9 + seed));
  const halves = [0, 1].map((i) => {
    const h = new THREE.Group(); let from = 0;
    h.userData.pieces = list(i).map(({ to, kin: k }) => {
      const geo = sculpt(tube((t) => V(0, mix(0.5, -0.5, t) * length, 0), r, { from, to, steps: Math.ceil((to - from) * 120 * detail), sides: Math.ceil(44 * detail), cap: Math.ceil(11 * detail) }), popcorn(1.45 / radius, radius * 0.22, seed + from));
      const look = colors ?? KIN[k], m = mesh(geo, organic({ ...look, heights: true, cavity: 0.6, scale: 3.2 / radius, bump: 0.045 * radius / 0.36, rim: 0.95, inner: 0.07, varyAmount: 0.55, roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.18 }));
      m.userData = { base: geo.attributes.position.array.slice(), nor: geo.attributes.normal.array.slice(), from, to, kin: k }; m.frustumCulled = false; from = to; h.add(m); return m;
    });
    g.add(h); return h;
  });
  /** Prohne polovinu do oblouku: posun x podle výšky a odpovídající náklon normál */
  const bow = (m, b) => { const { base, nor } = m.userData, p = m.geometry.attributes.position, n = m.geometry.attributes.normal; for (let i = 0; i < base.length; i += 3) { const t = 0.5 - base[i + 1] / length, s = Math.PI * clamp(t), f = b * length * 0.5 * Math.sin(s), d = -b * 0.5 * Math.PI * Math.cos(s); p.array[i] = base[i] + f; const nx = nor[i], ny = nor[i + 1] - d * nor[i], l = Math.hypot(nx, ny, nor[i + 2]); n.array[i] = nx / l; n.array[i + 1] = ny / l; n.array[i + 2] = nor[i + 2] / l; } p.needsUpdate = n.needsUpdate = true; };
  let last = null;
  const bowed = [NaN, NaN];
  const u = { halves, length, radius, waist, /** prohne jednu polovinu, b > 0 bříškem doprava */ bend(i, b) { if (Math.abs(b - bowed[i]) < 1e-4) return; bowed[i] = b; halves[i].userData.pieces.forEach((m) => bow(m, b)); }, open(k, bend = 0.42) {
    if (k === last) return; last = k;
    halves.forEach((h, i) => { const side = i ? 1 : -1, b = -side * bend * k; h.userData.pieces.forEach((m) => bow(m, b)); h.position.x = side * (0.5 * bend * length * Math.sin(Math.PI * waist) + radius * 0.5) * k; h.position.z = (i ? -1 : 1) * 0.02 * (1 - k); h.visible = i === 0 || k > 0.001; });
  }, paint(i, j, kin) { const m = halves[i].userData.pieces[j], k = KIN[kin], q = m.material.userData.u; m.material.color.set(k.color); q.uDeep.value.set(k.deep); q.uGlow.value.set(k.glow); q.uVary.value.set(k.vary); },
  pulse(k) { halves.forEach((h) => h.userData.pieces.forEach((m) => { m.material.userData.u.uPulse.value = k; })); } };
  g.userData = u; u.open(1);
  return g;
}
export const ORANGE = { color: '#ff8a1f', deep: '#a83a06', glow: '#ffd36a', vary: '#ff5f1f' };

/** Zlatý hrbolatý stroj z náhledovky „Kopírování DNA“ (enzym) */
export const machine = (color = '#f3b41f', { size = 1, seed = 3, deep, bumps = 2.1, vary } = {}) => mesh(sculpt(ball(size, 44), popcorn(bumps / size, 0.2 * size, seed)), organic({ color, deep: deep ?? new THREE.Color(color).multiplyScalar(0.42), glow: new THREE.Color(color).lerp(new THREE.Color('#ffffff'), 0.5), vary: vary ?? new THREE.Color(color).lerp(new THREE.Color('#ffffff'), 0.12), varyAmount: 0.5, heights: true, cavity: 0.55, bump: 0.02 * size, scale: 4 / size, rim: 0.85, inner: 0.06, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.2 }));

/** Červená krvinka: u.sickle(0…1) ji zkroutí do srpku. Osa disku je y. */
export function redcell({ radius = 1, detail = 26, color = '#e3202f', seed = 1 } = {}) {
  const g = ball(1, detail), dirs = g.attributes.position.array.slice(), p = g.attributes.position;
  const m = mesh(g, organic({ color, deep: '#86081a', glow: '#ff9a90', vary: '#ff4a3f', varyAmount: 0.5, bump: 0.02, scale: 9, cavity: 0.12, rim: 0.75, inner: 0.05, roughness: 0.32, clearcoat: 0.8, clearcoatRoughness: 0.25 }));
  m.frustumCulled = false; let last = null;
  m.userData.sickle = (k) => {
    if (k === last) return; last = k;
    for (let i = 0; i < dirs.length; i += 3) {
      const l = Math.hypot(dirs[i], dirs[i + 1], dirs[i + 2]), x = dirs[i] / l, y = dirs[i + 1] / l, z = dirs[i + 2] / l, rho = Math.min(1, Math.hypot(x, z)), h = 0.62 * Math.sqrt(1 - rho * rho) * (0.32 + 2.0 * rho ** 2 - 1.123 * rho ** 4);
      const taper = Math.max(0.03, 1 - Math.abs(x) ** 2.1), X = x * 1.32, w = 0.02 * noise3(x * 3 + seed, y * 3, z * 3);
      p.array[i] = radius * mix(x, X, k); p.array[i + 1] = radius * mix(Math.sign(y) * h + w, y * 0.3 * taper, k); p.array[i + 2] = radius * mix(z, z * 0.34 * taper + 0.62 * x * x - 0.25, k);
    }
    p.needsUpdate = true; g.computeVertexNormals();
  };
  m.userData.sickle(0);
  return m;
}

/**
 * Buňka, která se umí rozdělit jako na náhledovce „Mitóza a meióza“: u.split(0) = koule, 1 = dvě buňky. Dělí se podél x.
 * u.centers = středy obou polovin, u.r = jejich poloměr. Objem zůstává stejný: buňka se protáhne a zaškrtí, nenafoukne se.
 */
const swell = (f, reach) => {
  let v = 0;
  for (let i = 0, st = reach / 60; i < 60; i++) {
    const x = (i + 0.5) * st; if (f(x, 0, 0) >= 0) continue;
    let lo = 0, hi = reach; for (let j = 0; j < 22; j++) { const y = (lo + hi) / 2; if (f(x, y, 0) < 0) lo = y; else hi = y; }
    v += lo * lo * st;
  }
  return Math.cbrt(1.5 * v);
};
export function duo({ radius = 2, color = '#7fe0d2', edge = '#e9fffb', detail = 26, seed = 1 } = {}) {
  const g = new THREE.Group(), u = { r: radius, centers: [V(), V()] };
  const mats = [membrane({ color, edge, base: 0.12, strength: 0.42, power: 1.6, scale: 0.9, ripple: 0.24, side: THREE.BackSide, gloss: 0.15 }), membrane({ color, edge, base: 0.03, strength: 1.0, power: 1.9, scale: 0.8, ripple: 0.4 })];
  const shell = ball(1, detail), dirs = shell.attributes.position.array.slice();
  const sides = [-1, 1].map(() => { const s = shell.clone(); const pair = mats.map((m, j) => { const x = mesh(s, m, { cast: false, receive: false }); x.renderOrder = j ? 6 : 1; x.frustumCulled = false; g.add(x); return x; }); return { geo: s, pair, all: s.index.array.slice(), cut: new Uint8Array(s.attributes.position.count) }; });
  u.split = (k) => {
    const d = radius * 1.12 * k, r = radius * mix(1, 0.794, smooth(0, 0.9, k)), soft = radius * mix(0.9, 0.12, smooth(0.35, 0.95, k)) + 0.001;
    const f = (x, y, z) => { const a = Math.hypot(x + d, y, z) - r, b = Math.hypot(x - d, y, z) - r, h = clamp(0.5 + (0.5 * (b - a)) / soft); return mix(b, a, h) - soft * h * (1 - h) * (k > 0.001 ? 1 : 0); };
    // hrdlo mezi půlkami
    let neck = 0; for (let y = 0, st = radius / 24; y < radius * 1.2; y += st) if (f(0, y, 0) < 0) neck = y; if (f(0, 0, 0) >= 0) neck = 0;
    const size = radius / swell(f, d + r + soft);
    u.r = r * size; u.neck = neck * size; u.centers[0].set(-d * size, 0, 0); u.centers[1].set(d * size, 0, 0);
    sides.forEach(({ geo, all, cut }, i) => {
      const s = i ? 1 : -1, cx = s * d, P = geo.attributes.position.array, N = geo.attributes.normal.array;
      for (let j = 0; j < dirs.length; j += 3) {
        const x = dirs[j], y = dirs[j + 1], z = dirs[j + 2]; let q = r;
        for (let n = 0; n < 6; n++) q -= f(cx + x * q, y * q, z * q) * 0.95;
        let px = cx + x * q, py = y * q, pz = z * q;
        cut[j / 3] = px * s < 0 ? 1 : 0; if (cut[j / 3]) { const l = Math.hypot(y, z) || 1; px = 0; py = (y / l) * neck; pz = (z / l) * neck; }
        const wob = size * (1 + 0.018 * noise3(px * size * 0.9 + seed, py * size * 0.9, pz * size * 0.9)), a = Math.hypot(px + d, py, pz) || 1, b = Math.hypot(px - d, py, pz) || 1, h = clamp(0.5 + (0.5 * (b - a)) / soft);
        P[j] = px * wob; P[j + 1] = py * wob; P[j + 2] = pz * wob;
        const nx = h * (px + d) / a + (1 - h) * (px - d) / b, ny = py * (h / a + (1 - h) / b), nz = pz * (h / a + (1 - h) / b), l = Math.hypot(nx, ny, nz) || 1; N[j] = nx / l; N[j + 1] = ny / l; N[j + 2] = nz / l;
      }
      // plochy celé za řezem vynechat, jinak by uprostřed zůstala přepážka
      const I = geo.index.array; let m = 0; for (let j = 0; j < all.length; j += 3) if (!(cut[all[j]] && cut[all[j + 1]] && cut[all[j + 2]])) { I[m] = all[j]; I[m + 1] = all[j + 1]; I[m + 2] = all[j + 2]; m += 3; }
      geo.setDrawRange(0, m); geo.index.needsUpdate = geo.attributes.position.needsUpdate = geo.attributes.normal.needsUpdate = true;
    });
  };
  u.fade = (k) => mats.forEach((m) => { m.uniforms.opacity.value = k; });
  g.userData = u; u.split(0);
  return g;
}

/** Jádro buňky: hrbolatá koule */
export const nucleus = (radius = 0.7, color = '#2f7de8', extra = {}) => mesh(sculpt(ball(radius, 34), popcorn(5.2 / (radius * 1.0) * 0.98, 0.055 * radius, 2)), organic({ color, deep: new THREE.Color(color).multiplyScalar(0.28), glow: new THREE.Color(color).lerp(new THREE.Color('#ffffff'), 0.55), vary: new THREE.Color(color).lerp(new THREE.Color('#35d8ff'), 0.45), heights: true, cavity: 0.5, bump: 0.02, scale: 6 / radius, rim: 1.1, inner: 0.05, varyAmount: 0.7, roughness: 0.3, ...extra }));

/** Korálek (dílek bílkoviny) */
export const BEADS = ['#f0468f', '#ff9a1f', '#8a63e8', '#23b5d8', '#4cc46a', '#ffd23f', '#f0655a', '#5c7cf0'];
/** Korálky na niti: u.place(body[], kolik je vidět) */
export function beads({ n = 12, radius = 0.3, colors = BEADS, string = '#fff1dc' } = {}) {
  const g = new THREE.Group(), geo = ball(radius, 14), hose = new Hose(organic({ color: string, bump: 0, pattern: 2, cavity: 0, rim: 0.6 }), { max: n * 6 + 2, sides: 8 });
  const list = Array.from({ length: n }, (_, i) => { const m = mesh(geo, organic({ color: colors[i % colors.length], vary: '#ffffff', varyAmount: 0.18, bump: 0, pattern: 2, cavity: 0, scale: 2, rim: 0.7, inner: 0.05, roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.12 })); g.add(m); return m; });
  g.add(hose.mesh);
  g.userData = { list, place(pts, shown = n, size = () => 1) {
    list.forEach((m, i) => { const k = clamp(shown - i); m.visible = k > 0.001; m.position.copy(pts[i]); m.scale.setScalar(Math.max(0.001, k * size(i))); });
    const last = Math.min(n - 1, Math.max(0, Math.ceil(shown) - 1)); if (last < 1) { hose.mesh.visible = false; return; }
    const curve = new THREE.CatmullRomCurve3(pts.slice(0, last + 1)); hose.set(curve.getPoints(last * 5), radius * 0.26);
  } };
  return g;
}

/** Ribozom: velká a malá podjednotka, mezi nimi žlábek pro opis. u.work(0…1) = nádech při čtení */
export function ribosome({ size = 1, color = '#8a63e8', small = '#5c7cf0' } = {}) {
  const top = machine(color, { size: 1.25, seed: 5, bumps: 2.3 }), low = machine(small, { size: 0.95, seed: 8, bumps: 2.1 }), g = group(top, low);
  top.scale.set(1.12, 0.84, 0.9); top.position.y = 1.12; low.scale.set(1.3, 0.8, 0.9); low.position.y = -1.05; g.scale.setScalar(size);
  g.userData.work = (k) => { top.position.y = 1.12 + 0.09 * k; low.position.y = -1.05 - 0.05 * k; };
  return g;
}

/** Mitochondrie z náhledovky „Zajímavosti“ (rozříznutá) nebo jako malá fazole */
export function mito({ size = 1, open = true, warm = false, color = warm ? '#f5792a' : '#1f8fc4', inside = warm ? '#ffc93a' : '#19c9b0' } = {}) {
  const tone = warm ? { deep: '#9c3208', glow: '#ffe0a8', vary: '#ff5a36' } : { deep: '#0b3f75', glow: '#8fe6ff', vary: '#3a6fe0' };
  const g = new THREE.Group(), L = 1.25, R = 0.95;
  if (!open) { const body = mesh(tube((t) => V(0.12 * Math.sin(t * Math.PI), 0, 0).add(V(mix(-0.55, 0.55, t), 0, 0)), 0.36, { steps: 30, sides: 28 }), organic({ color: '#ff8427', deep: '#a83708', glow: '#ffd08a', vary: '#ff5a36', bump: 0.02, scale: 5, cavity: 0.2, rim: 0.9, roughness: 0.25 })); const wave = wavy(0.55, 0.24, 7, 0.34); g.add(body, mesh(tube(wave, 0.045, { steps: 110, sides: 8, cap: 3 }), organic({ color: '#ffd98a', bump: 0, pattern: 2, cavity: 0, rim: 0.4 }))); g.scale.setScalar(size); return g; }
  // miska: zadní polovina tobolky, na kraji tlustý lem, uvnitř klikatá blána
  const cap = sculpt(ball(1, 46), () => 0), p = cap.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); p.setXYZ(i, x * R + Math.sign(x) * L * smooth(0, 0.35, Math.abs(x)), y * R, Math.min(z, 0.06) * R * 0.95); } cap.computeVertexNormals();
  g.add(mesh(cap, organic({ color, ...tone, varyAmount: 0.6, bump: 0.05, scale: 5, cavity: 0.5, rim: 0.6, roughness: 0.3, side: THREE.DoubleSide })));
  const rim = Array.from({ length: 61 }, (_, i) => { const a = (i / 60) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); return V(c * R + Math.sign(c) * L * smooth(0, 0.35, Math.abs(c)), s * R, 0.06); });
  g.add(mesh(tube(new THREE.CatmullRomCurve3(rim.slice(0, -1), true), 0.13, { steps: 200, sides: 16, cap: 1 }), organic({ color, ...tone, varyAmount: 0.7, bump: 0.05, scale: 6, cavity: 0.45, rim: 0.9, roughness: 0.25 })));
  const fold = []; const K = 11; for (let i = 0; i <= K * 8; i++) { const t = i / (K * 8), x = mix(-L - 0.42, L + 0.42, t), w = Math.sin(t * K * Math.PI), H = 0.66 * Math.sqrt(Math.max(0.12, 1 - Math.max(0, (Math.abs(x) - L) / R) ** 2)); fold.push(V(x + 0.07 * Math.cos(t * K * Math.PI * 2), H * Math.sign(w) * Math.abs(w) ** 0.55, 0.02)); }
  g.add(mesh(tube(new THREE.CatmullRomCurve3(fold), 0.085, { steps: 420, sides: 14, flat: 2.6 }), organic({ color: inside, ...(warm ? { deep: '#b8560a', glow: '#fff3c0', vary: '#ffe066' } : { deep: '#04645e', glow: '#b0fff0', vary: '#35e6a8' }), varyAmount: 0.6, bump: 0.03, scale: 7, cavity: 0.3, rim: 1, inner: 0.08, roughness: 0.2 })));
  g.scale.setScalar(size); return g;
}
function wavy(half, amp, turns, z) { return (t) => { const y = amp * Math.sin(t * Math.PI * turns); return V(mix(-half, half, t), y + 0.0, z - 1.1 * y * y); }; }

/** Cívka (histon) z náhledovky „Zapínání genů“ */
export const spool = (radius = 0.8, color = '#ff7f96', seed = 2) => mesh(sculpt(ball(radius, 34), popcorn(1.75 / radius, 0.24 * radius, seed)), organic({ color, deep: '#a82a4c', glow: '#ffd0d4', vary: '#ff9f8f', varyAmount: 0.5, heights: true, cavity: 0.5, bump: 0.01, scale: 5, rim: 0.8, inner: 0.06, roughness: 0.25, clearcoat: 1 }));

/** Buňka s ostny z náhledovky „Rakovina“ */
export function spiky({ radius = 1, color = '#ec4b80', seed = 3, spikes = 70 } = {}) {
  const r = rng(seed), at = Array.from({ length: spikes }, () => { const y = r() * 2 - 1, a = r() * 6.283, k = Math.sqrt(1 - y * y); return [V(Math.cos(a) * k, y, Math.sin(a) * k), 0.16 + 0.3 * r() ** 2, 0.1 + 0.05 * r()]; }), n = V();
  const pop = popcorn(3.4, 0.07, seed);
  return mesh(sculpt(ball(radius, 60), (p) => { n.copy(p).normalize(); let h = 0; for (const [d, len, w] of at) { const c = 1 - n.dot(d); if (c < 0.12) h = Math.max(h, len * Math.exp(-c / (w * w * 0.55))); } return radius * (h + pop(n)); }), organic({ color, deep: '#8f1244', glow: '#ffb3cf', vary: '#ff7ab0', varyAmount: 0.6, bump: 0.04, scale: 5, cavity: 0.35, rim: 0.9, inner: 0.08, roughness: 0.32 }));
}
