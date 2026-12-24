import * as THREE from 'three';
import { film } from '../film.js';
import { BEADS, beads, machine, redcell, ribosome } from '../kit/bio.js';
import { cell } from '../kit/cell.js';
import { pop, stream } from '../kit/fx.js';
import { membrane, organic } from '../kit/materials.js';
import { FAMILY, person } from '../kit/person.js';
import { rng } from '../kit/random.js';
import { V, ball, clamp, mesh, mix, smooth } from '../kit/shapes.js';
import { alive, bell, stage } from '../kit/stage.js';
import { glyph, orb, rod } from '../kit/things.js';
import { book, chefHat, helmet, padlock, scissors, strip } from '../kit/toys.js';
import text from './bilkoviny.text.json';

const bubble = (r, color = '#ffb3cf', edge = '#fff0f6') => { const m = mesh(ball(r, 40), membrane({ color, edge, base: 0.08, strength: 0.95, power: 1.8, scale: 2.4 / r, ripple: 0.35 }), { cast: false, receive: false }); m.renderOrder = 6; return m; };
/** Hotová bílkovina: korálky složené do klubíčka */
const fold = (n, R, seed = 4) => { const r = rng(seed); return Array.from({ length: n }, (_, i) => { const y = 1 - (2 * (i + 0.5)) / n, a = i * 2.399 + r() * 0.4, k = Math.sqrt(1 - y * y); return V(Math.cos(a) * k * R, y * R, Math.sin(a) * k * R); }); };
const face = (g, y = 0, z = 1, k = 1) => { const eyes = [-1, 1].map((s) => { const e = new THREE.Group(); e.add(orb(0.2 * k, '#ffffff', { scale: [1, 1.15, 0.6] }), orb(0.1 * k, '#2b2740', { at: [0.02, 0, 0.1 * k], scale: [1, 1.2, 0.6] }, 10), orb(0.035 * k, new THREE.MeshBasicMaterial({ color: new THREE.Color(2, 2, 2) }), { at: [-0.02 * k, 0.05 * k, 0.17 * k] }, 6)); e.position.set(s * 0.26 * k, y, z); g.add(e); return e; }); return eyes; };

