import { Set3D } from '../engine.js';
import { motes } from './fx.js';
import { blinks } from './person.js';

/** Pastelová pozadí podle náhledovek kapitol */
export const PAL = {
  peach: { tint: '#ffd9b8', back: ['#fff3e4', '#ffd7b0', '#f7b79a'], dust: '#fff0dc' },
  mint: { tint: '#9fe6d6', back: ['#e6fbf4', '#a9ecdc', '#6fd3c9'], dust: '#eafff9' },
  lilac: { tint: '#b9a4f2', back: ['#efe6ff', '#cbb8f7', '#a68df0'], dust: '#f6ecff' },
  rose: { tint: '#f7b4c6', back: ['#ffeaf0', '#fbc3d2', '#ef9fb8'], dust: '#ffe6ee' },
  sky: { tint: '#a9cdf7', back: ['#e8f3ff', '#b9d8fb', '#8fb9f2'], dust: '#e6f1ff' },
  lemon: { tint: '#ffe7a6', back: ['#fffbe8', '#ffeaa8', '#f8cd78'], dust: '#fff8e0' },
  coral: { tint: '#f9bdb0', back: ['#ffece6', '#fcc7bb', '#ef9da0'], dust: '#ffeee6' },
  leaf: { tint: '#cfe8c0', back: ['#f6fbe9', '#d6efc9', '#a9d8a8'], dust: '#fbfff0' },
  blood: { tint: '#ff9d9d', back: ['#ffd9d6', '#fba1a4', '#e2626f'], dust: '#ffd9d6' },
  dusk: { tint: '#7f86dc', back: ['#c3c8ff', '#8b90e6', '#5b5fc0'], dust: '#e4e7ff' },
};

/** Krátká záře kolem času at */
export const bell = (t, at, w = 0.3) => Math.exp(-(((t - at) / w) ** 2));

/**
 * Scéna s pastelovým pozadím a prachem. s.shot(t => [vzdálenost, vodorovně°, svisle°, cíl, ostrost]) hýbe věcmi a vrací kameru,
 * s.hear(čas, zvuk, strana, hlasitost) přidá zvuk.
 */
export function stage(pal, { fov = 26, blur = 0.11, reach = 7, seed = 1, n = 30, quality, ...rest } = {}) {
  const { dust, ...look } = PAL[pal], s = new Set3D({ ...look, fov, reach, ...rest });
  const air = n && motes({ color: dust, box: [8, 4.4, 2.5], center: [0, 0, -4], seed, n });
  if (air) s.scene.add(air);
  Object.assign(s, {
    aperture: blur, sounds: [], ...(quality && { quality }),
    add: (...o) => (s.scene.add(...o), o[0]),
    hear: (t, kind, pan = 0, gain = 1) => { s.sounds.push({ t, kind, pan, gain }); return s; },
    shot(fn) {
      s.play = (t) => {
        air?.userData.drift(t);
        const [dist, yaw = 0, pitch = 0, at = [0, 0, 0], focus] = fn(t);
        s.aim(dist, yaw, pitch, at); if (focus) s.focus = focus;
      };
      return s;
    },
  });
  return s;
}

/** Postavička žije: mrká, dýchá, jemně se kývá; gaze = kam se dívá (x, y, lift obočí, tilt náklon, sad smutná pusa) */
export function alive(p, t, seed, gaze = {}, nod = 0) {
  const u = p.userData;
  u.look({ x: gaze.x ?? 0, y: gaze.y ?? 0, blink: gaze.shut ?? blinks(t, seed), lift: gaze.lift ?? 0, sad: gaze.sad ?? 0 });
  u.head.rotation.set(0.03 * Math.sin(t * 1.1 + seed * 2) + nod, (gaze.x ?? 0) * 0.22 + 0.03 * Math.sin(t * 0.8 + seed), 0.035 * Math.sin(t * 0.9 + seed * 3) + (gaze.tilt ?? 0));
  u.torso.scale.set(1 + 0.008 * Math.sin(t * 2 + seed), 1, 1 + 0.014 * Math.sin(t * 2 + seed));
}
