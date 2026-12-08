import { motion } from 'framer-motion';
import { useRef, type CSSProperties, type ReactNode } from 'react';
import { ChapterLink, Figure, Legend } from '@/components';
import { useElementSize, useReducedMotionPref, useStepper } from '@/lib/hooks';
import { baseColor, baseInk, translate, type AminoAcid } from '@/lib/genetics/dna';
import { HBB_CDS } from '@/lib/genetics/genes';
import { countLabel } from '@/lib/format';
import { AA_LEGEND_ITEMS, AaChip, aaAccusative, aaInk } from './aa';
import { ScrubPlayer } from './ScrubPlayer';
import s from './bilkoviny.module.css';

const TR = translate(HBB_CDS);
const CODONS = TR.codons; // 148 kodonů včetně stop kodonu
const LAST = CODONS.length - 1; // index stop kodonu
const PROTEIN_LEN = TR.protein.length; // 147

const CODON_W = 76;
const BASE_W = 22;
const CHIP_W = 20;
const CHIP_H = 22;
const MRNA_TOP = 268;
const BEAD_Y = 130;
const BEAD_R = 13;
const H = 336;
const TIMES = [0, 0.42, 0.62, 1];

const RNA_PAIR: Record<string, string> = { A: 'U', U: 'A', G: 'C', C: 'G' };
const anticodonOf = (codon: string) =>
  codon
    .split('')
    .map((b) => RNA_PAIR[b] ?? b)
    .join('');
/** antikodon zarovnaný pod kodonem, tedy zapsaný od 3′ konce: „3′-UAC-5′“ (nezlomitelné spojovníky) */
const antiLabel = (codon: string) => `3′\u2011${anticodonOf(codon)}\u20115′`;

function Bead({ aa, small, t }: { aa: AminoAcid; small: boolean; t: object }) {
  return (
    <g>
      <motion.circle initial={false} animate={{ r: small ? 6.5 : BEAD_R }} transition={t} style={{ fill: aa.color }} className={s.bead} />
      <motion.text
        initial={false}
        animate={{ opacity: small ? 0 : 1 }}
        transition={t}
        y={3.6}
        textAnchor="middle"
        className={s.beadText}
        style={{ fill: aaInk(aa.kind) }}
      >
        {aa.code1 === '*' ? '■' : aa.code3}
      </motion.text>
    </g>
  );
}

/** tRNA nakreslená vzhledem ke středu místa na ribozomu (0, 0 = horní okraj kodonu) */
function TRnaGlyph({ codon }: { codon: string }) {
  const anti = anticodonOf(codon);
  return (
    <g>
      <line x1={0} x2={0} y1={-112} y2={-(MRNA_TOP - BEAD_Y) + BEAD_R} className={s.trnaArm} />
      {/* zjednodušený „jetelový list“ */}
      <path
        d="M -9 -30 L -9 -58 C -20 -50, -38 -56, -38 -74 C -38 -92, -20 -98, -9 -90 L -9 -114 L 9 -114 L 9 -90 C 20 -98, 38 -92, 38 -74 C 38 -56, 20 -50, 9 -58 L 9 -30 Z"
        className={s.trnaBody}
      />
      <rect x={-35} y={-31} width={70} height={29} rx={8} className={s.trnaBody} />
      {/* antikodon se s kodonem páruje protiběžně: vlevo je jeho 3′ konec */}
      <text x={-27} y={-36} textAnchor="middle" className={s.trnaEnd}>
        3′
      </text>
      <text x={27} y={-36} textAnchor="middle" className={s.trnaEnd}>
        5′
      </text>
      {anti.split('').map((b, j) => (
        <g key={j}>
          <rect x={-32 + j * BASE_W} y={-28} width={CHIP_W} height={CHIP_H} rx={4} style={{ fill: baseColor(b) }} />
          <text x={-22 + j * BASE_W} y={-12.5} textAnchor="middle" className={s.chipTextSm} style={{ fill: baseInk(b) }}>
            {b}
          </text>
        </g>
      ))}
    </g>
  );
}

function ReleaseFactor() {
  return (
    <g>
      <rect x={-12} y={-118} width={24} height={90} rx={9} className={s.releaseFactor} />
      <rect x={-34} y={-31} width={68} height={29} rx={9} className={s.releaseFactor} />
    </g>
  );
}

