import * as THREE from 'three';
import { film } from '../film.js';
import { duo, machine, mito } from '../kit/bio.js';
import { egg, sperm } from '../kit/cell.js';
import { chromosome } from '../kit/chromosome.js';
import { pop } from '../kit/fx.js';
import { FAMILY, person } from '../kit/person.js';
import { rng } from '../kit/random.js';
import { V, mix, smooth } from '../kit/shapes.js';
import { alive, bell, stage } from '../kit/stage.js';
import { dna } from '../kit/strand.js';
import { gear } from '../kit/props.js';
import { box, clock, glyph, lathe, orb } from '../kit/things.js';
import { bubble, cells } from '../kit/toys.js';
import text from './gamety.text.json';

const load = (kinA, kinB, n, R, seed) => { const r = rng(seed), g = new THREE.Group(), list = Array.from({ length: n }, (_, i) => { const a = i * 2.399, d = R * Math.sqrt((i + 0.5) / n), c = chromosome({ length: 0.5 - 0.012 * i, radius: 0.07, waist: 0.42, bend: 0.16, seed: 1 + (i % 4), pieces: [{ to: 0.3 + 0.4 * r(), kin: i % 2 ? kinA : kinB }, { to: 1, kin: i % 2 ? kinB : kinA }], detail: 0.34 }); c.position.set(Math.cos(a) * d, Math.sin(a) * d, 0.25 * (r() - 0.5)); c.rotation.z = r() * 6.28; g.add(c); return c; }); g.userData = { list }; return g; };

