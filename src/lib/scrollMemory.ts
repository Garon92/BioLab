/**
 * Tlačítko Zpět (i Vpřed a obnovení stránky) vrací čtenáře tam, kde v kapitole skončil.
 *
 * Každý záznam historie dostane v history.state vlastní klíč a pozice posunu se k němu průběžně
 * zapisuje – v paměti a v sessionStorage, aby přežila i obnovení stránky. Prohlížeč to sám neumí:
 * kapitola se načítá líně, takže ve chvíli návratu ještě stránka není dost vysoká. Obnova proto
 * zkouší posunout každý snímek, dokud to výška stránky nedovolí, a vzdá to, jakmile čtenář sám
 * sáhne na kolečko, dotyk nebo klávesnici.
 */
const STATE_KEY = 'blEntry';
const STORE_KEY = 'biolab.scroll';
const MAX_ENTRIES = 80;
/** jak dlouho nejvýš čekat, až se obrázky v kapitole dorovnají (dokud se kapitola stahuje, déle) */
const GIVE_UP_MS = 4000;
const GIVE_UP_LOADING_MS = 15000;
/** zástupná kostra, dokud se kapitola stahuje (ChapterLoading v App.tsx) */
const LOADING = '.bl-chapter--loading';

let positions: Record<string, number> = {};
let current = '';
/** kam se má právě otevřený záznam vrátit; null = začít nahoře. Dokud obnova běží, posun se nezapisuje. */
let pending: { y: number } | null = null;

function readPositions(): Record<string, number> {
  try {
    const raw: unknown = JSON.parse(sessionStorage.getItem(STORE_KEY) ?? '{}');
    return raw && typeof raw === 'object' ? (raw as Record<string, number>) : {};
  } catch {
    return {};
  }
}

function persist(): void {
  const keys = Object.keys(positions);
  for (const k of keys.slice(0, Math.max(0, keys.length - MAX_ENTRIES))) delete positions[k];
  try {
    sessionStorage.setItem(STORE_KEY, JSON.stringify(positions));
  } catch {
    /* soukromý režim apod. – pozice vydrží aspoň do obnovení stránky */
  }
}

/** Otevřel se záznam historie (načtení stránky, odkaz, Zpět, Vpřed): zjisti, kam se na něm vrátit. */
export function enterHistoryEntry(): void {
  const state: Record<string, unknown> | null = history.state && typeof history.state === 'object' ? history.state : null;
  const key = state?.[STATE_KEY];
  if (typeof key === 'string') {
    current = key;
    const y = positions[key];
    pending = typeof y === 'number' && y > 0 ? { y } : null;
    return;
  }
  // nový záznam: dostane klíč a začne se nahoře
  current = `e${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
  pending = null;
  try {
    history.replaceState({ ...state, [STATE_KEY]: current }, '');
  } catch {
    /* bez klíče se na tomhle záznamu jen nebude obnovovat pozice */
  }
}

/** Průběžně zapisuj pozici posunu k právě otevřenému záznamu. Vrací úklid. */
export function trackScrollPositions(): () => void {
  positions = { ...readPositions(), ...positions };
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  enterHistoryEntry();
  let timer = 0;
  const onScroll = () => {
    // během obnovy ne: prázdná (teprve načítaná) kapitola stránku zkrátí a uložená pozice by se přepsala
    if (pending || !current) return;
    positions[current] = Math.round(window.scrollY);
    window.clearTimeout(timer);
    timer = window.setTimeout(persist, 400);
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('pagehide', persist);
  return () => {
    window.clearTimeout(timer);
    window.removeEventListener('scroll', onScroll);
    window.removeEventListener('pagehide', persist);
  };
}

/**
 * Po vykreslení kapitoly: nový záznam začne nahoře, při návratu se posune na uloženou pozici.
 * Vrací zrušení (jen zastaví posouvání – rozběhnutá obnova pokračuje po novém vykreslení).
 */
export function settleScroll(): () => void {
  const goal = pending;
  if (!goal) {
    window.scrollTo(0, 0);
    return () => {};
  }
  const start = performance.now();
  const interrupts = ['wheel', 'touchstart', 'keydown', 'mousedown'] as const;
  let raf = 0;
  // obrázky nad cílem se po vykreslení ještě dorovnávají (měří šířku) a prohlížeč by pak kvůli ukotvení
  // posunul stránku jinam – pozice se proto drží, dokud se výška stránky chvíli nemění
  let height = -1;
  let stableSince = start;
  const detach = () => {
    cancelAnimationFrame(raf);
    for (const type of interrupts) window.removeEventListener(type, finish);
  };
  function finish() {
    detach();
    if (pending === goal) pending = null;
  }
  const tick = () => {
    const now = performance.now();
    const h = document.documentElement.scrollHeight;
    if (h !== height) {
      height = h;
      stableSince = now;
    }
    const max = h - window.innerHeight;
    const loading = document.querySelector(LOADING) !== null;
    const done = (!loading && now - stableSince > 300) || now - start > (loading ? GIVE_UP_LOADING_MS : GIVE_UP_MS);
    // dokud stránka není dost vysoká, drž ji nahoře: u konce krátké stránky by ji prohlížeč při
    // dorůstání kapitoly ukotvil k patičce a odjel by s ní až na konec kapitoly
    if (max >= goal.y) window.scrollTo(0, goal.y);
    else window.scrollTo(0, done && !loading ? Math.max(0, max) : 0);
    if (done) finish();
    else raf = requestAnimationFrame(tick);
  };
  for (const type of interrupts) window.addEventListener(type, finish, { passive: true });
  tick();
  return detach;
}
