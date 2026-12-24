import * as THREE from 'three';
import { Set3D } from '../engine.js';
import { compose, guessTiming } from '../film.js';
import { cell, egg, sperm } from '../kit/cell.js';
import { KIN, chromosome, pair, pulse } from '../kit/chromosome.js';
import { helix } from '../kit/dna.js';
import { motes, pop, stream } from '../kit/fx.js';
import { FAMILY, blinks, person } from '../kit/person.js';
import { V, ball, clamp, mesh, mix, popcorn, sculpt, smooth, tube } from '../kit/shapes.js';
import { organic } from '../kit/materials.js';
import text from './prehled.text.json';

const PEACH = { tint: '#ffd9b8', back: ['#fff3e4', '#ffd7b0', '#f7b79a'] };
const MINT = { tint: '#9fe6d6', back: ['#e6fbf4', '#a9ecdc', '#6fd3c9'] };
const LILAC = { tint: '#b9a4f2', back: ['#efe6ff', '#cbb8f7', '#a68df0'] };
const ROSE = { tint: '#f7b4c6', back: ['#ffeaf0', '#fbc3d2', '#ef9fb8'] };
const SKY = { tint: '#a9cdf7', back: ['#e8f3ff', '#b9d8fb', '#8fb9f2'] };

/** Dvojice po mámě: stejný tvar, takže si kousky mohou vyměnit místa */
const CUT = [0.2, 0.62];
const body = { seed: 2, bend: 0.12 };
const mosaic = (a, b) => [{ to: CUT[0], kin: b }, { to: CUT[1], kin: a }, { to: 1, kin: b }];
const whole = (kin) => [{ to: CUT[0], kin }, { to: CUT[1], kin }, { to: 1, kin }];

/** Postavička žije: mrká, dýchá, jemně se kývá; gaze = kam se dívá */
function alive(p, t, seed, gaze = {}, nod = 0) {
  const u = p.userData;
  u.look({ x: gaze.x ?? 0, y: gaze.y ?? 0, blink: blinks(t, seed), lift: gaze.lift ?? 0 });
  u.head.rotation.set(0.03 * Math.sin(t * 1.1 + seed * 2) + nod, (gaze.x ?? 0) * 0.22 + 0.03 * Math.sin(t * 0.8 + seed), 0.035 * Math.sin(t * 0.9 + seed * 3) + (gaze.tilt ?? 0));
  u.torso.scale.set(1 + 0.008 * Math.sin(t * 2 + seed), 1, 1 + 0.014 * Math.sin(t * 2 + seed));
}

