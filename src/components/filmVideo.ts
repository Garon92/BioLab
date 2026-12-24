import type { ChapterId } from '@/content/chapters';
import { filmFile } from '@/films';

/**
 * Jediný přehrávač pro všechny filmy. iPhone pustí video se zvukem samo jen tehdy, když už ho někdy rozjelo klepnutí,
 * a pamatuje si to u konkrétního prvku stránky. Proto se přehrávač nikdy nevyměňuje, jen se do něj vloží jiný film.
 */
let video: HTMLVideoElement | undefined;

export function filmVideo(): HTMLVideoElement {
  if (!video) {
    video = document.createElement('video');
    video.className = 'bl-film__video';
    video.playsInline = true;
    video.preload = 'metadata';
    // titulky z jiné domény (verze v jednom souboru) by se jinak nenačetly
    if (import.meta.env.MODE === 'single') video.crossOrigin = 'anonymous';
  }
  return video;
}

/** Vloží film do přehrávače. Ten, který v něm už je, nechá být i s místem, kde skončil. */
export function insertFilm(id: ChapterId): HTMLVideoElement {
  const v = filmVideo();
  if (v.dataset.film === id) return v;
  v.dataset.film = id;
  const track = document.createElement('track');
  track.kind = 'captions';
  track.srclang = 'cs';
  track.label = 'Čeština';
  track.src = filmFile(id, 'vtt');
  v.replaceChildren(track);
  v.poster = filmFile(id, 'jpg');
  v.src = filmFile(id, 'mp4');
  return v;
}

/** Rozjede film. Když to prohlížeč bez klepnutí nedovolí, zůstane stát a na obraze svítí velké tlačítko. */
export const playVideo = (): void => void filmVideo().play().catch(() => {});
