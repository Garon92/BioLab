import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type MouseEvent } from 'react';
import dna from '@/assets/dna.webp';
import type { ChapterId, ChapterMeta } from '@/content/chapters';
import { chapterCover } from '@/content/covers';
import { filmFile, type FilmDef } from '@/films';
import { usePersistentState } from '@/lib/hooks';
import { chapterHref, openChapter } from '@/lib/route';
import { Button } from './controls';
import { openDemo } from './Figure';
import { filmVideo, insertFilm, playVideo } from './filmVideo';
import { Icon } from './Icon';

/** Jak se má otevřít další film: rozjet hned (play) a po něm sám i všechny další (all). */
let start: { chapter: ChapterId; play: boolean; all: boolean } | null = null;
const newTab = (e: MouseEvent) => e.metaKey || e.ctrlKey || e.shiftKey || e.altKey;

/** Klepnutí na odkaz film rovnou rozjede. Musí to být hned v klepnutí, později už by ho iPhone se zvukem nepustil. */
function begin(chapter: ChapterId, all: boolean) {
  start = { chapter, play: true, all };
  const v = insertFilm(chapter);
  v.currentTime = 0;
  playVideo();
}
export const playFilm = (e: MouseEvent, id: ChapterId, all = false) => { if (!newTab(e)) begin(id, all); };

interface Saved { chapter: string; t: number; over: boolean }
/** Kde čtenář film opustil. Odkaz „Film“ z textu kapitoly ho vrátí na stejné místo. */
let paused: Saved | null = null;

const length = (seconds: number) => `${Math.floor(seconds / 60)}:${String(Math.round(seconds % 60)).padStart(2, '0')}`;

