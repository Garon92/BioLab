import * as THREE from 'three';
import { film } from '../film.js';
import { mito, nucleus } from '../kit/bio.js';
import { egg, sperm } from '../kit/cell.js';
import { KIN, chromosome, pulse } from '../kit/chromosome.js';
import { pop, stream } from '../kit/fx.js';
import { glow, organic } from '../kit/materials.js';
import { FAMILY, person } from '../kit/person.js';
import { rng } from '../kit/random.js';
import { V, clamp, mix, smooth } from '../kit/shapes.js';
import { alive, bell, stage } from '../kit/stage.js';
import { clay, glyph } from '../kit/things.js';
import { bubble, many } from '../kit/toys.js';
import text from './oplozeni.text.json';

const kins = Object.keys(KIN), PINK = '#f0468f', BLUE = '#4f6df6';
/** Výseč prstence od úhlu a do b (1 = celý kruh) */
const slice = (color) => { const m = clay(color, { rim: 0.6 }), mesh = new THREE.Mesh(new THREE.BufferGeometry(), m); mesh.castShadow = mesh.receiveShadow = true; let last = ''; return { mesh, m, set(a, b, R = 1.75, r = 0.42) { const key = `${a.toFixed(3)}${b.toFixed(3)}`; if (key === last) return; last = key; mesh.geometry.dispose(); const g = new THREE.TorusGeometry(R, r, 20, 60, Math.max(0.01, (b - a) * Math.PI * 2)); g.rotateZ(a * Math.PI * 2 + Math.PI / 2); mesh.geometry = g; } }; };

