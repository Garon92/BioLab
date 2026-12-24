/** Opakovatelná náhoda a šum na procesoru: stejný film musí vyjít pokaždé stejně. */
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Haltonova posloupnost: vzorky rovnoměrně pokryjí plochu, takže stačí méně průchodů. */
export function halton(i, base) {
  let f = 1, r = 0;
  for (let n = i + 1; n > 0; n = Math.floor(n / base)) { f /= base; r += f * (n % base); }
  return r;
}

const hash = (x, y, z) => {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(z | 0, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
const fade = (t) => t * t * t * (t * (t * 6 - 15) + 10);
const lerp = (a, b, t) => a + (b - a) * t;

/** Hladký šum −1…1 */
export function noise3(x, y, z) {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z);
  const u = fade(x - i), v = fade(y - j), w = fade(z - k);
  const at = (a, b, c) => hash(i + a, j + b, k + c);
  return 2 * lerp(lerp(lerp(at(0, 0, 0), at(1, 0, 0), u), lerp(at(0, 1, 0), at(1, 1, 0), u), v),
    lerp(lerp(at(0, 0, 1), at(1, 0, 1), u), lerp(at(0, 1, 1), at(1, 1, 1), u), v), w) - 1;
}

/** Kulaté hrbolky jako popcorn: každý bod prostoru patří nejbližší kuličce; 1 = vrchol hrbolku, 0 = spára */
export function lumps(x, y, z) {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z);
  let sum = 0, w = 0;
  for (let dx = -1; dx < 2; dx++) for (let dy = -1; dy < 2; dy++) for (let dz = -1; dz < 2; dz++) {
    const X = i + dx, Y = j + dy, Z = k + dz;
    const d = (X + 0.5 + (hash(X, Y, Z) - 0.5) * 0.7 - x) ** 2 + (Y + 0.5 + (hash(Y + 57, Z, X) - 0.5) * 0.7 - y) ** 2 + (Z + 0.5 + (hash(Z, X + 131, Y) - 0.5) * 0.7 - z) ** 2;
    const e = Math.exp(-14 * d); // měkké maximum: spáry mezi kuličkami nejsou ostré
    sum += e * Math.sqrt(Math.max(0, 1 - d * 1.15)); w += e;
  }
  return w ? sum / w : 0;
}
