import { Figure, StepPlayer, Term, type StepInfo } from '@/components';
import { useReducedMotionPref, useStepper } from '@/lib/hooks';
import { FACTS } from '@/content/facts';
import { FertilizationScene } from './FertilizationScene';
import { keepRange } from './typo';
import s from './oplozeni.module.css';

const STEPS: readonly StepInfo[] = [
  {
    title: 'Miliony na startu, stovky v cíli',
    text: (
      <>
        Při ejakulaci se do pochvy dostanou {FACTS.spermPerEjaculate.text} spermií. Většina zahyne už v pochvě nebo uvízne v děložním
        hrdle, další se ztratí v děloze nebo zamíří do vejcovodu, kde žádné vajíčko není. K vajíčku se dostanou jen zhruba stovky.
      </>
    ),
  },
  {
    title: 'Průnik obaly vajíčka',
    text: (
      <>
        Vajíčko chrání vrstva drobných buněk{' '}
        <span className={s.nowrap}>
          (<Term id="corona-radiata">corona radiata</Term>)
        </span>{' '}
        a průhledný obal{' '}
        <span className={s.nowrap}>
          (<Term id="zona-pellucida">zona pellucida</Term>).
        </span>{' '}
        Spermie se protlačí mezi buňkami. Nejpozději na obalu se z <Term id="akrozom">akrozomu</Term> – váčku na špičce hlavičky –
        uvolní enzymy. Jimi a silnými záběry bičíku si spermie prorazí cestu.
      </>
    ),
  },
  {
    title: 'Splynutí a uzavření',
    text: (
      <>
        První spermie, která obalem projde, se k vajíčku přiloží bokem hlavičky. Tam jejich membrány splynou a celá spermie – hlavička
        i bičík – vklouzne dovnitř. Vajíčko hned spustí <Term id="korova-reakce">korovou reakci</Term>: vylije obsah korových granul
        pod obal, ten ztvrdne a další spermie už neprojdou (blok polyspermie).
      </>
    ),
  },
  {
    title: 'Vajíčko dokončí meiózu',
    text: (
      <>
        Vajíčko čekalo zastavené uprostřed druhého dělení <Term id="meioza">meiózy</Term>. Vstup spermie ho „probudí“: vajíčko dělení
        dokončí, polovinu <Term id="chromatida">chromatid</Term> vypudí do druhého <Term id="polove-telisko">pólového tělíska</Term> a samo si nechá jednu sadu –
        23 chromozomů. Hlavička spermie mezitím nabobtná a její DNA se rozbalí.
      </>
    ),
  },
  {
    title: 'Dvě prvojádra',
    text: (
      <>
        Oplozenému vajíčku se říká <Term id="zygota">zygota</Term>. Kolem chromozomů vajíčka i spermie vznikne jaderný obal: dvě{' '}
        <Term id="prvojadro">prvojádra</Term>, mateřské a otcovské, každé s 23 chromozomy. V obou se DNA zkopíruje.{' '}
        <Term id="centriola">Centriola</Term> ze spermie vytvoří hvězdici mikrotubulů a po ní se prvojádra přisunou k sobě.
      </>
    ),
  },
  {
    title: 'Chromozomy obou rodičů se sejdou',
    text: (
      <>
        U člověka prvojádra nesplynou do jednoho jádra. Jejich obaly se rozpadnou a chromozomy mámy i táty – každý už ze dvou chromatid –
        se poprvé sejdou na společném <Term id="delici-vretenko">dělicím vřeténku</Term>, zpočátku každá sada na své straně. Zygota má 46 chromozomů, 23 od každého
        rodiče.
      </>
    ),
  },
  {
    title: 'První dělení',
    text: (
      <>
        První dělení přijde {keepRange(FACTS.firstCleavageHours.text)}: zygota se rozdělí na dvě buňky a teprve jejich jádra mají obě
        sady pohromadě. Zbytky spermie – bičík i její mitochondrie – se během prvních dělení rozloží, a proto{' '}
        <Term id="mitochondrialni-dna">mitochondriální DNA</Term> dědíme jen od mámy.
      </>
    ),
  },
];

const DURATIONS = [8500, 8000, 8500, 8000, 9500, 8000, 8500];

export function FertilizationPlayer() {
  const reduced = useReducedMotionPref();
  const stepper = useStepper({ count: STEPS.length, intervalMs: (i) => DURATIONS[i] ?? 8000 });
  return (
    <Figure
      title="Oplození krok za krokem"
      caption={
        <>
          Vajíčko měří {FACTS.eggDiameterUm.text.split(' (')[0]}, spermie {keepRange(FACTS.spermLengthUm.text.split(' (')[0])}. Vajíčko, jeho
          obaly a spermie jsou zhruba v poměru skutečných velikostí. Vnitřek vajíčka je schematický a místo 46 chromozomů kreslíme jen
          několik.
        </>
      }
    >
      <div className={s.fzStack}>
        <FertilizationScene step={stepper.index} reduced={reduced} />
        <StepPlayer stepper={stepper} steps={STEPS} />
      </div>
    </Figure>
  );
}
