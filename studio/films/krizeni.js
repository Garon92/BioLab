import * as THREE from 'three';
import { film } from '../film.js';
import { chromosome, pulse } from '../kit/chromosome.js';
import { pop } from '../kit/fx.js';
import { glow } from '../kit/materials.js';
import { FAMILY, person } from '../kit/person.js';
import { coin, dye, pawnGeo } from '../kit/props.js';
import { rng } from '../kit/random.js';
import { V, clamp, mix, smooth } from '../kit/shapes.js';
import { alive, bell, stage } from '../kit/stage.js';
import { box, clay, glyph, lathe, orb } from '../kit/things.js';
import { eyesOn, gloss, many, plaster } from '../kit/toys.js';
import text from './krizeni.text.json';

const PINK = '#f0468f', BLUE = '#4f7df6', CREAM = '#fff0d2', BAD = '#e01f3d';
/** Verze genu jako knoflík; tečka = chyba */
const chip = (color, r = 0.4, bad = false) => { const g = new THREE.Group(), m = lathe([[0, -0.1], [r * 0.92, -0.1], [r, -0.04], [r, 0.04], [r * 0.92, 0.1], [0, 0.12]], color, 40); m.rotation.x = Math.PI / 2; g.add(m); if (bad) g.add(orb(r * 0.42, BAD, { at: [0, 0, 0.12], scale: [1, 1, 0.5] }, 14)); g.userData = { body: m.material }; return g; };
const headOnly = (p) => { p.children.forEach((c) => { if (c !== p.userData.head) c.visible = false; }); return p; };
/** Hod mincí: vrátí [výška, otočení, dopadla] */
const toss = (t, at, d, turns, side) => { const u = clamp((t - at) / d); return [4 * u * (1 - u), (turns + (side ? 0.5 : 0)) * Math.PI * 2 * smooth(0, 1, u), u >= 1]; };
const KIDS = [FAMILY.dite, FAMILY.sestra, { ...FAMILY.dite, hair: '#c98a3c', top: '#35c46a', eyes: '#8a4310' }, { ...FAMILY.sestra, hair: '#4a2c1c', top: '#23b5d8', eyes: '#17a563' }];

