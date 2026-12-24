import { Set3D } from '../engine.js';
import * as K from '../kit/look.js';

/** Zkušební ateliér: jeden model na jednom pozadí (?model=chromozom) */
export default async function ({ query }) {
  const make = K[query.get('model') ?? 'chromozom'];
  const set = make();
  return { fps: 30, duration: 10, shotsAt: () => [{ set, weight: 1 }] };
}
export { Set3D };
