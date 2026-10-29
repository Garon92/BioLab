import { useMemo, useState } from 'react';
import { BarChart, Button, Figure, Segmented, Stat } from '@/components';
import { createRng, randomSeed } from '@/lib/random';
import { formatInt, formatPercent } from '@/lib/format';
import { BabySymbol } from './glyphs';
import { fallacy, pctText } from './logic';
import s from './krizeni.module.css';

const FAMILIES = 20000;

export function Fallacy() {
  const [cond, setCond] = useState<'none' | 'all'>('none');
  const [seed, setSeed] = useState(12);
  const r = useMemo(() => fallacy(createRng(seed), FAMILIES, cond), [seed, cond]);
  const share = r.selected ? r.fourthHit / r.selected : 0;
  const first = cond === 'none' ? 'healthy' : 'affected';

  return (
    <Figure
      title="Ověř si to: 20 000 rodin dvou přenašečů CF"
      actions={
        <Button size="sm" variant="ghost" icon="shuffle" onClick={() => setSeed(randomSeed())}>
          Nové rodiny
        </Button>
      }
      caption="Simulace: rodiče Nc × Nc, v každé rodině čtyři děti. Vybereme jen rodiny, kde první tři děti dopadly zvoleným způsobem, a podíváme se na čtvrté."
    >
      <div className={s.fallacy}>
        <Segmented
          label="Vyber rodiny, kde první tři děti"
          value={cond}
          onChange={setCond}
          options={[
            { value: 'none', label: 'nemají CF' },
            { value: 'all', label: 'mají CF' },
          ]}
        />
        <div className={s.fallacyRow} aria-hidden="true">
          {[0, 1, 2].map((i) => (
            <BabySymbol key={i} sex={i === 1 ? 'M' : 'F'} status={first === 'healthy' ? 'healthy' : 'affected'} size={30} />
          ))}
          <span className={s.fallacyArrow}>→</span>
          <span className={s.fallacyQ}>?</span>
        </div>
        <div className={s.fallacyGrid}>
          <div className={s.fallacyStats}>
            <Stat value={formatInt(r.selected)} label={`rodin z ${formatInt(r.families)}`} hint={`${pctText(r.selected / r.families, 1)} všech rodin`} />
            <Stat value={pctText(share, 1)} label="čtvrtých dětí má CF" hint="pro každé dítě zvlášť platí 25 %" />
          </div>
          <BarChart
            ariaLabel="Čtvrté dítě ve vybraných rodinách"
            height={190}
            max={1}
            format={(v) => formatPercent(v, 1)}
            axisFormat={(v) => formatPercent(v)}
            data={[
              { key: 'cf', label: 'čtvrté má CF', value: share, expected: 0.25, color: 'var(--bad)' },
              { key: 'ok', label: 'čtvrté nemá CF', value: 1 - share, expected: 0.75, color: 'var(--good)' },
            ]}
          />
        </div>
      </div>
    </Figure>
  );
}
