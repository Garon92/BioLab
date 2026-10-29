import { LayoutGroup, motion } from 'framer-motion';
import { useState } from 'react';
import { Figure, Segmented } from '@/components';
import { useReducedMotionPref } from '@/lib/hooks';
import { codonToAa, dnaToRna, proteinToCode3, translate } from '@/lib/genetics/dna';
import { HBB_CDS } from '@/lib/genetics/genes';
import { AaChip } from './aa';
import s from './bilkoviny.module.css';

const RNA = dnaToRna(HBB_CDS.slice(0, 30));
const SENTENCE = 'TENPESMĚLRÁDSÝR';

type Frame = '0' | '1' | '2';

interface Group {
  start: number;
  letters: string;
  /** úplná trojice, kterou ribozom přečte */
  read: boolean;
}

function grouping(text: string, frame: number, stopAware: boolean): Group[] {
  const out: Group[] = [];
  if (frame > 0) out.push({ start: 0, letters: text.slice(0, frame), read: false });
  let stopped = false;
  for (let i = frame; i < text.length; i += 3) {
    const letters = text.slice(i, i + 3);
    const full = letters.length === 3;
    out.push({ start: i, letters, read: full && !stopped });
    if (stopAware && full && !stopped && codonToAa(letters)?.code1 === '*') stopped = true;
  }
  return out;
}

const NARRATION: Record<Frame, { title: string; text: string }> = {
  '0': {
    title: 'Správný rámec začíná na AUG',
    text: 'Ribozom čte od startovního AUG po trojicích a nikde nepřeskakuje: methionin, valin, histidin, leucin… a tak dál až ke stop kodonu na konci genu.',
  },
  '1': {
    title: 'Posun o jedno písmeno: nesmysl a brzký STOP',
    text: 'Stejná písmena, jen čtená o jedno vedle, dávají úplně jiné trojice: tryptofan, cystein, isoleucin – a hned UGA, tedy STOP. Z bílkoviny by zbyly tři aminokyseliny.',
  },
  '2': {
    title: 'Posun o dvě písmena: zase nesmysl',
    text: 'Při posunu o dvě písmena vyjde glycin, alanin, serin, kyselina asparagová, serin a STOP. Smysl dává jen jediný rámec – ten, který začíná na AUG.',
  },
};

export function ReadingFrame() {
  const reduce = useReducedMotionPref();
  const [frame, setFrame] = useState<Frame>('0');
  const f = Number(frame);
  const groups = grouping(RNA, f, true);
  const words = grouping(SENTENCE, f, false);
  const protein = translate(RNA, { frame: f as 0 | 1 | 2 });
  const layoutT = reduce ? { duration: 0 } : { type: 'spring' as const, stiffness: 380, damping: 34 };

  return (
    <Figure title="Čtecí rámec: kde začíná první trojice" caption="Prvních 30 bází mRNA genu HBB. Šedé kodony za STOP už ribozom nečte.">
      <LayoutGroup id="reading-frame">
        <div className="bl-stack">
          <Segmented<Frame>
            label="Začni číst od"
            value={frame}
            onChange={setFrame}
            options={[
              { value: '0', label: '1. báze (AUG)' },
              { value: '1', label: '2. báze' },
              { value: '2', label: '3. báze' },
            ]}
          />
          <div className={`${s.rfRow} bl-seq--chips`} aria-label={`Kodony v rámci ${f + 1}: ${groups.map((g) => g.letters).join(' ')}`}>
            {groups.map((g) => {
              const aa = g.letters.length === 3 ? codonToAa(g.letters) : null;
              return (
                <motion.div key={`${frame}-${g.start}`} layout transition={layoutT} className={s.rfGroup} data-read={g.read || undefined} data-lead={g.letters.length < 3 || undefined}>
                  <span className={s.rfBases}>
                    {g.letters.split('').map((b, j) => (
                      <motion.span key={g.start + j} layoutId={`rf-b-${g.start + j}`} transition={layoutT} className="bl-seq__base" data-base={b}>
                        {b}
                      </motion.span>
                    ))}
                  </span>
                  <span className={s.rfAa}>{aa && g.read ? <AaChip aa={aa} size="sm" /> : <span className={s.rfDash}>{g.letters.length < 3 ? '' : '—'}</span>}</span>
                </motion.div>
              );
            })}
          </div>
          <p className={s.rfProtein} aria-live="polite">
            <span className={s.rfProteinLabel}>Bílkovina:</span>{' '}
            <span className="mono">
              {proteinToCode3(protein.protein)}
              {protein.stopIndex !== null ? '-STOP' : '…'}
            </span>
          </p>

          <div className={s.rfAnalogy}>
            <span className={s.rfAnalogyLabel}>Totéž s větou z trojpísmenných slov:</span>
            <div className={s.rfRow}>
              {words.map((g) => (
                <motion.span key={`${frame}-w${g.start}`} layout transition={layoutT} className={s.rfWord} data-lead={g.letters.length < 3 || undefined} data-real={f === 0 || undefined}>
                  {g.letters.split('').map((ch, j) => (
                    <motion.span key={g.start + j} layoutId={`rf-w-${g.start + j}`} transition={layoutT} className={s.rfLetter}>
                      {ch}
                    </motion.span>
                  ))}
                </motion.span>
              ))}
            </div>
          </div>

          <div className={`bl-player__narration ${s.narrationShort}`} aria-live="polite">
            <span className="bl-player__title">{NARRATION[frame].title}</span>
            <div className="bl-player__text">{NARRATION[frame].text}</div>
          </div>
        </div>
      </LayoutGroup>
    </Figure>
  );
}