export default film(text, {
  /** Miliony vyrazí, jediná se dostane dovnitř */
  zavod(cue, len) {
    const s = stage('lilac', { reach: 11, blur: 0.13 }), e = egg({ radius: 1.95, clear: true }), r = rng(4), N = 15, near = Array.from({ length: N }, (_, i) => { const m = sperm({ size: 0.62 + 0.25 * r(), seed: i * 1.7 }); m.userData.d = [r(), (r() - 0.5) * 5.4, (r() - 0.5) * 2.6 + 0.3]; s.add(m); return m; }), proto = sperm({ size: 1 }).userData.head, crowd = many(proto.geometry, proto.material, 170), far = Array.from({ length: 170 }, () => [r(), (r() - 0.5) * 7.6, -1.5 - 4 * r(), 0.7 + 0.5 * r()]), one = cue('jedina'), inn = cue('dostane'), halo = glow('#fff0b8', 1.1); s.add(e, crowd, halo);
    s.hear(0.1, 'svist', -0.6).hear(cue('miliony'), 'svist', -0.3).hear(one - 0.1, 'zblunk', 0.3).hear(one + 0.25, 'rozkvet', 0.2);
    return s.shot((t) => {
      const shut = smooth(one - 0.05, one + 0.5, t); e.position.set(2.7, 0.04 * Math.sin(t), 0); e.rotation.y = 0.2 * t; e.userData.coat.uniforms.strength && (e.userData.coat.uniforms.strength.value = 0.8 + 1.3 * bell(t, one + 0.3, 0.4));
      near.forEach((m, i) => { const [a, y, z] = m.userData.d, hero = i === 0, k = smooth(-0.6 + a * 0.9, inn + 0.35 + a * 0.6, t); m.userData.swim(t * 1.2 + i); let x = mix(-9.5, hero ? 0.35 : 0.0 - 1.1 * Math.abs(y) * 0.12 - a * 1.0, k), Y = mix(y, hero ? 0.05 : y * 0.62, k), Z = mix(z, hero ? 0.35 : z, k); if (hero) { const g = smooth(one - 0.35, one + 0.7, t); x = mix(x, 2.35, g); Z = mix(Z, 0.15, g); m.scale.setScalar(0.8 * mix(1, 0.72, g)); } else x -= 1.1 * shut + 0.12 * Math.sin(t * 5 + i); m.position.set(x, Y + 0.12 * Math.sin(t * 3 + i), Z); m.rotation.z = Math.atan2(-Y * 0.35 * k, 1.6) + 0.1 * Math.sin(t * 3 + i + 1); });
      far.forEach(([a, y, z, q], i) => { const k = smooth(-0.8 + a * 1.4, one + 0.4 + a, t); crowd.userData.set(i, [mix(-13, -0.6 - 4.2 * a, k) + 0.1 * Math.sin(t * 4 + i), y + 0.12 * Math.sin(t * 3 + i * 2), z], [0.34 * q, 0.215 * q, 0.2 * q], [0, 0, 0.15 * Math.sin(t * 3 + i)]); });
      const b = bell(t, one + 0.25, 0.35); halo.position.set(1.0, 0.05, 1.2); halo.scale.setScalar(Math.max(0.001, 5 * b)); halo.visible = b > 0.02;
      return [mix(12.8, 10.8, smooth(0.4, len, t)), mix(-8, 6, t / len), 3, [mix(-0.2, 1.0, smooth(0.4, one, t)), 0, 0]];
    });
  },

  /** Dvě půlky návodu se potkají */
  setkani(cue, len) {
    const s = stage('lilac', { reach: 8, blur: 0.1, seed: 2 }), e = egg({ radius: 2.35, clear: true }), two = [['mamaBabicka', 'mamaDeda'], ['tataBabicka', 'tataDeda']].map((ks, i) => { const g = new THREE.Group(), list = Array.from({ length: 5 }, (_, j) => { const c = chromosome({ length: 0.56 - 0.05 * j, radius: 0.095, waist: 0.42, bend: 0.16, seed: 1 + (j % 4), pieces: [{ to: 0.5, kin: ks[j % 2] }, { to: 1, kin: ks[(j + 1) % 2] }], detail: 0.5 }); const a = j * 2.4; c.position.set(Math.cos(a) * 0.32, Math.sin(a) * 0.32, 0.1 * (j - 2)); c.rotation.z = j * 1.1; g.add(c); return c; }), b = bubble(0.8, i ? '#9db1ff' : '#ff9fcb', '#ffffff'); g.add(b); g.userData = { list, b }; s.add(g); return g; }), one = bubble(1.15, '#c9a4ff', '#ffffff'), meet = cue('potka'), born = cue('vznikla'), halo = glow('#fff2c8', 1.1); s.add(e, one, halo);
    s.hear(cue('mamy'), 'lup', -0.3).hear(meet - 0.2, 'svist').hear(meet + 0.75, 'zblunk').hear(born, 'rozkvet');
    return s.shot((t) => {
      const k = smooth(meet - 0.6, meet + 0.75, t), m = smooth(meet + 0.55, born + 0.2, t); e.rotation.y = 0.12 * t; two.forEach((g, i) => { const sd = i ? 1 : -1; g.position.set(sd * mix(1.12, 0.32, k) * (1 - 0.35 * m), 0.05 * Math.sin(t * 1.5 + i * 2), 0.35); g.rotation.z = sd * 0.35 * k + 0.1 * Math.sin(t + i); g.userData.b.material.uniforms.opacity.value = 1 - m; g.userData.list.forEach((c, j) => pulse(c, 0.8 * bell(t, (i ? cue('taty') : cue('mamy')) + 0.2, 0.35) + 0.6 * bell(t, born + 0.4, 0.5))); });
      one.position.set(0, 0, 0.35); one.material.uniforms.opacity.value = m; one.scale.setScalar(mix(0.8, 1, m) * (1 + 0.04 * Math.sin(t * 4) * m)); const b = bell(t, born + 0.15, 0.5); halo.scale.setScalar(Math.max(0.001, 7 * b)); halo.visible = b > 0.02; halo.position.z = 1.2; e.scale.setScalar(1 + 0.03 * b);
      return [mix(10.6, 9.6, t / len), mix(-7, 7, t / len), 3, [0, 0, 0]];
    });
  },

  /** X, nebo Y */
  kluk(cue, len) {
    const s = stage('lilac', { reach: 9, blur: 0.09, seed: 3 }), e = bubble(1.15, '#ffb48f', '#fff2e6'), L = (c, col, z = 0.8) => { const g = glyph(c, col, { size: z, depth: 0.2, puff: 0.075 }); s.add(g); return g; }, ex = L('X', PINK, 0.95), sp = [0, 1].map((i) => { const m = sperm({ size: 1.45, clear: true, seed: i * 2 }); s.add(m); return m; }), sx = L('X', PINK, 0.42), sy = L('Y', BLUE, 0.42), girl = person(FAMILY.sestra), boy = person(FAMILY.dite), out = [L('X', PINK, 0.55), L('X', PINK, 0.55), L('X', PINK, 0.55), L('Y', BLUE, 0.55)]; s.add(e, girl, boy);
    const eggAt = cue('vajicko'), spA = cue('spermie'), iks = cue('iks', 2), yps = cue('ypsilon'), end = cue('rozhodne'); s.hear(cue('kluk'), 'lup', 0.4).hear(cue('holka'), 'lup', -0.4).hear(cue('iks'), 'cink').hear(iks, 'cink', -0.4).hear(yps, 'cink', 0.4).hear(end, 'rozkvet');
    return s.shot((t) => {
      const show = smooth(eggAt - 0.7, eggAt - 0.1, t), fin = smooth(end - 0.9, end - 0.15, t); [girl, boy].forEach((p, i) => { const at = cue(i ? 'kluk' : 'holka') - 0.2, big = Math.max(1 - show, fin); p.scale.setScalar(Math.max(1e-4, 0.98 * pop(t, at, 0.7) * big)); p.visible = big > 0.01; p.position.set((i ? 1 : -1) * 2.35, -0.55, 0); p.rotation.y = (i ? -1 : 1) * 0.2; alive(p, t, i, { x: (i ? -1 : 1) * 0.4, lift: 0.5 * bell(t, at + 0.4, 0.4) + fin * 0.4 }); });
      const mid = show * (1 - fin); e.visible = mid > 0.01; e.position.set(0, 1.0 + 0.04 * Math.sin(t * 1.5), 0); e.scale.setScalar(Math.max(1e-4, mid)); ex.position.copy(e.position); ex.scale.setScalar(Math.max(1e-4, mid * pop(t, cue('iks') - 0.15, 0.6))); ex.rotation.y = 0.3 * Math.sin(t * 1.3);
      sp.forEach((m, i) => { const at = i ? yps : iks, k = smooth(spA - 0.4 + i * 0.1, spA + 0.6 + i * 0.1, t); m.userData.swim(t * 1.1 + i); m.visible = mid > 0.01; m.scale.setScalar(Math.max(1e-4, 1.45 * mid)); const x = i ? mix(-12, 1.55, k) : mix(-12, -2.35, k); m.position.set(x, (i ? -1.9 : -0.88) + 0.06 * Math.sin(t * 2 + i), i ? 0.4 : 0); m.rotation.z = 0.06 * Math.sin(t * 2 + i); const g = i ? sy : sx; g.position.set(x + 0.72 * mid, m.position.y, m.position.z + 0.12); g.scale.setScalar(Math.max(1e-4, mid * pop(t, at - 0.15, 0.6) * 1.25)); g.rotation.y = 0.25 * Math.sin(t * 1.4 + i); });
      out.forEach((g, i) => { const side = i < 2 ? -1 : 1; g.position.set(side * 2.35 + (i % 2 ? 0.42 : -0.42), 1.62 + 0.05 * Math.sin(t * 2 + i), 0.4); g.scale.setScalar(pop(t, end - 0.5 + 0.12 * i, 0.6)); g.rotation.y = 0.25 * Math.sin(t * 1.5 + i); g.visible = t > end - 0.6; });
      return [mix(12.6, 11.6, t / len), mix(-5, 5, t / len), 2, [0, 0.1, 0]];
    });
  },

  /** Čtvrtina od každého prarodiče, jen přibližně */
  prarodice(cue, len) {
    const s = stage('lilac', { reach: 9, blur: 0.09, seed: 4 }), look = [FAMILY.babicka, FAMILY.deda, { ...FAMILY.babicka, hair: '#b98a5c', brows: '#8c6238', top: '#23b5d8', eyes: '#8a4310', glasses: false }, { ...FAMILY.deda, hair: '#8f8a95', moustache: undefined, brows: '#77717d', top: '#6d5cf0', eyes: '#8a4310' }], order = [0, 1, 2, 3], olds = look.map((o, i) => { const p = person(o); s.add(p); return p; }), kid = person(FAMILY.dite), parts = kins.map((k) => { const x = slice(KIN[k].color); s.add(x.mesh); return x; }), q = cue('ctvrtinu'), exact = cue('presne'), never = cue('nevyjde'); s.add(kid); order.forEach((i) => s.hear(q - 0.6 + i * 0.16, 'lup', (i - 1.5) / 2)); s.hear(q + 0.2, 'cink').hear(exact, 'kousky').hear(never, 'zblunk');
    return s.shot((t) => {
      const w = smooth(exact - 0.2, exact + 0.3, t), a = 0.03 * w * Math.sin((t - exact) * 5.2) + 0.035 * smooth(never - 0.2, never + 0.4, t), b = 0.026 * w * Math.sin((t - exact) * 4.1 + 1) - 0.028 * smooth(never - 0.2, never + 0.4, t), cut = [0, 0.25 + a, 0.5, 0.75 + b, 1], gap = 0.012;
      parts.forEach((x, i) => { const k = smooth(q - 0.7 + i * 0.16, q - 0.1 + i * 0.16, t); x.mesh.visible = k > 0.02; x.set(cut[i] + gap, mix(cut[i] + gap + 0.01, cut[i + 1] - gap, k)); x.mesh.position.set(0, 0.05, 0.2); x.m.userData.u.uPulse.value = 0.35 * bell(t, q + 0.3, 0.4); });
      kid.position.set(0, 0.12, -0.2); kid.scale.setScalar(0.9); kid.userData.torso.visible = false; kid.userData.arms.forEach((m) => { m.visible = false; }); kid.children.forEach((c) => { if (c !== kid.userData.head) c.visible = false; }); alive(kid, t, 0, { x: 0.6 * Math.sin(t * 1.3), y: 0.4 * Math.cos(t * 1.1) });
      olds.forEach((p, i) => { const [x, y] = [[-4.0, 1.25], [-4.0, -1.35], [4.0, -1.35], [4.0, 1.25]][i]; p.children.forEach((c) => { if (c !== p.userData.head) c.visible = false; }); p.position.set(x, y + 0.03 * Math.sin(t + i), 0); p.scale.setScalar(0.88 * pop(t, 0.05 + i * 0.12, 0.7)); alive(p, t, i + 1, { x: x < 0 ? 0.7 : -0.7, y: y < 0 ? 0.4 : -0.3 }); });
      return [mix(12.8, 12, t / len), mix(-4, 4, t / len), 1, [0, 0, 0]];
    });
  },

  /** Se sourozencem asi polovina */
  sourozenci(cue, len) {
    const s = stage('lilac', { reach: 9, blur: 0.09, seed: 5 }), a = person(FAMILY.dite), b = person(FAMILY.sestra), c = person({ ...FAMILY.dite, hair: '#c98a3c', top: '#35c46a', eyes: '#8a4310' }), half = cue('polovinu'), more = cue('vic'), less = cue('min'), rods = [0, 1].map((side) => Array.from({ length: 10 }, (_, i) => { const m = chromosome({ length: 0.95, radius: 0.15, waist: 0.42, bend: 0.1, seed: 1 + (i % 4), pieces: [{ to: 1, kin: ['mamaBabicka', 'tataBabicka', 'mamaDeda', 'tataDeda'][(i * 3 + (side && ![0, 3, 4, 7, 9].includes(i) ? 1 + (i % 3) : 0)) % 4] }], detail: 0.42 }); s.add(m); return m; })); s.add(a, b, c); const eq = [0, 3, 4, 7, 9], meter = [0, 1].map((i) => { const x = slice(i ? '#ffd23f' : '#f2ecff'); s.add(x.mesh); return x; });
    s.hear(half - 0.1, 'cink'); eq.forEach((_, i) => s.hear(half - 0.55 + i * 0.12, 'tik', (i - 2) / 4)); s.hear(more, 'lup', -0.4).hear(less, 'lup', 0.4);
    return s.shot((t) => {
      const two = smooth(more - 0.75, more - 0.1, t); [a, b, c].forEach((p, i) => { const x = [mix(-3.6, 0, two), mix(3.6, -3.55, two), 3.55][i]; p.position.set(x, i ? -0.4 : -0.4, 0); p.scale.setScalar(Math.max(1e-4, 0.95 * (i === 2 ? pop(t, more - 0.3, 0.7) : pop(t, 0.05 + i * 0.15, 0.7)))); alive(p, t, i, { x: i === 0 ? mix(0.6, 0.8 * Math.sin(t * 3), two) : i === 1 ? mix(-0.6, 0.6, two) : -0.6 }); });
      rods.forEach((list, side) => list.forEach((m, i) => { const same = eq.includes(i), k = pop(t, 0.3 + i * 0.05, 0.6) * (1 - two), n = eq.indexOf(i); m.visible = k > 0.01; m.scale.setScalar(Math.max(1e-4, k * (same ? 1 + 0.2 * bell(t, half - 0.35 + n * 0.12, 0.15) : 1 - 0.25 * smooth(half - 0.4, half, t)))); m.position.set((side ? 1 : -1) * (0.62 + 0.42 * Math.floor(i / 5) * 1.35) , 1.7 - (i % 5) * 0.86, 0.3); m.rotation.z = Math.PI / 2 * 0; pulse(m, same ? 0.55 * smooth(half - 0.45 + n * 0.12, half - 0.2 + n * 0.12, t) : -0.12 * smooth(half - 0.4, half, t)); }));
      meter.forEach((x, i) => { const g = x.mesh, at = i; g.visible = false; }); return [mix(12.4, 12, t / len), mix(-4, 4, t / len), 2, [0, 0.05, 0]];
    });
  },

  /** Mitochondrie dává jen máma */
  mitochondrie(cue, len) {
    const s = stage('lilac', { reach: 9, blur: 0.09, seed: 6 }), mum = person(FAMILY.mama), dad = person(FAMILY.tata), kid = person(FAMILY.dite), only = cue('jenom'), list = Array.from({ length: 9 }, (_, i) => { const m = mito({ open: false, size: 0.55 }); s.add(m); return m; }), one = mito({ size: 0.95, warm: true }); s.add(mum, dad, kid, one); s.hear(0.1, 'lup').hear(cue('elektrarny'), 'jiskry').hear(only - 0.1, 'svist', -0.4).hear(only + 0.9, 'cink');
    return s.shot((t) => {
      const go = smooth(only - 0.75, only - 0.15, t); one.scale.setScalar(Math.max(1e-4, 0.95 * pop(t, 0, 0.8) * (1 - go))); one.position.set(0, 0.35, 1.5); one.rotation.set(0.25, 0.35 * Math.sin(t), 0.1 * Math.sin(t * 1.3)); one.visible = go < 0.99;
      mum.position.set(-3.6, 0.1, -0.7); dad.position.set(3.6, 0.1, -0.7); mum.rotation.y = 0.45; dad.rotation.y = -0.4; kid.position.set(0, -0.75, 0.5); kid.scale.setScalar(Math.max(1e-4, 0.95 * go)); alive(mum, t, 1, { x: 0.6, y: -0.15, lift: go }); alive(dad, t, 2, { x: -0.5 + 0.7 * Math.sin(t * 6) * bell(t, only + 0.6, 0.6), y: -0.1, tilt: 0.09 * Math.sin(t * 6) * bell(t, only + 0.6, 0.6) }); alive(kid, t, 0, { x: -0.5 * (1 - smooth(only + 0.7, only + 1.2, t)), y: 0.4, lift: smooth(only + 0.6, only + 1, t) });
      list.forEach((m, i) => { const at = only - 0.25 + i * 0.11, k = smooth(at, at + 0.95, t); m.position.set(mix(-2.7, 0, k), mix(-0.7, 0.35 - 0.7 * smooth(0.7, 1, k), k) + 1.25 * Math.sin(Math.PI * k), 1.3); m.rotation.z = i + t * 2; m.scale.setScalar(Math.max(1e-4, 0.55 * smooth(0, 0.15, k) * (1 - smooth(0.86, 1, k)))); m.visible = k > 0.001 && k < 0.999; });
      return [mix(12, 11.4, t / len), mix(-4, 4, t / len), 2, [0, 0.05, 0]];
    });
  },

  /** Ypsilon od táty synovi */
  ypsilon(cue, len) {
    const s = stage('lilac', { reach: 9, blur: 0.09, seed: 7 }), dad = person(FAMILY.tata), son = person(FAMILY.dite), y = glyph('Y', BLUE, { size: 1.15, depth: 0.28, puff: 0.1 }), dad2 = cue('jenom'), to = cue('synovi'), small = glyph('Y', BLUE, { size: 0.5, depth: 0.14, puff: 0.05 }); s.add(dad, son, y, small); s.hear(cue('ypsilon'), 'cink').hear(to - 0.5, 'svist', 0.2).hear(to + 0.25, 'rozkvet', 0.3);
    return s.shot((t) => {
      dad.position.set(-2.55, -0.15, -0.3); dad.rotation.y = 0.35; son.position.set(2.5, -0.75, 0.2); son.rotation.y = -0.3; son.scale.setScalar(0.88); const k = smooth(to - 0.75, to + 0.15, t); y.position.set(mix(0, 2.5, k), mix(0.75, 1.45, k) + 0.8 * Math.sin(Math.PI * k) + 0.05 * Math.sin(t * 2), 0.9); y.scale.setScalar(pop(t, cue('ypsilon') - 0.25, 0.7) * mix(1, 0.62, k)); y.rotation.y = 0.35 * Math.sin(t * 1.4) + k * Math.PI * 2;
      small.position.set(-2.55, 1.75 + 0.04 * Math.sin(t * 2), 0.5); small.scale.setScalar(pop(t, dad2 - 0.1, 0.6)); small.rotation.y = 0.3 * Math.sin(t * 1.5);
      alive(dad, t, 2, { x: 0.7, y: 0.25, lift: bell(t, dad2 + 0.3, 0.5) }); alive(son, t, 0, { x: mix(-0.6, 0, k), y: 0.6, lift: k }); return [mix(12, 11, t / len), mix(-4, 4, t / len), 2, [0, 0.15, 0]];
    });
  },
});
