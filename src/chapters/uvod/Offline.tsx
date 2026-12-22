import { Button } from '@/components';
import { Icon } from '@/components/Icon';
import { isInstalled, useOffline } from '@/lib/offline';
import s from './offline.module.css';

/** iPad se hlásí jako Mac, pozná se podle dotykového displeje */
const isAppleTouch = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

/** Pod kapitolami: BioLab funguje i bez internetu a jde přidat na plochu. */
export function Offline() {
  const { saved, install } = useOffline();
  if (isInstalled() || (!saved && !install)) return null;
  return (
    <aside className={s.offline} aria-labelledby="offline">
      <Icon name="download" size={24} />
      <div>
        <h2 id="offline">BioLab i bez internetu</h2>
        <p>
          {saved ? 'Celá aplikace je uložená v tomhle prohlížeči, takže ji otevřeš i offline.' : 'Přidej si ho na plochu jako aplikaci.'}
          {!install && isAppleTouch() && ' Na plochu ji přidáš přes Sdílet → Přidat na plochu.'}
        </p>
      </div>
      {install && <Button onClick={install}>Přidat na plochu</Button>}
    </aside>
  );
}
