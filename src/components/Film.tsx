import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type MouseEvent, type PointerEvent } from 'react';
import type { ChapterMeta } from '@/content/chapters';
import { chapterCover } from '@/content/covers';
import type { FilmDef, FilmScene } from '@/films';
import { usePersistentState } from '@/lib/hooks';
import { randomSeed } from '@/lib/random';
import { chapterHref, openChapter } from '@/lib/route';
import { Button } from './controls';
import { Icon } from './Icon';
import { Term } from './Term';

/** Jak dlouho obraz při přehrávání zůstane: čas na větu i na pohyb v obraze. */
export const sceneMs = (say: string) => 2400 + say.split(/\s+/).length * 380;
/** Jak dlouho trvá celý film. */
export const filmMs = (scenes: readonly FilmScene[]) => scenes.reduce((ms, { say }) => ms + sceneMs(say), 0);

/** Přehrávání přejde i do dalšího filmu: jednou po „Další film“, nebo pořád po „Pustit všechny filmy“. */
let carry: 'once' | 'all' | null = null;
const newTab = (e: MouseEvent) => e.metaKey || e.ctrlKey || e.shiftKey || e.altKey;
/** Klepnutí na odkaz film rovnou rozjede, */
export const playFilm = (e: MouseEvent) => { if (!newTab(e)) carry = 'once'; };
/** … nebo i všechny další po něm. */
export const playAllFilms = (e: MouseEvent) => { if (!newTab(e)) carry = 'all'; };

function useCzechVoice(): SpeechSynthesisVoice | null {
  const [voice, setVoice] = useState<SpeechSynthesisVoice | null>(null);
  useEffect(() => {
    if (!('speechSynthesis' in window)) return;
    const find = () => {
      const czech = speechSynthesis.getVoices().filter((v) => /^cs/i.test(v.lang));
      // hlas uložený v zařízení funguje i bez internetu
      setVoice(czech.find((v) => v.localService) ?? czech[0] ?? null);
    };
    find();
    speechSynthesis.addEventListener?.('voiceschanged', find);
    return () => speechSynthesis.removeEventListener?.('voiceschanged', find);
  }, []);
  return voice;
}

interface Saved { chapter: string; i: number; seed: number; taps: number[] }

/** Kde čtenář film opustil přes „Chci vědět víc“. Odkaz „Film“ z textu ho vrátí na stejný obraz. */
let paused: Saved | null = null;

