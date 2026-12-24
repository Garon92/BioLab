import * as THREE from 'three';
import { film } from '../film.js';
import { duo } from '../kit/bio.js';
import { egg, sperm } from '../kit/cell.js';
import { traveller } from '../kit/division.js';
import { pop, stream } from '../kit/fx.js';
import { FAMILY, person } from '../kit/person.js';
import { cigarette, dye, smoke, sun } from '../kit/props.js';
import { rng } from '../kit/random.js';
import { V, ball, clamp, mix, smooth } from '../kit/shapes.js';
import { alive, bell, stage } from '../kit/stage.js';
import { RISE, dna, letters } from '../kit/strand.js';
import { box, clay, clock, glyph, orb, tile } from '../kit/things.js';
import { bubble, gloss, many, worker } from '../kit/toys.js';
import text from './puvod-mutaci.text.json';

const HOT = '#ff2f4f', PINK = '#f0468f', BLUE = '#4f7df6';
const wink = (g, t, s = 0) => g.userData.eyes.forEach((e) => { e.scale.y = (t + s) % 2.5 < 0.12 ? 0.1 : 1; });
/** Tečka změny */
const spot = (r = 0.16) => { const m = orb(r, HOT, {}, 14); m.material.userData.u.uPulse.value = 0.45; return m; };

