import * as THREE from 'three';
import { film } from '../film.js';
import { machine, redcell } from '../kit/bio.js';
import { chromosome, pulse } from '../kit/chromosome.js';
import { pop } from '../kit/fx.js';
import { glow } from '../kit/materials.js';
import { FAMILY, person } from '../kit/person.js';
import { butterfly, dye } from '../kit/props.js';
import { ball, clamp, mix, smooth } from '../kit/shapes.js';
import { alive, bell, stage } from '../kit/stage.js';
import { RISE, dna, letters } from '../kit/strand.js';
import { box, clay, orb, tile } from '../kit/things.js';
import { eyesOn, gloss, many } from '../kit/toys.js';
import text from './mutace.text.json';

const PALE = '#d9f3ee', HOT = '#ff8a1f', TEAL = ['#12b5a8', '#2f9be0'];
/** DNA z náhledovky: všechny příčky světlé */
const plain = (n, seed) => { const d = dna({ n, seq: letters(n, seed), colors: TEAL }); for (let i = 0; i < n; i++) [d.userData.A, d.userData.B].forEach((v) => v.userData.paint(i, PALE)); return d; };
const both = (d, i, c, k) => [d.userData.A, d.userData.B].forEach((v) => v.userData.paint(i, c, k));
/** Písmeno se překlopí na jiné */
const flip = (m, t, at, from, to) => { const k = smooth(at - 0.25, at + 0.3, t); m.rotation.x = k * Math.PI * 2; const now = k > 0.5 ? to : from; if (m.userData.letter !== now) m.userData.say(now); m.userData.body.material.userData.u.uPulse.value = 0.6 * bell(t, at + 0.35, 0.3); };