export default film(text, {
  /** Každý rodič hodí mincí, dítě dostane po jedné straně */
  mince(cue, len) {
    const s = stage('lilac', { reach: 8, blur: 0.09 }), M = person(FAMILY.mama), D = person(FAMILY.tata), kid = person(FAMILY.dite), two = cue('dve'), one = cue('jednu'), hod = cue('hodi'), coins = [PINK, BLUE].map((c) => { const m = coin({ size: 0.62, front: c, back: CREAM }); s.add(m); return m; }), vers = [PINK, CREAM, BLUE, CREAM].map((c) => { const m = chip(c, 0.4); s.add(m); return m; }), got = [PINK, CREAM].map((c) => { const m = chip(c, 0.34); s.add(m); return m; }); s.add(M, D, kid);
    s.hear(two, 'cink', -0.4).hear(two + 0.15, 'cink', 0.4).hear(hod - 0.35, 'mince', -0.3).hear(hod - 0.2, 'mince', 0.3).hear(hod + 0.75, 'rozkvet');
    return s.shot((t) => {
      const join = smooth(one - 0.6, one - 0.15, t), end = hod + 0.6; [M, D].forEach((p, i) => { const S = i ? 1 : -1; p.position.set(S * 3.3, 0.15, -0.6); p.rotation.y = -S * 0.35; p.scale.setScalar(pop(t, 0.02 + i * 0.1, 0.7)); alive(p, t, i + 1, { x: -S * 0.6, y: mix(-0.5, 0.35, bell(t, hod + 0.1, 0.45)), lift: 0.4 }); });
      vers.forEach((m, i) => { const S = i < 2 ? -1 : 1, x = S * 3.15 + (i % 2 ? 0.45 : -0.45) * (1 - join); m.position.set(mix(x, S * 1.55, join), mix(-1.55, -0.6, join), 1.0); m.scale.setScalar(Math.max(1e-4, pop(t, two - 0.25 + 0.08 * i, 0.6) * (1 - smooth(0.7, 1, join)))); m.visible = join < 0.99; m.rotation.y = join * Math.PI * (i % 2 ? 1 : 0); });
      coins.forEach((m, i) => { const S = i ? 1 : -1, [h, a, done] = toss(t, hod - 0.45 + i * 0.14, 1.0, 2, i === 1), go = smooth(end + 0.1, end + 0.55, t); m.visible = join > 0.7 && go < 0.99; m.position.set(mix(S * 1.55, S * 0.42, go), mix(-0.6, 0.35, go) + 1.75 * h, 1.0); m.rotation.set(a, 0.25 * Math.sin(t + i), 0); m.scale.setScalar(Math.max(1e-4, 0.62 * smooth(0.7, 1, join) * (1 - 0.5 * go) * (done ? 1 : 1))); });
      kid.position.set(0, -1.05, 0.1); kid.scale.setScalar(Math.max(1e-4, 0.92 * pop(t, one - 0.35, 0.8))); alive(kid, t, 0, { x: 0.5 * Math.sin(t * 2), y: 0.6, lift: smooth(end, end + 0.4, t) }); got.forEach((m, i) => { m.position.set(i ? 0.42 : -0.42, 0.42 + 0.03 * Math.sin(t * 2 + i), 0.95); m.scale.setScalar(pop(t, end + 0.35 + i * 0.1, 0.5)); m.visible = t > end + 0.3; });
      return [mix(11.6, 11, t / len), mix(-5, 5, t / len), 2, [0, 0, 0]];
    });
  },

  /** Čtverec dva krát dva */
  ctverec(cue, len) {
    const s = stage('lilac', { reach: 9, blur: 0.07, seed: 2 }), S = 1.5, X = 0.55, Y = -0.95, M = headOnly(person(FAMILY.mama)), D = headOnly(person(FAMILY.tata)), par = cue('dva'), coinAt = cue('dve'), four = cue('ctyri'), even = cue('stejnou'), at = [[0, 0], [1, 0], [0, 1], [1, 1]], cells = at.map(([c, r]) => { const g = new THREE.Group(); g.add(box(S * 0.94, S * 0.94, 0.26, '#f3ecff', 0.14), chip(r ? CREAM : PINK, 0.33), chip(c ? CREAM : BLUE, 0.33)); g.children[1].position.set(-0.3, 0, 0.24); g.children[2].position.set(0.3, 0, 0.24); g.position.set(X + (c - 0.5) * S, Y + (0.5 - r) * S, 0); s.add(g); return g; }), heads = [[BLUE, X - 0.5 * S, Y + 1.35 * S], [CREAM, X + 0.5 * S, Y + 1.35 * S], [PINK, X - 1.4 * S, Y + 0.5 * S], [CREAM, X - 1.4 * S, Y - 0.5 * S]].map(([c, x, y]) => { const m = chip(c, 0.42); m.position.set(x, y, 0.1); s.add(m); return m; }); s.add(M, D);
    s.hear(par, 'lup', -0.3).hear(par + 0.2, 'lup', 0.2).hear(coinAt, 'mince'); at.forEach((_, i) => s.hear(four - 0.15 + i * 0.16, 'lup', (i - 1.5) / 4).hear(even - 0.25 + i * 0.2, 'cink', (i - 1.5) / 4, 0.7));
    return s.shot((t) => {
      M.position.set(X - 2.6 * S, Y, 0); M.scale.setScalar(0.8 * pop(t, 0.05, 0.7)); alive(M, t, 1, { x: 0.8 }); D.position.set(X, Y + 2.25 * S, 0); D.scale.setScalar(0.72 * pop(t, 0.2, 0.7)); alive(D, t, 2, { y: -0.8 });
      heads.forEach((m, i) => { const k = pop(t, coinAt - 0.2 + (i % 2) * 0.12, 0.6); m.scale.setScalar(k); m.rotation.y = (1 - smooth(coinAt - 0.2, coinAt + 0.7, t)) * Math.PI * 3 + 0.15 * Math.sin(t * 1.5 + i); });
      cells.forEach((g, i) => { g.scale.setScalar(pop(t, four - 0.3 + i * 0.16, 0.65) * (1 + 0.09 * bell(t, even - 0.1 + i * 0.2, 0.13))); g.children[0].material.userData.u.uPulse.value = 0.5 * bell(t, even - 0.1 + i * 0.2, 0.16); });
      return [mix(13.8, 13.1, t / len), mix(-6, 6, t / len), 3, [-0.5, 0.36, 0]];
    });
  },

  /** Dva zdraví přenašeči, čtyři děti */
  prenaseci(cue, len) {
    const s = stage('lilac', { reach: 9, blur: 0.08, seed: 3 }), par = [FAMILY.mama, FAMILY.tata].map((o) => { const p = person(o); s.add(p); return p; }), pc = [0, 1].flatMap((i) => [chip(CREAM, 0.36), chip(CREAM, 0.36, true)].map((m, j) => { m.userData.p = [i, j]; s.add(m); return m; })), hid = cue('skrytou'), avg = cue('prumeru'), ill = cue('onemocni'), one = cue('jedno'), kids = KIDS.map((o) => { const p = person(o); s.add(p); return p; }), kc = [[0, 0], [0, 1], [1, 0], [1, 1]].map((v) => v.map((b) => { const m = chip(CREAM, 0.3, !!b); s.add(m); return m; })), patch = plaster(0.42); kids[3].userData.head.add(patch); patch.position.set(0.3, 0.62, 0.86); patch.rotation.set(-0.5, 0.3, -0.35);
    s.hear(cue('dva'), 'lup').hear(hid, 'chyba', 0, 0.7); [0, 1, 2, 3].forEach((i) => s.hear(avg - 0.35 + i * 0.13, 'lup', (i - 1.5) / 2)); s.hear(one, 'cink', 0.4);
    return s.shot((t) => {
      const up = smooth(avg - 1.0, avg - 0.35, t); par.forEach((p, i) => { const S = i ? 1 : -1; p.position.set(S * mix(1.75, 1.5, up), mix(-0.35, 1.75, up), -0.5 * up); p.scale.setScalar(mix(1, 0.52, up) * pop(t, 0.02 + i * 0.1, 0.7)); alive(p, t, i + 1, { x: -S * 0.3, y: -0.5 * up, lift: 0.3 }); p.userData.torso.visible = up < 0.5; p.userData.arms.forEach((a) => { a.visible = up < 0.5; }); p.children.forEach((c) => { if (c !== p.userData.head) c.visible = up < 0.5; }); });
      pc.forEach((m) => { const [i, j] = m.userData.p, S = i ? 1 : -1; m.position.set(S * mix(1.75, 1.5, up) + (j ? 0.4 : -0.4) * mix(1, 0.62, up), mix(-1.95, 0.95, up), mix(1.1, 0.2, up)); m.scale.setScalar(pop(t, 0.5 + 0.1 * i + 0.08 * j, 0.6) * mix(1, 0.62, up)); if (j) { m.children[1].scale.setScalar(Math.max(1e-4, pop(t, hid - 0.2 + i * 0.12, 0.6))); m.children[1].material.userData.u.uPulse.value = 0.6 * bell(t, hid + 0.4, 0.4); } });
      kids.forEach((p, i) => { const x = (i - 1.5) * 2.25, k = pop(t, avg - 0.45 + i * 0.13, 0.7), bad = i === 3 ? smooth(ill - 0.1, ill + 0.4, t) : 0; p.visible = t > avg - 0.5; p.position.set(x, -1.3, 0); p.scale.setScalar(Math.max(1e-4, 0.72 * k * (1 + (i === 3 ? 0.08 * bell(t, one + 0.2, 0.25) : 0)))); alive(p, t, i, i === 3 ? { y: -0.5 * bad, lift: 1.4 * bad, tilt: 0.12 * bad, shut: bad > 0.5 ? 0.35 : undefined } : { x: 0.2 * Math.sin(t + i), y: 0.3 }); kc[i].forEach((m, j) => { m.position.set(x + (j ? 0.33 : -0.33), 0.02 + 0.03 * Math.sin(t * 2 + i), 0.5); m.scale.setScalar(Math.max(1e-4, pop(t, avg - 0.2 + i * 0.13, 0.6))); m.visible = t > avg - 0.3; if (m.children[1]) m.children[1].material.userData.u.uPulse.value = i === 3 ? 0.5 * smooth(ill - 0.2, ill + 0.2, t) * (0.7 + 0.3 * Math.sin(t * 6)) : 0; }); }); patch.scale.setScalar(Math.max(1e-4, 0.42 * pop(t, ill + 0.05, 0.6)));
      return [mix(11, 12, up), mix(-4, 4, t / len), 2, [0, mix(-0.1, 0.1, up), 0]];
    });
  },

  /** Mince zapomíná a hází se znovu */
  pamet(cue, len) {
    const s = stage('lilac', { reach: 8, blur: 0.09, seed: 4 }), c = new THREE.Group(), co = coin({ size: 1.25, front: '#ffc93a', back: BAD, rim: '#ff9a1f' }); c.add(co); const eyes = eyesOn(c, 0.12, 0.16, 1.5), kids = KIDS.map((o) => { const p = headOnly(person(o)); s.add(p); return p; }), again = cue('znovu'), each = cue('kazdeho'), res = [0, 0, 1, 0], N = 4, start = each - 0.55, gap = Math.min(0.72, (len - 0.25 - start) / N), dots = res.map((r) => { const m = chip(r ? BAD : '#ffc93a', 0.3); s.add(m); return m; }); s.add(c); s.hear(cue('nepamatuje') - 0.1, 'lup'); res.forEach((_, i) => s.hear(start + gap * i, 'mince', (i - 1.5) / 2).hear(start + gap * (i + 0.85), 'lup', (i - 1.5) / 2, 0.8)); void again;
    return s.shot((t) => {
      const go = smooth(start - 0.5, start, t), u = (t - start) / gap, i = clamp(Math.floor(u), 0, N - 1), f = clamp(u - i), x = (n) => (n - 1.5) * 2.2, air = u > 0 && u < N ? 4 * f * (1 - f) : 0; c.position.set(go < 1 ? mix(0, x(0), go) : mix(x(i), x(Math.min(N - 1, i + 1)), i < N - 1 ? smooth(0.8, 1, f) : 0), mix(0.1, 0.85, go) + 1.1 * air + 0.05 * Math.sin(t * 2), 0.4); c.scale.setScalar(mix(1.15, 0.62, go) * pop(t, 0.02, 0.7)); c.rotation.x = u > 0 && u < N ? smooth(0, 1, f) * Math.PI * 2 * 1 : 0; const shrug = bell(t, cue('nepamatuje') + 0.35, 0.45); c.rotation.z = 0.32 * shrug * Math.sin((t - cue('nepamatuje')) * 8); eyes.forEach((e, j) => { e.scale.y = t % 2.6 < 0.12 ? 0.1 : 1; e.children[1].position.x = 0.09 * Math.sin(t * 2.4) * (1 - go); e.children[1].position.y = 0.09 * shrug; void j; });
      kids.forEach((p, n) => { const at = start + gap * (n + 0.8); p.position.set(x(n), -1.15, 0); p.scale.setScalar(0.78 * pop(t, start - 0.35 + n * 0.08, 0.6)); p.visible = t > start - 0.4; alive(p, t, n, { x: clamp((c.position.x - x(n)) / 3, -0.8, 0.8), y: 0.8 }); dots[n].position.set(x(n), 0.15, 0.6); dots[n].scale.setScalar(pop(t, at, 0.5)); dots[n].visible = t > at; });
      return [mix(9.6, 11.8, go), mix(-6, 6, t / len), 3, [0, mix(0, 0.1, go), 0]];
    });
  },

  /** Pár rodin je náhoda, tisíc rodin čtvrtina */
  rodiny(cue, len) {
    const s = stage('lilac', { reach: 12, blur: 0.09, seed: 5 }), N = 1000, geo = pawnGeo(12), crowd = many(geo, gloss({ roughness: 0.32 }), N), r = rng(12), sick = Array.from({ length: N }, (_, i) => (i < 16 ? [0, 0, 0, 0, 1, 0, 1, 0, 0, 0, 0, 1, 1, 1, 0, 1][i] : r() < 0.25 ? 1 : 0)), thousand = cue('tisici'), quarter = cue('ctvrtina'), any = cue('cokoli'), cols = 40, fam = (i) => [((i >> 2) % 4 - 1.5) * 2.35 + ((i % 4) - 1.5) * 0.5, -0.4, 0], tot = sick.reduce((a, b) => a + b, 0); s.add(crowd);
    let a = 0, b = 0; const pack = sick.map((x) => { const k = x ? a++ : tot + b++; const c = Math.floor(k / 25), q = k % 25; return [(c - 19.5) * 0.245 + (x ? -0.28 : 0.12), 0, (q - 12) * -0.3]; }), mess = Array.from({ length: N }, (_, i) => [((i % cols) - 19.5) * 0.25 + 0.05 * (r() - 0.5), 0, ((Math.floor(i / cols)) - 12) * -0.3]); sick.forEach((x, i) => crowd.userData.tint(i, x ? '#ff2f4f' : '#f6efff'));
    [0, 1, 2, 3].forEach((i) => s.hear(0.15 + i * 0.22, 'lup', (i - 1.5) / 2)); s.hear(any, 'cink').hear(thousand - 0.4, 'kousky', -0.5).hear(thousand, 'kousky', 0.5).hear(cue('skoro') - 0.4, 'svist').hear(quarter + 0.1, 'rozkvet');
    return s.shot((t) => {
      const z = smooth(thousand - 0.95, thousand + 0.25, t), g = smooth(cue('skoro') - 0.7, quarter + 0.05, t); for (let i = 0; i < N; i++) { const m = mess[i], p = pack[i], x = mix(m[0], p[0], g), Z = mix(m[2], p[2], g); if (i < 16) { const f = fam(i), k = pop(t, 0.1 + (i >> 2) * 0.22 + (i % 4) * 0.05, 0.6), sz = mix(0.72, 0.19, z), hop = 0.22 * Math.max(0, Math.sin((t - any) * 9 - i * 0.4)) * bell(t, any + 0.35, 0.35); crowd.userData.set(i, [mix(f[0], x, z), mix(f[1] + hop, 0, z), mix(f[2], Z, z)], sz * k); } else { const d = 0.35 * Math.hypot(m[0], m[2]) / 5, k = smooth(0.15 + d, 0.6 + d, z); crowd.userData.set(i, [x, 0.25 * Math.sin(Math.PI * g) * (i % 3) * 0.3, Z], Math.max(1e-4, 0.19 * k)); } }
      return [mix(11.6, 12.6, z), mix(-5, 6, t / len), mix(7, 48, z), [0, mix(0.05, -0.1, z), 0], mix(11.6, 12.6, z)];
    });
  },

  /** Syn nemá druhé X, které by chybu zakrylo */
  syn(cue, len) {
    const s = stage('lilac', { reach: 8, blur: 0.08, seed: 6 }), boy = person(FAMILY.dite), girl = person(FAMILY.sestra), mum = person(FAMILY.mama), X = () => { const g = new THREE.Group(); g.add(glyph('X', PINK, { size: 1.0, depth: 0.24, puff: 0.09 })); s.add(g); return g; }, bx = X(), g1 = X(), g2 = X(), y = glyph('Y', BLUE, { size: 0.62, depth: 0.2, puff: 0.07 }), one = cue('jeden'), from = cue('mamy'), bug = cue('chybu'), bare = cue('nema'), dots = [bx, g1].map((g) => { const d = orb(0.2, BAD, { at: [0.0, 0.0, 0.34] }, 14); g.add(d); return d; }), halo = glow('#ff5a6e', 1); s.add(boy, girl, mum, y, halo);
    s.hear(cue('syn'), 'lup').hear(one, 'cink').hear(from - 0.35, 'svist', -0.4).hear(bug, 'chyba').hear(bug + 0.75, 'lup', -0.4).hear(bare + 0.1, 'cink', 0.4);
    return s.shot((t) => {
      const two = smooth(bug - 0.8, bug - 0.15, t), fly = smooth(from - 0.55, from + 0.25, t), bx0 = mix(0.7, 2.5, two); boy.position.set(bx0, -0.95, 0); boy.scale.setScalar(0.95 * pop(t, 0.02, 0.7)); alive(boy, t, 0, { x: mix(-0.4, 0, two), y: 0.7, lift: 1.1 * smooth(bug, bug + 0.4, t) }); mum.position.set(-3.1 - 4 * two, -0.35, -0.3); mum.rotation.y = 0.35; mum.scale.setScalar(Math.max(1e-4, pop(t, one + 0.25, 0.7) * (1 - two))); mum.visible = two < 0.99 && t > one + 0.2; alive(mum, t, 1, { x: 0.7, y: 0.2 });
      const px = mix(mix(-3.1, 0.35, fly), bx0 - 0.42, two); bx.position.set(px, mix(1.35, 1.15, fly) + 0.7 * Math.sin(Math.PI * fly) + 0.04 * Math.sin(t * 2), 0.5); bx.scale.setScalar(0.92 * pop(t, one - 0.1, 0.6) * (1 + 0.08 * bell(t, bare + 0.3, 0.3))); y.position.set(bx0 + 0.52, 1.05 + 0.04 * Math.sin(t * 2 + 1), 0.5); y.scale.setScalar(pop(t, 0.35, 0.6)); bx.rotation.y = 0.2 * Math.sin(t * 1.3);
      girl.position.set(-2.5, -0.95, 0); girl.scale.setScalar(Math.max(1e-4, 0.95 * two)); girl.visible = two > 0.01; alive(girl, t, 3, { y: 0.7, lift: 0.4 }); const cover = smooth(bug + 0.45, bug + 1.0, t); g1.position.set(-2.5 - 0.42 * (1 - cover), 1.15, 0.4); g2.position.set(-2.5 + 0.55 * (1 - cover) + 0.02, 1.15 + 0.02, mix(0.4, 0.95, cover)); [g1, g2].forEach((g) => { g.scale.setScalar(Math.max(1e-4, 0.92 * two)); g.visible = two > 0.01; });
      dots.forEach((d, i) => { d.scale.setScalar(pop(t, bug - 0.1 + i * 0.1, 0.5)); d.visible = t > bug - 0.15; d.material.userData.u.uPulse.value = i ? 0.2 : 0.4 + 0.4 * Math.sin(t * 6) * smooth(bare - 0.3, bare, t); }); const h = smooth(bare - 0.2, bare + 0.3, t); halo.position.set(bx.position.x, bx.position.y, 1); halo.scale.setScalar(Math.max(0.001, 1.8 * h * (1 + 0.15 * Math.sin(t * 6)))); halo.visible = h > 0.01;
      return [mix(11, 11.6, two), mix(-5, 5, t / len), 2, [mix(-0.6, 0, two), 0.05, 0]];
    });
  },

  /** Sousedé cestují spolu */
  soused(cue, len) {
    const s = stage('lilac', { reach: 8, blur: 0.1, seed: 7 }), mk = (a, b) => chromosome({ length: 3.6, radius: 0.5, waist: 0.4, bend: 0.1, seed: 3, pieces: [{ to: 0.62, kin: a }, { to: 1, kin: b }] }), A = mk('mamaBabicka', 'mamaBabicka'), B = mk('tataDeda', 'tataDeda'), near = cue('blizko'), trip = cue('cestuji'), pals = [['#ffd23f', 0.14], ['#4cc46a', 0.27]].map(([c, u]) => { const g = new THREE.Group(); g.add(orb(0.34, c, {}, 18)); eyesOn(g, 0.04, 0.3, 0.55); const p = A.userData.curve(u); g.position.set(p.x, p.y, 0.62); A.add(g); return g; }), far = new THREE.Group(); far.add(orb(0.34, '#ff7a3c', {}, 18)); eyesOn(far, 0.04, 0.3, 0.55); const q = A.userData.curve(0.84); far.position.set(q.x, q.y, 0.62); A.userData.pieces[1].add(far); s.add(A, B); s.hear(near, 'lup', -0.3).hear(near + 0.15, 'lup', -0.3).hear(trip - 0.4, 'svist').hear(trip + 0.2, 'zblunk').hear(cue('spolu'), 'cink', -0.3);
    return s.shot((t) => {
      const k = smooth(trip - 0.55, trip + 0.35, t), arc = Math.sin(Math.PI * k); A.position.set(-1.5, 0.05 * Math.sin(t * 1.4), 0); B.position.set(1.5, -0.05 * Math.sin(t * 1.4), 0); A.scale.setScalar(pop(t, 0, 0.7)); B.scale.setScalar(pop(t, 0.12, 0.7)); [A, B].forEach((c, i) => { const p = c.userData.pieces[1], S = i ? -1 : 1; p.position.set(S * 3 * k, -0.25 * arc, S * 0.95 * arc); pulse(c, 0.5 * bell(t, trip + 0.35, 0.3)); });
      pals.forEach((g, i) => { g.scale.setScalar(pop(t, near - 0.35 + i * 0.12, 0.6) * (1 + 0.14 * bell(t, cue('spolu') + 0.15, 0.2))); g.rotation.z = 0.14 * Math.sin(t * 3 + i * Math.PI); }); far.scale.setScalar(pop(t, near + 0.25, 0.6)); return [mix(11, 10.4, t / len), mix(-7, 7, t / len), 3, [0, 0, 0]];
    });
  },
});