export default film(text, {
  /** Obr a trpaslík */
  obr(cue, len) {
    const s = stage('coral', { reach: 9, blur: 0.12 }), e = egg({ radius: 2.35 }), sp = sperm({ size: 0.5 }), near = cells(9, { color: '#ffc9b8', edge: '#fff4ee', nucleus: '#e0603f' }), big = cue('nejvetsim'), dwarf = cue('trpaslik'); s.add(e, sp, near);
    s.hear(0.15, 'zblunk').hear(big, 'lup', -0.4).hear(big + 0.2, 'lup', 0.2).hear(cue('spermie') - 0.2, 'svist', -0.6).hear(dwarf, 'cink', -0.3);
    return s.shot((t) => {
      const c = smooth(cue('spermie') - 0.7, dwarf + 0.2, t); e.scale.setScalar(pop(t, 0, 1)); e.rotation.set(0.1, 0.22 * t, 0); e.position.set(mix(0, 1.35, c), 0.04 * Math.sin(t), 0);
      for (let i = 0; i < 9; i++) near.userData.place(i, [mix(-7, -3.5 + (i % 3) * 0.66, smooth(big - 0.6 + i * 0.05, big + 0.3 + i * 0.05, t)) - 5 * smooth(cue('spermie') - 0.6, cue('spermie') + 0.1, t), 0.75 - Math.floor(i / 3) * 0.7 + 0.05 * Math.sin(t * 2 + i), 0.4], 0.3);
      sp.userData.swim(t); sp.position.set(mix(-7.5, -1.62, smooth(cue('spermie') - 0.4, dwarf + 0.35, t)), 0.15 + 0.12 * Math.sin(t * 2.2), 1.0); sp.rotation.z = 0.12 * Math.sin(t * 2.2 + 1);
      return [mix(mix(10.6, 13, smooth(0.3, big, t)), 8.4, c), mix(-7, 5, t / len), 3, [mix(0, -0.75, c), 0, 0.3 * c], mix(11, 8, c)];
    });
  },

  /** Obě nesou 23 chromozomů */
  pulka(cue, len) {
    const s = stage('coral', { reach: 9, blur: 0.1, seed: 2 }), e = bubble(1.75, '#ffb48f', '#fff2e6'), h = bubble(1, '#cfd6ff', '#ffffff'), a = load('mamaBabicka', 'mamaDeda', 23, 1.12, 3), b = load('tataBabicka', 'tataDeda', 23, 1.12, 8), sp = sperm({ size: 2.7 }), num = [0, 1].map((i) => { const g = glyph('23', i ? '#5a4be0' : '#d9306e', { size: 0.95, depth: 0.22, puff: 0.075 }); s.add(g); return g; }), three = cue('dvacet'); sp.userData.head.visible = false; h.scale.set(1.75, 1.42, 1.3); s.add(e, h, a, b, sp);
    s.hear(cue('stejne'), 'lup').hear(cue('kazda'), 'svist', 0, 0.6).hear(three, 'cink', -0.4).hear(three + 0.3, 'cink', 0.4);
    return s.shot((t) => {
      const X = -2.0, bob = 0.05 * Math.sin(t * 1.4); e.position.set(-X, -0.35 + bob, 0); a.position.copy(e.position); h.position.set(X, -0.35 - bob, 0); b.position.copy(h.position); sp.userData.swim(t); sp.position.set(X - 1.55, -0.35 - bob, -0.2);
      [a, b].forEach((g, j) => { g.rotation.z = 0.12 * Math.sin(t * 0.8 + j); g.userData.list.forEach((c, i) => { c.scale.setScalar(pop(t, 0.1 + i * 0.03, 0.6)); c.userData.pieces.forEach((p) => { p.material.userData.u.uPulse.value = 0.7 * bell(t, cue('kazda') + i * 0.05, 0.2); }); }); });
      num.forEach((n, i) => { n.position.set(i ? X : -X, 2.0, 0.5); n.scale.setScalar(pop(t, three - 0.05 + i * 0.3, 0.6)); n.rotation.y = 0.2 * Math.sin(t * 1.3 + i); });
      return [mix(12.4, 12.9, t / len), mix(-6, 6, t / len), 3, [0, 0.15, 0]];
    });
  },

  /** Zásoby a elektrárny do vajíčka, spermie jen DNA */
  zasoby(cue, len) {
    const s = stage('coral', { reach: 9, blur: 0.1, seed: 3 }), e = bubble(1.95, '#ffb48f', '#fff2e6'), r = rng(6), bits = Array.from({ length: 34 }, (_, i) => { const m = i < 13 ? mito({ open: false, size: 0.62 }) : orb(0.09 + 0.12 * r(), ['#ffd23f', '#ff9a1f', '#ffe9a8', '#ff7f96'][i % 4], {}, 12); const a = i * 2.399, d = 1.42 * Math.sqrt((i + 0.6) / 34); m.userData.to = V(1.95 + Math.cos(a) * d, Math.sin(a) * d, 0.5 * (r() - 0.5)); m.userData.from = V(6.5 + 2 * r(), (r() - 0.5) * 6, 1); m.userData.spin = r() * 6; s.add(m); return m; }), sp = sperm({ size: 2.1, clear: true }), d = dna({ n: 16, colors: ['#23b5d8', '#6d5cf0'], seed: 3 }), pack = cue('zasoby'), mit = cue('mitochondrie'), only = cue('jen'); s.add(e, sp, d);
    s.hear(pack, 'kousky', 0.4).hear(mit, 'kousky', 0.5).hear(mit + 0.5, 'jiskry', 0.4).hear(only - 0.6, 'svist', -0.5).hear(cue('dna'), 'cink', -0.4);
    return s.shot((t) => {
      e.position.set(1.95, 0.03 * Math.sin(t * 1.5), 0); e.scale.setScalar(1 + 0.03 * bell(t, pack + 0.9, 0.3) + 0.03 * bell(t, mit + 0.9, 0.3));
      bits.forEach((m, i) => { const at = (i < 13 ? mit - 0.35 + i * 0.05 : pack - 0.35 + (i - 13) * 0.045), k = smooth(at, at + 0.85, t), u = m.userData; m.position.copy(u.from).lerp(u.to, k); m.position.y += 0.05 * Math.sin(t * 1.6 + i); m.rotation.z = u.spin + 0.3 * Math.sin(t * 0.8 + i); m.visible = k > 0.002; });
      const k = smooth(only - 1.2, only - 0.1, t); sp.userData.swim(t); sp.position.set(mix(-10, -3.3, k), 0.08 * Math.sin(t * 2), 0); d.userData.pose({ phase: t * 1.1 }); d.scale.setScalar(0.175); d.position.set(sp.position.x + 1.05, sp.position.y, 0); [d.userData.A, d.userData.B].forEach((v) => { v.userData.hose.mesh.material.userData.u.uPulse.value = 0.6 * bell(t, cue('dna') + 0.2, 0.4); });
      return [mix(11.8, 12.6, k), mix(-6, 6, t / len), 3, [mix(1.6, -0.25, k), 0, 0]];
    });
  },

  /** Vajíčka čekají od narození */
  cekani(cue, len) {
    const s = stage('coral', { reach: 9, blur: 0.09, seed: 4 }), girl = person(FAMILY.sestra), woman = person({ ...FAMILY.sestra, style: 'mama', body: 0.92, eyeSize: 1, top: '#8a63e8' }), nest = bubble(1.35, '#ffb48f', '#fff2e6'), N = 24, eggs = Array.from({ length: N }, (_, i) => { const m = orb(0.17, '#ff8a3c', {}, 14), a = i * 2.399, d = 1.0 * Math.sqrt((i + 0.5) / N); m.userData.p = V(Math.cos(a) * d, Math.sin(a) * d, 0.1 * Math.sin(i)); s.add(m); return m; }), c = clock({ size: 0.85, color: '#8a63e8' }), wait = cue('cekaji'), row = cue('rada'), born = cue('narodi'); s.add(girl, woman, nest, c);
    s.hear(cue('zaklady'), 'kousky', 0.3).hear(wait, 'tikot', 0.6).hear(wait + 1.2, 'tikot', 0.6).hear(row, 'cink', 0.2);
    return s.shot((t) => {
      const g = smooth(wait - 0.2, row - 0.3, t), sw = smooth(0.45, 0.62, g); const z = mix(0.42, 1.0, smooth(0, 0.45, g)); [girl, woman].forEach((p, i) => { const w = i ? sw : 1 - sw; p.visible = w > 0.01; p.position.set(-2.55, mix(-1.05, -0.35, smooth(0, 0.45, g)), 0); p.scale.setScalar(z * mix(0.92, 1, w) * (i ? 1 : 1)); p.rotation.y = 0.3; alive(p, t, 1, { x: 0.6, y: 0.1, lift: bell(t, row + 0.3, 0.5) }); });
      nest.position.set(1.35, -0.2 + 0.04 * Math.sin(t * 1.4), 0); nest.scale.setScalar(pop(t, 0.3, 0.8)); const go = smooth(row - 0.1, len + 0.3, t);
      eggs.forEach((m, i) => { const u = m.userData, k = pop(t, cue('zaklady') - 0.4 + i * 0.035, 0.6), one = i === 3; m.position.copy(nest.position).add(u.p).add(V(0.03 * Math.sin(t * 2 + i), 0.03 * Math.cos(t * 1.7 + i), 0)); if (one) m.position.add(V(1.0 * go, 1.75 * go, 1.4 * go)); m.scale.setScalar(k * (one ? 1 + 2.1 * go : 1 - 0.35 * go)); m.material.userData.u.uPulse.value = one ? 0.6 * go : 0.12 + 0.12 * Math.sin(t * 1.5 + i); });
      c.position.set(3.75, 1.35, 0.2); c.scale.setScalar(0.85 * pop(t, wait - 0.35, 0.7)); c.userData.time(2 + 30 * g); c.rotation.y = -0.25;
      return [mix(11.6, 12.6, g), mix(-4, 4, t / len), 2, [0.2, 0, 0]];
    });
  },

  /** Továrna na spermie */
  tovarna(cue, len) {
    const s = stage('coral', { reach: 9, blur: 0.09, seed: 5 }), hopper = machine('#8a63e8', { size: 1.05, seed: 3 }), gears = [gear(0.62, '#ffb21f'), gear(0.45, '#23b5d8', 8)], belt = box(8.6, 0.24, 1.3, '#5b6480', 0.1), front = box(8.4, 1.7, 0.2, '#aab3c8', 0.1), rolls = Array.from({ length: 6 }, (_, i) => { const m = lathe([[0, -0.68], [0.24, -0.68], [0.28, -0.6], [0.28, 0.6], [0.24, 0.68], [0, 0.68]], '#cfd7e2', 24); m.rotation.x = Math.PI / 2; m.position.set(-2.6 + i * 1.45, -1.95, 0.2); s.add(m); return m; }), run = Array.from({ length: 7 }, (_, i) => { const m = sperm({ size: 0.62, seed: i }); s.add(m); return m; }), men = [{ ...FAMILY.dite, top: '#35c46a' }, FAMILY.tata, FAMILY.deda].map((o) => { const p = person(o); s.add(p); return p; }), pub = cue('puberty'), grown = cue('az'), old = cue('stari'), mil = cue('miliony');
    hopper.position.set(-2.95, -0.35, 0.1); gears[0].position.set(-2.5, 0.55, 0.95); gears[1].position.set(-1.7, 0.02, 0.98); belt.position.set(1.1, -1.55, 0.2); front.position.set(1.2, -2.5, -0.35); s.add(hopper, ...gears, belt, front); s.hear(0.2, 'zip', -0.4, 0.7).hear(pub, 'lup', 0.4).hear(grown, 'lup', 0.4).hear(old, 'lup', 0.4).hear(mil, 'kousky').hear(mil + 0.3, 'kousky', 0.4);
    return s.shot((t) => {
      const v = 1.25 + 1.6 * smooth(mil - 0.4, mil + 0.3, t), d = 1.25 * t + 1.6 * Math.max(0, t - mil); gears[0].rotation.z = -t * 1.8; gears[1].rotation.z = t * 2.5; hopper.scale.set(1 + 0.03 * Math.sin(t * 9), 1 - 0.03 * Math.sin(t * 9), 1); rolls.forEach((m) => { m.rotation.y = d * 3.4; });
      run.forEach((m, i) => { const x = ((d + i * 1.36) % 9.52) - 2.6; m.userData.swim(t * 0.8 + i + 0 * v); m.position.set(x, -1.12 + 0.05 * Math.sin(t * 5 + i * 2), 0.75); m.scale.setScalar(1.0 * smooth(-2.6, -1.9, x)); m.rotation.y = -0.1; m.rotation.z = 0.12; });
      // kluk, táta a děda zůstanou stát vedle sebe: pás jede celý život
      men.forEach((p, i) => { const k = pop(t, [pub - 0.45, grown - 0.2, old - 0.1][i], 0.7); p.scale.setScalar(Math.max(1e-4, [0.62, 0.78, 0.78][i] * k)); p.position.set([-0.35, 1.75, 3.95][i], [0.35, 0.75, 0.75][i], -1.1); p.visible = k > 0.01; alive(p, t, i, { x: -0.3, y: -0.4 }); });
      return [mix(11.8, 12.6, t / len), mix(-7, 6, t / len), 4, [0.1, 0.05, 0]];
    });
  },

  /** Čtyři spermie, ale jen jedno vajíčko se všemi zásobami */
  ctyri(cue, len) {
    const s = stage('coral', { reach: 9, blur: 0.1, seed: 6 }), a = duo({ radius: 1.2, color: '#cfd6ff', edge: '#ffffff' }), four = [0, 1, 2, 3].map((i) => { const m = sperm({ size: 1, seed: i }); s.add(m); return m; }), one = egg({ radius: 1.45 }), start = duo({ radius: 1.2, color: '#ffc9b8', edge: '#fff4ee' }), crumbs = [0, 1].map((i) => { const m = egg({ radius: 0.26, seed: i + 4 }); s.add(m); return m; }), bits = Array.from({ length: 22 }, (_, i) => { const m = orb(0.1 + 0.05 * (i % 3), ['#ffd23f', '#ff9a1f', '#ffe9a8'][i % 3], {}, 10); s.add(m); return m; }), men = cue('ctyri'), w = cue('vajicko'), just = cue('jedno'), keep = cue('necha'); const dot = orb(0.32, '#8a4cf0', {}, 14); s.add(a, one, start, dot);
    [0, 1, 2, 3].forEach((i) => s.hear(men + i * 0.12, 'lup', -0.6 + i * 0.08)); s.hear(just, 'zblunk', 0.4).hear(keep, 'kousky', 0.4).hear(cue('zasoby'), 'cink', 0.4);
    return s.shot((t) => {
      const k = smooth(men - 0.35, men + 0.25, t); a.position.set(-2.6, 0, 0); a.userData.split(0.75 * k); a.scale.setScalar(Math.max(1e-4, pop(t, 0, 0.7) * (1 - smooth(men - 0.05, men + 0.3, t)))); dot.position.copy(a.position); dot.scale.copy(a.scale);
      four.forEach((m, i) => { const p = pop(t, men - 0.05 + i * 0.12, 0.7); m.userData.swim(t + i); m.scale.setScalar(p); m.position.set(-2.35 + 0.3 * (i % 2) + 0.1 * Math.sin(t * 2 + i), 1.5 - i + 0.07 * Math.sin(t * 1.7 + i), 0.1); });
      const g = smooth(just - 0.2, just + 0.4, t); start.position.set(2.35, 0, 0); start.scale.setScalar(Math.max(1e-4, pop(t, w - 0.4, 0.7) * (1 - g))); one.position.set(2.35, 0.04 * Math.sin(t), 0); one.scale.setScalar(Math.max(1e-4, pop(t, just - 0.15, 0.8) * (1 + 0.05 * bell(t, keep + 0.75, 0.25)))); one.rotation.y = 0.3 * t;
      crumbs.forEach((m, i) => { m.position.set(4.2 + 0.1 * i, 0.55 - 1.0 * i, 0.4); m.scale.setScalar(pop(t, just + 0.25 + i * 0.12, 0.6) * (1 - 0.6 * smooth(keep + 0.4, len, t))); });
      bits.forEach((m, i) => { const at = keep - 0.35 + i * 0.03, u = smooth(at, at + 0.8, t), an = i * 2.4, R = mix(2.9, 0.8, u); m.position.set(2.35 + Math.cos(an) * R, Math.sin(an) * R, 0.9 * (1 - u) + 0.3); m.scale.setScalar(smooth(at - 0.25, at, t) * (1 - smooth(0.75, 1, u))); m.visible = u < 0.995 && t > at - 0.25; });
      return [mix(12.4, 12, t / len), mix(-6, 6, t / len), 3, [0.15, 0, 0]];
    });
  },

  /** Kopie, chybičky a starší táta */
  vek(cue, len) {
    const s = stage('coral', { reach: 9, blur: 0.09, seed: 7 }), rows = [0, 1, 2, 3].map((i) => { const d = dna({ n: 26, colors: ['#23b5d8', '#6d5cf0'], seed: 4 }); d.scale.setScalar(0.3); s.add(d); return d; }), hits = [[], [9], [9, 17], [9, 17, 4]], dads = [FAMILY.tata, { ...FAMILY.tata, hair: '#a9a3ab', brows: '#8f8a95', glasses: true }].map((o) => { const p = person(o); s.add(p); return p; }), kids = [FAMILY.dite, FAMILY.sestra].map((o) => { const p = person(o); s.add(p); return p; }), typo = cue('chybicka'), older = cue('starsi'), more = cue('vic'), dots = Array.from({ length: 13 }, (_, i) => { const m = orb(0.11, '#ff2f4f', {}, 10); s.add(m); return m; });
    [0, 1, 2].forEach((i) => s.hear(0.3 + i * 0.45, 'lup', -0.2 + i * 0.2)); s.hear(typo, 'chyba').hear(older - 0.2, 'svist').hear(cue('preda'), 'jiskry').hear(more, 'kousky');
    return s.shot((t) => {
      const out = smooth(older - 0.95, older - 0.25, t); rows.forEach((d, i) => { const k = pop(t, 0.05 + i * 0.45, 0.7); d.visible = out < 0.99; d.scale.setScalar(Math.max(1e-4, 0.36 * k * (1 - out))); d.position.set(0, 1.65 - i * 1.1, 0); d.userData.pose({ phase: t * 0.7 + i }); hits[i].forEach((h) => { const on = t > typo - 0.1 + (i - 1) * 0.18; d.userData.A.userData.paint(h, on ? '#ff2f4f' : d.userData.seq[h], on ? 0.7 + 0.4 * Math.sin(t * 6) : 0); d.userData.B.userData.paint(h, on ? '#ff2f4f' : d.userData.other[h], on ? 0.7 + 0.4 * Math.sin(t * 6) : 0); }); });
      dads.forEach((p, i) => { p.visible = out > 0.01; p.position.set(i ? 1.25 : -3.75, 0.1, -0.5); p.scale.setScalar(Math.max(1e-4, 0.86 * pop(t, older - 0.55 + (i ? 0.25 : 0), 0.7))); p.rotation.y = 0.3; alive(p, t, i, { x: 0.5, y: -0.25 }); });
      kids.forEach((p, i) => { p.visible = out > 0.01; p.position.set(i ? 3.85 : -1.35, -0.95, 0.5); p.scale.setScalar(Math.max(1e-4, 0.66 * pop(t, older - 0.15 + (i ? 0.25 : 0), 0.7))); p.rotation.y = -0.2; alive(p, t, i + 3, { x: -0.5, y: 0.3 }); });
      dots.forEach((m, i) => { const old = i > 2, j = old ? i - 3 : i, at = cue('preda') - 0.1 + j * (old ? 0.09 : 0.25), u = smooth(at, at + 0.75, t), a = V(old ? 2.0 : -3.0, 0.9, 0.8), b = old ? V(3.85 + (j % 4 - 1.5) * 0.42, 0.35 + Math.floor(j / 4) * 0.4, 0.6) : V(-1.35 + (j - 1) * 0.42, 0.35, 0.6); m.position.copy(a).lerp(b, u).add(V(0, 0.9 * Math.sin(Math.PI * u) + 0.04 * Math.sin(t * 3 + i), 0)); m.scale.setScalar(smooth(at - 0.1, at + 0.15, t) * (1 + 0.35 * bell(t, more + 0.2, 0.25))); m.visible = t > at - 0.1; m.material.userData.u.uPulse.value = 0.5; });
      return [mix(12.2, 12.8, out), mix(-5, 5, t / len), 3, [0, 0.05, 0]];
    });
  },
});