export default film(text, {
  /** Oranžová příčka, která zůstane i v kopii */
  zmena(cue, len) {
    const s = stage('mint', { reach: 8, blur: 0.12 }), n = 24, a = plain(n, 5), b = plain(n, 5), hit = 12, now = cue('zmena') + 0.1, stay = cue('zustane'), halo = glow('#ffd08a', 1); s.add(a, b, halo); s.hear(now, 'jiskry').hear(stay - 0.4, 'svist', 0.2, 0.7).hear(stay + 0.25, 'cvak');
    return s.shot((t) => {
      const k = smooth(stay - 0.75, stay + 0.15, t), on = t > now; [a, b].forEach((d, j) => { d.position.y = (j ? -1.4 : 1.4) * k; d.scale.setScalar(mix(1.12, 0.92, k)); d.visible = !j || k > 0.01; d.userData.pose({ phase: 0.3 * (t - len * 0.6) - Math.PI / 8 }); both(d, hit, on ? HOT : PALE, on ? 0.35 + 0.9 * bell(t, now + 0.15, 0.3) + 0.7 * bell(t, stay + 0.35, 0.3) : 0); });
      const f = bell(t, now + 0.05, 0.25); halo.position.set(RISE * 0.5, 0, 1.3); halo.scale.setScalar(Math.max(0.001, 4.5 * f)); halo.visible = f > 0.02; return [mix(8.6, 12.6, k), mix(-9, 8, t / len), 4, [0, 0, 0]];
    });
  },

  /** Jiné písmeno: jiný, nebo stejný korálek */
  pismeno(cue, len) {
    const s = stage('mint', { reach: 8, blur: 0.08, seed: 2 }), swap = cue('zameni') + 0.15, mean = cue('zmeni') + 0.1, same = cue('vubec'), sets = [{ x: -2.4, w: 'GAG', i: 1, to: 'T', c: ['#ff9a1f', '#8a63e8'] }, { x: 2.4, w: 'GCT', i: 2, to: 'C', c: ['#23b5d8', '#23b5d8'] }].map((o) => ({ ...o, tiles: [...o.w].map((c, i) => { const m = tile(c, { size: 1.12 }); m.position.set(o.x + (i - 1) * 1.08, -1.15, 0); s.add(m); return m; }), beads: o.c.map((c) => { const g = new THREE.Group(); g.add(orb(0.82, c, {}, 24)); const e = eyesOn(g, 0.1, 0.72, 1.15); s.add(g); return { g, e }; }) }));
    s.hear(swap, 'cvak', -0.3).hear(swap + 0.12, 'cvak', 0.3).hear(mean, 'lup', -0.4).hear(same, 'cink', 0.4);
    return s.shot((t) => {
      sets.forEach(({ x, w, i, to, tiles, beads }, j) => { tiles.forEach((m, q) => { m.scale.setScalar(1.12 * pop(t, 0.05 + q * 0.08 + j * 0.15, 0.6)); }); flip(tiles[i], t, swap + j * 0.12, w[i], to); const k = j ? 0 : smooth(mean - 0.12, mean + 0.12, t), hop = 0.5 * Math.max(0, Math.sin(Math.PI * clamp((t - (j ? same : mean) + 0.1) / 0.55))); beads.forEach(({ g, e }, q) => { const v = q ? k : 1 - k; g.visible = v > 0.01; g.position.set(x, 0.72 + hop * (j ? 0.35 : 1) + 0.04 * Math.sin(t * 2 + j), 0.1); g.scale.setScalar(Math.max(1e-4, v * pop(t, 0.35 + j * 0.15, 0.7))); g.rotation.y = j ? 0.45 * Math.sin((t - same) * 11) * bell(t, same + 0.35, 0.4) : 0; e.forEach((o) => { o.scale.y = (t + j) % 2.6 < 0.12 ? 0.1 : 1; }); }); });
      return [mix(12.2, 11.6, t / len), mix(-5, 5, t / len), 3, [0, -0.1, 0]];
    });
  },

  /** Přibylo a zmizelo písmeno: všechny další trojice se rozsypou */
  posun(cue, len) {
    const s = stage('mint', { reach: 9, blur: 0.06, seed: 3 }), W = 0.88, plus = cue('pribude') + 0.1, minus = cue('zmizi') + 0.1, three = cue('trech'), mess = cue('rozsype'), slot = (i) => (i - 4) * W + (Math.floor(i / 3) - 1) * 0.24, cols = ['#23b5d8', '#8a63e8', '#ffb21f'];
    const rows = [{ y: 0.72, w: 'GCTAAGGAC', at: plus, from: 4 }, { y: -1.72, w: 'CATGGTACA', at: minus, from: 4 }].map((o, j) => ({ ...o, trays: [0, 1, 2].map((k) => { const m = box(W * 3 + 0.1, 1.12, 0.2, '#c8f1e8', 0.09); m.position.set(slot(k * 3 + 1), o.y, -0.24); s.add(m); return m; }), tiles: [...o.w].map((c) => { const m = tile(c, { size: 0.88 }); s.add(m); return m; }), beads: cols.map((c, k) => { const g = new THREE.Group(); g.add(orb(0.34, cols[(k + j) % 3], {}, 18)); eyesOn(g, 0.04, 0.3, 0.52); s.add(g); return g; }) })), fresh = tile('T', { size: 0.88 }); s.add(fresh);
    s.hear(plus, 'cvak').hear(minus, 'lup').hear(three - 0.2, 'tik', -0.4).hear(three, 'tik').hear(three + 0.2, 'tik', 0.4).hear(mess, 'kousky').hear(mess + 0.3, 'kousky', 0.4);
    return s.shot((t) => {
      rows.forEach(({ y, at, from, trays, tiles, beads }, j) => {
        const k = smooth(at - 0.25, at + 0.35, t), bad = smooth(mess - 0.25, mess + 0.2, t); tiles.forEach((m, i) => { const moved = j ? i > from : i >= from, gone = j && i === from, x = mix(slot(i), slot(i + (j ? -1 : 1)), moved ? k : 0), sh = bad * (i >= (j ? 4 : 3) ? 1 : 0); m.position.set(x, y + (gone ? -1.6 * k * k : 0) + 0.05 * sh * Math.sin(t * 17 + i * 2), gone ? 0.9 * k : 0); m.rotation.z = 0.13 * sh * Math.sin(t * 13 + i * 1.7); m.scale.setScalar(Math.max(1e-4, 0.88 * pop(t, 0.04 + i * 0.03, 0.5) * (gone ? 1 - smooth(0.4, 1, k) : !j && i === 8 ? 1 - k : 1))); });
        trays.forEach((m, i) => { const wrong = i > 0 ? bad : 0; dye(m.material, new THREE.Color('#c8f1e8').lerp(new THREE.Color('#ff5a5f'), wrong)); m.material.userData.u.uPulse.value = 0.5 * bell(t, three - 0.2 + i * 0.2, 0.16); m.scale.setScalar(1 + 0.05 * bell(t, three - 0.2 + i * 0.2, 0.16)); });
        beads.forEach((g, i) => { const f = i ? Math.max(0, t - mess - (i - 1) * 0.16) : 0, x = slot(i * 3 + 1); g.position.set(x + 0.8 * f * (i - 1.4), y + 1.0 + 0.03 * Math.sin(t * 2 + i) + 1.7 * f - 5.5 * f * f, 0.2 + 1.4 * f); g.rotation.z = -3 * f; g.scale.setScalar(pop(t, 0.15 + i * 0.1, 0.6)); g.visible = f < 1.4; });
      });
      const k = smooth(plus - 0.45, plus + 0.2, t); fresh.position.set(slot(4), rows[0].y + 2.2 * (1 - k) ** 2, 0.5 * (1 - k)); fresh.scale.setScalar(Math.max(1e-4, 0.88 * smooth(0, 0.25, k))); fresh.userData.body.material.userData.u.uPulse.value = 0.35 + 0.35 * Math.sin(t * 6); fresh.rotation.z = 0.13 * smooth(mess - 0.25, mess + 0.2, t) * Math.sin(t * 12);
      return [mix(12.4, 11.9, t / len), mix(-3, 3, t / len), 2, [0, -0.2, 0]];
    });
  },

  /** Kus chromozomu se odlomí a přisedne jinam */
  kus(cue, len) {
    const s = stage('mint', { reach: 8, blur: 0.1, seed: 4 }), L = 3.4, A = chromosome({ length: L, radius: 0.46, waist: 0.52, bend: 0.1, seed: 3, pieces: [{ to: 0.27, kin: 'tataBabicka' }, { to: 1, kin: 'tataBabicka' }] }), B = chromosome({ length: 2.5, radius: 0.46, waist: 0.46, bend: 0.1, seed: 5, pieces: [{ to: 1, kin: 'mamaDeda' }] }), go = cue('pohne'), land = cue('chromozomu'); s.add(A, B); s.hear(go - 0.05, 'kousky', -0.3).hear(land, 'zblunk', 0.3).hear(land + 0.1, 'cvak', 0.3);
    return s.shot((t) => {
      const k = smooth(go - 0.05, land + 0.05, t), p = A.userData.pieces[0], top = L / 2 - 0.27 * L; A.position.set(-1.65, -0.35 + 0.04 * Math.sin(t * 1.5), 0); B.position.set(1.65, -0.6 - 0.04 * Math.sin(t * 1.5), 0); A.rotation.z = 0.04 * Math.sin(t) + 0.06 * bell(t, go, 0.15); B.rotation.z = 0.04 * Math.sin(t + 1) - 0.07 * bell(t, land + 0.1, 0.12);
      p.position.set(3.3 * k, (1.25 - top - 0.28) * k + 0.25 * Math.sin(Math.PI * k), 0.8 * Math.sin(Math.PI * k)); p.rotation.z = -0.22 * Math.sin(Math.PI * k); p.material.userData.u.uPulse.value = 0.7 * bell(t, go, 0.3) + 0.8 * bell(t, land + 0.15, 0.3); return [mix(12, 11.2, t / len), mix(-8, 8, t / len), 3, [0, -0.1, 0]];
    });
  },

  /** Jedno písmeno a krvinka jako srpek */
  srpek(cue, len) {
    const s = stage('mint', { reach: 9, blur: 0.08, seed: 5 }), row = [...'GAG'].map((c, i) => { const m = tile(c, { size: 1.2 }); s.add(m); return m; }), one = cue('jedine') + 0.1, who = cue('kdo'), mum = cue('mamy'), dad = cue('taty'), twist = cue('krouti'), M = person(FAMILY.mama), D = person(FAMILY.tata), marks = [0, 1].map(() => { const m = tile('T', { size: 0.62 }); s.add(m); return m; }), cells = Array.from({ length: 5 }, (_, i) => { const m = redcell({ radius: 0.82, seed: i + 1 }); s.add(m); return m; }); s.add(M, D);
    s.hear(one, 'cvak').hear(mum, 'lup', -0.4).hear(dad, 'lup', 0.4).hear(twist, 'zip').hear(twist + 0.4, 'zblunk');
    return s.shot((t) => {
      const out = smooth(who - 0.55, who + 0.1, t), k = smooth(twist - 0.35, twist + 0.75, t); row.forEach((m, i) => { m.position.set((i - 1) * 1.16, 1.0 + 0.6 * out, 0); m.scale.setScalar(Math.max(1e-4, 1.2 * pop(t, 0.05 + i * 0.08, 0.6) * (1 - out))); m.visible = out < 0.99; }); flip(row[1], t, one, 'A', 'T');
      cells.forEach((m, i) => { const solo = i === 2 ? 1 : out, x = (i - 2) * mix(0.9, 0.98, out), y = [0.55, -0.75, 0.62, -0.75, 0.55][i] * out + (1 - out) * -1.05; m.position.set(x, y - 0.35 * out + 0.06 * Math.sin(t * 1.6 + i), 0.1 * i); m.scale.setScalar(Math.max(1e-4, mix(1.15, 0.72, out) * (i === 2 ? pop(t, 0.2, 0.7) : solo))); m.visible = solo > 0.01; m.rotation.set(mix(0.75, 1.35, k) + 0.15 * Math.sin(t + i), mix(0.2 * Math.sin(t * 0.8 + i), 0.9 * i + 0.3 * Math.sin(t * 0.7 + i), k), (0.5 * i + 0.1 * Math.sin(t)) * (1 - k)); m.userData.sickle(clamp(k * 1.4 - i * 0.08)); });
      [M, D].forEach((p, i) => { const S = i ? 1 : -1; p.visible = out > 0.01; p.position.set(S * 4.0, -0.35, -0.4); p.rotation.y = -S * 0.4; p.scale.setScalar(Math.max(1e-4, 0.92 * pop(t, who - 0.35 + i * 0.12, 0.7))); alive(p, t, i + 1, { x: -S * 0.6, y: -0.1 }); });
      marks.forEach((m, i) => { const S = i ? 1 : -1, at = i ? dad : mum, u = smooth(at + 0.05, at + 0.75, t); m.position.set(S * mix(3.6, 0.36, u), mix(1.25, 1.78, u) + 0.5 * Math.sin(Math.PI * u), 0.9); m.scale.setScalar(0.62 * pop(t, at - 0.25, 0.5)); m.visible = t > at - 0.25; m.userData.body.material.userData.u.uPulse.value = 0.4 + 0.3 * Math.sin(t * 6); });
      return [mix(11.4, 11.8, out), mix(-4, 4, t / len), 3, [0, 0.05, 0]];
    });
  },

  /** Opraváři běhají po DNA */
  opravy(cue, len) {
    const s = stage('mint', { reach: 8, blur: 0.1, seed: 6 }), n = 30, d = plain(n, 9), fix = cue('opravi'), N = 13, start = 0.35, gap = (len - 1.1) / N, spots = [6, 17, 11, 23, 8, 20, 14, 5, 18, 24, 10, 21, 13], bots = [0, 1, 2].map((i) => { const g = new THREE.Group(); g.add(machine('#f3b41f', { size: 0.46, seed: i + 3 })); const e = eyesOn(g, 0.12, 0.42, 0.75); g.userData.e = e; s.add(g); return g; }); s.add(d);
    spots.forEach((x, i) => s.hear(start + gap * i, 'chyba', (x - 15) / 14, 0.35).hear(start + gap * i + 0.95, 'cink', (x - 15) / 14, 0.45));
    return s.shot((t) => {
      const X = (i) => (i - (n - 1) / 2) * RISE; d.userData.pose({ phase: t * 0.35, gap: (x) => spots.reduce((m, q, i) => { const a = start + gap * i; return m + 0.22 * Math.exp(-(((x - q) / 1.1) ** 2)) * smooth(a, a + 0.15, t) * (1 - smooth(a + 0.8, a + 1, t)); }, 0) });
      const live = new Map(); spots.forEach((q, i) => { const a = start + gap * i; if (t > a && t < a + 0.95) live.set(q, ['#5b4a58', 0]); else if (t >= a + 0.95 && t < a + 1.4) live.set(q, ['#ffd23f', 0.9 * (1 - (t - a - 0.95) / 0.45)]); }); for (let i = 0; i < n; i++) { const v = live.get(i); both(d, i, v ? v[0] : PALE, v ? v[1] : 0); }
      bots.forEach((g, j) => { const mine = spots.map((q, i) => [q, start + gap * i]).filter((_, i) => i % 3 === j); let x = X(mine[0][0]) + (j - 1) * 5, hop = 0; mine.forEach(([q, a], i) => { const k = smooth(a + 0.1, a + 0.72, t); x = mix(x, X(q), k); hop += Math.sin(Math.PI * clamp(k)) * 0.55; }); g.position.set(x, 1.28 + hop + 0.05 * Math.sin(t * 9 + j), 0.75); const work = mine.reduce((m, [, a]) => m + bell(t, a + 0.85, 0.12), 0); g.scale.set(1 + 0.12 * work, 1 - 0.18 * work, 1); g.position.y -= 0.35 * work; g.userData.e.forEach((o) => { o.scale.y = (t + j) % 2.3 < 0.12 ? 0.1 : 1; }); });
      return [mix(10.8, 10, smooth(0, fix, t)), mix(-7, 7, t / len), 5, [0, 0.35, 0]];
    });
  },

  /** Většina nic, pár škodí, vzácně pomůže; a motýli */
  vetsina(cue, len) {
    const s = stage('mint', { reach: 9, blur: 0.08, seed: 7 }), nx = 11, ny = 6, N = nx * ny, dots = many(ball(0.27, 12), gloss(), N), harm = cue('skodi'), help = cue('pomuze'), life = cue('zivot'), red = [8, 19, 27, 45, 60], gold = 36, halo = glow('#ffe28a', 1), flies = [['#9adfd2', '#6cc4d8'], ['#ffc93a', '#ff9a1f'], ['#f0468f', '#8a63e8'], ['#2f8cf5', '#23b5d8'], ['#ff7a5c', '#ffd23f']].map(([a, b], i) => { const m = butterfly({ a: '#9adfd2', b: '#6cc4d8', size: 0.82 }); m.userData.to = [a, b]; s.add(m); return m; }), base = new THREE.Color('#c3d6d3'); s.add(dots, halo);
    s.hear(0.15, 'kousky').hear(harm, 'chyba').hear(help, 'rozkvet').hear(life - 0.2, 'svist').hear(cue('meni'), 'cink');
    const c = new THREE.Color();
    return s.shot((t) => {
      const out = smooth(life - 0.75, life - 0.1, t); dots.visible = out < 0.99;
      for (let i = 0; i < N; i++) { const x = (i % nx) - (nx - 1) / 2, y = Math.floor(i / nx) - (ny - 1) / 2, R = red.includes(i) ? smooth(harm - 0.2, harm + 0.2, t) : 0, G = i === gold ? smooth(help - 0.35, help + 0.1, t) : 0, sh = 0.07 * R * Math.sin(t * 24 + i) * (1 - smooth(harm + 0.6, harm + 1.1, t)); dots.userData.set(i, [x * 0.78 + sh, y * 0.78 + 0.03 * Math.sin(t * 2 + i), 0.5 * G], Math.max(1e-4, pop(t, 0.02 + (x + 5 + y + 3) * 0.03, 0.5) * (1 + 0.25 * R + 0.75 * G) * (1 - out))); c.copy(base).lerp(new THREE.Color('#ff3b4e'), R).lerp(new THREE.Color('#ffc21f'), G); dots.userData.tint(i, `#${c.getHexString()}`, 1 + 0.35 * G + 0.15 * R); }
      const gx = (gold % nx) - 5, gy = Math.floor(gold / nx) - 2.5; halo.position.set(gx * 0.78, gy * 0.78, 1); halo.scale.setScalar(Math.max(0.001, 2.6 * smooth(help - 0.2, help + 0.2, t) * (1 - out))); halo.visible = out < 0.95 && t > help - 0.2;
      flies.forEach((m, i) => { const k = pop(t, life - 0.35 + i * 0.09, 0.8), v = smooth(cue('meni') - 0.35 + i * 0.12, cue('meni') + 0.25 + i * 0.12, t); m.visible = t > life - 0.35 + i * 0.09; m.position.set((i - 2) * 1.72, 0.55 * Math.sin(i * 1.9 + 0.6) + 0.18 * Math.sin(t * 2.2 + i), 0.3 * Math.cos(i)); m.scale.setScalar(0.74 * k); m.rotation.z = 0.12 * Math.sin(t * 1.7 + i * 2); m.userData.flap(0.45 + 0.42 * Math.sin(t * 9 + i * 1.3)); m.userData.dye(new THREE.Color('#9adfd2').lerp(new THREE.Color(m.userData.to[0]), v), new THREE.Color('#6cc4d8').lerp(new THREE.Color(m.userData.to[1]), v)); });
      return [mix(12.4, 11.6, t / len), mix(-5, 5, t / len), 3, [0, 0, 0]];
    });
  },
});
