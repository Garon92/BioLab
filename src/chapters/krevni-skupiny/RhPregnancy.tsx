import { useState } from 'react';
import { Figure, Segmented } from '@/components';
import s from './krevni.module.css';

type Mode = 'none' | 'antiD';

const CARDS: Record<Mode, readonly { title: string; text: string; tone: 'ok' | 'warn' | 'bad' }[]> = {
  none: [
    { title: '1. První těhotenství', text: 'Matka je Rh−, dítě po otci Rh+. Krev matky a dítěte se v placentě běžně nemíchá, a tak prvnímu dítěti obvykle nic nehrozí.', tone: 'ok' },
    { title: '2. Porod', text: 'Při porodu se do krve matky dostane trochu krvinek dítěte se značkou D. Její tělo je může vzít jako cizí a vytvořit si proti nim protilátky anti-D.', tone: 'warn' },
    { title: '3. Další Rh+ dítě', text: 'Protilátky anti-D projdou placentou a ničí krvinky dítěte. Hrozí mu chudokrevnost a žloutenka – hemolytická nemoc plodu a novorozence.', tone: 'bad' },
  ],
  antiD: [
    { title: '1. První těhotenství', text: 'Matka je Rh−, dítě po otci Rh+. Kolem 28. týdne dostane matka injekci protilátek anti-D.', tone: 'ok' },
    { title: '2. Porod', text: 'Do 72 hodin po porodu dostane matka další injekci. Podané anti-D odklidí krvinky dítěte z její krve dřív, než si tělo stihne vytvořit vlastní protilátky.', tone: 'ok' },
    { title: '3. Další Rh+ dítě', text: 'Matka si vlastní protilátky anti-D nevytvořila, takže další Rh+ dítě je chráněné. Injekce dostane v každém těhotenství znovu.', tone: 'ok' },
  ],
};

/** Rh− matka a Rh+ dítě: proč se dává injekce anti-D. */
export function RhPregnancy() {
  const [mode, setMode] = useState<Mode>('none');
  return (
    <Figure
      title="Rh− matka, Rh+ dítě"
      controlsPosition="top"
      controls={
        <Segmented
          label="Prevence"
          value={mode}
          onChange={(m) => setMode(m as Mode)}
          options={[
            { value: 'none', label: 'bez prevence' },
            { value: 'antiD', label: 's injekcí anti-D' },
          ]}
        />
      }
      caption="Krvinky dítěte se do krve matky můžou dostat i při krvácení, úrazu nebo potratu – i tehdy dostává Rh− žena injekci anti-D."
    >
      <ol className={s.cards} aria-live="polite">
        {CARDS[mode].map((c) => (
          <li key={`${mode}-${c.title}`} className={s.card} data-tone={c.tone}>
            <p className={s.cardTitle}>{c.title}</p>
            <p>{c.text}</p>
          </li>
        ))}
      </ol>
    </Figure>
  );
}