export function Translation() {
  const reduce = useReducedMotionPref();
  const [wrapRef, size] = useElementSize<HTMLDivElement>();
  const narrow = size.width > 0 && size.width < 640;
  const W = narrow ? 380 : 820;
  const RX = W / 2;
  const P = RX - 38;
  const A = RX + 38;
  const E = RX - 114;
  // Na telefonu a tabletu se scéna zmenší asi na 0,8 – popisky mimo tvary (čísla kodonů, E/P/A,
  // tRNA, mRNA…) proto zvětšíme, aby na obrazovce měly aspoň ≈ 9,5 px. Písmena v čipech zůstávají.
  const scale = size.width > 0 ? size.width / W : 1;
  const labelK = Math.min(1.3, Math.max(1, 0.95 / scale));

  const stepper = useStepper({ count: LAST + 1, intervalMs: 1200, initial: 4 });
  const st = stepper.index;

  // odkud jsme přišli – podle toho se přehraje celá sekvence pohybů, nebo jen rychlý přesun
  const lastRef = useRef(st);
  const fromRef = useRef(st);
  if (lastRef.current !== st) {
    fromRef.current = lastRef.current;
    lastRef.current = st;
  }
  const from = fromRef.current;
  const seq = !reduce && st === from + 1 && stepper.speed <= 3;
  const dur = reduce ? 0 : seq ? Math.min(1, (1.2 / stepper.speed) * 0.82) : stepper.speed > 3 ? 0.16 : 0.35;
  const tSeq = { duration: dur, times: TIMES, ease: 'easeInOut' as const };
  const tJump = { duration: dur, ease: [0.3, 0.7, 0.3, 1] as const };

  const released = st === LAST;
  /** kodon v místě P */
  const pCodon = released ? LAST - 1 : st;
  const mrnaOff = (i: number) => P - (i * CODON_W + 33);

  const visMax = W - 16;
  const chainPos = (j: number, anchorX: number): [number, number] => {
    if (j === 0) return [anchorX, BEAD_Y];
    if (j === 1) return [(anchorX + RX) / 2, BEAD_Y - 24];
    if (j === 2) return [RX, 84];
    if (j === 3) return [RX + 10, 59];
    if (j === 4) return [RX + 28, 39];
    if (j === 5) return [RX + 52, 27];
    return [RX + 52 + (j - 5) * 27, 24 + 4 * Math.sin(j * 1.3)];
  };
  const clusterCenter: [number, number] = narrow ? [RX + 118, 76] : [RX + 190, 76];
  const clusterPos = (m: number): [number, number] => {
    const a = m * 2.399;
    const r = 7.6 * Math.sqrt(m + 0.5);
    return [clusterCenter[0] + r * Math.cos(a), clusterCenter[1] + r * Math.sin(a) * 0.86];
  };
  let jMax = 6;
  while (chainPos(jMax + 1, P)[0] < visMax) jMax++;
  const vis = (pt: [number, number]) => (pt[0] < visMax ? 1 : 0);

  // ── mRNA ──
  const prevOffIdx = released ? LAST - 1 : Math.max(0, st - 1);
  const mrnaX = seq && !released ? [mrnaOff(prevOffIdx), mrnaOff(prevOffIdx), mrnaOff(prevOffIdx), mrnaOff(pCodon)] : mrnaOff(pCodon);
  const winFrom = Math.max(0, pCodon - 7);
  const winTo = Math.min(LAST, pCodon + 7);

  // ── tRNA ──
  const trnas: { key: number; animate: Record<string, number | number[]>; initial: false | Record<string, number> }[] = [];
  if (released) {
    trnas.push({
      key: LAST - 1,
      animate: seq ? { x: [P, P, P, P], y: [0, 0, 0, -40], opacity: [1, 1, 1, 0] } : { x: P, y: -40, opacity: 0 },
      initial: false,
    });
  } else {
    trnas.push({
      key: st,
      animate: seq ? { x: [A + 130, A, A, P], y: [-150, 0, 0, 0], opacity: [0, 1, 1, 1] } : { x: P, y: 0, opacity: 1 },
      initial: seq ? { x: A + 130, y: -150, opacity: 0 } : false,
    });
    if (st > 0) {
      trnas.push({
        key: st - 1,
        animate: seq ? { x: [P, P, P, E], y: [0, 0, 0, -10], opacity: [1, 1, 1, 0] } : { x: E, y: -10, opacity: 0 },
        initial: false,
      });
    }
  }

  // ── řetězec ──
  const chainLen = released ? PROTEIN_LEN : st + 1;
  const firstBead = released ? Math.max(0, PROTEIN_LEN - 40) : Math.max(0, st - jMax - 1);
  const beads: { i: number; animate: Record<string, number | number[]>; initial: false | Record<string, number> }[] = [];
  for (let i = firstBead; i < chainLen; i++) {
    if (released) {
      const m = PROTEIN_LEN - 1 - i;
      const end = clusterPos(m);
      const start = chainPos(m, P);
      beads.push({
        i,
        animate: seq
          ? { x: [start[0], start[0], start[0], end[0]], y: [start[1], start[1], start[1], end[1]], opacity: [vis(start), vis(start), vis(start), 1] }
          : { x: end[0], y: end[1], opacity: 1 },
        initial: false,
      });
      continue;
    }
    if (seq && i === st) {
      beads.push({
        i,
        animate: { x: [A + 130, A, A, P], y: [BEAD_Y - 150, BEAD_Y, BEAD_Y, BEAD_Y], opacity: [0, 1, 1, 1] },
        initial: { x: A + 130, y: BEAD_Y - 150, opacity: 0 },
      });
      continue;
    }
    const j = st - i;
    if (seq) {
      const p0 = chainPos(j - 1, P);
      const p1 = chainPos(j, A);
      const p2 = chainPos(j, P);
      beads.push({
        i,
        animate: { x: [p0[0], p0[0], p1[0], p2[0]], y: [p0[1], p0[1], p1[1], p2[1]], opacity: [vis(p0), vis(p0), vis(p1), vis(p2)] },
        initial: false,
      });
    } else {
      const p2 = chainPos(j, P);
      beads.push({ i, animate: { x: p2[0], y: p2[1], opacity: vis(p2) }, initial: false });
    }
  }

  // ── vyprávění ──
  let title: string;
  let text: ReactNode;
  let stepLabel: string;
  if (st === 0) {
    stepLabel = `Kodon 1 / ${LAST + 1}`;
    title = 'Start: kodon AUG = methionin';
    text = (
      <>
        Malá podjednotka ribozomu s tRNA, která nese methionin, nasedne na začátek mRNA a posouvá se po ní k prvnímu AUG. Tam se antikodon tRNA{' '}
        <span className="mono">{antiLabel('AUG')}</span> spáruje se startovním kodonem a přidá se velká podjednotka. Proto každá bílkovina začíná
        methioninem.
      </>
    );
  } else if (released) {
    stepLabel = `Kodon ${LAST + 1} / ${LAST + 1}`;
    title = `Kodon ${LAST + 1}: ${CODONS[LAST].codon} = STOP`;
    text = `Na stop kodon nepasuje žádná tRNA. Místo ní se naváže uvolňovací faktor, řetězec se uvolní a ribozom se rozpadne. Ribozom spojil ${PROTEIN_LEN} aminokyselin. Úvodní methionin ale buňka odštěpí (obvykle už během syntézy), a tak hotový β-globin má ${PROTEIN_LEN - 1} aminokyselin.`;
  } else {
    const c = CODONS[st];
    stepLabel = `Kodon ${st + 1} / ${LAST + 1}`;
    title = `Kodon ${st + 1}: ${c.codon} → ${c.aa.nameCs}`;
    text = (
      <>
        tRNA s antikodonem <span className="mono">{antiLabel(c.codon)}</span> přinese {aaAccusative(c.aa)} ({c.aa.code3}, {c.aa.kind}). Ribozom na ni
        přesune dosavadní řetězec, spojí je a posune se o kodon dál. Řetězec má {countLabel(st + 1, 'aminokyselinu', 'aminokyseliny', 'aminokyselin')}.
        {st === 6 && (
          <>
            {' '}
            Právě tady sedí srpkovitá anémie: z GAG se stane GUG a místo kyseliny glutamové přijde valin. Lékaři tuhle pozici tradičně
            číslují jako šestou, protože methionin nepočítají. <ChapterLink to="mutace">Typy mutací</ChapterLink>
          </>
        )}
        {st === 30 && ' Mezi 2. a 3. bází tohoto kodonu byl v genu první intron (130 bází) – po sestřihu po něm nezbyla ani stopa.'}
        {st === 105 && ' Těsně před tímto kodonem byl v genu druhý intron (850 bází).'}
      </>
    );
  }

  const chainChips = TR.codons.slice(0, chainLen).map((c) => c.aa);

  return (
    <Figure
      title="Překlad: ribozom čte mRNA genu HBB kodon po kodonu"
      legend={<Legend items={AA_LEGEND_ITEMS} label="Barva aminokyseliny podle vlastnosti" />}
      caption="Ribozom má tři místa pro tRNA: A (sem přijde nová), P (drží rostoucí řetězec) a E (odtud prázdná tRNA odchází). Antikodon se s kodonem páruje protiběžně, proto ho čteš od 3′ konce. Tvary jsou schematické; skutečná tRNA má tvar písmene L."
    >
      <div className="bl-stack">
        <div ref={wrapRef} className={s.wideScene}>
          <svg
            viewBox={`0 0 ${W} ${H}`}
            width="100%"
            className={s.clipSvg}
            style={{ '--label-k': labelK } as CSSProperties}
            role="img"
            aria-label={`Ribozom na mRNA, ${stepLabel}. Řetězec má ${countLabel(chainLen, 'aminokyselinu', 'aminokyseliny', 'aminokyselin')}.`}
          >
            {/* malá podjednotka */}
            <motion.ellipse
              cx={RX - 20}
              cy={MRNA_TOP + 30}
              rx={150}
              ry={30}
              className={s.riboSub}
              initial={false}
              animate={{ y: released ? 16 : 0, opacity: released ? 0.7 : 1 }}
              transition={seq ? tSeq : tJump}
            />

            {/* mRNA */}
            <motion.g initial={false} animate={{ x: mrnaX }} transition={seq && !released ? tSeq : tJump}>
              <line x1={winFrom * CODON_W - 10} x2={winTo * CODON_W + 3 * BASE_W + 10} y1={MRNA_TOP + CHIP_H / 2} y2={MRNA_TOP + CHIP_H / 2} className={s.mrnaLine} />
              {winFrom === 0 && (
                <text x={-24} y={MRNA_TOP + 16} className={s.endLabel}>
                  5′
                </text>
              )}
              {winTo === LAST && (
                <text x={LAST * CODON_W + 3 * BASE_W + 8} y={MRNA_TOP + 16} className={s.endLabel}>
                  3′
                </text>
              )}
              {CODONS.slice(winFrom, winTo + 1).map((c) => (
                <g key={c.index} transform={`translate(${c.index * CODON_W} ${MRNA_TOP})`}>
                  {c.codon.split('').map((b, j) => (
                    <g key={j}>
                      <rect x={j * BASE_W} y={0} width={CHIP_W} height={CHIP_H} rx={4} style={{ fill: baseColor(b) }} />
                      <text x={j * BASE_W + CHIP_W / 2} y={15.5} textAnchor="middle" className={s.chipTextSm} style={{ fill: baseInk(b) }}>
                        {b}
                      </text>
                    </g>
                  ))}
                  <text x={3 * BASE_W / 2 - 1} y={CHIP_H + 14} textAnchor="middle" className={c.aa.code1 === '*' || c.index === 0 ? s.codonNumStrong : s.codonNum}>
                    {c.index === 0 ? 'START' : c.aa.code1 === '*' ? 'STOP' : c.index + 1}
                  </text>
                </g>
              ))}
            </motion.g>

            {/* velká podjednotka */}
            <motion.ellipse
              cx={RX - 20}
              cy={186}
              rx={152}
              ry={86}
              className={s.riboLargeSub}
              initial={false}
              animate={{ y: released ? -8 : 0, opacity: released ? 0.55 : 1 }}
              transition={seq ? tSeq : tJump}
            />
            {(['E', 'P', 'A'] as const).map((site, i) => (
              <text key={site} x={[E, P, A][i]} y={MRNA_TOP + 58} textAnchor="middle" className={s.siteLabel}>
                {site}
              </text>
            ))}
            <text x={RX + 76} y={MRNA_TOP + 58} className={s.tinyLabel}>
              ribozom
            </text>
            <text x={W - 8} y={MRNA_TOP - 10} textAnchor="end" className={s.tinyLabelStrong}>
              mRNA
            </text>
            {!released && (
              <text x={P - 46} y={MRNA_TOP - 92} textAnchor="end" className={s.tinyLabelStrong}>
                tRNA
              </text>
            )}
            {!released && (
              <text x={Math.min(W - 8, RX + 64)} y={74} textAnchor="start" className={s.tinyLabelStrong}>
                {narrow ? 'řetězec' : 'rostoucí řetězec'}
              </text>
            )}

            {/* volné místo A čeká na další tRNA */}
            {!released && (
              <motion.g initial={false} animate={{ opacity: seq ? [0, 0, 1] : 1 }} transition={seq ? { duration: dur, times: [0, 0.92, 1] } : tJump}>
                <rect x={A - 35} y={MRNA_TOP - 31} width={70} height={29} rx={8} className={s.siteEmpty} />
                <text x={A} y={MRNA_TOP - 44} textAnchor="middle" className={s.tinyLabel}>
                  volné
                </text>
              </motion.g>
            )}

            {/* tRNA */}
            {trnas.map((tr) => (
              <motion.g
                key={`t${tr.key}`}
                initial={tr.initial}
                animate={tr.animate}
                transition={seq ? tSeq : tJump}
              >
                <g transform={`translate(0 ${MRNA_TOP})`}>
                  <TRnaGlyph codon={CODONS[tr.key].codon} />
                </g>
              </motion.g>
            ))}

            {/* uvolňovací faktor na stop kodonu */}
            {released && (
              <motion.g
                initial={seq ? { x: A + 130, y: -150, opacity: 0 } : false}
                animate={seq ? { x: [A + 130, A, A, A], y: [-150, 0, 0, 0], opacity: [0, 1, 1, 1] } : { x: A, y: 0, opacity: 1 }}
                transition={seq ? tSeq : tJump}
              >
                <g transform={`translate(0 ${MRNA_TOP})`}>
                  <ReleaseFactor />
                  <text x={0} y={-128} textAnchor="middle" className={s.tinyLabelStrong}>
                    uvolňovací faktor
                  </text>
                </g>
              </motion.g>
            )}

            {/* řetězec aminokyselin */}
            {beads.map((b) => (
              <motion.g key={`b${b.i}`} initial={b.initial} animate={b.animate} transition={seq ? tSeq : tJump}>
                <Bead aa={CODONS[b.i].aa} small={released} t={seq ? { duration: dur * 0.4, delay: dur * 0.6 } : tJump} />
              </motion.g>
            ))}
            {released && (
              <motion.text
                x={clusterCenter[0]}
                y={12}
                textAnchor="middle"
                className={s.tinyLabelStrong}
                initial={reduce ? false : { opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: reduce ? 0 : 0.4, delay: reduce ? 0 : dur }}
              >
                {narrow ? 'řetězec se sbalí' : 'hotový řetězec se sbalí'}
              </motion.text>
            )}
          </svg>
        </div>

        <ScrubPlayer
          stepper={stepper}
          stepLabel={stepLabel}
          title={title}
          text={text}
          scrubLabel="Kodon, který ribozom právě čte"
          speeds={[
            { value: 0.5, label: '0,5×', title: 'Pomalu' },
            { value: 1, label: '1×', title: 'Normálně' },
            { value: 3, label: '3×', title: 'Rychle' },
            { value: 6, label: 'jako v buňce', title: 'Asi 5 kodonů za sekundu, zhruba tak rychle jako skutečný ribozom' },
          ]}
        />

        {/* řetězec roste s každým kodonem (přibývají řádky): pod přehrávačem, ať neodsouvá tlačítka kroků */}
        <div className={s.chainRow} role="group" aria-label={`Řetězec zatím: ${countLabel(chainLen, 'aminokyselina', 'aminokyseliny', 'aminokyselin')}`}>
          <span className={s.chainLabel}>
            Řetězec: <strong className="tabular">{chainLen}</strong> / {PROTEIN_LEN}
          </span>
          <div className={s.chainChips}>
            {chainChips.map((aa, i) => (
              <AaChip key={i} aa={aa} size="xs" code={1} mark={i === chainLen - 1 && !released ? 'focus' : undefined} title={`${i + 1}: ${aa.nameCs} (${aa.code3})`} />
            ))}
          </div>
        </div>
      </div>
    </Figure>
  );
}
