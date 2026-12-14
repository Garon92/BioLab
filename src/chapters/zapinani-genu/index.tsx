import { ChapterLink, ChapterShell, Section, SelfCheck } from '@/components';
import { FACTS } from '@/content/facts';
import { formatNumber } from '@/lib/format';
import { CHECK } from './check';
import { CZ_HEIGHT } from './envModel';
import { SectionEnvironment } from './SectionEnvironment';
import { SectionRegulation } from './SectionRegulation';
import { SectionTests } from './SectionTests';
import s from './zapinani.module.css';

/** O kolik cm jsou Češi narození v roce 1996 vyšší než ročník 1896 (stejný výpočet jako v oddílu Geny a prostředí). */
const heightGain = (series: typeof CZ_HEIGHT.men) => formatNumber(series[series.length - 1].mean - series[0].mean, 0);

export default function Chapter() {
  const menGain = heightGain(CZ_HEIGHT.men);
  const womenGain = heightGain(CZ_HEIGHT.women);
  return (
    <ChapterShell id="zapinani-genu">
      <SectionRegulation />
      <SectionEnvironment />
      <SectionTests />
      <Section kind="summary" title="Shrnutí" kicker="Co si odnést">
        <div className={s.summary}>
          <ul className="bl-recap">
            <li>
              Gen se zapíná a vypíná, aniž se změní pořadí jeho bází. Rozhodují o tom transkripční faktory na promotoru a zesilovačích a to, jak
              těsně je DNA zabalená. Proto má každá buňka stejnou DNA, a přece jinou práci.
            </li>
            <li>
              Jestli gen pro laktázu zůstane zapnutý i v dospělosti, rozhoduje v Evropě hlavně jediné písmeno v zesilovači 13 910 bází před genem
              LCT. Stačí jedna kopie s T, a proto se trávení mléka dědí dominantně.
            </li>
            <li>
              Dědičné neznamená neměnné. Dítě s fenylketonurií se s dietou od prvních dnů vyvíjí normálně – proto se PKU hledá u všech
              novorozenců.
            </li>
            <li>
              {`Dědivost říká, jaká část rozdílů mezi lidmi v jedné skupině a v jednom prostředí jde na vrub genům. O jednom člověku ani o rozdílech mezi skupinami nic neříká: výška je velmi dědivá, a přesto Češi za sto let vyrostli o ${menGain}–${womenGain} cm.`}
            </li>
            <li>
              Test najde jen to, co čte. Čip se ptá na statisíce předem vybraných míst, exom čte exony ({FACTS.codingFraction.text}), celý genom
              skoro všechno. „Nic jsme nenašli“ platí jen pro přečtená místa.
            </li>
            <li>
              Screening novorozenců i NIPT v těhotenství jen vytipují riziko, diagnózu neurčí. NIPT navíc čte placentu, ne plod, a kolik jeho
              pozitivních výsledků je pravdivých, záleží i na věku matky.
            </li>
          </ul>
          <nav className={s.next} aria-label="Související kapitoly">
            <span className={s.nextTitle}>Kde se dozvíš víc</span>
            <p>
              <ChapterLink to="bilkoviny" /> – jak RNA polymeráza přepíše gen do mRNA a jak podle ní vznikne bílkovina.
            </p>
            <p>
              <ChapterLink to="zajimavosti" /> – epigenetika, imprinting a jednovaječná a dvojvaječná dvojčata.
            </p>
            <p>
              <ChapterLink to="dominance" /> – proč jsou přenašeči recesivní nemoci zdraví a jak z mnoha genů vznikne zvonová křivka výšek.
            </p>
            <p>
              <ChapterLink to="mutace" /> – jaké změny v DNA vůbec bývají a co dělají s bílkovinou.
            </p>
            <p>
              <ChapterLink to="puvod-mutaci" /> – proč trisomie&nbsp;21 přibývá s věkem matky.
            </p>
          </nav>
        </div>
      </Section>
      <Section kind="quiz" title="Ověř si" kicker="Tři otázky na závěr">
        <SelfCheck questions={CHECK} />
      </Section>
    </ChapterShell>
  );
}