/** Film kapitoly: video s komentářem. Klepnutí na obraz ho pustí nebo zastaví, šipky přeskakují mezi obrazy. */
export function Film({ meta, film, next, onEnd }: { meta: ChapterMeta; film: FilmDef; next: ChapterMeta | null; onEnd: () => void }) {
  const { scenes, seconds } = film;
  const last = scenes.length - 1;
  const [{ play, all }] = useState(() => (start?.chapter === meta.id ? start : { play: false, all: false }));
  // „Všechny za sebou“ platí i po odskoku do textu téhle kapitoly, ale ne pro film, který si čtenář otevře sám
  useEffect(() => { start = all ? { chapter: meta.id, play: false, all } : null; }, [all, meta.id]);
  // po návratu z textu film čeká tam, kde skončil
  const [saved] = useState<Saved | null>(() => {
    const own: Saved | null = play ? null : (history.state?.film ?? paused);
    return own?.chapter === meta.id ? own : null;
  });
  const [t, setT] = useState(saved?.t ?? 0);
  const [playing, setPlaying] = useState(play);
  const [waiting, setWaiting] = useState(false);
  const [failed, setFailed] = useState(false);
  const [over, setOver] = useState(saved?.over ?? false);
  const [captions, setCaptions] = usePersistentState('biolab.captions', false);
  const [muted, setMuted] = usePersistentState('biolab.muted', false);
  const host = useRef<HTMLDivElement>(null);
  // kousek dopředu: při skoku na začátek obrazu smí prohlížeč zastavit o snímek dřív
  const i = Math.max(0, scenes.filter((s) => t + 0.06 >= s.at).length - 1);
  const scene = scenes[i];

  // přehrávač patří všem filmům: stránka si ho jen půjčí a poslouchá, co dělá
  useLayoutEffect(() => {
    const v = insertFilm(meta.id);
    host.current!.append(v);
    if (play) {
      if (v.paused) playVideo();
    } else {
      v.pause();
      v.currentTime = saved?.t ?? 0;
    }
    const own = () => v.dataset.film === meta.id;
    const events: Partial<Record<keyof HTMLMediaElementEventMap, () => void>> = {
      play: () => { setPlaying(true); setOver(false); setFailed(false); },
      playing: () => setWaiting(false),
      pause: () => { setPlaying(false); setWaiting(false); },
      waiting: () => setWaiting(true),
      seeked: () => { setT(v.currentTime); setWaiting(false); },
      timeupdate: () => setT(v.currentTime),
      ended: () => setOver(true),
      error: () => { if (v.error) { setFailed(true); setPlaying(false); } },
    };
    const list = Object.entries(events).map(([name, run]) => [name, () => { if (own()) run(); }] as const);
    for (const [name, run] of list) v.addEventListener(name, run);
    // prohlížeč klepnutí mezitím mohl zapomenout; tlačítko pak musí nabídnout Přehrát
    const check = window.setTimeout(() => setPlaying(!v.paused), 400);
    return () => {
      window.clearTimeout(check);
      for (const [name, run] of list) v.removeEventListener(name, run);
      if (own()) v.pause();
    };
  }, [meta.id, play, saved]);

  useEffect(() => { filmVideo().muted = muted; }, [muted]);
  useEffect(() => {
    const track = filmVideo().textTracks[0];
    if (track) track.mode = captions || muted ? 'showing' : 'disabled';
  }, [captions, muted]);
  // co hraje, ukáže i zamčený telefon a sluchátka
  useEffect(() => {
    if ('mediaSession' in navigator) navigator.mediaSession.metadata = new MediaMetadata({ title: meta.title, artist: 'BioLab', artwork: [{ src: filmVideo().poster }] });
  }, [meta]);

  const remember = useCallback(() => {
    const v = filmVideo();
    if (v.dataset.film === meta.id) paused = { chapter: meta.id, t: v.currentTime, over };
  }, [meta.id, over]);
  useEffect(() => {
    remember();
    try {
      history.replaceState({ ...history.state, film: paused }, '');
    } catch { /* bez historie se film po návratu jen pustí od začátku */ }
  }, [remember, i, playing]);

  // z celé obrazovky se vyskočí, až když po filmu nepřijde další
  useEffect(() => () => {
    window.setTimeout(() => { if (document.fullscreenElement && !document.querySelector('.bl-film')) void document.exitFullscreen(); });
  }, []);

  const finish = useRef(onEnd);
  finish.current = onEnd;
  useEffect(() => { if (over) finish.current(); }, [over]);

  const openNext = useCallback(() => {
    if (next) begin(next.id, all);
    openChapter(next?.id ?? 'uvod');
  }, [all, next]);
  useEffect(() => {
    if (!over || !all || !next || saved?.over) return;
    const timer = window.setTimeout(openNext, 2600);
    return () => window.clearTimeout(timer);
  }, [all, next, openNext, over, saved]);

  const go = useCallback((to: number) => {
    const v = filmVideo();
    if (to > last) {
      v.pause();
      setOver(true);
      return;
    }
    setOver(false);
    v.currentTime = scenes[Math.max(0, to)].at;
    setT(v.currentTime);
  }, [last, scenes]);
  // zpátky skočí na začátek obrazu, a když od něj neutekly ani dvě sekundy, na předchozí
  const back = useCallback(() => go(over ? last : t - scene.at > 2 ? i : i - 1), [go, i, last, over, scene, t]);
  const forward = useCallback(() => go(over ? last : i + 1), [go, i, last, over]);

  const toggle = useCallback(() => {
    const v = filmVideo();
    if (over) {
      setOver(false);
      v.currentTime = 0;
      playVideo();
    } else if (v.paused) {
      if (v.error) v.load();
      playVideo();
    } else v.pause();
  }, [over]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || document.querySelector('dialog[open]')) return;
      const on = e.target instanceof Element ? e.target : null;
      if (on?.closest('input, select, textarea, [contenteditable]')) return;
      if (e.key === 'ArrowRight') forward();
      else if (e.key === 'ArrowLeft') back();
      // mezerník na tlačítku patří tlačítku
      else if (e.key === ' ' && !on?.closest('button, a, summary')) toggle();
      else return;
      e.preventDefault();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [back, forward, toggle]);

  const wide = () => {
    const v = filmVideo() as HTMLVideoElement & { webkitEnterFullscreen?: () => void };
    if (document.fullscreenElement) void document.exitFullscreen();
    // na iPhonu umí na celou obrazovku jen samotné video
    else if (!document.fullscreenEnabled) v.webkitEnterFullscreen?.();
    // celá stránka, ne jen tenhle film: další v řadě tak zůstane taky přes celou obrazovku
    else void document.documentElement.requestFullscreen()
      .then(() => (screen.orientation as ScreenOrientation & { lock?: (to: string) => Promise<void> }).lock?.('landscape'))
      .catch(() => {});
  };

  const preload = () => void meta.load().catch(() => {});
  const tryIt = { href: chapterHref(meta.id, film.demo), onClick: (e: MouseEvent) => { if (!newTab(e)) { remember(); openDemo(`${meta.id}--${film.demo}`); } }, onPointerEnter: preload, onFocus: preload };
  const state = failed ? 'failed' : over ? 'over' : playing ? 'playing' : 'paused';

  return (
    <section className="bl-film" aria-label={`Film: ${meta.title}`} data-state={state}>
      <div className="bl-film__screen">
        <div className="bl-film__host" ref={host} onClick={toggle} />
        {waiting && playing && <span className="bl-film__wait" role="status"><span className="visually-hidden">Film se načítá</span></span>}
        {state === 'paused' && (
          <button type="button" className="bl-film__big" onClick={toggle}>
            <Icon name="play" size={44} />
            <span className="visually-hidden">Přehrát film</span>
            {t < 0.1 && <span className="bl-film__length" aria-label={`Délka ${Math.round(seconds)} sekund`}>{length(seconds)}</span>}
          </button>
        )}
        {state === 'failed' && (
          <div className="bl-film__failed" role="alert">
            <p>Film se nestáhl. Bez internetu zůstává text s pokusy.</p>
            <Button icon="restart" onClick={toggle}>Zkusit znovu</Button>
          </div>
        )}
        {state === 'over' && (
          <div className="bl-film__end">
            <a className="bl-film__tile" {...tryIt}>
              <span className="bl-film__art"><img src={chapterCover(meta.id) ?? filmFile(meta.id, 'jpg')} alt="" width="612" height="247" /><Icon name="flask" size={22} /></span>
              <strong>Zkus si to</strong>
            </a>
            <a className="bl-film__tile bl-film__next" href={chapterHref(next?.id ?? 'uvod')} data-soon={(all && next && !saved?.over) || undefined}
              onClick={(e) => {
                if (newTab(e)) return;
                e.preventDefault();
                openNext();
              }}>
              <span className="bl-film__art"><img src={next ? chapterCover(next.id) : dna} alt="" width="612" height="247" /><Icon name={next ? 'play' : 'grid'} size={20} /></span>
              <strong>{next ? <><span className="visually-hidden">Další film: </span>{next.title}</> : 'Zpátky na kapitoly'}<Icon name="arrowRight" size={19} strokeWidth={2.4} /></strong>
            </a>
          </div>
        )}
      </div>

      <div className="bl-film__bars" role="group" aria-label="Obrazy filmu">
        {scenes.map((s, k) => {
          const to = scenes[k + 1]?.at ?? seconds;
          const part = over || k < i ? 1 : k > i ? 0 : Math.min(1, Math.max(0, (t - s.at) / (to - s.at)));
          return (
            <button key={s.id} type="button" aria-label={`Obraz ${k + 1} z ${last + 1}`} aria-current={(k === i && !over) || undefined} onClick={() => go(k)}>
              <i><b style={{ '--part': part } as CSSProperties} /></i>
            </button>
          );
        })}
      </div>

      <div className="bl-film__bar">
        <div className="bl-film__sound">
          <Button iconOnly icon="captions" aria-label="Titulky" title="Titulky" aria-pressed={captions} onClick={() => setCaptions(!captions)} />
          <Button iconOnly icon={muted ? 'mute' : 'volume'} aria-label="Ztlumit" title="Ztlumit" aria-pressed={muted} onClick={() => setMuted(!muted)} />
          <Button iconOnly icon="expand" aria-label="Celá obrazovka" title="Celá obrazovka" onClick={wide} />
        </div>
        <div className="bl-film__controls">
          <Button iconOnly icon="arrowLeft" aria-label="Předchozí obraz" disabled={i === 0 && t < 2 && !over} onClick={back} />
          <Button className="bl-film__play" variant="primary" icon={over ? 'restart' : playing ? 'pause' : 'play'} reserve={['Přehrát', 'Pauza', 'Znovu']} onClick={toggle}>
            {over ? 'Znovu' : playing ? 'Pauza' : 'Přehrát'}
          </Button>
          <Button iconOnly icon="arrowRight" aria-label="Další obraz" disabled={over} onClick={forward} />
        </div>
        <div className="bl-film__more">
          <a className="bl-btn" {...tryIt}><Icon name="flask" size={17} />Zkus si to</a>
          <a className="bl-btn" href={chapterHref(meta.id, scene.see)} onClick={remember} onPointerEnter={preload} onFocus={preload}>
            Chci vědět víc<Icon name="arrowDown" size={17} />
          </a>
        </div>
      </div>

      <h2 className="visually-hidden">Přepis filmu</h2>
      <ol className="visually-hidden bl-film__script">{scenes.map((s) => <li key={s.id}>{s.say.join(' ')}</li>)}</ol>
    </section>
  );
}
