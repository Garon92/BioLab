import * as THREE from 'three';
import { film } from '../film.js';
import { redcell } from '../kit/bio.js';
import { pop, stream } from '../kit/fx.js';
import { glow } from '../kit/materials.js';
import { FAMILY, person } from '../kit/person.js';
import { apple, crown, dye, flower, gear, smoke, sun } from '../kit/props.js';
import { V, clamp, mix, smooth } from '../kit/shapes.js';
import { alive, bell, stage } from '../kit/stage.js';
import { box, bulb, clay, glyph, orb, rod } from '../kit/things.js';
import { book, bubble, eyesOn, floor, plaster } from '../kit/toys.js';
import text from './dominance.text.json';

const PINK = '#f0468f', BLUE = '#4f7df6';
const blink = (list, t, s = 0) => list.forEach((o) => { o.scale.y = (t + s) % 2.7 < 0.12 ? 0.1 : 1; });
const gaze = (list, x, y = 0, k = 1) => list.forEach((e) => { e.children[1].position.set((0.02 + 0.075 * x) * k, 0.075 * y * k, 0.1 * k); e.children[2].position.set((-0.02 + 0.075 * x) * k, (0.05 + 0.075 * y) * k, 0.17 * k); });

export default film(text, {
  /** Dvě knížky: od mámy a od táty; buňka čte obě */
  kopie(cue, len) {
    const s = stage('mint', { reach: 8, blur: 0.1 }), books = [PINK, BLUE].map((c) => { const b = book({ cover: c, size: 0.84 }), g = new THREE.Group(); b.rotation.x = 0.95; g.add(b); g.userData = b.userData; s.add(g); return g; }), M = person(FAMILY.mama), D = person(FAMILY.tata), c = new THREE.Group(), both = cue('obe'), read = cue('cte'), mum = cue('mamy'), dad = cue('taty'); c.add(bubble(1.35, '#7fe0d2', '#f2fffc'), orb(0.42, '#2f7de8', { at: [0, -0.55, 0] })); const eyes = eyesOn(c, 0.35, 1.18, 1.5); s.add(M, D, c);
    s.hear(cue('dve'), 'lup', -0.3).hear(cue('dve') + 0.2, 'lup', 0.3).hear(mum, 'cink', -0.4).hear(dad, 'cink', 0.4).hear(read - 0.4, 'zblunk').hear(both, 'jiskry');
    return s.shot((t) => {
      const go = smooth(read - 0.95, read - 0.25, t); books.forEach((g, i) => { const S = i ? 1 : -1, at = 0.12 + i * 0.22; g.position.set(S * mix(1.35, 1.75, go), mix(-0.2, -1.05, go) + 0.05 * Math.sin(t * 1.5 + i), 0.6); g.scale.setScalar(pop(t, at, 0.7)); g.userData.open(smooth(at + 0.1, at + 0.8, t)); g.rotation.z = -S * 0.06 * go; [0, 1].forEach((q) => g.userData.shine(q, 0.8 * bell(t, cue('dve') + 0.15 + i * 0.25, 0.2) + 0.75 * bell(t, (i ? dad : mum) + 0.25, 0.3) + 0.5 * go * (0.5 + 0.5 * Math.sin((t - read) * 5 + i * Math.PI)))); });
      [M, D].forEach((p, i) => { const S = i ? 1 : -1, k = pop(t, (i ? dad : mum) - 0.4, 0.7) * (1 - go); p.visible = k > 0.01; p.position.set(S * 3.95, 0.05, -0.7); p.rotation.y = -S * 0.35; p.scale.setScalar(Math.max(1e-4, k)); alive(p, t, i + 1, { x: -S * 0.6, y: -0.35, lift: 0.4 }); });
      c.position.set(0, 1.05 + 0.05 * Math.sin(t * 1.7), 0); c.scale.setScalar(pop(t, read - 0.5, 0.8)); blink(eyes, t); gaze(eyes, Math.sin((t - read) * 5 - 0.6), -1, 1.5);
      return [mix(11.8, 11.2, t / len), mix(-6, 6, t / len), 4, [0, 0.05, 0]];
    });
  },

  /** Jedna žárovka zhasne, druhá svítí dál */
  zaloha(cue, len) {
    const s = stage('mint', { reach: 8, blur: 0.08, seed: 2 }), lamps = [0, 1].map((i) => { const g = new THREE.Group(), b = bulb({ size: 1.75 }); g.add(b, box(1.25, 0.55, 1.25, i ? BLUE : PINK, 0.16, { at: [0, -0.26, 0] })); g.userData = b.userData; s.add(g); return g; }), kid = person(FAMILY.dite), off = cue('pokazi') + 0.1, ok = cue('zvladne'), puff = smoke(); s.add(kid, puff, box(9.6, 0.42, 2.4, '#8fdccb', 0.14, { at: [0, -1.68, 0.5] })); s.hear(off - 0.35, 'tik', -0.4).hear(off - 0.15, 'tik', -0.4).hear(off, 'chyba', -0.4).hear(ok, 'cink', 0.4);
    return s.shot((t) => {
      const dead = smooth(off - 0.02, off + 0.06, t), fl = t > off - 0.5 && t < off ? 0.55 + 0.45 * Math.sign(Math.sin(t * 38)) : 1; lamps.forEach((g, i) => { g.position.set(i ? 2.75 : -2.75, -1.4, 0.2); g.scale.setScalar(pop(t, 0.05 + i * 0.12, 0.7)); g.userData.on(i ? 0.8 + 0.2 * smooth(ok - 0.2, ok + 0.2, t) + 0.05 * Math.sin(t * 5) : (0.8 + 0.05 * Math.sin(t * 5 + 1)) * fl * (1 - dead)); g.rotation.z = i ? 0 : 0.05 * bell(t, off, 0.12) * Math.sin(t * 60); });
      puff.position.set(-2.75, 0.75, 0.3); puff.userData.puff((t - off) / 1.6); kid.position.set(0, -0.3, -1.3); const w = smooth(off, off + 0.3, t), h = smooth(ok - 0.5, ok, t); alive(kid, t, 1, { x: mix(-0.9 * w, 0.8, h), y: 0.05, lift: 1.2 * w * (1 - h) + 0.6 * h, tilt: 0.06 * h }); return [mix(11.6, 11, t / len), mix(-6, 6, t / len), 4, [0, 0.05, 0]];
    });
  },

  /** Obě svítí, jedna svítí, nesvítí ani jedna: teprve pak nemoc */
  recesivni(cue, len) {
    const s = stage('mint', { reach: 9, blur: 0.08, seed: 3 }), looks = [FAMILY.dite, FAMILY.sestra, { ...FAMILY.dite, hair: '#c98a3c', top: '#35c46a', eyes: '#8a4310' }], kids = looks.map((o) => { const p = person(o); s.add(p); return p; }), lamps = kids.flatMap((_, k) => [0, 1].map((i) => { const b = bulb({ size: 0.82 }), g = new THREE.Group(); g.add(b, orb(0.24, i ? BLUE : PINK, { at: [0, -0.12, 0], scale: [1, 0.6, 1] }, 12)); g.userData = { ...b.userData, k, i }; s.add(g); return g; })), ill = cue('nefunguje'), none = cue('ani'), name = cue('recesivni'), patch = plaster(0.42); kids[2].userData.head.add(patch); patch.position.set(0.32, 0.62, 0.86); patch.rotation.set(-0.5, 0.3, -0.35); const rings = [0, 1].map(() => { const m = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.055, 12, 40), clay('#ff3b4e', { inner: 0.4 })); s.add(m); return m; });
    s.hear(cue('nemoc'), 'lup').hear(ill - 0.1, 'chyba', 0.4).hear(none + 0.1, 'chyba', 0.4).hear(name, 'cink', 0.3);
    return s.shot((t) => {
      const gone = (k, i) => (k === 1 && i === 0 ? smooth(0.7, 0.85, t) : k === 2 ? (i ? smooth(none + 0.05, none + 0.2, t) : smooth(ill - 0.15, ill, t)) : 0), bad = smooth(none + 0.1, none + 0.6, t);
      lamps.forEach((g) => { const { k, i } = g.userData, x = (k - 1) * 3.15 + (i ? 0.48 : -0.48); g.position.set(x, 1.05 + 0.04 * Math.sin(t * 1.8 + k + i), 0.3); g.scale.setScalar(pop(t, 0.08 + k * 0.12 + i * 0.06, 0.6)); g.userData.on(0.85 * (1 - gone(k, i))); });
      kids.forEach((p, k) => { p.position.set((k - 1) * 3.15, -1.05, 0); p.scale.setScalar(0.9 * pop(t, 0.02 + k * 0.1, 0.7)); alive(p, t, k, k === 2 ? { x: -0.1, y: mix(0.4, -0.5, bad), lift: 1.4 * bad, tilt: 0.12 * bad, shut: bad > 0.5 ? Math.max(0.35, 0) : undefined } : { x: 0.1 * Math.sin(t), y: 0.35, lift: 0.3 }); }); patch.scale.setScalar(Math.max(1e-4, 0.42 * pop(t, none + 0.35, 0.6)));
      rings.forEach((m, i) => { m.position.set(3.15 + (i ? 0.48 : -0.48), 1.55, 0.62); m.scale.setScalar(pop(t, name - 0.15 + i * 0.1, 0.6) * (1 + 0.05 * Math.sin(t * 6))); m.visible = t > name - 0.2; }); return [mix(12.6, 11.8, t / len), mix(-4, 4, t / len), 2, [0, 0, 0]];
    });
  },

  /** Pokažené kolo zasekne celý stroj */
  dominantni(cue, len) {
    const s = stage('mint', { reach: 8, blur: 0.08, seed: 4 }), good = gear(1.15, BLUE, 12), bad = gear(1.15, PINK, 12), big = gear(1.5, '#ffb21f', 16), jam = cue('skodi') + 0.05, one = cue('jedina'), name = cue('dominantni'), wall = box(9.4, 5.2, 0.4, '#d9f5ee', 0.3, { at: [0, 0, -0.7] }), puff = smoke('#7b8296', 8, 0.3), crack = new THREE.Group(); [[0.1, 0.5, 0.35], [0.28, 0.12, -0.5], [0.12, -0.3, 0.4]].forEach(([x, y, a]) => crack.add(box(0.09, 0.52, 0.06, '#3a2233', 0.03, { at: [x, y, 0.13], turn: [0, 0, a] }))); bad.add(crack); const eyes = eyesOn(bad, 0.1, 0.24, 1.25); s.add(wall, good, bad, big, puff); s.hear(jam, 'chyba', -0.3).hear(jam + 0.12, 'kousky').hear(one, 'lup', -0.3).hear(name, 'cink');
    return s.shot((t) => {
      const run = t < jam ? t : jam + 0.35 * (1 - Math.exp(-(t - jam) * 5)), dead = smooth(jam - 0.1, jam + 0.25, t), sh = 0.05 * dead * Math.sin(t * 46) * (0.35 + 0.65 * bell(t, jam + 0.3, 0.6)); bad.position.set(-2.55, 0.55 + sh, 0.05); good.position.set(2.62, 0.55, 0.05); big.position.set(0.03, -0.45, 0); bad.rotation.z = 0; const spin = run * 1.35; big.rotation.z = spin; [bad, good].forEach((g) => { g.children.forEach((c) => { if (c !== crack && !eyes.includes(c)) { c.userData.a ??= Math.atan2(c.position.y, c.position.x); c.userData.d ??= Math.hypot(c.position.x, c.position.y); if (c.userData.d > 0.05) { const a = c.userData.a - spin * 1.33; c.position.set(Math.cos(a) * c.userData.d, Math.sin(a) * c.userData.d, c.position.z); c.rotation.z = a; } } }); });
      bad.userData.dye(new THREE.Color(PINK).lerp(new THREE.Color('#d11f3a'), dead)); bad.userData.body.userData.u.uPulse.value = 0.5 * bell(t, one + 0.2, 0.3) + 0.5 * bell(t, name + 0.25, 0.3) + 0.12 * dead; bad.scale.setScalar(pop(t, 0.05, 0.7) * (1 + 0.1 * bell(t, one + 0.2, 0.25) + 0.1 * bell(t, name + 0.25, 0.25))); good.scale.setScalar(pop(t, 0.15, 0.7)); big.scale.setScalar(pop(t, 0.1, 0.7)); crack.scale.setScalar(Math.max(1e-4, dead)); blink(eyes, t); gaze(eyes, 0.9 * Math.sin(t * 2), -0.3, 1.25);
      puff.position.set(-1.35, 0.55, 0.4); puff.userData.puff(((t - jam) / 1.5) % 1.6); return [mix(11.2, 10.4, t / len), mix(-9, 7, t / len), 4, [0, 0.1, 0]];
    });
  },

  /** Červený a bílý kvítek dají růžový */
  mezi(cue, len) {
    const s = stage('mint', { reach: 8, blur: 0.1, seed: 5 }), red = flower({ color: '#e8263f', size: 1.15 }), white = flower({ color: '#fffdf8', size: 1.15 }), kid = flower({ color: '#ff8db4', size: 1.35 }), rA = cue('cerveneho'), wA = cue('bileho'), pA = cue('ruzovy'), a = stream(V(-2.6, 0.9, 0.5), V(0, 0.4, 0.6), '#ff4d62', { lift: 0.5 }), b = stream(V(2.6, 0.9, 0.5), V(0, 0.4, 0.6), '#fff6f0', { lift: 0.5, seed: 4 }); s.add(red, white, kid, a, b, floor(-2.2, '#8fdccb')); s.hear(rA, 'lup', -0.4).hear(wA, 'lup', 0.4).hear(pA - 0.4, 'jiskry').hear(pA, 'rozkvet');
    return s.shot((t) => {
      [[red, -2.75, cue('neco') - 0.6], [white, 2.75, cue('neco') - 0.4]].forEach(([f, x, at], i) => { const p = i ? wA : rA; f.position.set(x, 0.75, 0); f.scale.setScalar(1.15 * pop(t, 0.1 + i * 0.12, 0.8) * (1 + 0.1 * bell(t, p + 0.2, 0.2))); f.userData.bloom(smooth(0.2 + i * 0.12, 1.1, t)); f.rotation.z = 0.05 * Math.sin(t * 1.4 + i * 2); f.userData.head.rotation.y = (i ? -1 : 1) * 0.35; });
      const u = clamp((t - pA + 0.95) / 1.1); a.userData.run(u); b.userData.run(u); kid.position.set(0, 0.25, 0.3); kid.scale.setScalar(Math.max(1e-4, 1.35 * pop(t, pA - 0.4, 0.9))); kid.userData.bloom(smooth(pA - 0.25, pA + 0.4, t)); kid.rotation.z = 0.05 * Math.sin(t * 1.7); return [mix(11.6, 10.8, t / len), mix(-6, 6, t / len), 4, [0, -0.05, 0]];
    });
  },

  /** Krvinka se značkami A i B */
  obe(cue, len) {
    const s = stage('mint', { reach: 8, blur: 0.09, seed: 6 }), c = redcell({ radius: 2.1, seed: 2, detail: 34 }), g = new THREE.Group(), marks = Array.from({ length: 22 }, (_, i) => { const y = 1 - (2 * (i + 0.5)) / 22, a = i * 2.399, r = Math.sqrt(1 - y * y), n = V(Math.cos(a) * r, y, Math.sin(a) * r), h = new THREE.Group(), B = i % 2; h.position.set(n.x * 2.05, n.y * 0.62 + 0.1 * Math.sign(n.y), n.z * 2.05); h.quaternion.setFromUnitVectors(V(0, 1, 0), V(n.x, n.y * 2.2, n.z).normalize()); h.add(rod([0, -0.1, 0], [0, 0.26, 0], 0.045, '#fff1dc'), B ? box(0.34, 0.34, 0.34, BLUE, 0.07, { at: [0, 0.42, 0] }) : orb(0.22, '#ffc21f', { at: [0, 0.42, 0] }, 14)); h.userData = { B }; g.add(h); return h; }), A = glyph('A', '#e89a00', { size: 1.1, depth: 0.26, puff: 0.09 }), B = glyph('B', BLUE, { size: 1.1, depth: 0.26, puff: 0.09 }), both = cue('obe'), grp = cue('skupiny'); g.add(c); s.add(g, A, B);
    s.hear(both - 0.25, 'lup', -0.3).hear(both, 'lup', 0.3).hear(grp + 0.45, 'cink', -0.3).hear(grp + 0.75, 'cink', 0.3);
    return s.shot((t) => {
      g.rotation.set(0.95, 0, 0.12); g.rotateY(t * 0.35); g.position.y = -0.2 + 0.05 * Math.sin(t * 1.4); g.scale.setScalar(0.92 * pop(t, 0, 0.8)); marks.forEach((h, i) => { h.scale.setScalar(pop(t, (h.userData.B ? both - 0.05 : both - 0.4) + 0.012 * i, 0.6)); }); [A, B].forEach((m, i) => { m.position.set(i ? 3.3 : -3.3, 0.35 + 0.06 * Math.sin(t * 2 + i), 0.6); m.scale.setScalar(pop(t, grp + 0.4 + i * 0.3, 0.6)); m.rotation.y = 0.3 * Math.sin(t * 1.4 + i); }); return [mix(12, 11.6, t / len), mix(-6, 6, t / len), 4, [0, 0, 0]];
    });
  },

  /** Koruna spadne; dominantní znamená jen, že je vidět */
  omyl(cue, len) {
    const s = stage('mint', { reach: 9, blur: 0.09, seed: 7 }), mk = (c, k) => { const g = new THREE.Group(); g.add(box(k, k, k, c, 0.22 * k)); g.userData.e = eyesOn(g, 0.12 * k, 0.51 * k, 0.8 * k); s.add(g); return g; }, star = mk(PINK, 1.5), rest = Array.from({ length: 10 }, (_, i) => mk('#7fb8c9', 0.86)), hat = crown(0.78), drop = cue('lepsi'), more = cue('castejsi'), seen = cue('videt'), halo = glow('#fff3c4', 0.9); s.add(hat, halo, floor(-1.6, '#8fdccb')); s.hear(drop, 'kousky', 0.2).hear(drop + 0.55, 'cvak', 0.4).hear(more - 0.2, 'kousky').hear(seen, 'rozkvet');
    return s.shot((t) => {
      const f = Math.max(0, t - drop), pull = smooth(more - 0.6, more + 0.2, t), sp = smooth(seen - 0.45, seen + 0.1, t); star.position.set(0, -0.82 + 0.35 * Math.max(0, Math.sin((t - seen + 0.2) * 7)) * sp * bell(t, seen + 0.3, 0.6), mix(0.3, 1.0, sp)); star.scale.setScalar(pop(t, 0.05, 0.7) * mix(1, 1.12, sp)); star.rotation.z = 0.04 * Math.sin(t * 2); blink(star.userData.e, t); gaze(star.userData.e, mix(0.2 * Math.sin(t), 1, bell(t, drop + 0.5, 0.5)), mix(0, -0.7, bell(t, drop + 0.5, 0.5)), 1.2);
      const land = Math.min(f, 0.55); hat.position.set(0.05 + 2.6 * land, Math.max(-1.45, 0.02 + 1.6 * land - 7.6 * land * land), 0.35 + 2.7 * land); hat.rotation.set(0, 0, 0.06 * Math.sin(t * 2) - 2.9 * land); hat.scale.setScalar(0.78 * pop(t, 0.35, 0.7));
      rest.forEach((g, i) => { const S = i % 2 ? 1 : -1, q = Math.floor(i / 2), x = S * (1.75 + (q % 3) * 1.12 + (q > 2 ? 0.55 : 0)), z = q > 2 ? -1.5 : -0.2 - 0.25 * (q % 3); g.position.set(x + S * 5 * (1 - pull) ** 2, -1.15 + 0.09 * Math.abs(Math.sin(t * 6 + i)) * (1 - pull), z); g.scale.setScalar(Math.max(1e-4, smooth(0, 0.2, pull))); g.visible = pull > 0.001; blink(g.userData.e, t, i * 0.4); gaze(g.userData.e, -S * sp, 0, 0.69); });
      halo.position.set(0, -0.6, -0.5); halo.scale.setScalar(Math.max(0.001, 7 * sp)); halo.visible = sp > 0.01; return [mix(9.4, 11.4, pull) - 0.9 * sp, mix(-6, 5, t / len), 6, [0.15 * (1 - pull), -0.35, 0]];
    });
  },

  /** Spousta genů a prostředí dohromady */
  mnoho(cue, len) {
    const s = stage('mint', { reach: 9, blur: 0.09, seed: 8 }), kid = person(FAMILY.sestra), cols = ['#f0468f', '#ff9a1f', '#8a63e8', '#23b5d8', '#4cc46a', '#ffd23f', '#f0655a', '#5c7cf0'], genes = Array.from({ length: 34 }, (_, i) => { const m = orb(0.16 + 0.05 * (i % 3), cols[i % 8], {}, 12); s.add(m); return m; }), many = cue('spousta'), env = cue('prostredi'), sn = sun(0.8), ap = apple(0.95), ball = orb(0.62, '#ffffff', {}, 20); for (let i = 0; i < 6; i++) { const a = i * 1.047; ball.add(orb(0.17, ['#f0455a', '#2f8cf5'][i % 2], { at: [Math.cos(a) * 0.53, Math.sin(a) * 0.53, 0.18 * (i % 2 ? 1 : -1)], scale: [1, 1, 1] }, 10)); } ball.add(orb(0.19, '#ffc21f', { at: [0, 0, 0.5] }, 10)); s.add(kid, sn, ap, ball);
    s.hear(cue('vypadas'), 'lup').hear(many - 0.1, 'kousky', -0.4).hear(many + 0.4, 'kousky', -0.3).hear(env - 0.1, 'rozkvet', 0.4);
    return s.shot((t) => {
      kid.position.set(0, -0.35, 0); kid.scale.setScalar(1.05 * pop(t, 0.02, 0.8)); alive(kid, t, 2, { x: mix(0, mix(-0.8, 0.8, smooth(env - 0.5, env + 0.1, t)), smooth(many - 0.5, many, t)), y: 0.2, lift: 0.5 * smooth(many - 0.3, many + 0.2, t) });
      genes.forEach((m, i) => { const at = many - 0.6 + i * 0.035, k = smooth(at, at + 0.8, t), a = i * 2.399, d = 1.55 * Math.sqrt((i + 0.6) / 34); m.position.set(mix(-7.5, -3.3 + Math.cos(a) * d, k) + 0.06 * Math.sin(t * 2 + i), 0.15 + Math.sin(a) * d + 0.08 * Math.sin(t * 1.6 + i * 2), 0.5 * Math.sin(i * 3)); m.scale.setScalar(Math.max(1e-4, smooth(0, 0.2, k))); m.visible = k > 0.001; });
      [[sn, 3.0, 1.35, 0], [ap, 2.75, -1.15, 0.15], [ball, 4.05, -0.15, 0.3]].forEach(([m, x, y, d], i) => { m.position.set(x, y + 0.06 * Math.sin(t * 1.7 + i), 0.2); m.scale.setScalar([0.72, 0.95, 1][i] * pop(t, env - 0.35 + d, 0.7)); m.visible = t > env - 0.4; }); sn.userData.rays.rotation.z = t * 0.4; ball.rotation.set(0.2, 0.5 * Math.sin(t), t * 0.5); return [mix(11.2, 12.2, smooth(many - 0.6, many + 0.3, t)), mix(-5, 5, t / len), 3, [0, 0, 0]];
    });
  },
});
