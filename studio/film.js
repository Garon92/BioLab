import { clamp, smooth } from './kit/shapes.js';

const plain = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]/g, '');

/** Střih přijde o chvilku dřív než věta, aby oko stihlo novou scénu */
const LEAD = 0.32;

/** Časy z textu, dokud není namluveno: asi 13 písmen za sekundu */
export function guessTiming(text, { lead = 1, between = 0.32 } = {}) {
  let t = lead;
  const scenes = text.map(({ id, say, after = 0.8 }) => {
    const start = t, words = [];
    say.forEach((line, i) => {
      line.split(' ').forEach((w) => { const d = 0.09 + w.length / 15; words.push([w, t, t + d]); t += d; });
      t += i < say.length - 1 ? between : 0;
    });
    const end = t;
    t += after;
    return { id, start, end, words };
  });
  return { scenes, total: t };
}

/** Film = text a záběry. S parametrem hlas se řídí namluvenými časy, jinak odhadem z délky slov. */
export const film = (text, shots) => async ({ query }) => {
  let timing = guessTiming(text);
  if (query.get('hlas')) try { timing = await (await fetch(`/studio/out/${query.get('hlas')}/casy.json`)).json(); } catch { console.info('hlas ještě není, časy jsou odhad'); }
  return compose({ timing, shots });
};

/**
 * Složí film ze záběrů podle časů hlasu. Střihy se prolnou.
 * @param shots { id: (cue, trvání) => Set3D }; set.play(t) dostává čas od začátku záběru
 */
export function compose({ timing, shots, fps = 30, blend = 0.45 }) {
  const list = timing.scenes.map((s, i) => {
    const from = i ? s.start - LEAD : 0, to = i < timing.scenes.length - 1 ? timing.scenes[i + 1].start - LEAD : timing.total;
    /** Kdy zazní slovo (začátek slova stačí, nth = kolikáté); konec = konec věty */
    const cue = (word, nth = 1) => {
      if (word === 'konec') return s.end - from;
      const hits = s.words.filter(([w]) => plain(w).startsWith(plain(word)));
      if (!hits.length) throw new Error(`${s.id}: slovo „${word}“ v komentáři není`);
      return hits[Math.min(hits.length, nth) - 1][1] - from;
    };
    return { id: s.id, from, to, cue, set: null, make: shots[s.id] };
  });
  const setOf = (s) => (s.set ??= s.make(s.cue, s.to - s.from));
  return {
    fps, duration: timing.total, shots: list,
    shotsAt(t) {
      const live = [];
      list.forEach((s, i) => {
        const a = i ? smooth(s.from - blend / 2, s.from + blend / 2, t) : 1, b = i < list.length - 1 ? 1 - smooth(s.to - blend / 2, s.to + blend / 2, t) : 1;
        const w = clamp(Math.min(a, b));
        if (w > 0.002) { const set = setOf(s); set.onUpdate = (x) => set.play(x - s.from); live.push({ set, weight: w }); }
      });
      return live;
    },
    /** Zvuky ze všech záběrů v čase filmu */
    sounds: () => list.flatMap((s) => (setOf(s).sounds ?? []).map((x) => ({ ...x, t: Math.max(0, s.from + x.t) }))).sort((a, b) => a.t - b.t),
    /** Záběry, které už nebudou potřeba, uvolní paměť grafiky */
    drop(t) { list.forEach((s) => { if (s.set && s.to + 1 < t) { s.set.scene.traverse((o) => { o.geometry?.dispose(); [o.material].flat().forEach((m) => m?.dispose()); }); s.set = null; } }); },
  };
}
