import * as THREE from 'three';
import { film } from '../film.js';
import { duo, spiky } from '../kit/bio.js';
import { pop } from '../kit/fx.js';
import { glow } from '../kit/materials.js';
import { FAMILY, person } from '../kit/person.js';
import { cigarette, dye, parasol, smoke, sun } from '../kit/props.js';
import { rng } from '../kit/random.js';
import { V, clamp, mix, smooth } from '../kit/shapes.js';
import { alive, bell, stage } from '../kit/stage.js';
import { arrow, box, car, clay, clock, orb, rod, steel } from '../kit/things.js';
import { bubble, cells, eyesOn } from '../kit/toys.js';
import text from './rakovina.text.json';

const HOT = '#e01f3d', SKIN = { color: '#ffc3a8', edge: '#fff2ea' };
const blink = (list, t, s = 0) => list.forEach((e) => { e.scale.y = (t + s) % 2.7 < 0.12 ? 0.1 : 1; });
/** Buňka s očima; hits(k) = kolik červených teček už má v jádře */
const buddy = (r = 1, dots = 4) => { const g = new THREE.Group(), body = bubble(r, SKIN.color, SKIN.edge, 30), core = orb(0.42 * r, '#f0a05a', { at: [0, -0.32 * r, 0] }, 20), eyes = eyesOn(g, 0.32 * r, 0.86 * r, 1.1 * r), hits = Array.from({ length: dots }, (_, i) => { const m = orb(0.115 * r, HOT, { at: [(((i % 2) - 0.5) * 0.3) * r, (-0.22 - 0.24 * Math.floor(i / 2)) * r, 0.4 * r] }, 10); m.material.userData.u.uPulse.value = 0.4; g.add(m); return m; }); g.add(body, core); g.userData = { body, core, eyes, hits(k) { hits.forEach((m, i) => { const v = clamp(k - i); m.visible = v > 0.01; m.scale.setScalar(Math.max(1e-3, v)); }); } }; g.userData.hits(0); return g; };
/** Ježatá buňka s očima */
const nasty = (r = 1, seed = 3) => { const g = new THREE.Group(); g.add(spiky({ radius: r, seed })); g.userData.eyes = eyesOn(g, 0.16 * r, 0.98 * r, 1.25 * r); return g; };
/** Špalek pod kolo = brzda */
const wedge = (color = '#2f8cf5') => { const s = new THREE.Shape(); s.moveTo(-0.5, 0); s.lineTo(0.42, 0); s.lineTo(0.42, 0.62); s.quadraticCurveTo(0.1, 0.12, -0.5, 0); const geo = new THREE.ExtrudeGeometry(s, { depth: 0.62, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 4 }); geo.translate(0, 0, -0.31); const m = new THREE.Mesh(geo, clay(color)); m.castShadow = m.receiveShadow = true; const g = new THREE.Group(); g.add(m); g.userData = { body: m.material }; return g; };
/** Pedál na páce */
const pedal = (color) => { const g = new THREE.Group(), arm = new THREE.Group(), pad = box(1.15, 1.5, 0.24, color, 0.12, { at: [0, -0.9, 0.12] }); arm.add(rod([0, 1.0, 0], [0, -0.6, 0], 0.11, steel('#aeb8c6')), pad); for (let i = 0; i < 4; i++) arm.add(box(0.85, 0.12, 0.1, '#3a3346', 0.04, { at: [0, -0.42 - i * 0.32, 0.26] })); g.add(arm); g.userData = { body: pad.material, press(k) { arm.rotation.x = 0.55 * k; arm.position.z = -0.5 * k; } }; return g; };

