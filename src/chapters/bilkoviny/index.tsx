import { Callout, ChapterLink, ChapterShell, Prose, Section, SelfCheck, Stat, Term } from '@/components';
import { FACTS } from '@/content/facts';
import { formatInt } from '@/lib/format';
import { CHECK } from './check';
import { CodeTable } from './CodeTable';
import { DogmaOverview } from './DogmaOverview';
import { GeneToTrait, HemoglobinO2 } from './Hemoglobin';
import { ReadingFrame } from './ReadingFrame';
import { Splicing } from './Splicing';
import { Transcription } from './Transcription';
import { Translation } from './Translation';
import { SECTION_IDS } from './scroll';
import { nb } from './aa';
import s from './bilkoviny.module.css';

export default function Chapter() {
  return (
    <ChapterShell id="bilkoviny">
      <Section id={SECTION_IDS.dogma} kicker="Celkový obraz" title="Z genu bílkovina, z bílkoviny vlastnost"
        intro="Celou cestu budeme sledovat na jednom skutečném genu: HBB, návodu na β-globin – součást hemoglobinu v červených krvinkách."
      >
        <DogmaOverview />
        <Prose>
          <p>
            <Term id="gen">Gen</Term> sám nic nedělá. Je to návod uložený v <Term id="dna">DNA</Term>. Práci v buňce odvádějí{' '}
            <Term id="bilkovina">bílkoviny</Term> a ty buňka staví podle genů ve dvou krocích. Nejdřív gen přepíše do <Term id="mrna">mRNA</Term> –
            to je <Term id="transkripce">transkripce</Term>. Pak podle mRNA poskládá bílkovinu – to je <Term id="translace">translace</Term>.
          </p>
        </Prose>
        <Callout kind="pointa" title="Z bílkoviny zpátky do DNA cesta nevede">
          <p>
            Informace teče z DNA přes RNA do bílkoviny, opačně ne: bílkovina neumí přepsat gen, podle kterého vznikla. Vytrénované svaly ani naučené
            dovednosti proto děti nezdědí.
          </p>
        </Callout>
      </Section>

      <Section id={SECTION_IDS.prepis} kicker="Krok 1 · v jádře" title="Přepis: z DNA do mRNA">
        <Prose>
          <p>
            <Term id="rna">RNA</Term> je příbuzná DNA, ale má jedno vlákno, jiný cukr (ribózu) a místo thyminu (T) uracil (U). Enzym{' '}
            <Term id="rna-polymeraza">RNA polymeráza</Term> rozplete kousek dvoušroubovice a podél jednoho vlákna – matricového – staví mRNA. Ke každé
            bázi přiloží tu, která se k ní páruje.
          </p>
          <p>
            Vyjde kopie druhého, kódujícího vlákna. Všimni si, že mRNA má stejná písmena jako horní řada, jen místo T je U. Posuň polymerázu
            posuvníkem nebo ji pusť.
          </p>
        </Prose>
        <Transcription />
        <Prose>
          <p>
            Většina lidských genů není souvislý text. Úseky, které zůstanou v hotové mRNA (<Term id="exon-intron">exony</Term>), přerušují vložky – introny.
            Buňka přepíše všechno a introny pak vystřihne. Tomu se říká sestřih.
          </p>
        </Prose>
        <Splicing />
        <Callout kind="zajimavost" title="Jeden gen, víc bílkovin">
          <p>
            Lidé mají {nb(FACTS.proteinCodingGenes.text)}, ale různých bílkovin vzniká mnohem víc. Velkou část rozdílu dělá alternativní sestřih: stejný
            gen se v různých buňkách sestříhá různě.
          </p>
        </Callout>
      </Section>

      <Section id={SECTION_IDS.preklad} kicker="Krok 2 · na ribozomu" title="Překlad: ribozom čte po trojicích">
        <Prose>
          <p>
            <Term id="ribozom">Ribozom</Term> jede po mRNA a čte ji po trojicích bází – <Term id="kodon">kodonech</Term>. Ke každému kodonu přinese{' '}
            <Term id="trna">tRNA</Term> jednu <Term id="aminokyselina">aminokyselinu</Term>. Správná tRNA se pozná podle{' '}
            <Term id="antikodon">antikodonu</Term>: tří bází, které se ke kodonu párují.
          </p>
          <p>
            Ribozom aminokyseliny spojuje do řetězce, dokud nenarazí na stop kodon. Krokuj kodon po kodonu, nebo přepni rychlost „jako v buňce“: lidský
            ribozom přidá zhruba 5 aminokyselin za sekundu, celý β-globin tak poskládá asi za půl minuty.
          </p>
        </Prose>
        <Translation />
        <Callout kind="zjednoduseni">
          <p>
            Každou tRNA kreslíme s antikodonem přesně párujícím s kodonem. Ve skutečnosti si jedna tRNA často poradí s několika kodony, protože třetí
            báze se páruje volněji. Na jedné mRNA navíc obvykle jede za sebou víc ribozomů najednou.
          </p>
        </Callout>
        <Prose>
          <p>
            Ribozom nevidí žádné mezery mezi kodony. Rozdělení na trojice určuje jen to, kde začal – u startovního AUG. Tomu se říká{' '}
            <Term id="cteci-ramec">čtecí rámec</Term>. Zkus ho posunout.
          </p>
        </Prose>
        <ReadingFrame />
        <Callout kind="pointa" title="Proč na jedné bázi tolik záleží">
          <p>
            Když v genu jedna báze přibude nebo ubude, všechny další trojice se čtou posunutě – stejně jako věta výše. Vznikne nesmysl a brzy STOP.
            Proto je <Term id="posun-ramce">posun čtecího rámce</Term> jedna z nejničivějších mutací. <ChapterLink to="mutace">Typy mutací</ChapterLink>
          </p>
        </Callout>
      </Section>

      <Section id={SECTION_IDS.kod} kicker="Slovník překladu" title="Genetický kód">
        <Prose>
          <p>
            Čtyři báze ve trojicích dávají 4 × 4 × 4 = 64 kodonů. Aminokyselin je ale jen 20, a tak většina z nich má kodonů víc – leucin šest,
            methionin jediný. Tři kodony neznamenají žádnou aminokyselinu, ale STOP.
          </p>
          <p>
            <Term id="geneticky-kod">Genetický kód</Term> je skoro stejný u bakterií, rostlin i lidí. Proto třeba bakterie dokážou podle vloženého
            lidského genu vyrábět lidský inzulin.
          </p>
        </Prose>
        <CodeTable />
        <Callout kind="zajimavost" title="Kód, který tlumí chyby">
          <p>
            Podobné kodony obvykle znamenají podobné aminokyseliny. Když je druhá báze U, aminokyselina je vždy nepolární. V osmi políčkách
            z šestnácti na třetí bázi nezáleží vůbec. Spousta překlepů v DNA proto bílkovinu nezmění, nebo jen málo.
          </p>
        </Callout>
      </Section>

      <Section id={SECTION_IDS.vlastnost} kicker="Krok 3 · v těle" title="Od bílkoviny k vlastnosti">
        <Prose>
          <p>
            Hotový řetězec aminokyselin se sbalí do přesného tvaru a ten určuje, co bílkovina umí. Bílkoviny jsou enzymy, které štěpí a skládají
            molekuly, stavební dílky, kanály v membránách, protilátky i hormony.
          </p>
          <p>
            <Term id="hemoglobin">Hemoglobin</Term> složí buňka ze čtyř řetězců: dvou α-globinů a dvou β-globinů. Každý řetězec nese hem se železem
            a na ten se naváže jedna molekula kyslíku. Posuň jezdec a sleduj, kdy hemoglobin kyslík bere a kdy ho pouští.
          </p>
        </Prose>
        <HemoglobinO2 />
        <Prose>
          <p>
            A teď celý řetěz najednou. Stačí, aby se v genu HBB změnila jediná báze, a změní se aminokyselina, chování hemoglobinu, tvar krvinky i
            zdraví člověka.
          </p>
        </Prose>
        <GeneToTrait />
        <div className={s.calloutPair}>
          <Callout kind="pointa" title="Vlastnost je to, co dělají bílkoviny">
            <p>
              Změna v DNA se projeví, jen když změní bílkovinu, nebo to, kolik jí kde vzniká. Proto může být záměna jediné báze neškodná i vážná –
              podle toho, co udělá s hotovou bílkovinou.
            </p>
          </Callout>
          <Callout kind="omyl" title="Jeden gen = jedna vlastnost?">
            <p>
              U hemoglobinu je cesta od genu k vlastnosti krátká a přímá. Většina vlastností – výška, barva očí, sklon k nemocem – ale vzniká souhrou
              mnoha genů a prostředí. <ChapterLink to="dominance">Dominance a recesivita</ChapterLink>
            </p>
          </Callout>
        </div>
      </Section>

      <Section kind="summary" title="Shrnutí" kicker="Co si odnést">
        <div className={s.stats}>
          <Stat value={`≈\u00a0${formatInt(FACTS.proteinCodingGenes.value)}`} label="genů pro bílkoviny" hint="v lidském genomu" />
          <Stat value="1–2 %" label="genomu kóduje bílkoviny" hint="zbytek tvoří introny, řídicí úseky a další DNA" />
          <Stat value="≈ 5" label="aminokyselin za sekundu" hint="přidá lidský ribozom (přibližně)" />
          <Stat value="≈ 270 mil." label="molekul hemoglobinu" hint="v jedné červené krvince (přibližně)" />
        </div>
        <ul className="bl-recap">
          <li>
            Gen je návod. Buňka ho v jádře přepíše do mRNA (transkripce), vystřihne introny a mRNA pošle do cytoplazmy.
          </li>
          <li>Ribozom čte mRNA po trojicích bází. Každý kodon určuje jednu aminokyselinu, překlad začíná na AUG, tři kodony znamenají STOP.</li>
          <li>Genetický kód je nadbytečný: 64 kodonů pro 20 aminokyselin. Některé záměny bází proto bílkovinu vůbec nezmění.</li>
          <li>Posun čtecího rámce rozhodí všechno za sebou – i jediná báze navíc nebo méně.</li>
          <li>Vlastnosti vznikají z toho, co bílkoviny dělají. Jedna báze v genu HBB rozhoduje o tvaru krvinky.</li>
        </ul>
        <p className={s.next}>
          Pokračuj: <ChapterLink to="mutace">Typy mutací</ChapterLink> · <ChapterLink to="dominance">Dominance a recesivita</ChapterLink> ·{' '}
          <ChapterLink to="replikace">Kopírování DNA</ChapterLink>
        </p>
      </Section>
      <Section kind="quiz" title="Ověř si" kicker="Tři otázky na závěr">
        <SelfCheck questions={CHECK} />
      </Section>
    </ChapterShell>
  );
}