/** Film kapitoly: obrazy s jednou větou. Klepnutí na obraz, šipky i přejetí prstem jdou dál. */
export function Film({ meta, film, next, onEnd }: { meta: ChapterMeta; film: FilmDef; next: ChapterMeta | null; onEnd: () => void }) {
  const { scenes, Stage } = film;
  const last = scenes.length; // za posledním obrazem je karta s dalším filmem
  // po návratu z textu kapitoly film pokračuje tam, kde skončil
  const [saved] = useState<Saved | null>(() => {
    const own: Saved | null = history.state?.film ?? (carry === null ? paused : null);
    return own?.chapter === meta.id ? own : null;
  });
  const [seed] = useState(() => saved?.seed ?? randomSeed());
  const [i, setI] = useState(() => Math.min(saved?.i ?? 0, last));
  const [taps, setTaps] = useState<number[]>(() => saved?.taps ?? scenes.map(() => 0));
  const [playing, setPlaying] = useState(() => carry !== null && !saved);
  useEffect(() => { if (carry === 'once') carry = null; }, []);
  const [loud, setLoud] = usePersistentState('biolab.loud', false);
  const voice = useCzechVoice();
  const scene = scenes[i];
  const say = scene?.say ?? 'To je celé.';
  const root = useRef<HTMLElement>(null);

  useEffect(() => {
    try {
      history.replaceState({ ...history.state, film: { chapter: meta.id, i, seed, taps } satisfies Saved }, '');
    } catch { /* bez historie se film po návratu jen pustí od začátku */ }
  }, [meta.id, i, seed, taps]);

  const go = useCallback((to: number) => {
    setPlaying(false);
    carry = null;
    setI(Math.max(0, Math.min(last, to)));
  }, [last]);

  const openNext = useCallback((keepPlaying: boolean) => {
    if (!next) carry = null;
    else if (keepPlaying && carry === null) carry = 'once';
    openChapter(next?.id ?? 'uvod');
  }, [next]);

  const finish = useRef(onEnd);
  finish.current = onEnd;
  useEffect(() => {
    if (i === last) finish.current();
  }, [i, last]);

  // čtení nahlas a posun na další obraz
  useEffect(() => {
    let timer = 0;
    const forward = () => {
      if (i < last) setI(i + 1);
      else {
        setPlaying(false);
        if (carry === 'all' && next) openNext(true);
      }
    };
    const speaking = loud && voice && i < last;
    if (speaking) {
      const started = performance.now();
      const words = new SpeechSynthesisUtterance(say);
      words.voice = voice;
      words.lang = voice.lang;
      // obraz nezmizí dřív, než stihne dohrát pohyb
      if (playing) words.onend = () => { timer = window.setTimeout(forward, Math.max(1000, 3200 - (performance.now() - started))); };
      speechSynthesis.cancel();
      speechSynthesis.speak(words);
      return () => {
        words.onend = null;
        window.clearTimeout(timer);
        speechSynthesis.cancel();
      };
    }
    if (playing) timer = window.setTimeout(forward, i < last ? sceneMs(say) : 2600);
    return () => window.clearTimeout(timer);
  }, [i, last, loud, next, openNext, playing, say, voice]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || document.querySelector('dialog[open]')) return;
      if (e.target instanceof Element && e.target.closest('input, select, textarea, [contenteditable]')) return;
      if (e.key === 'ArrowRight') go(i + 1);
      else if (e.key === 'ArrowLeft') go(i - 1);
      else return;
      e.preventDefault();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [go, i]);

  const from = useRef<number | null>(null);
  const press = (e: PointerEvent) => { from.current = e.button === 0 ? e.clientX : null; };
  const release = (e: PointerEvent) => {
    if (from.current === null) return;
    const dx = e.clientX - from.current;
    from.current = null;
    if (i < last) go(dx > 40 ? i - 1 : i + 1);
    else if (dx > 40) go(i - 1);
  };

  const stage = useMemo(() => <Stage i={Math.min(i, last - 1)} taps={taps} seed={seed} />, [Stage, i, last, taps, seed]);

  return (
    <section className="bl-film" ref={root} aria-label={`Film: ${meta.title}`}>
      <div className="bl-film__bars" role="group" aria-label="Obrazy filmu">
        {scenes.map((_, k) => (
          <button key={k} type="button" aria-label={`Obraz ${k + 1} z ${last}`} aria-current={k === i || undefined}
            data-done={k < i || undefined} onClick={() => go(k)}>
            <i data-run={k === i && playing && !(loud && voice) ? '' : undefined} style={{ '--ms': `${sceneMs(scenes[k].say)}ms` } as CSSProperties} />
          </button>
        ))}
      </div>

      <div className="bl-film__screen" onPointerDown={press} onPointerUp={release} onPointerCancel={() => { from.current = null; }}
        data-end={i === last || undefined}>
        <svg className="bl-film__stage" viewBox="0 0 400 300" aria-hidden="true">{stage}</svg>
        {voice && (
          <button type="button" className="bl-film__loud" aria-label="Číst nahlas" title="Číst nahlas" aria-pressed={loud}
            onPointerDown={(e) => e.stopPropagation()} onPointerUp={(e) => e.stopPropagation()} onClick={() => setLoud(!loud)}>
            <Icon name="volume" size={19} />
          </button>
        )}
        <div className="bl-film__terms">
          {scene?.terms?.map(([id, label]) => (
            <span key={id} onPointerDown={(e) => e.stopPropagation()} onPointerUp={(e) => e.stopPropagation()}><Term id={id}>{label}</Term></span>
          ))}
        </div>
        {i === last && (
          <a className="bl-film__next" href={chapterHref(next?.id ?? 'uvod')} onPointerDown={(e) => e.stopPropagation()} onPointerUp={(e) => e.stopPropagation()}
            onClick={(e) => {
              if (newTab(e)) return;
              e.preventDefault();
              openNext(playing);
            }}>
            {next && chapterCover(next.id) && <img src={chapterCover(next.id)} alt="" width="612" height="247" />}
            <span>{next ? 'Další film' : 'Tohle byl poslední film'}</span>
            <strong>{next?.title ?? 'Zpátky na kapitoly'}<Icon name="arrowRight" size={20} strokeWidth={2.4} /></strong>
          </a>
        )}
      </div>

      {/* všechny věty leží na sobě: místo drží ta nejdelší a ovládání pod nimi se nehýbe */}
      <div className="bl-film__say" aria-hidden="true">
        {scenes.map((s, k) => <p key={k} data-on={k === i || undefined}>{s.say}</p>)}
        <p data-on={i === last || undefined}>To je celé.</p>
      </div>
      <p className="visually-hidden" aria-live="polite">{say}</p>

      <div className="bl-film__bar">
        <div className="bl-film__act">
          {scenes.map((s, k) => s.act && (
            <Button key={k} icon="flask" data-on={k === i || undefined} tabIndex={k === i ? undefined : -1} aria-hidden={k !== i || undefined}
              onClick={() => {
                setPlaying(false);
                carry = null;
                setTaps((all) => all.map((n, at) => (at === k ? n + 1 : n)));
              }}>
              {s.act}
            </Button>
          ))}
        </div>
        <div className="bl-film__controls">
          <Button iconOnly icon="arrowLeft" aria-label="Předchozí obraz" disabled={i === 0} onClick={() => go(i - 1)} />
          <Button className="bl-film__play" variant="primary" icon={playing ? 'pause' : i === last ? 'restart' : 'play'} reserve={['Přehrát', 'Pauza', 'Znovu']}
            onClick={() => {
              if (playing) return go(i);
              if (i === last) {
                setI(0);
                setTaps(scenes.map(() => 0));
              }
              setPlaying(true);
            }}>
            {playing ? 'Pauza' : i === last ? 'Znovu' : 'Přehrát'}
          </Button>
          <Button iconOnly icon="arrowRight" aria-label="Další obraz" disabled={i === last} onClick={() => go(i + 1)} />
        </div>
        <a className="bl-btn bl-film__more" href={chapterHref(meta.id, scene?.see ?? '')} onClick={() => { paused = { chapter: meta.id, i, seed, taps }; }}
          onPointerEnter={() => void meta.load().catch(() => {})} onFocus={() => void meta.load().catch(() => {})}>
          Chci vědět víc<Icon name="arrowDown" size={17} />
        </a>
      </div>

      <h2 className="visually-hidden">Přepis filmu</h2>
      <ol className="visually-hidden bl-film__script">{scenes.map((s, k) => <li key={k}>{s.say}</li>)}</ol>
    </section>
  );
}