const shots = {
  /** Oči po mámě, nos po tátovi */
  rodina(cue, len) {
    const s = new Set3D({ ...PEACH, fov: 26, reach: 6 });
    const m = person(FAMILY.mama), d = person(FAMILY.tata), k = person(FAMILY.dite);
    m.position.set(-1.6, 0.6, -0.6); d.position.set(1.65, 0.95, -0.8); k.position.set(0, -0.95, 0.9);
    m.rotation.y = 0.3; d.rotation.y = -0.3; k.scale.setScalar(0.88);
    const eyes = stream(V(-1.25, 0.72, 0.55), V(-0.05, -0.85, 2.0), '#2fe08a', { lift: 0.5, seed: 2 }), nose = stream(V(1.3, 0.8, 0.75), V(0, -1.05, 2.1), '#ffb65c', { lift: 0.5, seed: 5 });
    const dust = motes({ color: '#fff0dc', box: [7, 4, 2.5], center: [0, 0, -3.5], n: 30 });
    s.scene.add(m, d, k, eyes, nose, dust);
    s.aperture = 0.1;
    const oci = cue('oci'), nos = cue('nos'), ukazu = cue('ukazu');
    s.sounds = [{ t: oci + 0.1, kind: 'jiskry', pan: -0.4 }, { t: nos + 0.1, kind: 'jiskry', pan: 0.4 }, { t: ukazu + 0.6, kind: 'svist' }];
    s.play = (t) => {
      const toMum = smooth(oci - 0.35, oci, t) * (1 - smooth(nos - 0.4, nos, t)), toDad = smooth(nos - 0.35, nos + 0.05, t) * (1 - smooth(ukazu - 0.3, ukazu + 0.1, t));
      alive(m, t, 1, { x: 0.55, y: -0.35, lift: toMum, tilt: -0.06 }, 0.06 * toMum); alive(d, t, 2, { x: -0.55, y: -0.4, lift: toDad, tilt: 0.06 }, 0.06 * toDad);
      alive(k, t, 0, { x: -0.8 * toMum + 0.8 * toDad, y: 0.6 * (toMum + toDad), lift: 0.6 * smooth(ukazu, ukazu + 0.3, t), tilt: 0.08 * (toDad - toMum) });
      eyes.userData.run(clamp((t - oci - 0.05) / 1.5)); nose.userData.run(clamp((t - nos - 0.05) / 1.5));
      m.userData.glowEyes(0.55 * smooth(oci - 0.1, oci + 0.25, t) * (1 - smooth(oci + 1, oci + 1.7, t)));
      k.userData.glowEyes(0.7 * smooth(oci + 0.8, oci + 1.2, t) * (1 - smooth(oci + 1.6, oci + 2.4, t)));
      dust.userData.drift(t);
      const dive = smooth(ukazu + 0.35, len + 0.25, t) ** 1.7;
      s.aim(mix(mix(12.4, 11.2, smooth(0, len, t)), 2.6, dive), mix(-4, 4, t / len) * (1 - dive), 3 * (1 - dive), [0, mix(-0.12, -1.25, dive), mix(0, 1.6, dive)]);
    };
    return s;
  },

  /** Průlet mezi buňkami až k jádru */
  bunka(cue, len) {
    const s = new Set3D({ ...MINT, fov: 30, reach: 6 });
    const main = cell({ radius: 3 });
    s.scene.add(main);
    const others = [[-6.6, 2.4, -2.5, 2.5, 5], [6.7, -2.2, -3, 2.6, 8], [5.6, 3.6, -6, 2.4, 9], [-5.8, -3.6, -5, 2.3, 3], [0.8, 6.0, -5, 2.4, 6], [0.4, -6.2, -4, 2.5, 7], [-3.6, 1.2, 8.6, 1.7, 11], [3.9, -1.9, 10.4, 1.5, 12], [-1.4, -2.6, 13, 1.2, 14], [10.5, 1.6, -8, 2.6, 15], [-10.8, -0.6, -8, 2.6, 16]]
      .map(([x, y, z, r, seed], i) => { const c = cell({ radius: r, seed, full: false, nucleus: i % 3 ? '#2f7de8' : '#3a9be0' }); c.position.set(x, y, z); s.scene.add(c); return c; });
    const navod = cue('navod'), skoro = cue('skoro');
    s.sounds = [{ t: navod, kind: 'cink' }, { t: len - 1.0, kind: 'svist' }];
    s.aperture = 0.16;
    s.play = (t) => {
      others.forEach((c, i) => { c.position.y += 0; c.rotation.set(0.1 * Math.sin(t * 0.4 + i), t * 0.07 + i, 0); });
      main.rotation.set(0.05 * Math.sin(t * 0.7), 0.1 * Math.sin(t * 0.5), 0.04 * Math.sin(t * 0.6));
      const near = smooth(0, skoro, t) * 0.5 + smooth(skoro, navod + 0.2, t) * 0.5, dive = smooth(navod + 0.5, len + 0.3, t) ** 1.6;
      main.userData.nucleus.material.userData.u.uPulse.value = 0.55 * smooth(navod - 0.15, navod + 0.3, t) * (0.75 + 0.25 * Math.sin(t * 6));
      main.userData.nucleus.scale.setScalar(1 + 0.05 * smooth(navod - 0.1, navod + 0.3, t));
      const fade = 1 - dive;
      [main.userData.outer, main.userData.back, main.userData.inner.material].forEach((m) => { m.uniforms.opacity.value = fade; });
      const dist = mix(mix(21, 12.6, near), 1.7, dive);
      s.aim(dist, mix(-14, 5, near) * (1 - dive), mix(9, 4, near) * (1 - dive), [mix(1.2, 0, near), mix(0.6, 0, near), 0]);
      s.focus = Math.max(1, dist - 1);
    };
    return s;
  },

  /** Od šroubovice podél nitě až k balíčku – chromozomu */
  dna(cue, len) {
    const s = new Set3D({ ...LILAC, fov: 30, reach: 6 });
    s.quality = 1.7; // nit letí těsně kolem kamery, chce to víc vzorků
    const chrom = chromosome({ pieces: whole('mamaBabicka'), ...body });
    const more = [['mamaDeda', -3.4, 1.0, -3.2, 0.5], ['tataBabicka', 3.7, 0.3, -3.6, -0.4], ['tataDeda', 1.9, 2.4, -5.2, 0.9], ['mamaDeda', -1.9, -2.5, -5.4, -0.9], ['tataBabicka', -5.4, -1.3, -6, 0.3], ['tataDeda', 5.4, -2.1, -6, 0.7]].map(([kin, x, y, z, r], i) => { const c = chromosome({ pieces: [{ to: 1, kin }], seed: 3 + i, detail: 0.7 }); c.position.set(x, y, z); c.rotation.z = r; c.scale.setScalar(0.0001); s.scene.add(c); return c; });
    // nit: od spodního konce chromozomu přes smyčky až ke kameře
    const path = new THREE.CatmullRomCurve3([[0.05, -1.45, 0], [0.18, -1.95, 0.25], [0.9, -2.3, 0.9], [2.0, -1.9, 1.7], [2.7, -0.6, 2.4], [2.0, 0.9, 3.3], [0.2, 1.3, 4.4], [-1.9, 0.6, 5.8], [-2.9, -0.7, 8.2], [-1.6, -1.2, 11.2], [1.6, -0.4, 13.6], [5.2, 0.9, 15.2], [9.5, 2.2, 16.4]].map((p) => V(...p)), false, 'centripetal');
    const curl = (t) => { const c = path.getPoint(t), e = (1 - smooth(0.02, 0.4, t)) * 0.16 * smooth(0, 0.02, t); return c.add(V(Math.cos(t * 210) * e, Math.sin(t * 210) * e, Math.sin(t * 210 + 1) * e * 0.4)); };
    const thread = helix({ curve: curl, size: (t) => 0.022 + 0.75 * smooth(0.2, 0.92, t) ** 1.9, strand: 0.2, detail: 22, perTurn: 7 });
    const coilMat = organic({ color: '#f0468f', glow: '#ffb6e0', bump: 0, pattern: 2, cavity: 0, rim: 1, inner: 0.08, roughness: 0.2 });
    const coil = mesh(tube((t) => V(0, 1.45 - 2.9 * t, 0), 0.05, { steps: 420, sides: 9, cap: 3 }), coilMat);
    s.scene.add(chrom, thread, coil);
    /** Volná spirála se utahuje, až z ní je hustý balíček */
    const wind = (u, grown) => { coil.geometry.dispose(); const R = mix(0.95, 0.31, u), k = mix(8, 15, u); coilMat.color.set('#6f63f2').lerp(new THREE.Color('#f0468f'), smooth(0.1, 0.9, u)); coil.geometry = tube((x) => V(Math.cos(x * k * 6.283) * R * smooth(1.01, 0.93, x), 1.3 - 2.62 * x + 0.08 * (1 - u) * Math.sin(x * 9), Math.sin(x * k * 6.283) * R * (1 + 0.1 * (1 - u) * Math.sin(x * 31)) * smooth(1.01, 0.93, x)), mix(0.034, 0.1, u), { from: 1 - grown, to: 1, steps: Math.ceil(480 * grown) + 4, sides: 8, cap: 2 }); };
    const nit = cue('tenounka'), aby = cue('aby'), smotana = cue('smotana'), rikame = cue('rikame');
    s.sounds = [{ t: smotana - 0.2, kind: 'svist', gain: 0.8 }, { t: smotana + 0.8, kind: 'lup' }, ...[0, 1, 2, 3].map((i) => ({ t: rikame + i * 0.12, kind: 'lup', gain: 0.5, pan: i % 2 ? 0.5 : -0.5 }))];
    // kamera letí pozpátku podél nitě
    const eye = new THREE.CatmullRomCurve3([[4.6, 0.7, 20.5], [1.6, 0.1, 19.6], [-1.2, -0.6, 16.6], [-0.8, 0.2, 13], [0.6, 0.5, 9.6], [0.2, 0.1, 8.4], [0, 0.1, 8.9]].map((p) => V(...p)));
    const look = new THREE.CatmullRomCurve3([[3.6, 0.35, 14.6], [0.4, -0.7, 12.6], [-1.6, -0.8, 9.2], [-0.8, 0.1, 5.5], [0.7, -0.3, 1.5], [0.15, -0.25, 0], [0, -0.05, 0]].map((p) => V(...p)));
    s.play = (t) => {
      const u = clamp(0.2 * smooth(0, nit + 0.4, t) + 0.36 * smooth(nit, aby + 0.2, t) + 0.3 * smooth(aby - 0.2, smotana + 0.9, t) + 0.14 * smooth(smotana + 0.4, len, t));
      s.camera.position.copy(eye.getPoint(u)); s.camera.up.set(0, 1, 0);
      s.target.copy(look.getPoint(u)); s.camera.lookAt(s.target);
      s.focus = s.camera.position.distanceTo(s.target); s.aperture = mix(0.045, 0.14, smooth(0.62, 1, u));
      s.paper.uniforms.shift.value.set(u * 0.7, u * 0.2);
      const grown = smooth(aby - 0.5, smotana - 0.1, t), tight = smooth(smotana - 0.35, smotana + 0.75, t), whole = smooth(smotana + 0.3, smotana + 0.9, t);
      coil.visible = whole < 0.999 && grown > 0.004; if (coil.visible) wind(tight, grown);
      coil.rotation.y = chrom.rotation.y = grown * 6 + tight * 5 + 0.4 * Math.sin(t * 0.5);
      chrom.scale.set(Math.max(0.001, whole), mix(0.96, 1, whole), Math.max(0.001, whole)); chrom.visible = whole > 0.01; pulse(chrom, 0.35 * Math.exp(-(((t - rikame - 0.4) / 0.45) ** 2)));
      more.forEach((c, i) => { c.scale.setScalar(pop(t, rikame - 0.1 + i * 0.09, 0.9)); c.rotation.y = t * 0.25 + i; });
    };
    return s;
  },

  /** Každý chromozom dvakrát: od babičky a od dědy */
  par(cue, len) {
    const s = new Set3D({ ...ROSE, fov: 26, reach: 7 });
    const m = person(FAMILY.mama), b = person(FAMILY.babicka), d = person(FAMILY.deda);
    m.position.set(0, -0.55, -0.4); b.position.set(-4.15, 0.1, -1.7); d.position.set(4.2, 0.25, -1.7); b.rotation.y = 0.35; d.rotation.y = -0.35;
    const A = chromosome({ pieces: whole('mamaBabicka'), ...body }), B = chromosome({ pieces: whole('mamaDeda'), ...body });
    A.position.set(-1.85, -0.45, 1.3); B.position.set(1.95, -0.45, 1.3);
    const fromB = stream(V(-3.7, -0.9, 0), V(-1.95, -0.4, 1.6), '#ff5fa0', { lift: 0.7, seed: 3 }), fromD = stream(V(3.7, -0.8, 0), V(2.0, -0.4, 1.6), '#ffb02e', { lift: 0.7, seed: 6 });
    const dust = motes({ color: '#ffe6ee', box: [8, 4, 2.5], center: [0, 0, -4.5], seed: 4, n: 30 });
    s.scene.add(m, b, d, A, B, fromB, fromD, dust);
    s.aperture = 0.11;
    const dva = cue('dvakrat'), mamy = cue('sve', 1), taty = cue('sveho');
    s.sounds = [{ t: dva - 0.7, kind: 'lup', pan: -0.4 }, { t: dva - 0.3, kind: 'lup', pan: 0.4 }, { t: mamy - 0.4, kind: 'lup', pan: -0.6 }, { t: mamy + 0.15, kind: 'jiskry', pan: -0.5 }, { t: taty - 0.4, kind: 'lup', pan: 0.6 }, { t: taty + 0.15, kind: 'jiskry', pan: 0.5 }];
    s.play = (t) => {
      const l = smooth(mamy - 0.5, mamy, t) * (1 - smooth(taty - 0.5, taty - 0.1, t)), r = smooth(taty - 0.5, taty, t);
      alive(m, t, 1, { x: -0.7 * l + 0.7 * r, y: 0.05, lift: Math.max(l, r) }); alive(b, t, 4, { x: 0.5, y: -0.1 }); alive(d, t, 5, { x: -0.5, y: -0.1 });
      b.scale.setScalar(pop(t, mamy - 0.45)); d.scale.setScalar(pop(t, taty - 0.45));
      A.scale.setScalar(0.92 * pop(t, dva - 0.75)); B.scale.setScalar(0.92 * pop(t, dva - 0.35));
      [A, B].forEach((c, i) => { c.rotation.set(0.1 * Math.sin(t + i), t * 0.7 + i * 2, (i ? -0.1 : 0.1) + 0.05 * Math.sin(t * 1.3 + i)); c.position.y = -0.45 + 0.07 * Math.sin(t * 1.5 + i); });
      fromB.userData.run(clamp((t - mamy + 0.1) / 1.4)); fromD.userData.run(clamp((t - taty + 0.1) / 1.4));
      pulse(A, 0.4 * Math.exp(-(((t - mamy - 0.9) / 0.4) ** 2))); pulse(B, 0.35 * Math.exp(-(((t - taty - 0.9) / 0.4) ** 2)));
      dust.userData.drift(t);
      const wide = smooth(mamy - 0.9, mamy, t);
      s.aim(mix(10.2, 13.8, wide), mix(-5, 4, t / len), 3, [0, mix(-0.35, -0.35, wide), 0]);
    };
    return s;
  },

  /** Výměna kousků */
  vymena(cue, len) {
    const s = new Set3D({ ...PEACH, fov: 26, reach: 4, tint: '#ffcfb0' });
    const two = pair('mamaBabicka', 'mamaDeda', { ...body, detail: 1.25 });
    const dust = motes({ color: '#fff0dc', box: [7, 4, 2], center: [0, 0, -3], seed: 12 });
    s.scene.add(two, dust);
    s.aperture = 0.13;
    const swap = cue('prohodi') + 0.1, again = Math.max(cue('vymeni') - 0.15, swap + 1.2);
    s.sounds = [{ t: swap, kind: 'svist', gain: 0.6 }, { t: swap + 1, kind: 'kousky' }, { t: again, kind: 'svist', gain: 0.6 }, { t: again + 0.9, kind: 'kousky' }];
    s.play = (t) => {
      const near = smooth(0.2, swap - 0.2, t), gap = mix(1.15, 0.68, near), sway = 0.12 * Math.sin(t * 1.1), low = smooth(swap, swap + 1.05, t), up = smooth(again, again + 0.95, t);
      two.userData.pose([-1, 1].map((side, i) => ({ at: V(side * gap, 0.04 * Math.sin(t * 1.7 + i), 0), turn: [0, sway, -side * 0.05 * (1 - near)] })), low, up, { spread: 0.34 });
      const done = 0.5 * Math.exp(-(((t - swap - 1.1) / 0.2) ** 2)) + 0.5 * Math.exp(-(((t - again - 1) / 0.2) ** 2));
      two.userData.light((_, lift) => 0.35 * lift + done);
      dust.userData.drift(t);
      s.aim(mix(10.2, 9.0, smooth(0, swap, t)), mix(-10, 9, t / len), 5, [0, 0, 0]);
    };
    return s;
  },

  /** Losování: do vajíčka jde jen jeden */
  vajicko(cue, len) {
    const s = new Set3D({ fov: 27, reach: 5, tint: '#d9c2f0', back: ['#f8effd', '#e0cbf5', '#c3a3e6'] });
    const e = egg({ radius: 1.75, clear: true }), low = -1.42;
    e.position.set(0, low, 0);
    const A = chromosome({ pieces: mosaic('mamaBabicka', 'mamaDeda'), ...body }), B = chromosome({ pieces: mosaic('mamaDeda', 'mamaBabicka'), ...body });
    const dust = motes({ color: '#f6ecff', box: [8, 4.4, 2.5], center: [0, 0, -4], seed: 21 });
    s.scene.add(e, A, B, dust);
    s.aperture = 0.13;
    const vajicka = cue('vajicka'), dvojice = cue('kazde'), jeden = cue('jenom'), nahoda = cue('nahoda');
    // chromozomy se střídavě naklánějí k vajíčku, čím dál pomaleji, až jeden skočí dovnitř
    const ticks = []; for (let x = jeden, step = 0.15; x < nahoda - 0.12; step *= 1.16) { ticks.push(x); x += step; }
    s.sounds = [...ticks.map((x, i) => ({ t: x, kind: 'tik', pan: (ticks.length - i) % 2 ? -0.3 : 0.3 })), { t: nahoda, kind: 'cink', pan: 0.3 }, { t: nahoda + 0.7, kind: 'zblunk' }];
    s.play = (t) => {
      const n = ticks.filter((x) => x <= t).length, on = n && t < nahoda + 0.05 ? (ticks.length - n) % 2 : -1, won = smooth(nahoda - 0.05, nahoda + 0.15, t);
      const go = smooth(nahoda + 0.05, nahoda + 1.0, t), away = smooth(nahoda, nahoda + 1.1, t);
      const age = n ? t - ticks[n - 1] : 1, flash = 0.75 * Math.exp(-age * 4) + 0.2;
      pulse(A, on === 1 ? flash : 0); pulse(B, on === 0 ? flash : 0.5 * won * (1 - go));
      // vybraný se nakloní k vajíčku, druhý ustoupí; předtím oba poskočí, když je o nich řeč
      const lean = (k) => (on === k ? 1 - Math.exp(-16 * age) : on >= 0 && n > 1 ? Math.exp(-16 * age) : 0), a = lean(1), b = Math.max(lean(0), won) * (1 - go), hop = (d) => 0.22 * Math.max(0, Math.sin(Math.PI * clamp((t - dvojice - d) / 0.42)));
      A.position.set(-1.15 - 3.2 * away + 0.22 * a, 1.5 + 0.7 * away - 0.3 * a + hop(0), 0.6 - 3.5 * away + 0.3 * a); A.scale.setScalar(0.66 * (1 - 0.3 * away) * (1 + 0.1 * a)); A.rotation.set(0, 0.4 * Math.sin(t * 0.9), 0.16 + away * 0.6 + 0.1 * a);
      const p = V(1.15, 1.5, 0.6).lerp(V(0, low, 0.1), go); p.y += 0.55 * Math.sin(Math.PI * go) - 0.3 * b + hop(0.12); p.z += 1.3 * Math.sin(Math.PI * go) + 0.3 * b; p.x -= 0.22 * b;
      B.position.copy(p); B.scale.setScalar(mix(0.66, 0.6, go) * (1 + 0.1 * b)); B.rotation.set(0, 0.4 * Math.sin(t * 0.9 + 1), mix(-0.16, 0.1, go) - 0.1 * b);
      const gulp = Math.exp(-(((t - nahoda - 0.75) / 0.18) ** 2)) - 0.6 * Math.exp(-(((t - vajicka - 0.15) / 0.16) ** 2));
      e.scale.set(1 + 0.05 * gulp, 1 - 0.06 * gulp, 1 + 0.05 * gulp); e.rotation.set(0.1 * Math.sin(t * 0.5), 0.12 * Math.sin(t * 0.4), 0);
      dust.userData.drift(t);
      const close = smooth(nahoda + 0.2, len, t);
      s.aim(mix(mix(13.4, 12.9, smooth(0, nahoda, t)), 9.4, close), mix(-6, 5, t / len), 4, [0, mix(-0.12, -1.15, close), 0]);
    };
    return s;
  },

  /** Totéž u táty, jen rychleji */
  spermie(cue, len) {
    const s = new Set3D({ ...SKY, fov: 26, reach: 7 });
    const d = person(FAMILY.tata);
    d.position.set(-2.9, -0.2, -1.2); d.rotation.y = 0.32;
    const two = pair('tataBabicka', 'tataDeda', body);
    const q = sperm({ size: 1.3, clear: true });
    const dust = motes({ color: '#e6f1ff', box: [8, 4, 2.5], center: [0, 0, -4], seed: 31 });
    s.scene.add(d, two, q, dust);
    s.aperture = 0.11;
    const swap = cue('funguje') - 0.25, misto = cue('misto'), vznikne = cue('vznikne');
    s.sounds = [{ t: swap + 0.75, kind: 'kousky' }, { t: misto - 0.1, kind: 'lup', pan: 0.4 }, { t: vznikne + 0.25, kind: 'zblunk', gain: 0.7, pan: 0.4 }, { t: vznikne + 0.5, kind: 'svist', gain: 0.6 }];
    s.play = (t) => {
      alive(d, t, 2, { x: 0.65, y: -0.1, lift: smooth(misto, misto + 0.3, t) });
      const low = smooth(swap, swap + 0.8, t), up = smooth(swap + 0.35, swap + 1.1, t), go = smooth(vznikne - 0.45, vznikne + 0.35, t), swim = smooth(vznikne + 0.4, len + 0.5, t) ** 1.6;
      q.scale.setScalar(1.3 * pop(t, misto - 0.15, 0.8)); q.userData.swim(t);
      q.position.set(2.6 + 4.5 * swim, -1.15 + 0.08 * Math.sin(t * 2), 0.9); q.rotation.z = 0.06 * Math.sin(t * 2);
      const inside = V(q.position.x + 0.65, q.position.y + 0.04, q.position.z), show = pop(t, 0.02, 0.6);
      const stay = { at: V(0.1 - 0.5 * go, 0.75 + 1.2 * go, 0.3 - 4.5 * go), turn: [0, 0.2 * Math.sin(t), 0.06 + 0.7 * go], scale: 0.78 * show * (1 - 0.35 * go) };
      const pick = V(1.35, 0.75, 0.3).lerp(inside, go); pick.y += 0.5 * Math.sin(Math.PI * go);
      two.userData.pose([stay, { at: pick, turn: [0, 0.2 * Math.sin(t) * (1 - go), mix(-0.06, Math.PI / 2 - 0.08, go)], scale: mix(0.78 * show, 0.25, go) }], low, up, { spread: 0.3 });
      two.userData.light((owner, lift) => 0.3 * lift + (owner ? 0.5 * Math.exp(-(((t - vznikne + 0.35) / 0.25) ** 2)) : 0));
      dust.userData.drift(t);
      s.aim(mix(13, 12, smooth(0, len, t)), mix(-3, 4, t / len), 3, [mix(0.1, 1.2, smooth(vznikne, len, t)), -0.3, 0]);
    };
    return s;
  },

  /** Spojení, dvojice a první dělení */
  spojeni(cue, len) {
    const s = new Set3D({ ...ROSE, fov: 27, reach: 6, tint: '#f9bdb0', back: ['#ffece6', '#fcc7bb', '#ef9da0'] });
    const e = egg({ radius: 2, clear: true }), q = sperm({ size: 1.05, clear: true });
    const M = chromosome({ pieces: mosaic('mamaDeda', 'mamaBabicka'), ...body }), D = chromosome({ pieces: mosaic('tataDeda', 'tataBabicka'), ...body });
    // první dělení: jedna buňka → dvě → čtyři → osm
    const kids = [[-0.86, 0.72, 0.55], [0.9, 0.62, 0.6], [-0.78, -0.86, 0.62], [0.82, -0.9, 0.5], [0.02, 1.35, -0.75], [-1.2, -0.1, -0.95], [1.22, -0.15, -0.95], [0.0, -1.3, -0.8]].map(([x, y, z], i) => {
      const c = egg({ radius: 1.02, seed: 20 + i, clear: true, detail: 0.62 }); c.userData.at = V(x, y, z);
      c.add(mesh(sculpt(ball(0.36, 18), popcorn(13, 0.02, i)), organic({ color: '#a24fe0', deep: '#4a1a8f', glow: '#e3b8ff', vary: '#f0468f', varyAmount: 0.9, heights: true, cavity: 0.5, bump: 0.02, scale: 9, rim: 1, inner: 0.1 })));
      s.scene.add(c); return c;
    });
    const others = [[-5.2, 1.9, -4, 0.3], [-6.2, -1.6, -5.5, 0.1], [-4.6, -2.6, -3, 0.45]].map(([x, y, z, r], i) => { const w = sperm({ size: 0.9, seed: i * 2 + 1 }); w.position.set(x, y, z); w.rotation.z = r; s.scene.add(w); return w; });
    const dust = motes({ color: '#ffeee6', box: [8, 4, 2.5], center: [0, 0, -4], seed: 41, n: 30 });
    s.scene.add(e, q, M, D, dust);
    s.aperture = 0.13;
    const spoji = cue('spoji'), zase = cue('zase'), mamy = cue('mamy'), taty = cue('taty'), tak = cue('zacal') - 0.35;
    s.sounds = [{ t: spoji + 0.3, kind: 'zblunk' }, { t: mamy, kind: 'cink', gain: 0.6, pan: 0.3 }, { t: taty, kind: 'cink', gain: 0.6, pan: -0.3 }, { t: tak, kind: 'rozkvet' }, ...[0, 0.3, 0.55].map((x) => ({ t: tak + x, kind: 'lup', gain: 0.7 }))];
    s.play = (t) => {
      const come = smooth(-0.6, spoji + 0.1, t), into = smooth(spoji - 0.05, spoji + 0.95, t), pair = smooth(zase - 0.4, zase + 0.5, t), split = smooth(tak, tak + 0.6, t), gone = smooth(tak - 0.12, tak + 0.16, t);
      const x = mix(-7.6, -2.75, come) + 1.9 * into;
      q.position.set(x - 0.68, 0.12 * Math.sin(t * 2.2) * (1 - into), 0.25); q.scale.setScalar(1.05 * (1 - 0.999 * smooth(0.45, 1, into))); q.userData.swim(t);
      const inside = V(-0.52, 0, 0.35), head = V(q.position.x + 0.53, q.position.y, 0.25);
      D.position.copy(head).lerp(inside, smooth(0.35, 1, into)); D.scale.setScalar(mix(0.2, 0.6, smooth(0.35, 1, into)) * (1 - gone) + 0.0001); D.visible = M.visible = gone < 1; D.rotation.set(0, 0.3 * Math.sin(t * 0.8), mix(Math.PI / 2 - 0.1, 0.12, into));
      M.position.copy(V(0.25, 0, 0).lerp(V(0.52, 0, 0.35), pair)); M.scale.setScalar(0.6 * (1 - gone) + 0.0001); M.rotation.set(0, 0.3 * Math.sin(t * 0.8 + 1), mix(-0.2, -0.08, pair));
      pulse(M, 0.55 * Math.exp(-(((t - mamy - 0.15) / 0.3) ** 2))); pulse(D, 0.75 * Math.exp(-(((t - taty - 0.15) / 0.3) ** 2)));
      const gulp = Math.exp(-(((t - spoji - 0.35) / 0.16) ** 2)); e.position.x = 0.1 * gulp; e.rotation.y = 0.1 * Math.sin(t * 0.4);
      e.scale.setScalar(Math.max(0.0001, (1 + 0.03 * Math.sin(t * 3) * smooth(spoji, spoji + 0.5, t)) * (1 - smooth(tak, tak + 0.45, t))));
      e.visible = t < tak + 0.45;
      kids.forEach((c, i) => { const out = pop(t, tak + 0.05 + (i > 3 ? 0.55 : i > 1 ? 0.3 : 0), 0.8); c.visible = t > tak; c.position.copy(c.userData.at).multiplyScalar(mix(0.2, 1, clamp(out))); c.scale.setScalar(Math.max(0.0001, out)); c.rotation.y = i + t * 0.3; });
      others.forEach((w, i) => { w.userData.swim(t); w.position.x += 0; w.position.x = [-5.2, -6.2, -4.6][i] + t * 0.12; });
      dust.userData.drift(t);
      s.aim(mix(mix(11.8, 8.6, smooth(0, zase, t)), 10.2, split), mix(-7, 6, t / len), 5, [mix(-1.5, 0, smooth(0, zase, t)), 0, 0]);
    };
    return s;
  },

  /** Každý sourozenec dostane jiné namíchání */
  sourozenci(cue, len) {
    const s = new Set3D({ ...PEACH, fov: 26, reach: 7 });
    const K = [{ ...FAMILY.sestra }, { ...FAMILY.dite }, { ...FAMILY.dite, hair: '#3a241b', eyes: '#8a4310', nose: 1.0, top: '#35b7a0', eyeSize: 1.16 }].map((o, i) => { const p = person(o); p.position.set([-3.1, 0, 3.1][i], [-0.95, -0.75, -1.05][i], [0, 0.4, 0][i]); p.rotation.y = [0.22, 0, -0.22][i]; p.scale.setScalar([0.86, 0.92, 0.82][i]); s.scene.add(p); return p; });
    // náhodné mozaiky; poslední je výsledek losování
    const mom = ['mamaBabicka', 'mamaDeda'], dad = ['tataBabicka', 'tataDeda'];
    const pairs = [0, 1, 2].map((i) => [0, 1].map((j) => { const c = chromosome({ pieces: [{ to: 0.2, kin: (j ? dad : mom)[0] }, { to: 0.62, kin: (j ? dad : mom)[1] }, { to: 1, kin: (j ? dad : mom)[0] }], ...body }); c.scale.setScalar(0.0001); s.scene.add(c); return c; }));
    const last = [[[0, 0, 1], [1, 0, 0]], [[0, 1, 0], [0, 1, 0]], [[1, 1, 0], [0, 1, 1]]]; // prostřední jsi ty: přesně to, co se sešlo ve vajíčku
    const dust = motes({ color: '#fff0dc', box: [8, 4, 2.5], center: [0, 0, -4], seed: 51, n: 30 });
    s.scene.add(dust);
    s.aperture = 0.1;
    const losuje = cue('losuje'), znovu = cue('znovu'), podobni = cue('podobni');
    s.sounds = [...Array.from({ length: 6 }, (_, i) => ({ t: losuje - 0.4 + i * 0.16, kind: 'tik', gain: 0.7 })), ...[0, 1, 2].map((i) => ({ t: znovu + 0.1 + i * 0.13, kind: 'lup', pan: i - 1 })), { t: podobni + 0.1, kind: 'rozkvet', gain: 0.8 }];
    const paint = (piece, kin) => { const k = KIN[kin], u = piece.material.userData.u; piece.material.color.set(k.color); u.uDeep.value.set(k.deep); u.uGlow.value.set(k.glow); u.uVary.value.set(k.vary); };
    s.play = (t) => {
      const tick = Math.floor(Math.max(0, t - losuje + 0.5) * 7), rolling = t > losuje - 0.5 && t < znovu + 0.35;
      pairs.forEach((two, i) => two.forEach((c, j) => {
        const show = pop(t, losuje - 0.75 + i * 0.1 + j * 0.05, 0.7), stop = znovu + 0.1 + i * 0.13, spin = t < stop && rolling;
        c.scale.setScalar(0.5 * show); c.position.set([-3.1, 0, 3.1][i] * 0.99 + (j ? 0.4 : -0.4), 1.6 + (i === 1 ? 0.18 : 0) + 0.04 * Math.sin(t * 2 + i + j), [0, 0.4, 0][i]);
        c.rotation.set(0, spin ? t * 9 : 0.35 * Math.sin(t * 0.8 + i), j ? -0.07 : 0.07);
        c.userData.pieces.forEach((p, k) => { const pick = spin ? (tick * 7 + i * 3 + j * 5 + k * (tick % 3 + 1)) % 2 : last[i][j][k]; paint(p, (j ? dad : mom)[pick]); p.material.userData.u.uPulse.value = 0.45 * Math.exp(-(((t - stop - 0.05) / 0.2) ** 2)); });
      }));
      const glance = smooth(podobni - 0.2, podobni + 0.2, t) * (1 - smooth(len - 1.1, len - 0.7, t));
      alive(K[0], t, 6, { x: 0.8 * glance, y: 0.55 * smooth(losuje - 0.6, losuje - 0.2, t) * (1 - glance) * (1 - smooth(podobni - 0.4, podobni, t)), lift: 0.5 }); alive(K[1], t, 0, { x: 0.8 * glance * mix(-1, 1, smooth(podobni + 0.6, podobni + 1.05, t)), y: 0.55 * smooth(losuje - 0.6, losuje - 0.2, t) * (1 - smooth(podobni - 0.4, podobni, t)), lift: 0.6 }); alive(K[2], t, 3, { x: -0.8 * glance, y: 0.55 * smooth(losuje - 0.6, losuje - 0.2, t) * (1 - smooth(podobni - 0.4, podobni, t)), lift: 0.5 });
      dust.userData.drift(t);
      s.aim(mix(13.6, 12.6, smooth(0, len, t)), mix(3, -3, t / len), 2, [0, -0.1, 0]);
    };
    return s;
  },
};

export default async function ({ query }) {
  let timing = guessTiming(text);
  if (query.has('hlas')) timing = await (await fetch(`/studio/out/${query.get('hlas')}/casy.json`)).json();
  return compose({ timing, shots });
}
