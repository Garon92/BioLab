import * as THREE from 'three';
import { film } from '../film.js';
import { nucleus, redcell, spool, xchrom } from '../kit/bio.js';
import { cell } from '../kit/cell.js';
import { pop, stream } from '../kit/fx.js';
import { membrane, organic } from '../kit/materials.js';
import { FAMILY, person } from '../kit/person.js';
import { rng } from '../kit/random.js';
import { V, ball, clamp, mesh, mix, smooth } from '../kit/shapes.js';
import { alive, bell, stage } from '../kit/stage.js';
import { Hose, dna, letters } from '../kit/strand.js';
import { box, clock, orb, rod, wire } from '../kit/things.js';
import { book, cells, door, floor, gloss, many, ruler, wound } from '../kit/toys.js';
import text from './meritko.text.json';

const TEAL = ['#1f8fe0', '#12b5a6'];
const silk = (c) => organic({ color: c, vary: new THREE.Color(c).lerp(new THREE.Color('#ffffff'), 0.3), varyAmount: 0.6, bump: 0, pattern: 2, cavity: 0, rim: 1, inner: 0.07, roughness: 0.2, clearcoat: 1 });

export default film(text, {
  /** Bilion za bilionem: kluk počítá buňky */
  telo(cue, len) {
    const s = stage('mint', { reach: 9, blur: 0.12 }), k = person(FAMILY.dite), N = 130, swarm = cells(N), r = rng(3), count = cue('pocital'), milion = cue('milion'), c = clock({ size: 1.05 });
    k.position.set(0, -0.35, 0); c.position.set(3.1, 0.75, 0.6); c.rotation.y = -0.35; s.add(k, swarm, c);
    const home = Array.from({ length: N }, () => { const a = r() * 6.283, y = r() * 2 - 1, R = 2.3 + 3.8 * r(); return [Math.cos(a) * R * 1.15, y * 2.7, Math.sin(a) * R * 0.75 - 1.2, 0.1 + 0.26 * r() ** 1.7, r() * 9]; });
    for (let i = 0; i < 5; i++) s.hear(count - 0.2 + i * 1.0, 'tikot', 0.4, 0.55); s.hear(0.3, 'bublani', -0.3, 0.7).hear(milion, 'rozkvet', 0, 0.6);
    return s.shot((t) => {
      const spin = smooth(count - 0.4, milion, t);
      home.forEach(([x, y, z, z0, a], i) => { const w = 0.16 * t + a, near = Math.hypot(x, z) < 1.9 ? 1.4 : 1, R = Math.hypot(x, z) * near, th = Math.atan2(z, x) + 0.13 * t; const X = Math.cos(th) * R, Z = Math.sin(th) * R; swarm.userData.place(i, [X, y + 0.2 * Math.sin(w * 5), Z], z0 * pop(t, 0.12 + (i % 30) * 0.045, 0.7) * (1 - smooth(2.3, 1.5, Math.abs(X)) * smooth(-0.6, 0.3, Z))); swarm.userData.tint(i, '#2f7de8', 1 + 1.6 * bell((t - count) * 24 % N, i, 2) * (t > count ? 1 : 0)); });
      const look = Math.sin(t * 1.7), tired = smooth(count + 1.5, milion, t); alive(k, t, 0, { x: 0.8 * look, y: 0.35 * Math.sin(t * 2.3), lift: 0.6 * bell(t, 1.6, 0.8) - 0.4 * tired, shut: tired > 0.05 ? Math.max(0.5 * tired, bell(t, milion + 0.6, 0.25)) : undefined, tilt: 0.12 * tired });
      c.scale.setScalar(1.05 * pop(t, count - 0.4, 0.8)); c.userData.time(3 + 0.4 * t + 26 * spin * spin);
      return [mix(9.6, 12.2, smooth(0.2, len, t)), mix(-8, 8, t / len), 4, [0.35 * smooth(count - 0.5, count + 0.5, t), 0.05, 0]];
    });
  },

  /** Do buňky a do jádra */
  jadro(cue, len) {
    const s = stage('mint', { reach: 8, blur: 0.11, seed: 2 }), c = cell({ radius: 3 }), lezi = cue('lezi') - 0.25, core = cue('jadro');
    const glass = mesh(ball(1.06, 40), membrane({ color: '#5aa7ff', edge: '#d9efff', base: 0.1, strength: 0.95, power: 1.7, scale: 1.6, ripple: 0.3 }), { cast: false, receive: false }); glass.renderOrder = 4;
    const nit = [new Hose(silk('#1f6fe8'), { max: 900, sides: 9 }), new Hose(silk('#19c9b0'), { max: 900, sides: 9 })], tangle = (k, j) => { const a = k * 190 + j * Math.PI; return V(0.5 * Math.sin(k * 47 + 1) + 0.27 * Math.sin(k * 101), 0.5 * Math.cos(k * 39) + 0.27 * Math.cos(k * 89 + 2), 0.5 * Math.sin(k * 53 + 3) + 0.25 * Math.cos(k * 97)).add(V(Math.cos(a), Math.sin(a), Math.sin(a + 1)).multiplyScalar(0.032)); };
    const inside = new THREE.Group(); inside.add(...nit.map((h) => h.mesh), glass); c.userData.core.add(inside); s.add(c);
    nit.forEach((h, j) => h.set(Array.from({ length: 880 }, (_, i) => tangle(i / 879, j)), 0.03));
    s.hear(0.2, 'bublani', 0, 0.6).hear(core, 'lup').hear(lezi - 0.1, 'svist', 0, 0.7).hear(lezi + 0.5, 'jiskry');
    const nuc = c.userData.nucleus; nuc.material.transparent = true;
    return s.shot((t) => {
      const open = smooth(lezi - 0.2, lezi + 0.5, t); nuc.visible = open < 0.99; nuc.material.opacity = 1 - open; nuc.material.depthWrite = open < 0.5; nuc.scale.setScalar(1 + 0.05 * bell(t, core + 0.2, 0.25)); nuc.material.userData.u.uPulse.value = 0.5 * bell(t, core + 0.25, 0.35); inside.visible = open > 0.01; inside.rotation.set(0.2 * t, 0.5 * t, 0);
      nit.forEach((h) => { h.mesh.material.userData.u.uPulse.value = 0.35 + 0.5 * bell(t, cue('konec'), 0.6); });
      c.rotation.set(0.05 * Math.sin(t * 0.7), 0.16 * Math.sin(t * 0.5) - 0.1, 0.04 * Math.sin(t * 0.6));
      const zoom = smooth(core - 0.6, lezi + 1.0, t); return [mix(14.6, 5.6, zoom), mix(-10, 6, t / len), 3, [0, 0, 0.5 * zoom], mix(13.2, 4.9, zoom)];
    });
  },

  /** Dva metry DNA proti dveřím */
  delka(cue, len) {
    const s = stage('mint', { reach: 9, blur: 0.09, seed: 3 }), d = door({ height: 3.92 }), r = ruler({ height: 4 }), k = person(FAMILY.dite), up = cue('merila'), dva = cue('dva'), nez = cue('vic');
    const base = -2.15, thread = dna({ n: 60, colors: TEAL, seed: 5, thick: 0.17 }), one = cell({ radius: 0.42, full: false });
    d.position.set(1.75, base, -0.7); r.position.set(-0.05, base, -0.35); k.scale.setScalar(0.62); k.position.set(-3.35, base + 2.42, 0.6); k.rotation.y = 0.5; one.position.set(-1.25, base + 0.42, 0.5);
    thread.rotation.z = Math.PI / 2; const L = 59 * 0.55, scale = 4.12 / L; thread.scale.setScalar(scale); thread.position.set(-1.25, base + 2.06 + 0.12, 0.5);
    s.add(floor(base, '#8fdccd'), d, r, k, one, thread);
    s.hear(cue('natahla') - 0.2, 'svist').hear(dva, 'cink').hear(nez + 0.2, 'jiskry', 0.3);
    return s.shot((t) => {
      const grow = smooth(cue('natahla') - 0.5, dva + 0.2, t); thread.userData.pose({ to: Math.max(0.6, 59 * grow), phase: t * 0.8, R: () => 2.6, twist: 0.5, pivot: 0 });
      thread.visible = grow > 0.004; one.scale.setScalar(1 + 0.12 * bell(t, cue('natahla') - 0.3, 0.2) + 0.03 * Math.sin(t * 3)); d.position.y = base; d.rotation.y = -0.02;
      thread.userData.A.userData.hose.mesh.material.userData.u.uPulse.value = 0.7 * bell(t, nez + 0.4, 0.4);
      alive(k, t, 0, { x: 0.75, y: mix(-0.45, 0.85, grow), lift: smooth(dva - 0.4, dva, t), tilt: 0.05 });
      return [mix(11.4, 12.6, grow), mix(-9, 5, t / len), 3, [-0.35, mix(-0.5, 0.05, grow), 0], 12];
    });
  },

  /** Cívky a smyčky */
  navijeni(cue, len) {
    const s = stage('mint', { reach: 8, blur: 0.12, seed: 4 }), w = wound({ n: 5, make: spool, spoolColor: '#ff9f43', colors: TEAL, radius: 0.72, gap: 2.35, thick: 0.1 }), civky = cue('civky'), slozi = cue('slozi'), N = 120;
    const bead = spool(0.27, '#ff9f43'), balls = many(bead.geometry, bead.material, N), nit = new Hose(silk('#1f8fe0'), { max: 900, sides: 8 }), far = new THREE.Group(); far.add(balls, nit.mesh);
    s.add(w, far); for (let i = 0; i < 5; i++) s.hear(cue('navine') - 0.1 + i * 0.22, 'lup', (i - 2) / 3, 0.8); s.hear(slozi - 0.1, 'svist').hear(slozi + 0.7, 'kousky');
    /** Smyčka vedle smyčky kolem osy x; f = jak moc je složeno */
    const spot = (i, f) => { const k = i / (N - 1), a = i * 0.5236, line = V((k - 0.5) * 39, 0.2 * (i % 2 ? 1 : -1), 0), petal = 0.62 + 0.95 * Math.abs(Math.sin(i * 0.3927)), coil = V((k - 0.5) * 6.2, Math.cos(a * 0.75) * petal * 1.1, Math.sin(a * 0.75) * petal * 1.1); return line.lerp(coil, f); };
    return s.shot((t) => {
      const near = 1 - smooth(slozi - 0.2, slozi + 0.25, t), f = smooth(slozi, slozi + 1.35, t); w.visible = near > 0.01; far.visible = near < 0.99;
      if (w.visible) { w.userData.pose(smooth(cue('navine') - 0.75, civky + 0.1, t), { phase: t * 0.6 }); w.rotation.set(0.12, 0.25 * Math.sin(t * 0.5), 0); w.scale.setScalar(mix(0.36, 1, near)); }
      if (far.visible) { const P = Array.from({ length: N }, (_, i) => spot(i, f)); P.forEach((p, i) => balls.userData.set(i, p.toArray(), mix(0, 1, 1 - near))); nit.set(new THREE.CatmullRomCurve3(P).getPoints(600), 0.075 * (1 - near)); far.rotation.x = 0.3 * t; }
      return [mix(9.6, 11.2, 1 - near) - 0.8 * smooth(slozi + 0.6, len, t), mix(-7, 7, t / len), 6, [0, 0, 0]];
    });
  },

  /** Ještě víc: písmeno X */
  ixko(cue, len) {
    const s = stage('mint', { reach: 8, blur: 0.11, seed: 5 }), x = xchrom({ colors: { color: '#1fa8a0', deep: '#07514f', glow: '#a5fff0', vary: '#2f8cf5' }, length: 3.2, radius: 0.46, seed: 3, detail: 1 }), tight = cue('sbali'), ix = cue('iks'), M = 1500;
    const nit = [0, 1].map(() => { const h = new Hose(silk('#19c9b0'), { max: M + 2, sides: 7 }); s.add(h.mesh); return h; }), r = rng(8), rnd = Array.from({ length: 64 }, () => [r() * 6.283, 0.55 + 0.75 * r()]); s.add(x);
    s.hear(tight - 0.1, 'svist').hear(tight + 0.9, 'zblunk').hear(ix, 'cink');
    return s.shot((t) => {
      const c = smooth(tight - 0.5, tight + 1.15, t), show = smooth(tight + 0.35, tight + 1.15, t); x.userData.open(1); x.scale.setScalar(Math.max(0.001, mix(0.72, 1, show))); x.visible = show > 0.02;
      const turn = 0.35 * Math.sin(t * 0.7); x.rotation.set(0, turn, 0.04 * Math.sin(t)); x.children.forEach((h) => { h.scale.set(Math.max(0.05, show), 1, Math.max(0.05, show)); }); x.userData.pulse(0.6 * bell(t, ix + 0.25, 0.35));
      nit.forEach((h, j) => { const side = j ? 1 : -1; h.mesh.visible = show < 0.98; if (!h.mesh.visible) return; const p = []; for (let i = 0; i <= M; i++) { const k = i / M, y = (0.5 - k) * 3.2, f = -side * 0.42 * 3.2 * 0.5 * Math.sin(Math.PI * k), cx = side * (0.5 * 0.42 * 3.2 * Math.sin(Math.PI * 0.42) + 0.23) + f, u = k * 63, n = Math.floor(u), [a, l] = rnd[n], loop = Math.sin((u - n) * Math.PI), R = mix(1.75 * l, 0.36, c) * loop, b = a + (u - n) * 2.2 - 1.1 + 0.15 * Math.sin(t + n); p.push(V(cx * mix(0.7, 1, c) + Math.cos(b) * R, y * mix(0.85, 1, c) + 0.35 * Math.sin(b * 2 + n) * R * (1 - c), Math.sin(b) * R).applyAxisAngle(V(0, 1, 0), turn)); } h.set(p, mix(0.05, 0.075, c) * (1 - 0.95 * smooth(0.6, 1, show))); });
      return [mix(11.6, 10, c), mix(-6, 6, t / len), 2, [0, 0, 0]];
    });
  },

  /** Stejný návod, jiné stránky; červené krvinky bez jádra */
  stejne(cue, len) {
    const s = stage('mint', { reach: 9, blur: 0.09, seed: 6 }), kinds = [['kuzi', '#ffb79a', '#fff0e6'], ['oku', '#8fd0ff', '#f0faff'], ['mozku', '#ffa9c8', '#fff0f6']], red = cue('cervene'), kys = cue('kyslik'), pages = cue('cte');
    const list = kinds.map(([w, color, edge], i) => { const g = new THREE.Group(), c = cell({ radius: 1.28, full: false, color, edge, seed: i + 3 }), b = book({ cover: ['#e0603f', '#2f6fe0', '#d9366e'][i], size: 0.5 }); c.userData.nucleus.scale.setScalar(0.001); b.rotation.x = 0.95; b.position.set(0, 0.02, 0.25); const badge = [skinPatch, () => eyeBall(), brain][i](); badge.position.set(0, 2.0, 0.1); g.add(c, b, badge); g.position.set((i - 1) * 3.05, -0.55, 0); g.userData = { b, badge, at: cue(w), c }; s.add(g); s.hear(cue(w), 'lup', (i - 1) / 1.6).hear(pages + 0.1 + i * 0.25, 'tik', (i - 1) / 1.6); return g; });
    const cellsRed = Array.from({ length: 9 }, (_, i) => { const m = redcell({ radius: 0.78, seed: i, detail: 20 }); m.position.set(-5.4 + (i % 5) * 2.7 + (i > 4 ? 1.35 : 0), i > 4 ? -1.35 : 1.05, (i % 3) * 0.5 - 0.3); m.userData.p = m.position.clone(); s.add(m); return m; }), air = Array.from({ length: 36 }, (_, i) => { const m = orb(0.15, '#d8f3ff', {}, 9); s.add(m); return m; });
    s.hear(red - 0.2, 'svist', -0.5).hear(kys, 'bublani').hear(kys + 0.4, 'bublani', 0.4);
    return s.shot((t) => {
      const out = smooth(red - 0.75, red + 0.1, t);
      list.forEach((g, i) => { const u = g.userData; g.visible = out < 0.99; g.scale.setScalar(pop(t, u.at - 0.25, 0.8) * (1 - out)); g.position.y = -0.55 + 0.06 * Math.sin(t * 1.4 + i) + 4 * out; g.rotation.y = 0.08 * Math.sin(t + i); u.badge.rotation.y = 0.4 * Math.sin(t * 0.9 + i); u.b.userData.pages.forEach((pg, j) => pg.forEach((m, n) => { const on = (n * 7 + j * 3 + i * 5) % 9 < 3; m.material.userData.u.uPulse.value = (on ? 1.1 : 0) * smooth(pages + 0.05 + i * 0.25, pages + 0.4 + i * 0.25, t); m.material.color.setScalar(1); m.material.color.set(['#35c46a', '#f0455a', '#ffb21f', '#2f8cf5'][(n * 3 + j) % 4]).lerp(new THREE.Color('#cfd6df'), on ? 0 : 0.85 * smooth(pages, pages + 0.5, t)); })); });
      cellsRed.forEach((m, i) => { const u = m.userData, k = smooth(red - 0.5 + 0.05 * i, red + 0.6 + 0.05 * i, t); m.visible = k > 0.001; m.position.set(mix(-13, u.p.x, k) + 0.15 * Math.sin(t + i), u.p.y + 0.12 * Math.sin(t * 1.2 + i * 2), u.p.z); m.rotation.set(0.95 + 0.25 * Math.sin(t * 0.9 + i), 0.2 * t, 0.35 * Math.sin(t * 0.7 + i * 2)); });
      air.forEach((o, i) => { const m = cellsRed[i % 9], a = i * 1.9, w = smooth(kys - 0.3 + (i % 9) * 0.05, kys + 0.45 + (i % 9) * 0.05, t); o.visible = w > 0.01; o.position.copy(m.position).add(V(Math.cos(a) * 0.62, 0.5 + 0.1 * (i % 4) + 3 * (1 - w), Math.sin(a) * 0.4 + 0.45)); o.scale.setScalar(w); });
      return [mix(13, 12, t / len), mix(-4, 4, t / len), mix(3, 6, out), [0, 0.1, 0], 12.2];
    });
  },

  /** Jedno až dvě písmena ze sta */
  recepty(cue, len) {
    const s = stage('mint', { reach: 10, blur: 0.12, seed: 7 }), d = dna({ n: 64, colors: TEAL, seed: 11 }), kousek = cue('kousek'), sto = cue('jedno'), grid = many(box(0.4, 0.4, 0.26, '#ffffff', 0.09).geometry, gloss(), 100), hot = [30, 31, 32];
    d.scale.setScalar(0.62); s.add(d, grid); s.hear(cue('recepty') + 0.1, 'cink').hear(sto - 0.5, 'svist', 0, 0.6).hear(cue('dve'), 'cink'); for (let i = 0; i < 10; i++) s.hear(sto - 0.35 + i * 0.05, 'tik', (i - 5) / 7, 0.4);
    const gold = [37, 62];
    return s.shot((t) => {
      const go = smooth(sto - 0.7, sto, t), glow = smooth(cue('recepty') - 0.1, cue('recepty') + 0.5, t);
      d.visible = go < 0.99; if (d.visible) { d.userData.pose({ phase: t * 0.5 }); d.scale.setScalar(0.62 * (1 - 0.6 * go)); d.position.y = 3.6 * go; [d.userData.A, d.userData.B].forEach((v) => v.userData.seq.forEach((c, i) => v.userData.paint(i, hot.includes(i) ? '#ffb21f' : glow > 0.5 ? '#9fb7c4' : c, hot.includes(i) ? (0.7 + 0.5 * Math.sin(t * 5)) * glow : 0))); }
      grid.visible = go > 0.01; for (let i = 0; i < 100; i++) { const x = i % 10, y = Math.floor(i / 10), k = pop(t, sto - 0.45 + (x + y) * 0.022, 0.6), g = gold.indexOf(i), on = g < 0 ? 0 : smooth(0, 0.3, t - (g ? cue('dve') : sto) - 0.05); grid.userData.set(i, [(x - 4.5) * 0.47, (4.5 - y) * 0.47, 0.35 * on + 0.03 * Math.sin(t * 2 + x + y)], k * (1 + 0.28 * on)); grid.userData.tint(i, g < 0 ? ['#8fd9cf', '#7fcfc6', '#a2e2d9'][(x * 3 + y) % 3] : new THREE.Color('#8fd9cf').lerp(new THREE.Color('#ffb21f'), on), 1 + 0.6 * on); }
      return [mix(12.8, 11.9, t / len), mix(-9, 7, t / len), 4, [0, 0, 0]];
    });
  },
});

