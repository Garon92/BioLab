/**
 * BioLab bez internetu a na ploše. Po načtení stránky si prohlížeč na pozadí uloží celou aplikaci
 * (scripts/build/sw.js), takže příště funguje i offline. Ve vývojovém režimu, v náhledu uvnitř cizí stránky
 * ani v jednosouborové verzi se nic neukládá.
 */
import { useSyncExternalStore } from 'react';

/** Chrome a Edge nabízejí instalaci vlastní událostí, Safari ji má jen v nabídce Sdílet. */
interface InstallEvent extends Event {
  prompt(): Promise<unknown>;
}

interface OfflineState {
  /** celá aplikace je uložená v zařízení */
  saved: boolean;
  /** otevře dotaz prohlížeče na přidání na plochu; null = prohlížeč ho teď nenabízí */
  install: (() => void) | null;
}

let state: OfflineState = { saved: false, install: null };
const listeners = new Set<() => void>();

function update(change: Partial<OfflineState>) {
  state = { ...state, ...change };
  listeners.forEach((notify) => notify());
}

const subscribe = (notify: () => void) => {
  listeners.add(notify);
  return () => void listeners.delete(notify);
};

export const useOffline = (): OfflineState => useSyncExternalStore(subscribe, () => state);

/** Běží BioLab jako aplikace z plochy? */
export const isInstalled = () => window.matchMedia('(display-mode: standalone)').matches;

export function setUpOffline(root: string): void {
  if (!import.meta.env.PROD || import.meta.env.MODE === 'single' || window.top !== window || !('serviceWorker' in navigator)) return;

  window.addEventListener('beforeinstallprompt', (e) => {
    // vlastní lišta prohlížeče by překryla kapitolu; nabídka je na úvodní stránce
    e.preventDefault();
    update({
      install: () => {
        // dotaz jde otevřít jen jednou, další pošle prohlížeč sám
        update({ install: null });
        void (e as InstallEvent).prompt();
      },
    });
  });

  // kdo šetří daty, nestahuje celou aplikaci dopředu
  const { connection } = navigator as Navigator & { connection?: { saveData?: boolean } };
  if (connection?.saveData) return;
  const register = async () => {
    try {
      await navigator.serviceWorker.register(`${root}sw.js`, { scope: root });
      await navigator.serviceWorker.ready;
      update({ saved: true });
    } catch {
      /* soukromý režim nebo zakázané úložiště – BioLab funguje dál, jen s internetem */
    }
  };
  if (document.readyState === 'complete') void register();
  else window.addEventListener('load', register, { once: true });
}
