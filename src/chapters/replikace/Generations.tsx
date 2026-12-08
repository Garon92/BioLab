import { useMemo, useState } from 'react';
import { LayoutGroup, motion } from 'framer-motion';
import { Button, Figure, Segmented, Stat } from '@/components';
import { formatInt, formatNumber, nbsp, plural } from '@/lib/format';
import { useReducedMotionPref } from '@/lib/hooks';
import { densityBands, moleculesAfter, type Molecule, type ReplicationModel, type StrandInfo } from './logic';
import s from './replikace.module.css';

const MAX_GEN = 4;

function percentText(f: number): string {
  if (f === 0) return '0\u00a0%';
  const v = f * 100;
  return `${formatNumber(v, v < 10 ? 2 : v < 100 ? 1 : 0)}\u00a0%`;
}

function StrandBar({ strand, gen, reduced }: { strand: StrandInfo; gen: number; reduced: boolean }) {
  const isNew = strand.gen === gen && gen > 0;
  return (
    <motion.span
      layoutId={strand.id}
      className={s.molStrand}
      data-old={strand.gen === 0 || undefined}
      initial={isNew && !reduced ? { scaleX: 0, opacity: 0 } : false}
      animate={{ scaleX: 1, opacity: 1 }}
      transition={{
        layout: { duration: reduced ? 0 : 0.55, ease: [0.2, 0.7, 0.2, 1] },
        default: { duration: reduced ? 0 : 0.45, delay: isNew && !reduced ? 0.5 : 0 },
      }}
      title={strand.gen === 0 ? 'původní vlákno' : `nové vlákno z ${strand.gen}. dělení`}
    />
  );
}

function MoleculeCard({ m, gen, reduced }: { m: Molecule; gen: number; reduced: boolean }) {
  const old = (m.a.gen === 0 ? 1 : 0) + (m.b.gen === 0 ? 1 : 0);
  return (
    <motion.div layout="position" className={s.mol} transition={{ duration: reduced ? 0 : 0.55 }} data-old={old}>
      <StrandBar strand={m.a} gen={gen} reduced={reduced} />
      <span className={s.molRungs} aria-hidden="true" />
      <StrandBar strand={m.b} gen={gen} reduced={reduced} />
    </motion.div>
  );
}