/** Ruka, oko a mozek – značky nad buňkami */
function skinPatch() {
  const skin = () => organic({ color: '#f3b492', deep: '#b8603f', glow: '#ffd9c2', vary: '#ff9b80', varyAmount: 0.3, bump: 0.01, scale: 7, cavity: 0.05, rim: 0.6, inner: 0.03 }), g = new THREE.Group(), m = skin();
  g.add(mesh(ball(0.36, 20), m, { scale: [1, 1.05, 0.5], at: [0, -0.18, 0] }));
  [[-0.25, 0.42, 0.13], [-0.085, 0.55, 0.03], [0.085, 0.53, -0.05], [0.24, 0.4, -0.16]].forEach(([x, y, a]) => g.add(rod([x * 0.8, -0.05, 0], [x * 1.18 - a * 0.1, y, 0.02], 0.088, m)));
  g.add(rod([0.22, -0.32, 0.02], [0.52, 0.0, 0.08], 0.095, m)); g.scale.setScalar(1.12); return g;
}
function eyeBall() { const p = person({ ...FAMILY.dite, eyes: '#2f8cf5' }), e = p.userData.eyes[0].bulb; e.scale.setScalar(2.55); e.position.set(0, 0, 0); const g = new THREE.Group(); g.add(e, orb(0.08, new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 2.4, 2.4) }), { at: [-0.18, 0.2, 0.56] }, 8)); return g; }
function brain() {
  const g = new THREE.Group(), pink = () => organic({ color: '#ff9dbd', deep: '#b03a68', glow: '#ffd3e2', vary: '#ff84ad', bump: 0, pattern: 2, cavity: 0, rim: 0.7, inner: 0.06 }), P = (u, w) => { const y = mix(0.95, -0.8, u), R = Math.sqrt(1 - y * y); return [Math.sin(w) * R * 0.66, y * 0.52, Math.cos(w) * R * 0.6]; };
  [-1, 1].forEach((s) => { g.add(mesh(ball(1, 18), pink(), { scale: [0.6, 0.47, 0.54], at: [s * 0.045, 0, 0] })); const pts = []; for (let i = 0; i <= 150; i++) { const u = i / 150, w = s * (0.92 + 0.78 * Math.sin(u * 44)); pts.push(P(u, w)); } g.add(wire(pts, 0.078, pink(), { steps: 420, sides: 10 })); });
  return g;
}