export default film(text, {
  /** Gen je recept, buňka kuchyně */
  recept(cue, len) {
    const s = stage('rose', { reach: 8, blur: 0.11 }), b = book({ cover: '#d9366e', size: 1.15 }), c = cell({ radius: 1.75, full: false, color: '#ffc3a8', edge: '#fff4ea', nucleus: '#f08a3f' }), hat = chefHat({ size: 1.05 }), kuch = cue('kuchyne'), rec = cue('recept'), vyr = cue('vyrabi'), balls = beads({ n: 14, radius: 0.24 });
    b.rotation.x = 0.85; hat.position.y = 1.6; c.userData.core.scale.setScalar(0.62); c.userData.core.position.y = -0.35; const spoon = new THREE.Group(); spoon.add(rod([0, 0, 0], [0, 1.5, 0], 0.075, '#c98a4c'), orb(0.27, '#c98a4c', { at: [0, 1.62, 0], scale: [1, 1.25, 0.45] })); const chef = new THREE.Group(); chef.add(c, hat, spoon); const eyes = face(chef, 0.62, 1.5, 1.15); s.add(b, chef, balls);
    s.hear(rec, 'cink', -0.3).hear(kuch - 0.3, 'lup', 0.3).hear(vyr, 'bublani', 0.4).hear(vyr + 0.6, 'jiskry', 0.5);
    return s.shot((t) => {
      const k = smooth(kuch - 1.1, kuch - 0.3, t); b.position.set(mix(0, -3.0, k), mix(-0.1, -0.35, k) + 0.05 * Math.sin(t * 1.3), 0); b.rotation.z = 0.05 * Math.sin(t * 0.8); b.rotation.y = 0.25 * k; b.scale.setScalar(1.15 * pop(t, 0.05, 0.8)); b.userData.open(smooth(0.3, 1.0, t)); [0, 1].forEach((i) => b.userData.shine(i, 0.8 * bell(t, rec + 0.3, 0.4)));
      chef.position.set(1.5, -0.35 + 0.05 * Math.sin(t * 1.6), 0.2); chef.scale.setScalar(pop(t, kuch - 0.75, 0.9)); chef.rotation.y = -0.18; hat.rotation.z = 0.1 + 0.05 * Math.sin(t * 2.2); hat.position.set(-0.1, 1.55, 0); hat.scale.setScalar(1.05 * pop(t, kuch - 0.2, 0.7)); eyes.forEach((e) => { e.scale.y = t % 2.7 < 0.12 ? 0.1 : 1; });
      spoon.position.set(1.55, -0.6, 0.9); spoon.rotation.set(0.3, 0, -0.5 + 0.35 * Math.sin(t * 6) * smooth(vyr - 0.5, vyr, t));
      const m = (t - vyr + 0.35) * 5; balls.visible = m > 0; balls.userData.place(Array.from({ length: 14 }, (_, i) => { const q = i / 13; return V(3.15 + 1.9 * q, -0.9 + 1.9 * Math.sin(q * 2.6) + 0.12 * Math.sin(t * 3 + i), 0.6 + 0.3 * Math.sin(i)); }), clamp(m, 0, 14));
      return [mix(11, 12.6, k), mix(-5, 5, t / len), 3, [0.35 * k, 0.1, 0]];
    });
  },

  /** Kuchařka zamčená v jádře, ven jde opis */
  opis(cue, len) {
    const s = stage('rose', { reach: 8, blur: 0.1, seed: 2 }), core = bubble(2.35, '#8fb4ff', '#f0f5ff'), b = book({ cover: '#d9366e', size: 0.85 }), lock = padlock({ size: 0.82 }), locked = cue('zamcena'), copy = cue('opise'), r = strip('AUGGCUAAxxGCU', { size: 0.42 });
    b.rotation.x = 0.9; b.position.set(-1.75, -0.35, 0); core.position.set(-1.7, 0, 0); lock.position.set(-1.7, -1.45, 1.8); s.add(core, b, lock, r); s.hear(locked + 0.15, 'cvak', -0.3); for (let i = 0; i < 13; i++) s.hear(copy - 0.7 + i * 0.1, 'tik', -0.4 + i * 0.07, 0.5);
    return s.shot((t) => {
      const k = pop(t, locked - 0.55, 0.7); lock.scale.setScalar(0.82 * k); lock.userData.lock(smooth(locked, locked + 0.15, t)); lock.rotation.z = 0.12 * Math.sin(t * 9) * bell(t, locked + 0.35, 0.25); core.scale.setScalar(1 + 0.012 * Math.sin(t * 2)); b.userData.shine(0, 0.7 * bell(t, copy - 0.1, 0.7)); b.userData.shine(1, 0.7 * bell(t, copy + 0.3, 0.7)); b.rotation.z = 0.03 * Math.sin(t);
      const run = Math.max(0, t - copy + 0.8), out = smooth(copy + 0.1, len + 0.6, t); r.userData.place((i) => { const x = -1.9 + i * 0.44 + 2.4 * out; return V(x, 0.95 + 0.28 * Math.sin(x * 1.5 + t * 1.6) - 0.12 * x, 1.0 + 0.2 * Math.sin(x)); }, (i) => 0.28 * Math.cos((-1.9 + i * 0.44 + 2.4 * out) * 1.5 + t * 1.6) * 0.6, (i) => pop(run, i * 0.1, 0.4));
      return [mix(11.6, 12.4, t / len), mix(-6, 6, t / len), 3, [mix(-0.9, 0.5, smooth(copy - 0.8, len, t)), 0, 0]];
    });
  },

  /** Nůžky vystřihnou, co není potřeba */
  strih(cue, len) {
    const s = stage('rose', { reach: 8, blur: 0.09, seed: 3 }), word = 'AUGGCUxxxxxGAUCCAxxxxGUUAA', r = strip(word, { size: 0.46 }), sc = scissors({ size: 0.95, grip: '#2f8cf5' }), cut = cue('vystrihne'), send = cue('posle'), gone = [[6, 10], [17, 20]], keep = [...word].map((_, i) => gone.some(([a, b]) => i >= a && i <= b)), cuts = [cut + 0.1, cut + 0.5, cut + 1.0, cut + 1.35], at = [5.5, 10.5, 16.5, 20.5];
    s.add(r, sc); cuts.forEach((c, i) => s.hear(c, 'strih', (at[i] - 12) / 14)); s.hear(send - 0.35, 'lup').hear(send, 'svist', 0.5);
    return s.shot((t) => {
      const close = (g) => smooth(cuts[g * 2 + 1] + 0.12, cuts[g * 2 + 1] + 0.6, t), go = smooth(send - 0.2, len + 0.5, t), off = (g) => smooth(cuts[g * 2 + 1] + 0.05, cuts[g * 2 + 1] + 0.9, t);
      r.userData.place((i) => { let x = (i - 12.5) * 0.48; gone.forEach(([a, b], g) => { const w = (b - a + 1) * 0.48 * close(g); if (i > b) x -= w / 2; else if (i < a) x += w / 2; }); const g = gone.findIndex(([a, b]) => i >= a && i <= b), y = 0.12 * Math.sin(i * 0.5 + t * 1.8); if (g >= 0) { const q = off(g); return V(x + (i - (gone[g][0] + gone[g][1]) / 2) * 0.16 * q, y - 3.4 * q * q, 0.5 * q); } return V(x + 9 * go * go, y + 0.8 * go, 0); }, (i) => { const g = gone.findIndex(([a, b]) => i >= a && i <= b); return g >= 0 ? 0.5 * off(g) * (i % 2 ? 1 : -1) : 0.06 * Math.cos(i * 0.5 + t * 1.8); }, (i) => (keep[i] ? 1 - smooth(0.7, 1, off(gone.findIndex(([a, b]) => i >= a && i <= b))) : 1));
      r.userData.band.mesh.visible = false;
      const seg = cuts.findIndex((c) => t < c + 0.18), n = seg < 0 ? 3 : seg, prev = n ? cuts[n - 1] + 0.18 : cut - 0.9, w = smooth(prev, cuts[n], t), xa = n ? (at[n - 1] - 12.5) * 0.48 : -7, xb = (at[n] - 12.5) * 0.48, away = smooth(cuts[3] + 0.25, cuts[3] + 0.95, t), snap = Math.min(...cuts.map((c) => Math.abs(t - c)));
      sc.position.set(mix(xa, xb, w) + 5 * away, 1.45 + 0.35 * Math.sin(Math.PI * w) * (1 - away) + 2.5 * away + 0.5 * smooth(0, 0.3, snap), 0.45); sc.userData.snip(smooth(0.02, 0.28, snap) * 0.9); sc.rotation.z = 0.05 * Math.sin(t * 3);
      return [mix(12.4, 11.4, t / len), mix(5, -5, t / len), 3, [0, 0.35, 0]];
    });
  },

  /** Ribozom čte po třech */
  ribozom(cue, len) {
    const s = stage('rose', { reach: 9, blur: 0.09, seed: 4 }), word = 'AUGGCUAAACGUUUAGGACCA', r = strip(word, { size: 0.5 }), rib = ribosome({ size: 0.98 }), n = 7, out = beads({ n, radius: 0.33 }), three = cue('trech'), means = cue('znamena'); s.add(r, rib, out); rib.position.z = -0.25;
    const start = 0.75, gap = (len - 1.1) / 6, idx = (t) => { const u = (t - start) / gap, i = Math.floor(u); return u < 0 ? 0 : i + smooth(0.55, 0.95, u - i); };
    for (let i = 0; i < 6; i++) s.hear(start + gap * (i + 0.72), 'lup', 0.1, 0.9); s.hear(three, 'cink', 0, 0.7);
    return s.shot((t) => {
      const c = Math.min(6, idx(t)), x0 = -c * 3 * 0.53; r.userData.place((i) => V(x0 + (i - 1) * 0.53, 0.06 + 0.02 * Math.sin(i + t * 2), 0.95)); const now = Math.round(c); [...word].forEach((_, i) => r.userData.shine(i, Math.floor(i / 3) === now ? 0.55 + 0.2 * Math.sin(t * 6) : 0));
      rib.userData.work(0.5 + 0.5 * Math.sin(((t - start) / gap) * Math.PI * 2)); rib.rotation.y = 0.12 * Math.sin(t);
      out.userData.place(Array.from({ length: n }, (_, i) => { const k = c - i; return V(0.35 + 0.35 * Math.sin(k * 0.8) + 0.62 * Math.max(0, k), 1.7 + 0.5 * Math.min(1, k) + 0.32 * Math.max(0, k) + 0.1 * Math.sin(t * 2 + i), 0.55); }).reverse().reverse(), clamp(c + 0.95 + 0.0 * means, 0, n), () => 1);
      return [mix(12.6, 11.2, t / len), mix(-6, 7, t / len), 3, [0.55, 0.45, 0]];
    });
  },

  /** Korálky, klubíčko a hurá do práce */
  retizek(cue, len) {
    const s = stage('rose', { reach: 8, blur: 0.1, seed: 5 }), n = 16, b = beads({ n, radius: 0.34 }), done = cue('slozi'), work = cue('prace'), ball16 = fold(n, 0.78), hat = helmet({ size: 0.72 }), g = new THREE.Group(); g.add(b); const eyes = face(g, 0.12, 1.12, 1.2); g.add(hat); s.add(g);
    for (let i = 0; i < n; i += 1) s.hear(0.35 + i * 0.12, 'tik', (i - 8) / 10, 0.6); s.hear(done - 0.1, 'zblunk').hear(work - 0.3, 'lup').hear(work + 0.35, 'svist', 0.5);
    return s.shot((t) => {
      const f = smooth(done - 0.45, done + 0.5, t), shown = clamp((t - 0.25) / 0.12, 0, n), go = smooth(work + 0.25, len + 0.45, t);
      b.userData.place(ball16.map((p, i) => V((i - (n - 1) / 2) * 0.63, 0.5 * Math.sin(i * 0.75 + t * 1.7), 0.3 * Math.sin(i * 0.5 + t)).lerp(p.clone().multiplyScalar(1 + 0.03 * Math.sin(t * 5)), f)), shown);
      const e = pop(t, done + 0.35, 0.6); eyes.forEach((x) => x.scale.set(e, t % 1.9 < 0.1 ? 0.1 : e, e)); hat.scale.setScalar(0.72 * pop(t, work - 0.35, 0.6)); hat.position.set(0, 0.72 + 0.9 * (1 - smooth(work - 0.35, work, t)), 0.02); hat.rotation.x = -0.12;
      g.position.set(8.5 * go * go, -0.15 + 0.5 * Math.abs(Math.sin(go * 9)) * (go > 0 ? 1 : 0), 0); g.rotation.z = -0.2 * go * Math.cos(go * 18); g.scale.setScalar(mix(1, 1.35, f));
      return [mix(12, 9.4, f), mix(-6, 6, t / len), 3, [0, 0.15 * f, 0]];
    });
  },

  /** Překlep, který nevadí */
  preklep(cue, len) {
    const s = stage('rose', { reach: 8, blur: 0.09, seed: 6 }), two = ['GCU', 'GCU'].map((w, i) => { const r = strip(w, { size: 1.0 }); r.position.set(i ? 2.6 : -2.6, 1.15, 0); s.add(r); return r; }), dil = [0, 1].map((i) => { const m = mesh(ball(0.62, 26), organic({ color: BEADS[3], vary: '#ffffff', varyAmount: 0.18, bump: 0, pattern: 2, cavity: 0, scale: 2, rim: 0.7, inner: 0.05, roughness: 0.2, clearcoat: 1 }), { at: [i ? 2.6 : -2.6, -1.35, 0.2] }); s.add(m); return m; });
    const typo = cue('preklep'), other = cue('jina'), same = cue('stejny'), none = cue('nic'), eq = glyph('=', '#d9306e', { size: 1.1, depth: 0.22, puff: 0.08 }), tails = [0, 1].map((i) => { const x = stream(V(i ? 2.6 : -2.6, 0.5, 0.4), V(i ? 2.6 : -2.6, -0.8, 0.5), '#9af1ff', { lift: 0.1, n: 18, seed: i + 3 }); s.add(x); return x; }); eq.position.set(0, -1.35, 0.3); s.add(eq);
    s.hear(typo, 'chyba').hear(other, 'lup', 0.4).hear(same, 'cink').hear(none, 'jiskry', 0, 0.6);
    return s.shot((t) => {
      two[1].userData.say(2, t > typo - 0.05 ? 'C' : 'U');
      two.forEach((r, i) => { const k = i ? pop(t, 0.15, 0.7) : pop(t, 0.05, 0.7); r.userData.place((j) => V((j - 1) * 1.08, 0.05 * Math.sin(t * 2 + j + i), 0), undefined, () => k); r.userData.shine(2, i ? 0.8 * bell(t, typo + 0.25, 0.3) + 0.5 * bell(t, other + 0.3, 0.35) : 0); r.userData.list[2].scale.multiplyScalar(i ? 1 + 0.18 * bell(t, typo + 0.1, 0.15) : 1); });
      dil.forEach((m, i) => { m.scale.setScalar(pop(t, other + (i ? 0.45 : 0.1), 0.7) * (1 + 0.1 * bell(t, same + 0.2, 0.18))); m.material.userData.u.uPulse.value = 0.6 * bell(t, same + 0.25, 0.35); tails[i].userData.run(clamp((t - other - (i ? 0.1 : -0.2)) / 1.0)); });
      eq.scale.setScalar(pop(t, same - 0.1, 0.6)); eq.rotation.y = 0.15 * Math.sin(t * 1.5);
      return [mix(12.4, 11.2, t / len), mix(-5, 5, t / len), 3, [0, -0.05, 0]];
    });
  },

  /** Vypadlé písmeno posune všechny trojice */
  posun(cue, len) {
    const s = stage('rose', { reach: 9, blur: 0.09, seed: 7 }), word = 'AUGGCUAAACGUUUAG', r = strip(word, { size: 0.62 }), n = 5, b = Array.from({ length: n }, (_, i) => { const m = mesh(ball(0.42, 22), organic({ color: BEADS[i], vary: '#ffffff', varyAmount: 0.18, bump: 0, pattern: 2, cavity: 0, scale: 2, rim: 0.7, inner: 0.05, roughness: 0.2, clearcoat: 1 })); s.add(m); return m; }), drop = cue('vypadne'), shift = cue('posunou'), junk = cue('nedava'), k = 4, q = glyph('?', '#7a3ff0', { size: 1.1, depth: 0.22, puff: 0.08 });
    q.position.set(4.35, -1.35, 0.6); s.add(r, q); s.hear(drop, 'zblunk').hear(shift, 'kousky').hear(shift + 0.35, 'kousky', 0.4).hear(junk, 'chyba');
    const bad = ['#8b93a6', '#a59aa8', '#7f8a94', '#9a92b0'].map((c) => new THREE.Color(c));
    return s.shot((t) => {
      const fall = smooth(drop - 0.05, drop + 0.8, t), close = smooth(shift - 0.4, shift + 0.25, t); r.userData.place((i) => { const j = i > k ? i - close : i, g = Math.floor((j + 0.001) / 3), x = (j - 7.2) * 0.68 + (i > k ? mix(Math.floor(i / 3), Math.floor((i - 1) / 3), close) : Math.floor(i / 3)) * 0.2 - 0.4; return V(x, 0.95 + 0.04 * Math.sin(t * 2 + i) - (i === k ? 5 * fall * fall : 0), i === k ? 0.8 * fall : 0.0 * g); }, (i) => (i === k ? 1.3 * fall : 0)); r.userData.band.mesh.visible = false;
      b.forEach((m, i) => { const w = i ? smooth(shift + i * 0.13 - 0.1, shift + i * 0.13 + 0.3, t) : 0; m.position.set((i * 3 + 1 - 7.2) * 0.68 + i * 0.2 - 0.4 - 0.0, -0.95 + 0.06 * Math.sin(t * 2.3 + i) + 0.12 * w * Math.sin(t * 9 + i * 2), 0.2); m.scale.set(1 + 0.25 * w * Math.sin(i * 5), 1 - 0.18 * w * Math.sin(i * 5), 1); m.scale.multiplyScalar(pop(t, 0.15 + i * 0.12, 0.6)); m.material.color.set(BEADS[i]).lerp(bad[i % 4], w); m.material.userData.u.uVary.value.set('#ffffff').lerp(bad[(i + 1) % 4], w); });
      q.scale.setScalar(pop(t, junk - 0.1, 0.6)); q.rotation.set(0, 0.2 * Math.sin(t * 2), 0.1 * Math.sin(t * 3));
      return [mix(12.8, 11.8, t / len), mix(6, -5, t / len), 2, [0.05, 0, 0]];
    });
  },

  /** Jediné písmeno: kulatá krvinka a srpek */
  krvinka(cue, len) {
    const s = stage('rose', { reach: 9, blur: 0.1, seed: 8 }), r = strip('CUGACUCCUGAGGAG', { size: 0.46 }), hero = redcell({ radius: 1.35, detail: 34 }), others = Array.from({ length: 6 }, (_, i) => { const m = redcell({ radius: 0.72, seed: i + 2, detail: 20 }); s.add(m); return m; }), one = cue('jedine'), sick = cue('zkroutit'), srp = cue('srpku'), hit = 10; s.add(r, hero);
    s.hear(one + 0.2, 'chyba', 0.2).hear(cue('kulata'), 'lup').hear(sick, 'svist', 0, 0.7).hear(srp, 'zblunk');
    return s.shot((t) => {
      const bad = t > one + 0.15; r.userData.say(hit, bad ? 'U' : 'A'); r.userData.place((i) => V((i - 7) * 0.49, 1.95 + 0.06 * Math.sin(t * 2 + i * 0.6), 0), undefined, (i) => pop(t, 0.05 + i * 0.05, 0.5) * (i === hit ? 1 + 0.3 * bell(t, one + 0.3, 0.2) : 1)); r.userData.shine(hit, bad ? 0.5 + 0.3 * Math.sin(t * 6) : 0);
      const k = smooth(sick - 0.2, srp + 0.25, t); hero.userData.sickle(k); hero.position.set(0, mix(-0.75, -0.6, k), 0.5); hero.rotation.set(mix(0.95, 1.25, k) + 0.08 * Math.sin(t), 0.15 * Math.sin(t * 0.7), mix(0.12, 0.42, k)); hero.scale.setScalar(pop(t, 0.2, 0.8));
      others.forEach((m, i) => { const w = smooth(sick + 0.25 + i * 0.07, srp + 0.5 + i * 0.07, t) * (i % 3 === 0 ? 1 : 0.0); m.userData.sickle(w); m.position.set([-4.4, 4.3, -3.2, 3.4, -5.6, 5.5][i] + 0.2 * Math.sin(t * 0.7 + i), [-0.3, -0.7, -1.9, -2.0, -1.4, 0.6][i] + 0.12 * Math.sin(t + i), [-1.2, -1.0, -0.4, -0.7, -2.2, -2.2][i]); m.rotation.set(0.9 + 0.3 * Math.sin(t * 0.8 + i), 0, i + 0.3 * Math.sin(t * 0.6 + i)); m.scale.setScalar(pop(t, 0.35 + i * 0.1, 0.7)); });
      return [mix(12, 10.4, t / len), mix(-5, 5, t / len), 3, [0, 0.05, 0]];
    });
  },
});
