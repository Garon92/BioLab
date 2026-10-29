/**
 * Společný model rozplétání pro 3D šroubovici i náhradní 2D žebřík (bez three.js, ať ho
 * náhradní žebřík nemusí načítat).
 */

/** šířka přechodu (v párech bází), na které se vlákna za vidličkou rozestoupí */
export const SPREAD_W = 5;

function clamp01(x: number): number {
  return x < 0 ? 0 : x > 1 ? 1 : x;
}

/**
 * Poloha „vidličky“ (v pořadí párů) pro rozplétání 0–1. Na 100 % musí být i poslední pár
 * (s = n − 1) za celou šířkou rozestupu SPREAD_W, jinak by vlákna dole zůstala u sebe jako „U“.
 */
export function unzipFork(u: number, n: number): number {
  return -3 + clamp01(u) * (n + 7.5);
}

/** 0 = vlákna u sebe, 1 = úplně rozestoupená (pár v pořadí s při dané poloze vidličky) */
export function spreadAt(fork: number, s: number): number {
  const t = clamp01((fork - s - 0.5) / SPREAD_W);
  return t * t * (3 - 2 * t);
}
