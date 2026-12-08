import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Button, Figure, Segmented } from '@/components';
import { FACTS } from '@/content/facts';
import { createRng, randomSeed } from '@/lib/random';
import { useReducedMotionPref } from '@/lib/hooks';
import { formatInt, formatPercent } from '@/lib/format';
import s from './zajimavosti.module.css';

type Pair = 'human' | 'chimp';

const COLS = 40;
const ROWS = 25;
const CELL = 8.5;

/** 1 000 bází: kolik se jich liší mezi dvěma lidmi a mezi člověkem a šimpanzem. */
export function IdentityGrid() {
  const reduced = useReducedMotionPref();
  const [pair, setPair] = useState<Pair>('human');
  const [seed, setSeed] = useState(1000);
  const diffs = pair === 'human' ? Math.round(FACTS.humanVariation.value * 1000) : Math.round((1 - FACTS.chimpIdentity.value) * 1000);
  const marked = useMemo(() => {
    const rng = createRng(seed + (pair === 'chimp' ? 77 : 0));
    const set = new Set<number>();
    while (set.size < diffs) set.add(rng.int(0, COLS * ROWS - 1));
    return set;
  }, [seed, pair, diffs]);

  return (
    <Figure
      title="Sdílená DNA není totéž co stejná DNA"
      actions={
        <Button size="sm" icon="shuffle" onClick={() => setSeed(randomSeed())}>
          Jiný úsek
        </Button>
      }
      controls={
        <Segmented
          label="Porovnej"
          value={pair}
          onChange={setPair}
          options={[
            { value: 'human', label: 'dva nepříbuzní lidé' },
            { value: 'chimp', label: 'člověk a šimpanz' },
          ]}
        />
      }
    >
      <div className={s.twoCol}>
        <svg viewBox={`0 0 ${COLS * CELL} ${ROWS * CELL}`} width="100%" role="img" aria-label={`${formatInt(1000)} bází, z toho ${diffs} odlišných`}>
          {Array.from({ length: COLS * ROWS }, (_, i) => {
            const c = i % COLS;
            const r = (i - c) / COLS;
            const on = marked.has(i);
            return (
              <rect
                key={i}
                x={c * CELL}
                y={r * CELL}
                width={CELL - 1.6}
                height={CELL - 1.6}
                rx={1.5}
                style={{ fill: on ? 'var(--accent)' : 'var(--surface-3)' }}
              />
            );
          })}
          {[...marked].map((i) => {
            const c = i % COLS;
            const r = (i - c) / COLS;
            return (
              <motion.circle
                key={`${pair}-${seed}-${i}`}
                cx={c * CELL + (CELL - 1.6) / 2}
                cy={r * CELL + (CELL - 1.6) / 2}
                initial={{ r: reduced ? 6 : 14, opacity: reduced ? 0 : 0.6 }}
                animate={{ r: 6, opacity: 0 }}
                transition={{ duration: reduced ? 0 : 1.1, ease: 'easeOut' }}
                fill="none"
                strokeWidth={2}
                style={{ stroke: 'var(--accent)' }}
              />
            );
          })}
        </svg>
        <div className="bl-stack" style={{ gap: 10 }}>
          <span className={s.bigNumber}>
            {diffs}&nbsp;z&nbsp;{formatInt(1000)}
          </span>
          {/* oba texty v jedné buňce: přepínač pod nimi neposkočí */}
          <div className={s.relStack}>
            <p className={s.relText} data-off={pair !== 'human' || undefined} aria-hidden={pair !== 'human' || undefined}>
              Dva nepříbuzní lidé se liší zhruba v každé tisící bázi – {FACTS.humanVariation.text}. Každý čtvereček je jedna báze. Odlišných míst
              oproti referenčnímu lidskému genomu najdeš u typického člověka {FACTS.variantsPerGenome.text.replace(/[\s ]míst$/, '')}.
            </p>
            <p className={s.relText} data-off={pair === 'human' || undefined} aria-hidden={pair === 'human' || undefined}>
              Ve srovnatelných úsecích je shoda se šimpanzem {FACTS.chimpIdentity.text}, když počítáme jen záměny jednotlivých bází. Když se
              započítají i vložené a chybějící úseky (inzerce a delece), je shoda menší.
            </p>
          </div>
          <p className={s.relNote}>
            „Sdílená DNA“ u příbuzných počítá něco jiného: kolik úseků jste zdědili po stejném předkovi. Se sourozencem sdílíš takhle asi polovinu
            genomu – a přitom máš i se zcela cizím člověkem {formatPercent(1 - FACTS.humanVariation.value, 1)} bází stejných.
          </p>
        </div>
      </div>
    </Figure>
  );
}