function Tube({ bands, reduced }: { bands: ReturnType<typeof densityBands>; reduced: boolean }) {
  const rows: { key: keyof typeof bands; y: number; name: string; sub: string; fill: string }[] = [
    { key: 'light', y: 104, name: 'lehká', sub: 'obě vlákna nová', fill: 'var(--accent)' },
    { key: 'hybrid', y: 150, name: 'hybridní', sub: 'staré + nové', fill: 'url(#ms-hybrid)' },
    { key: 'heavy', y: 196, name: 'těžká', sub: 'obě původní', fill: 'var(--backbone)' },
  ];
  return (
    <svg viewBox="0 0 230 270" width="100%" className={s.tube} role="img" aria-label={`Pásy DNA ve zkumavce: lehká ${percentText(bands.light)}, hybridní ${percentText(bands.hybrid)}, těžká ${percentText(bands.heavy)}`}>
      <defs>
        <linearGradient id="ms-hybrid" x1="0" x2="0" y1="0" y2="1">
          <stop offset="50%" style={{ stopColor: 'var(--backbone)' }} />
          <stop offset="50%" style={{ stopColor: 'var(--accent)' }} />
        </linearGradient>
      </defs>
      <path d="M26,22 H94 V222 a34,34 0 0 1 -68,0 Z" strokeWidth={2} style={{ fill: 'var(--surface-2)', stroke: 'var(--line-strong)' }} />
      <path d="M20,22 H100" strokeWidth={3} strokeLinecap="round" style={{ stroke: 'var(--line-strong)' }} />
      <text x={60} y={14} fontSize={11} textAnchor="middle" style={{ fill: 'var(--ink-3)' }}>
        hustota ↓
      </text>
      {rows.map((r) => {
        const f = bands[r.key];
        return (
          <g key={r.key}>
            <motion.rect
              x={31}
              y={r.y - 6}
              width={58}
              height={12}
              rx={6}
              initial={false}
              animate={{ opacity: f > 0 ? 0.3 + 0.7 * f : 0.06 }}
              transition={{ duration: reduced ? 0 : 0.5 }}
              style={{ fill: r.fill }}
            />
            <text x={108} y={r.y - 3} fontSize={13} fontWeight={700} style={{ fill: f > 0 ? 'var(--ink)' : 'var(--ink-3)' }}>
              {r.name} {percentText(f)}
            </text>
            <text x={108} y={r.y + 13} fontSize={11.5} style={{ fill: 'var(--ink-3)' }}>
              {r.sub}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

export function Generations() {
  const reduced = useReducedMotionPref();
  const [gen, setGen] = useState(1);
  const [model, setModel] = useState<ReplicationModel>('semi');
  const mols = useMemo(() => moleculesAfter(gen, model), [gen, model]);
  const bands = densityBands(mols);
  const share = 1 / 2 ** gen;
  const count = mols.length;

  return (
    <Figure
      title="Půl starého, půl nového"
      actions={
        <Segmented
          label="Model"
          hideLabel
          value={model}
          onChange={setModel}
          options={[
            { value: 'semi', label: 'Jak to je' },
            { value: 'cons', label: 'Kdyby se kopírovalo celé' },
          ]}
        />
      }
      legend={
        <ul className={s.forkLegend} aria-label="Legenda">
          <li>
            <span className={s.swLine} data-kind="oldhatch" /> původní vlákno (z první molekuly)
          </li>
          <li>
            <span className={s.swLine} data-kind="new" /> nové vlákno
          </li>
        </ul>
      }
      caption={nbsp(
        model === 'semi'
          ? `Po 10 děleních by bylo ${formatInt(1024)} molekul a původní vlákna by tvořila necelé 0,1 % DNA – pořád by to ale byla tatáž dvě nepřetržená vlákna.`
          : 'Tak by to vypadalo, kdyby buňka zkopírovala celou molekulu a starou nechala vcelku. Meselson a Stahl ukázali, že to tak není: po prvním dělení nenašli žádnou těžkou DNA.',
      )}
    >
      <div className={s.genWrap}>
        <div className={s.genLayout}>
          <div className={s.genMain}>
            <div className={s.genHead}>
              <span className={s.genKicker}>{gen === 0 ? 'Výchozí molekula' : `Po ${gen}. dělení`}</span>
              <span className={s.genCount}>
                {count} {plural(count, 'molekula', 'molekuly', 'molekul')}
              </span>
            </div>
            <LayoutGroup id={`gen-${model}`}>
              <div className={s.molGrid} data-gen={gen}>
                {mols.map((m) => (
                  <MoleculeCard key={m.id} m={m} gen={gen} reduced={reduced} />
                ))}
              </div>
            </LayoutGroup>
            {/* tlačítka hned pod molekulami, ať je na mobilu vidět, co dělení udělá */}
            <div className={s.genControls}>
              <Button variant="primary" icon="plus" disabled={gen >= MAX_GEN} onClick={() => setGen((g) => Math.min(MAX_GEN, g + 1))}>
                Další dělení
              </Button>
              <Button icon="restart" variant="ghost" disabled={gen === 0} onClick={() => setGen(0)}>
                Znovu
              </Button>
              <span className={s.genHint}>{gen >= MAX_GEN ? 'Víc se sem nevejde – zbytek dopočítáme níž.' : 'Každé dělení zdvojí počet molekul.'}</span>
            </div>
            <div className={s.genStats}>
              <Stat value={formatInt(count)} label={plural(count, 'molekula DNA', 'molekuly DNA', 'molekul DNA')} />
              <Stat
                value="2"
                label="původní vlákna"
                hint={nbsp(gen === 0 ? 'zatím spolu v jedné molekule' : model === 'semi' ? 'pořád celá, jen každé v jiné molekule' : 'pořád spolu v jedné molekule')}
              />
              <Stat value={percentText(share)} label="podíl původní DNA" />
            </div>
          </div>
          <div className={s.genTube}>
            <span className={s.genKicker}>Pokus Meselsona a Stahla</span>
            <Tube bands={bands} reduced={reduced} />
          </div>
        </div>
      </div>
    </Figure>
  );
}