export default film(text, {
  /** Opisuje písmeno po písmenu, jednou se splete */
  opis(cue, len) {
    const s = stage('lemon', { reach: 8, blur: 0.08 }), word = 'TGACGTTACGGATCCAGTACGGTACTG', W = 1.02, n = word.length, wrong = cue('prepise') + 0.05, hit = 20, v = 3.05, X = (i) => (i - hit) * W, at = (i) => wrong + (i - hit) / v, top = [...word].map((c, i) => { const m = tile(c, { size: 0.98 }); m.position.set(X(i), 1.05, 0); s.add(m); return m; }), low = [...word].map((c, i) => { const m = tile(i === hit ? 'T' : c, { size: 0.98 }); s.add(m); return m; }), bot = worker(0.85, 4); s.add(bot);
    low.forEach((_, i) => at(i) > 0 && at(i) < len && s.hear(at(i), i === hit ? 'chyba' : 'tik', 0.1, i === hit ? 1 : 0.6));
    return s.shot((t) => {
      const head = hit + (t - wrong) * v, x = X(Math.min(n + 2, head)), stop = smooth(wrong - 0.1, wrong + 0.25, t); void top; low.forEach((m, i) => { const k = pop(t, at(i) - 0.05, 0.35); m.visible = t > at(i) - 0.05; m.position.set(X(i), -1.05 + 0.5 * (1 - clamp(k)), 0); m.scale.setScalar(Math.max(1e-4, 0.98 * k * (i === hit ? 1 + 0.18 * bell(t, wrong + 0.4, 0.3) : 1))); if (i === hit) { m.userData.body.material.userData.u.uPulse.value = 0.5 + 0.4 * Math.sin(t * 9); m.rotation.z = 0.12 * Math.sin(t * 13) * bell(t, wrong + 0.5, 0.45); } });
      bot.position.set(x + 0.2, 0.02 + 0.12 * Math.abs(Math.sin(head * Math.PI)), 0.95); bot.scale.set(1 + 0.07 * Math.sin(head * Math.PI * 2), 1 - 0.07 * Math.sin(head * Math.PI * 2), 1); wink(bot, t); const cx = mix(X(Math.min(head, hit)), X(hit), stop); return [mix(10.4, 8.9, smooth(wrong - 0.6, wrong + 0.5, t)), mix(-9, 6, t / len), 4, [cx * 0.9 + 0.1, 0, 0]];
    });
  },

  /** Slunce a kouř kazí, opraváři spravují, jedna chyba zůstane */
  slunce(cue, len) {
    const s = stage('lemon', { reach: 9, blur: 0.08, seed: 2 }), n = 26, d = dna({ n, seq: letters(n, 6), colors: ['#ff9a1f', '#f0655a'] }), sn = sun(0.8), cig = cigarette(0.85), puff = smoke('#8c8693', 9, 0.3), bots = [0, 1].map((i) => { const w = worker(0.42, i + 3); s.add(w); return w; }), S = cue('slunce'), K = cue('kour'), fix = cue('opravi'), miss = cue('neco'), a = stream(V(-3.1, 1.6, 0), V(-2.3, -0.4, 0.6), '#ffb21f', { lift: 0.1, n: 20 }), b = stream(V(2.6, 1.5, 0), V(2.0, -0.4, 0.6), '#8c8693', { lift: 0.1, n: 16, seed: 3 }), bad = [[5, S + 0.45], [8, S + 0.6], [11, S + 0.75], [16, K + 0.35], [19, K + 0.5], [21, K + 0.65]], stay = 16, order = [0, 1, 2, 4, 5]; s.add(d, sn, cig, puff, a, b);
    s.hear(S, 'jiskry', -0.4).hear(K, 'svist', 0.4, 0.7); bad.forEach(([, at], i) => s.hear(at, 'chyba', (i - 2.5) / 5, 0.4)); order.forEach((_, i) => s.hear(fix - 0.15 + i * 0.24, 'cink', (i - 2) / 4, 0.6)); s.hear(miss + 0.3, 'zblunk');
    return s.shot((t) => {
      d.position.y = -0.85; d.userData.pose({ phase: 0.25 * t }); sn.position.set(-3.35, 1.7, -0.4); sn.scale.setScalar(0.8 * pop(t, S - 0.35, 0.7)); sn.userData.rays.rotation.z = t * 0.5; cig.position.set(2.7, 1.35, 0); cig.rotation.z = 0.32; cig.scale.setScalar(0.85 * pop(t, K - 0.35, 0.7)); puff.position.set(3.35, 1.62, 0); puff.visible = t > K; puff.userData.puff(((t - K) / 1.9) % 1.5); a.userData.run((t - S + 0.1) / 1.1); b.userData.run((t - K + 0.1) / 1.1);
      const live = new Map(); bad.forEach(([x, at], i) => { const f = i === 3 ? 99 : fix - 0.15 + order.indexOf(i) * 0.24; if (t > at && t < f) live.set(x, [i === 3 && t > miss - 0.2 ? HOT : '#5a4350', i === 3 && t > miss - 0.2 ? 0.6 + 0.5 * Math.sin(t * 7) : 0]); else if (t >= f && t < f + 0.4) live.set(x, ['#ffe28a', 1 - (t - f) / 0.4]); }); for (let i = 0; i < n; i++) { const v = live.get(i); d.userData.A.userData.paint(i, v ? v[0] : d.userData.seq[i], v ? v[1] : 0); d.userData.B.userData.paint(i, v ? v[0] : d.userData.other[i], v ? v[1] : 0); }
      const px = (i) => (i - (n - 1) / 2) * RISE; bots.forEach((w, j) => { const mine = order.map((o, i) => [bad[o][0], fix - 0.15 + i * 0.24]).filter((_, i) => (j ? i > 2 : i <= 2)); let x = j ? 7 : -7, hop = 0; mine.forEach(([q, at]) => { const k = smooth(at - 0.45, at - 0.03, t); x = mix(x, px(q), k); hop += Math.sin(Math.PI * k) * 0.35; }); const out = smooth(miss - 0.1, miss + 0.7, t); w.position.set(x + (j ? 6 : -6) * out, 0.45 + hop, 0.8); wink(w, t, j); w.rotation.z = 0.12 * Math.sin(t * 9 + j); });
      const z = smooth(miss - 0.3, miss + 0.7, t); return [mix(12.2, 9.6, z), mix(-5, 5, t / len), 3, [mix(0, px(stay) * 0.8, z), mix(0.1, -0.45, z), 0]];
    });
  },

  /** V kůži zůstane, ve vajíčku a spermii přejde na dítě */
  kde(cue, len) {
    const s = stage('lemon', { reach: 9, blur: 0.08, seed: 3 }), me = person(FAMILY.tata), kid = person(FAMILY.dite), skin = cue('kuzi'), stay = cue('jen'), e = cue('vajicku'), sp = cue('spermii'), go = cue('dite'), mark = spot(0.14), E = egg({ radius: 0.85 }), P = sperm({ size: 1.05 }), de = spot(0.2), dp = spot(0.13), dk = Array.from({ length: 9 }, (_, i) => { const m = spot(0.085); s.add(m); m.userData.p = [[-0.55, -1.75], [0.5, -1.6], [0, -1.95], [-0.35, -1.45], [0.7, -2.1], [-0.75, -2.15], [0.2, -1.5], [-0.05, -2.35], [0.4, -2.3]][i]; return m; }), run = [stream(V(-1.4, 0.75, 0.7), V(2.6, -1.2, 0.8), HOT, { lift: 0.5 }), stream(V(-1.2, -0.95, 0.7), V(2.6, -1.2, 0.8), HOT, { lift: 0.4, seed: 4 })]; me.userData.head.add(mark); mark.position.set(0.52, -0.2, 0.78); s.add(me, kid, E, P, de, dp, ...run);
    s.hear(skin, 'chyba', -0.3).hear(stay, 'cvak', -0.3, 0.7).hear(e, 'lup', -0.2).hear(sp, 'lup').hear(go - 0.55, 'svist', 0.2).hear(go + 0.35, 'jiskry', 0.4);
    return s.shot((t) => {
      const two = smooth(e - 1.0, e - 0.3, t), k = smooth(go - 0.1, go + 0.5, t); me.position.set(mix(-1.9, -7.5, two), -0.1, 0); me.scale.setScalar(1.15 * pop(t, 0.02, 0.7)); me.visible = two < 0.99; alive(me, t, 2, { x: mix(0, 0.8, smooth(skin - 0.3, skin + 0.1, t)), y: -0.35 * smooth(skin - 0.3, skin + 0.1, t), lift: 1.1 * bell(t, skin + 0.4, 0.6) }); mark.scale.setScalar(pop(t, skin - 0.1, 0.5)); mark.visible = t > skin - 0.15; mark.material.userData.u.uPulse.value = 0.5 + 0.35 * Math.sin(t * 7);
      kid.position.set(mix(2.1, 2.6, two), -0.55, 0); kid.scale.setScalar(pop(t, 0.25, 0.7)); alive(kid, t, 0, { x: mix(-0.6, -0.7, two), y: 0.1, lift: 0.9 * k }); E.position.set(-1.7, 0.95 + 0.04 * Math.sin(t * 1.6), 0); E.scale.setScalar(pop(t, e - 0.35, 0.7)); E.rotation.y = 0.3 * t; E.visible = t > e - 0.4; de.position.set(-1.45, 1.05 + 0.04 * Math.sin(t * 1.6), 0.86); de.scale.setScalar(pop(t, e + 0.1, 0.5)); de.visible = t > e + 0.05; P.userData.swim(t); P.position.set(-1.35, -1.05 + 0.05 * Math.sin(t * 2), 0); P.scale.setScalar(1.05 * pop(t, sp - 0.35, 0.7)); P.visible = t > sp - 0.4; dp.position.set(-1.33, -1.0 + 0.05 * Math.sin(t * 2), 0.32); dp.scale.setScalar(pop(t, sp + 0.1, 0.5)); dp.visible = t > sp + 0.05;
      run.forEach((r, i) => r.userData.run((t - go + 0.55 - i * 0.12) / 1.1)); dk.forEach((m, i) => { const [x, y] = m.userData.p; m.position.set(2.6 + x * 0.78, -0.55 + y * 0.98, 0.78 - 0.16 * Math.abs(x)); m.scale.setScalar(Math.max(1e-4, pop(t, go + 0.2 + i * 0.06, 0.5))); m.visible = t > go + 0.15 + i * 0.06; }); return [mix(11, 11.6, two), mix(-5, 5, t / len), 3, [mix(0.1, 0.35, two), 0, 0]];
    });
  },

  /** Kolem 65 nových změn, většina od táty */
  nove(cue, len) {
    const s = stage('lemon', { reach: 9, blur: 0.09, seed: 4 }), N = 65, kid = person({ ...FAMILY.dite, eyeSize: 1.2 }), dots = many(ball(0.135, 12), gloss(), N), num = cue('sedesat'), dad = cue('taty'), ok = cue('nevadi'), r = rng(5), list = Array.from({ length: N }, (_, i) => { const ring = i < 27 ? 0 : 1, m = ring ? N - 27 : 27, a = ((i - (ring ? 27 : 0) + 0.5) / m) * Math.PI * 1.36 - Math.PI * 0.18, R = ring ? 2.38 : 1.88; return { p: V(Math.cos(a) * R * 1.12, Math.sin(a) * R + 0.05, 0.2), mum: r() < 0.2, d: i / N }; }), c = new THREE.Color(), D = person(FAMILY.tata), M = person(FAMILY.mama); s.add(kid, dots, D, M);
    s.hear(num - 0.2, 'kousky', -0.3).hear(num + 0.4, 'kousky', 0.3).hear(dad, 'jiskry', -0.4).hear(ok, 'cink');
    return s.shot((t) => {
      kid.position.set(0, -0.6, 0); kid.scale.setScalar(1.05 * pop(t, 0.02, 0.8)); alive(kid, t, 0, { x: 0.7 * Math.sin(t * 1.5), y: 0.45, lift: 0.8 * smooth(num - 0.2, num + 0.3, t) }); const w = smooth(dad - 0.35, dad + 0.25, t), calm = smooth(ok - 0.35, ok + 0.3, t); list.forEach(({ p, mum, d }, i) => { const at = num - 0.45 + d * 1.25; c.set('#ff7a3c').lerp(new THREE.Color(mum ? PINK : BLUE), w); dots.userData.tint(i, `#${c.getHexString()}`, 1 + 0.35 * bell(t, dad + 0.2, 0.3) * (mum ? 0 : 1)); dots.userData.set(i, [p.x + 0.03 * Math.sin(t * 2 + i), p.y + 0.03 * Math.cos(t * 1.8 + i * 2), p.z], Math.max(1e-4, pop(t, at, 0.45) * (mum ? 1 : 1 + 0.35 * bell(t, dad + 0.2, 0.28)) * (1 - 0.28 * calm))); });
      [D, M].forEach((p, i) => { const S = i ? 1 : -1; p.position.set(S * 4.1, -0.35, -0.8); p.rotation.y = -S * 0.45; p.scale.setScalar(Math.max(1e-4, (i ? 0.78 : 0.98) * pop(t, dad - 0.5 + i * 0.15, 0.7))); p.visible = t > dad - 0.55 + i * 0.15; alive(p, t, i + 1, { x: -S * 0.7, y: 0, lift: 0.5 }); }); return [mix(11.2, 12, smooth(dad - 0.7, dad, t)), mix(-5, 5, t / len), 3, [0, 0.2, 0]];
    });
  },

  /** Jeden pár se nerozejde */
  navic(cue, len) {
    const s = stage('lemon', { reach: 9, blur: 0.09, seed: 5 }), R = 2.05, c = duo({ radius: R, color: '#ffd9a0', edge: '#fff8e8' }), kin = ['mamaBabicka', 'tataDeda', 'mamaDeda', 'mamaDeda'], set = kin.map((k, i) => traveller({ kin: k, length: i < 2 ? 1.3 : 0.92, seed: 2 + i }, { radius: 0.18, detail: 0.6 })), go = cue('spatne'), extra = cue('navic'); s.add(c, ...set); s.hear(go - 0.3, 'svist').hear(go + 0.45, 'zblunk').hear(extra - 0.1, 'chyba', -0.4);
    return s.shot((t) => {
      const k = smooth(go - 0.55, go + 0.55, t), sp = smooth(go - 0.65, go + 0.55, t); c.userData.split(sp); set.forEach((x, i) => { const side = i === 1 ? 1 : -1, x0 = i < 2 ? side * 0.42 : (i === 2 ? -0.42 : 0.42), D = R * 1.12, x1 = i < 2 ? side * D + (i ? 0 : -0.55) : -D + (i === 2 ? 0.28 : 0.85); x.userData.pose({ x: mix(x0, x1, k), y: (i < 2 ? 0.55 : -0.68) * mix(1, i > 1 ? 0.7 : 0.3, k) + 0.03 * Math.sin(t * 2 + i), z: 0.12 * i, turn: 0.08 * Math.sin(t * 1.5 + i), open: 1, size: mix(1, 0.86, k) * (1 + (i === 3 ? 0.2 * bell(t, extra + 0.25, 0.25) : 0)) }); x.userData.pulse(i === 3 ? 0.9 * bell(t, extra + 0.3, 0.4) : 0); });
      return [mix(9.8, 12, k), mix(-6, 6, t / len), 3, [0, 0, 0]];
    });
  },

  /** Tři chromozomy číslo 21 */
  down(cue, len) {
    const s = stage('lemon', { reach: 8, blur: 0.09, seed: 6 }), kid = person({ ...FAMILY.sestra, hair: '#a8652c', top: '#35b0c9' }), three = [0, 1, 2].map((i) => { const c = traveller({ kin: i ? 'mamaDeda' : 'tataDeda', length: 1.15, seed: 4 }, { radius: 0.24, detail: 0.8 }); s.add(c); return c; }), num = glyph('21', '#d9306e', { size: 0.85, depth: 0.22, puff: 0.075 }), t3 = cue('tremi'), n = cue('dvacet'), name = cue('downuv'); s.add(kid, num); [0, 1, 2].forEach((i) => s.hear(t3 - 0.15 + i * 0.16, 'lup', 0.2 + i * 0.15)); s.hear(n, 'cink', 0.4).hear(name, 'rozkvet', -0.3);
    return s.shot((t) => { kid.position.set(-2.1, -0.35, 0); kid.scale.setScalar(1.08 * pop(t, 0.02, 0.7)); kid.rotation.y = 0.18; alive(kid, t, 3, { x: mix(0.7, 0, smooth(name - 0.2, name + 0.2, t)), y: 0.1, lift: 0.7 * smooth(name - 0.2, name + 0.3, t), tilt: 0.05 * Math.sin(t * 2) }); three.forEach((c, i) => { c.userData.pose({ x: 1.05 + i * 1.15, y: -0.55 + 0.05 * Math.sin(t * 1.8 + i), z: 0.1, turn: 0.07 * Math.sin(t * 1.4 + i), open: 1, size: pop(t, t3 - 0.3 + i * 0.16, 0.6) }); c.userData.pulse(0.6 * bell(t, t3 + 0.1 + i * 0.16, 0.2) + 0.4 * bell(t, name + 0.3, 0.4)); }); num.position.set(2.2, 1.35 + 0.04 * Math.sin(t * 2), 0.2); num.scale.setScalar(pop(t, n - 0.2, 0.7)); num.rotation.y = 0.25 * Math.sin(t * 1.3); return [mix(11, 10.4, t / len), mix(-5, 5, t / len), 3, [0.1, 0.1, 0]]; });
  },

  /** Čekající vajíčka a sloupečky rizika */
  vek(cue, len) {
    const s = stage('lemon', { reach: 9, blur: 0.08, seed: 7 }), mum = person(FAMILY.mama), old = person({ ...FAMILY.mama, hair: '#b78d7a', brows: '#8f6a58', glasses: true }), nest = bubble(1.05, '#ffb48f', '#fff2e6'), eggs = Array.from({ length: 14 }, (_, i) => { const m = orb(0.17, '#ff8a3c', {}, 12), a = i * 2.399, d = 0.74 * Math.sqrt((i + 0.5) / 14); m.userData.p = [Math.cos(a) * d, Math.sin(a) * d]; s.add(m); return m; }), c = clock({ size: 0.72, color: '#f0655a' }), wait = cue('cekaji'), risk = cue('riziko'), H = [0.1, 0.17, 0.4, 1.15, 2.9], bars = H.map((h, i) => { const m = box(0.5, 1, 0.5, '#ff9a1f', 0.09); m.geometry.translate(0, 0.5, 0); s.add(m); m.userData.h = h; void i; return m; }), base = box(3.5, 0.16, 0.9, '#fff6e2', 0.07, { at: [2.75, -1.75, 0] }); s.add(mum, old, nest, c, base);
    s.hear(cue('vajicka'), 'lup').hear(wait, 'tikot').hear(wait + 1.1, 'tikot'); H.forEach((_, i) => s.hear(risk - 0.3 + i * 0.26, 'lup', 0.2 + i * 0.12, 0.5 + 0.12 * i));
    return s.shot((t) => {
      const g = smooth(wait - 0.1, risk + 0.4, t), sw = smooth(0.4, 0.6, g), b = smooth(risk - 0.9, risk - 0.3, t); [mum, old].forEach((p, i) => { const w = i ? sw : 1 - sw; p.visible = w > 0.01; p.position.set(-3.3, -0.2, 0); p.rotation.y = 0.35; p.scale.setScalar(mix(0.97, 1, w) * pop(t, 0.05, 0.7)); alive(p, t, 1, { x: 0.6, y: 0 }); });
      const nx = mix(0.9, -0.75, b), ny = mix(-0.1, -0.75, b), nk = mix(1.25, 0.86, b); nest.position.set(nx, ny, 0); nest.scale.setScalar(nk * pop(t, 0.15, 0.7)); eggs.forEach((m, i) => { const [x, y] = m.userData.p, aged = smooth(0.2 + i * 0.04, 0.7 + i * 0.02, g); m.position.set(nx + x * nk + 0.02 * Math.sin(t * 2 + i), ny + y * nk + 0.02 * Math.cos(t * 1.7 + i), 0.05); m.scale.setScalar(nk * pop(t, 0.3 + i * 0.04, 0.5)); dye(m.material, new THREE.Color('#ff8a3c').lerp(new THREE.Color(i % 5 === 2 ? '#d9306e' : '#c9803f'), aged)); });
      c.position.set(mix(3.1, -0.75, b), mix(0.75, 1.3, b), 0.2); c.scale.setScalar(0.72 * mix(1.35, 1, b) * pop(t, wait - 0.4, 0.7)); c.userData.time(1 + 34 * g); base.scale.setScalar(Math.max(1e-4, b)); bars.forEach((m, i) => { const k = pop(t, risk - 0.4 + i * 0.26, 0.6); m.position.set(1.45 + i * 0.65, -1.68, 0); m.scale.set(1, Math.max(1e-3, m.userData.h * k), 1); m.visible = b > 0.05 && t > risk - 0.42 + i * 0.26; dye(m.material, new THREE.Color('#ffc21f').lerp(new THREE.Color('#e8353f'), i / 4)); });
      return [mix(11.4, 12.2, b), mix(-4, 4, t / len), 3, [mix(-0.4, 0, b), 0.05, 0]];
    });
  },
});
