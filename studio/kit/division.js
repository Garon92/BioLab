import { duo, xchrom } from './bio.js';
import { group, mix, smooth } from './shapes.js';

/** Dvojice chromozomů do dělící se buňky: dlouhá a krátká, teplé barvy od mámy, studené od táty */
export const SET = [
  { kin: 'mamaBabicka', length: 1.25, pair: 0, mum: true, seed: 2 },
  { kin: 'tataDeda', length: 1.25, pair: 0, mum: false, seed: 2 },
  { kin: 'mamaDeda', length: 0.78, pair: 1, mum: true, seed: 4 },
  { kin: 'tataBabicka', length: 0.78, pair: 1, mum: false, seed: 4 },
];

/**
 * Chromozom, jehož dvě poloviny se dají rozvést. pose({ x, y, z, turn, size, open, apart, axis, lead, half }):
 * open 0…1 = z tyčky je X, apart = jak daleko od sebe poloviny jsou podél osy axis (úhel), lead = prohnutí tažením za střed,
 * half = [viditelnost levé, pravé].
 */
export function traveller(o, shape = {}) {
  const c = xchrom({ radius: 0.155, waist: 0.44, detail: 0.5, ...o, ...shape }), u = c.userData, w = 0.5 - u.waist;
  const pose = ({ x = 0, y = 0, z = 0, turn = 0, size = 1, open = 1, apart = 0, axis = 0, lead = 0, half = [1, 1], tilt = 0 }) => {
    c.position.set(x, y, z); c.rotation.set(tilt, 0, turn); c.scale.setScalar(Math.max(1e-4, size));
    u.halves.forEach((h, i) => {
      const side = i ? 1 : -1, a = axis - turn, joined = 0.42;
      // přitisknuté poloviny se prohýbají od sebe, rozváděné naopak: střed jede napřed a ramena za ním
      u.bend(i, mix(-side * joined * open, side * 0.62 * Math.cos(a), lead));
      const touch = side * (0.5 * joined * u.length * Math.sin(Math.PI * u.waist) + u.radius * 0.5) * open * (1 - lead);
      h.position.set(touch + side * Math.cos(a) * apart, side * Math.sin(a) * apart - 0 * w, side * -0.03 * (1 - open)); h.scale.setScalar(Math.max(1e-4, half[i])); h.visible = half[i] > 0.01 && (i === 0 || open > 0.002 || apart > 0.002);
    });
  };
  c.userData = { ...u, pose, ...o };
  return c;
}
export { duo, group, smooth };