export default film(text, {
  /** V tkáni zčervená jediná buňka */
  jedna(cue, len) {
    const s = stage('rose', { reach: 9, blur: 0.12 }), nx = 13, ny = 9, hit = 4 * nx + 6, list = Array.from({ length: nx * ny }, (_, i) => { const x = i % nx, y = Math.floor(i / nx); return [(x - 6) * 1.42 + (y % 2 ? 0.71 : 0), (y - 4) * 1.24]; }), c = cells(nx * ny, { ...SKIN, nucleus: '#f0a05a', detail: 14 }), bad = nasty(0.72), one = cue('jedine'), halo = glow('#ff6a86', 0.9), O = list[hit]; s.add(c, bad, halo); s.hear(cue('rakovina') + 0.1, 'bublani', 0, 0.5).hear(one, 'chyba').hear(one + 0.5, 'zblunk');
    return s.shot((t) => { const k = smooth(one - 0.15, one + 0.6, t); list.forEach(([x, y], i) => { const w = 1 + 0.03 * Math.sin(t * 2 + i * 1.7), q = i === hit ? 1 - k : 1; c.userData.place(i, [x - O[0], y - O[1], 0.12 * Math.sin(i * 2.1)], Math.max(1e-4, 0.69 * w * q)); }); bad.position.set(0, 0.03 * Math.sin(t * 3), 0.25); bad.scale.setScalar(Math.max(1e-4, 1.05 * pop(t, one - 0.05, 0.9))); bad.rotation.z = 0.08 * Math.sin(t * 5) * k; bad.visible = t > one - 0.06; blink(bad.userData.eyes, t); halo.position.set(0, 0, -0.4); halo.scale.setScalar(Math.max(0.001, 5 * k)); halo.visible = k > 0.01; return [mix(15, 8.6, smooth(0.3, one + 0.6, t)), mix(-10, 6, t / len), 5, [0, 0, 0]]; });
  },

  /** Jedna tečka nevadí, má ji skoro každý */
  nestaci(cue, len) {
    const s = stage('rose', { reach: 9, blur: 0.09, seed: 2 }), b = buddy(1.75, 1), all = cue('takove'), every = cue('kazdy'), chg = cue('zmena'), looks = [FAMILY.mama, FAMILY.dite, FAMILY.deda, FAMILY.sestra, FAMILY.tata, FAMILY.babicka], ps = looks.map((o) => { const p = person(o); s.add(p); return p; }), dots = ps.map(() => { const m = orb(0.16, HOT, {}, 12); m.material.userData.u.uPulse.value = 0.45; s.add(m); return m; }); s.add(b); s.hear(chg - 0.05, 'chyba').hear(cue('nestaci'), 'cink'); ps.forEach((_, i) => s.hear(every - 0.7 + i * 0.13, 'lup', (i - 2.5) / 4, 0.7));
    return s.shot((t) => {
      const out = smooth(all - 0.6, all + 0.1, t); b.scale.setScalar(Math.max(1e-4, pop(t, 0.02, 0.8) * (1 - out) * (1 + 0.04 * bell(t, chg + 0.1, 0.15)))); b.visible = out < 0.99; b.rotation.z = 0.05 * Math.sin(t * 1.7); b.userData.hits(smooth(chg - 0.1, chg + 0.15, t)); blink(b.userData.eyes, t, 1);
      ps.forEach((p, i) => { const x = (i - 2.5) * 1.6, y = i % 2 ? -1.25 : -0.55, z = i % 2 ? 0.7 : -0.6, k = pop(t, all - 0.25 + i * 0.09, 0.7); p.visible = t > all - 0.3; p.position.set(x, y, z); p.scale.setScalar(Math.max(1e-4, 0.78 * k)); alive(p, t, i, { x: 0.25 * Math.sin(t + i), y: -0.25 * smooth(every - 0.5, every, t), lift: 0.4 }); const m = dots[i]; m.position.set(x + (i % 3 - 1) * 0.3, y - 1.13 + 0.06 * (i % 2), z + 0.7); m.scale.setScalar(Math.max(1e-4, pop(t, every - 0.7 + i * 0.13, 0.5))); m.visible = t > every - 0.72 + i * 0.13; });
      return [mix(9.4, 13.1, out), mix(-6, 6, t / len), 3, [mix(0, 0.1, out), mix(0, -0.15, out), 0]];
    });
  },

  /** Tečky se sčítají, pak se množí */
  vic(cue, len) {
    const s = stage('rose', { reach: 10, blur: 0.09, seed: 3 }), row = [0, 1, 2, 3].map(() => { const b = buddy(0.82, 4); s.add(b); return b; }), gos = [0, 1, 2].map((i) => { const a = arrow(0.62, '#fff2ea', 0.07); a.position.set(-2.62 + i * 2.35, 0, 0); s.add(a); return a; }), more = cue('vic'), grow = cue('mnozi'), start = cue('kdyz') - 0.3, step = Math.max(0.3, (more - start) / 3), proto = nasty(0.62, 5), r = rng(8), swarm = Array.from({ length: 46 }, (_, i) => { const m = i ? proto.clone() : proto, a = i * 2.399, d = 0.78 * Math.sqrt(i); m.userData = { p: V(Math.cos(a) * d * 1.25, Math.sin(a) * d, 0.5 * (r() - 0.5)), gen: Math.ceil(Math.log2(i + 1)), a: r() * 6 }; s.add(m); return m; });
    [0, 1, 2].forEach((i) => s.hear(start + step * (i + 1), 'chyba', (i - 1) / 2, 0.7)); for (let g = 0; g < 6; g++) s.hear(grow - 0.35 + g * 0.26, g < 3 ? 'zblunk' : 'kousky', (g % 2 ? 1 : -1) * 0.3, 0.6 + 0.08 * g);
    return s.shot((t) => {
      const out = smooth(grow - 1.0, grow - 0.4, t); row.forEach((b, i) => { const at = i ? start + step * i - 0.2 : 0.05, turn = i === 3 ? out : 0; b.visible = t > at - 0.05 && (i < 3 ? out < 0.99 : turn < 0.8); b.position.set((i - 1.5) * 2.35 * (i === 3 ? 1 - out : 1) - (i < 3 ? 4 * out * (3 - i) * 0.6 : 0), 0.06 * Math.sin(t * 2 + i), 0); b.scale.setScalar(Math.max(1e-4, pop(t, at, 0.7) * (i < 3 ? 1 - out : 1 - smooth(0.6, 0.85, out)))); b.userData.hits(i + clamp((t - at - 0.3) * 3) * 1 - (i ? 0 : 0) * 1 + (i ? 0 : -0.0) ); blink(b.userData.eyes, t, i * 0.6); const mad = i / 3; b.rotation.z = 0.05 * mad * Math.sin(t * 14); });
      gos.forEach((a, i) => { const k = pop(t, start + step * (i + 1) - 0.4, 0.5); a.visible = t > start + step * (i + 1) - 0.42 && out < 0.9; a.scale.setScalar(Math.max(1e-4, k * (1 - out))); a.position.set(-2.62 + i * 2.35, 0, 0); });
      swarm.forEach((m, i) => { const { p, gen, a } = m.userData, at = i ? grow - 0.6 + gen * 0.26 + 0.03 * (i % 5) : grow - 0.75, k = pop(t, at, 0.6), from = i ? 0.55 : 0, u = smooth(at, at + 0.5, t); m.visible = t > at; m.position.set(p.x * mix(from, 1, u), p.y * mix(from, 1, u) + 0.05 * Math.sin(t * 3 + a), p.z); m.scale.setScalar(Math.max(1e-4, k * (1 + 0.05 * Math.sin(t * 5 + a)))); m.rotation.z = 0.12 * Math.sin(t * 3 + a); });
      return [mix(11.8, mix(8.5, 14, smooth(grow - 0.2, grow + 1.3, t)), out), mix(-6, 6, t / len), 3, [0, 0, 0]];
    });
  },

  /** Zaseknutý plyn */
  plyn(cue, len) {
    const s = stage('rose', { reach: 9, blur: 0.08, seed: 4 }), auto = car('#f0455a'), two = ['#35c46a', '#35c46a'].map((c) => { const p = pedal(c); s.add(p); return p; }), stuck = cue('zasekne') + 0.05, one = cue('jedina'), road = box(40, 0.24, 2.2, '#8b7f9c', 0.1, { at: [0, -1.95, 0] }), marks = Array.from({ length: 14 }, () => { const m = box(0.95, 0.04, 0.16, '#fff2ea', 0.02); s.add(m); return m; }), puff = smoke('#a79aa8', 8, 0.24), gum = new THREE.Group(); gum.add(orb(0.42, '#d9306e', { scale: [1.2, 0.8, 0.8] }), orb(0.3, '#d9306e', { at: [0.42, -0.2, 0], scale: [1, 0.8, 0.8] }), orb(0.26, '#d9306e', { at: [-0.45, -0.16, 0.05] })); s.add(auto, road, puff, gum); auto.scale.setScalar(1.45);
    s.hear(cue('plyn') - 0.2, 'auto', 0.2, 0.7).hear(stuck, 'cvak', -0.3).hear(stuck + 0.2, 'auto').hear(one, 'chyba', -0.3, 0.6);
    return s.shot((t) => {
      const jam = smooth(stuck - 0.1, stuck + 0.12, t), use = (a) => 0.5 + 0.5 * Math.sin(t * 3 + a), d = 2.2 * t + 0.25 * Math.sin(t * 3) + 5.2 * Math.max(0, t - stuck) ** 1.25; two.forEach((p, i) => { p.position.set(-3.55 + i * 1.65, 1.35, -0.4); p.rotation.y = 0.25; p.scale.setScalar(0.95 * pop(t, 0.05 + i * 0.12, 0.7)); p.userData.press(i ? 0.6 * use(0.6) * (1 - 0.7 * jam) : mix(0.6 * use(0), 1.0, jam)); if (!i) { dye(p.userData.body, new THREE.Color('#35c46a').lerp(new THREE.Color('#e8263f'), jam)); p.userData.body.userData.u.uPulse.value = 0.4 * jam * (0.6 + 0.4 * Math.sin(t * 9)) + 0.4 * bell(t, one + 0.2, 0.3); } });
      gum.position.set(-3.2, mix(3.6, 0.92, jam), 0.55 - 0.35 * jam); gum.scale.setScalar(Math.max(1e-4, 0.8 * jam)); gum.visible = jam > 0.01; const fast = smooth(stuck, stuck + 1.4, t); auto.position.set(1.3 + 1.5 * fast * Math.sin((t - stuck) * 0.6) * 0.5 + 0.12 * Math.sin(t * 3), -1.82 + 0.035 * Math.abs(Math.sin(t * mix(7, 25, fast))), 0.1); auto.rotation.z = 0.09 * bell(t, stuck + 0.35, 0.35) + 0.015 * fast * Math.sin(t * 31); auto.userData.wheels.forEach((w) => { w.rotation.z = -d * 2.6; }); marks.forEach((m, i) => { m.position.set(((((i * 2.2 - d * 1.5) % 30.8) + 30.8) % 30.8) - 15.4, -1.81, 0.95); m.scale.x = 1 + 1.6 * fast; }); puff.position.set(auto.position.x - 1.2, -1.45, 0.2); puff.rotation.z = 1.15; puff.visible = fast > 0.02; puff.userData.puff((t * 1.3) % 1.4);
      return [mix(11.8, 11.2, t / len), mix(-7, 5, t / len), 4, [0, 0, 0]];
    });
  },

  /** Dva špalky pod koly: auto se rozjede, až když povolí oba */
  brzda(cue, len) {
    const s = stage('rose', { reach: 9, blur: 0.08, seed: 5 }), A = -0.26, hill = new THREE.Group(), auto = car('#ffb21f'), W = [wedge(), wedge()], fail = cue('selze'), both = cue('obe') + 0.1, first = Math.max(fail + 0.15, both - 1.15); hill.rotation.z = A; hill.add(box(26, 5, 3.4, '#c9a3c4', 0.2, { at: [0, -2.5, 0] }), auto, ...W); s.add(hill); auto.scale.setScalar(1.75); s.hear(cue('brzda'), 'cink').hear(first, 'chyba', 0.2).hear(first + 0.12, 'lup', 0.2).hear(both, 'chyba', 0.3).hear(both + 0.15, 'auto', 0.4);
    return s.shot((t) => {
      hill.position.set(0, -0.55, 0); const f = Math.max(0, t - both - 0.1), d = 2.4 * f * f; W.forEach((g, i) => { const at = i ? both : first, k = Math.max(0, t - at); g.scale.setScalar(1.05 * pop(t, 0.35 + i * 0.12, 0.6)); g.position.set((i ? 0.6 : 1.62) + 0.2 + 2.6 * k * (k > 0 ? 1 : 0), 1.9 * k - 4.6 * k * k * (k < 0.75 ? 1 : 1) + 0.0, 0.62 + (i ? 1.2 : 1.6) * k); g.rotation.set(2.6 * k, 0, -4 * k); g.visible = k < 1.2; dye(g.userData.body, new THREE.Color('#2f8cf5').lerp(new THREE.Color('#d9203c'), smooth(at - 0.25, at, t))); g.userData.body.userData.u.uPulse.value = 0.5 * bell(t, cue('brzda') + 0.2 + i * 0.15, 0.25); });
      const shake = 0.05 * bell(t, first + 0.25, 0.25) * Math.sin(t * 40); auto.position.set(-0.35 + shake + 0.1 * smooth(first, first + 0.3, t) + d, 0.0, 0.1); auto.userData.wheels.forEach((w) => { w.rotation.z = -d * 2.2; }); return [mix(10.4, 11, t / len), mix(-7, 5, t / len), 4, [0.1 + 0.4 * smooth(both, both + 0.8, t), 0.1, 0]];
    });
  },

  /** Dědí se jeden špalek, nádor ne */
  dedi(cue, len) {
    const s = stage('rose', { reach: 9, blur: 0.08, seed: 6 }), mum = person(FAMILY.mama), kid = person(FAMILY.dite), W = wedge('#d9203c'), good = wedge(), bad = nasty(0.72, 4), give = cue('jedna'), no = cue('nador'), ne = cue('ne'), crack = new THREE.Group(); [[-0.05, 0.12, 0.5], [0.16, 0.2, -0.45]].forEach(([x, y, a]) => crack.add(box(0.06, 0.3, 0.02, '#4a1020', 0.01, { at: [x, y, 0.37], turn: [0, 0, a] }))); W.add(crack); s.add(mum, kid, W, good, bad);
    s.hear(give - 0.2, 'svist').hear(give + 0.7, 'lup', 0.4).hear(no - 0.2, 'svist', -0.2).hear(ne + 0.05, 'chyba').hear(ne + 0.15, 'kousky');
    return s.shot((t) => {
      mum.position.set(-2.95, -0.15, -0.2); mum.rotation.y = 0.35; mum.scale.setScalar(1.05 * pop(t, 0.02, 0.7)); kid.position.set(2.85, -0.85, 0); kid.rotation.y = -0.3; kid.scale.setScalar(0.95 * pop(t, 0.12, 0.7)); alive(mum, t, 1, { x: 0.7, y: 0.1 }); alive(kid, t, 0, { x: -0.6, y: 0.3, lift: 0.9 * smooth(ne, ne + 0.4, t) }); const k = smooth(give - 0.3, give + 0.75, t); W.position.set(mix(-1.55, 2.35, k), mix(-1.35, 0.62, k) + 0.9 * Math.sin(Math.PI * k), 1.0); W.scale.setScalar(1.05 * pop(t, 0.35, 0.6) * mix(1, 0.72, k)); W.rotation.set(0.25, 0.35, 0.1 * Math.sin(t * 2)); W.userData.body.userData.u.uPulse.value = 0.25 + 0.25 * Math.sin(t * 5); good.position.set(3.45, 0.62, 1.0); good.scale.setScalar(Math.max(1e-4, 0.75 * pop(t, give + 0.75, 0.6))); good.rotation.set(0.25, 0.35, 0.1 * Math.sin(t * 2 + 1)); good.visible = t > give + 0.72;
      const u = smooth(no - 0.45, ne - 0.05, t), b = clamp((t - ne) / 0.5); bad.visible = t > no - 0.45 && b < 1; bad.position.set(mix(-2.2, 0.45, u), mix(-0.9, -0.15, u) + 0.8 * Math.sin(Math.PI * u), 1.1); bad.scale.setScalar(Math.max(1e-4, smooth(0, 0.2, u) * (1 + 0.35 * Math.sin(Math.PI * b)) * (1 - smooth(0.35, 1, b)))); bad.rotation.z = 0.5 * Math.sin(t * 6) * 0.3; blink(bad.userData.eyes, t); return [mix(11.6, 11, t / len), mix(-5, 5, t / len), 3, [0, 0, 0]];
    });
  },

  /** Kouření, slunce, věk; prvním dvěma se dá zabránit */
  pomoc(cue, len) {
    const s = stage('rose', { reach: 9, blur: 0.08, seed: 7 }), b = buddy(1.15, 3), cig = cigarette(0.85), halves = [0, 1].map(() => cigarette(0.85)), puff = smoke('#8c8693', 9, 0.26), sn = sun(0.78), par = parasol(1.05, 0.62), hod = clock({ size: 0.95, color: '#8a63e8' }), K = cue('koureni'), S = cue('slunce'), V3 = cue('vek'), two = cue('prvnimi'), some = cue('delat'); s.add(b, cig, puff, sn, par, hod); void halves;
    s.hear(K, 'svist', -0.4, 0.7).hear(S, 'jiskry').hear(V3, 'tikot', 0.4).hear(two + 0.1, 'kousky', -0.4).hear(two + 0.45, 'zblunk').hear(some, 'cink');
    return s.shot((t) => {
      const off = smooth(two - 0.05, two + 0.35, t), shade = smooth(two + 0.25, two + 0.9, t); b.position.set(0, -1.2 + 0.04 * Math.sin(t * 1.7), 0.2); b.scale.setScalar(pop(t, 0.02, 0.7)); b.userData.hits(smooth(K + 0.35, K + 0.6, t) + smooth(S + 0.35, S + 0.6, t) + smooth(V3 + 0.3, V3 + 0.55, t)); blink(b.userData.eyes, t);
      cig.position.set(-3.2, 0.65 - 0.5 * off, 0); cig.rotation.set(0, 0, 0.3 - 0.75 * off); cig.scale.set(0.85 * pop(t, K - 0.35, 0.7) * mix(1, 0.8, off), 0.85 * pop(t, K - 0.35, 0.7), 0.85 * pop(t, K - 0.35, 0.7)); cig.userData.ember.userData.u.uPulse.value = 0.6 * (1 - off); dye(cig.userData.ember, new THREE.Color('#ff5a1f').lerp(new THREE.Color('#6b6470'), off)); puff.position.set(-2.55, 0.95, 0); puff.visible = t > K && off < 0.9; puff.userData.puff(((t - K) / 1.8) % 1.5);
      sn.position.set(0, 1.55, -0.6); sn.scale.setScalar(0.78 * pop(t, S - 0.35, 0.7)); sn.userData.rays.rotation.z = t * 0.5; par.position.set(0.05, mix(-4.5, 0.62, shade), 0.9); par.rotation.z = 0.08 * Math.sin(t * 2) + 0.05; par.visible = shade > 0.01; hod.position.set(3.2, 0.6, 0); hod.scale.setScalar(0.95 * pop(t, V3 - 0.35, 0.7)); hod.userData.time(2 + t * 1.6); hod.rotation.y = -0.25; return [mix(12, 11.6, t / len), mix(-5, 5, t / len), 3, [0, 0, 0]];
    });
  },
});
