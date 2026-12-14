import { Callout, ChapterLink, ChapterShell, Pill, Prose, Section, SelfCheck, Term } from '@/components';
import { FACTS } from '@/content/facts';
import { CHECK } from './check';
import { ChromosomeMutations } from './ChromosomeMutations';
import { DamageRepair } from './DamageRepair';
import { MutationLab } from './MutationLab';
import { RandomMutations } from './RandomMutations';
import { SickleCell } from './SickleCell';
import s from './mutace.module.css';

export default function Chapter() {
  return (
    <ChapterShell id="mutace">
      <Section kicker="Mutační laboratoř" title="Změň bázi, sleduj bílkovinu">
        <MutationLab />
        <Prose>
          <p>
            <Term id="mutace">Mutace</Term> je trvalá změna v pořadí bází DNA. Nejmenší je záměna jediné báze – <Term id="bodova-mutace">bodová mutace</Term>.
            Co způsobí, záleží na tom, co udělá s <Term id="kodon">kodonem</Term>: genetický kód je nadbytečný, takže část záměn bílkovinu nezmění
            vůbec.
          </p>
          <p>
            V laboratoři je skutečný gen HBB pro β-globin. Vyber některou ze skutečných mutací, nebo klikni na libovolnou bázi a změň ji sám: zaměň ji,
            vlož novou nebo ji smaž. Hned uvidíš, co se stane s bílkovinou.
          </p>
        </Prose>
        <Callout kind="pointa" title="Rozhoduje dopad na bílkovinu">
          <p>
            <Term id="ticha-mutace">Tichá mutace</Term> nechá stejnou aminokyselinu a obvykle nic nezmění. <Term id="missense">Záměnová</Term> vymění jednu
            aminokyselinu – dopad záleží na tom, kde a za jakou. <Term id="nonsense">Nesmyslná</Term> mutace a <Term id="posun-ramce">posun čtecího rámce</Term>{' '}
            bílkovinu zkrátí nebo rozháží a ta většinou nefunguje.
          </p>
        </Callout>
        <Callout kind="zajimavost" title="Glu6Val, nebo p.Glu7Val?">
          <p>
            Lékaři mutaci srpkovité anémie tradičně píšou Glu6Val: aminokyseliny β-globinu počítají bez úvodního methioninu, který se z hotové
            bílkoviny odštěpí. Mezinárodní zápis HGVS počítá od methioninu, proto p.Glu7Val. V DNA je to c.20A&gt;T – dvacátá báze od A ve startovním
            ATG, kde se A změnilo na T. Všechno jsou názvy pro tutéž mutaci.
          </p>
        </Callout>
        <Callout kind="zjednoduseni">
          <p>
            Ukazujeme jen kódující část genu, exony spojené za sebou. Mutace v intronech nebo v řídicích úsecích umí pokazit sestřih nebo snížit
            množství bílkoviny. Třeba častá středomořská β-talasémie IVS-I-110 (G&gt;A) leží v prvním intronu.
          </p>
        </Callout>
      </Section>

      <Section kicker="Příklad z praxe" title="Od jedné báze k nemocné krvince">
        <Prose>
          <p>
            <Term id="srpkovita-anemie">Srpkovitá anémie</Term> je nejznámější ukázka, jak jedna záměna báze změní člověka. Místo kyseliny glutamové, která nese náboj a drží se ve vodě,
            je na šesté pozici β-globinu nepolární valin. Na povrchu hemoglobinu tak vznikne „lepivé“ místo.
          </p>
          <p>
            Dokud hemoglobin nese kyslík, nic se neděje. Když kyslík v tkáních odevzdá, molekuly se tímto místem slepují do dlouhých vláken. Přepni
            hemoglobin a množství kyslíku a sleduj molekuly, krvinku i tenkou cévu.
          </p>
        </Prose>
        <SickleCell />
        <Callout kind="pointa" title="Nemocný je ten, kdo má HbS dvakrát">
          <p>
            Srpkovitá anémie se dědí <Term id="recesivni">recesivně</Term>. Kdo zdědí HbS od obou rodičů, je nemocný. S jednou kopií je člověk <Term id="prenasec">přenašeč</Term>:
            většina jeho hemoglobinu je normální a obvykle nemá potíže. <ChapterLink to="dominance">Dominance a recesivita</ChapterLink>
          </p>
        </Callout>
      </Section>

      <Section kicker="Velké mutace" title="Když se pohnou celé kusy chromozomů">
        <Prose>
          <p>
            Mutace nemusí zasáhnout jen jedno písmeno. Při opravě zlomů DNA nebo při chybách v <Term id="meioza">meióze</Term> se celé kusy{' '}
            <Term id="chromozom">chromozomů</Term> – i s desítkami až stovkami genů – můžou ztratit (delece), zdvojit (<Term id="duplikace">duplikace</Term>),
            otočit (<Term id="inverze">inverze</Term>) nebo přestěhovat jinam (<Term id="translokace">translokace</Term>).
          </p>
          <p>Vyber typ změny a pusť ji. Úsek, kterého se týká, je orámovaný.</p>
        </Prose>
        <ChromosomeMutations />
        <Callout kind="pointa" title="Vyvážené a nevyvážené změny">
          <p>
            Když nic nechybí ani nepřebývá – inverze, vyvážená translokace –, nositel bývá zdravý. Potíže přijdou, když zlom přetne gen, spojí dva geny
            do nového fúzního, nebo když dítě zdědí nevyvážený soubor. Změny počtu celých chromozomů, jako je <Term id="trisomie">trisomie</Term> 21,
            probírá kapitola <ChapterLink to="puvod-mutaci">Kde a kdy mutace vznikají</ChapterLink>.
          </p>
        </Callout>
      </Section>

      <Section kicker="Poškození a opravy" title="DNA se kazí pořád – a pořád se opravuje">
        <Prose>
          <p>
            DNA se neustále poškozuje: při kopírování, vlastní chemií i vlivy zvenčí. Podle hrubých odhadů (mimo jiné Tomase Lindahla) vznikne v DNA
            každé buňky zhruba 10 000 až 100 000 poškození denně. Buňka skoro všechna opraví dřív, než napáchají škodu.
          </p>
          <p>
            Vyber, co DNA poškodilo, a projdi tři kroky: poškození, <Term id="oprava-dna">opravu</Term> a co by se stalo, kdyby oprava selhala. Mutace vznikne teprve tehdy, když se
            chyba zkopíruje.
          </p>
        </Prose>
        <DamageRepair />
        <Callout kind="pointa" title="Poškození ještě není mutace">
          <p>
            Dokud je chyba jen na jednom vlákně, druhé vlákno nese správnou předlohu a podle ní jde chybu opravit. Když se ale poškozené vlákno
            zkopíruje, dostane špatnou bázi i nové vlákno. Pak už není podle čeho opravovat – změna je trvalá.
          </p>
        </Callout>
        <Callout kind="zajimavost">
          <p>
            Za objasnění tří hlavních oprav DNA – vystřižení báze, vystřižení nukleotidů a opravy chybného párování – dostali Tomas Lindahl, Aziz
            Sancar a Paul Modrich v roce 2015 Nobelovu cenu za chemii.
          </p>
        </Callout>
      </Section>

      <Section kicker="Pointa" title="Většina mutací nic nedělá">
        <Prose>
          <p>
            Každé dítě má {FACTS.deNovoPerChild.text} (<Term id="de-novo">de novo</Term>), které nemá ani jeden z rodičů. Kam padnou? Úseky, které kódují bílkoviny, tvoří {FACTS.codingFraction.text}.
            Zbytek – přes 98 % – jsou introny, řídicí oblasti a DNA bez známé funkce.
          </p>
          <p>Hoď si mutace jednoho dítěte, nebo jich přidej tisíc a sleduj, kolik jich vůbec zasáhne úsek, podle kterého vzniká bílkovina.</p>
        </Prose>
        <RandomMutations />
        <div className={s.effects}>
          <div className={s.effect}>
            <Pill tone="good">neutrální – většina</Pill>
            <h3>Nic se nezmění</h3>
            <p>Mutace padne mimo kódující úseky, nebo je tichá. Takových je naprostá většina a nikdo o nich neví.</p>
          </div>
          <div className={s.effect}>
            <Pill tone="bad">škodlivé – některé</Pill>
            <h3>Bílkovina se pokazí</h3>
            <p>Zkrácený nebo rozházený β-globin u β-talasémie, „lepivý“ hemoglobin u srpkovité anémie, chybějící úsek chromozomu 22.</p>
          </div>
          <div className={s.effect}>
            <Pill tone="accent">prospěšné – vzácně</Pill>
            <h3>Výhoda v daném prostředí</h3>
            <p>
              Varianta −13910 C&gt;T před genem LCT udrží trávení mléčného cukru i v dospělosti – v severní Evropě ji má většina lidí. Jedna kopie HbS
              chrání před těžkou malárií, a proto je HbS častá právě tam, kde malárie byla nebo je.
            </p>
          </div>
        </div>
        <Callout kind="omyl" title="Mutace nevznikají, protože by se hodily">
          <p>
            Buňka nemutuje „aby se přizpůsobila“. Mutace vznikají náhodně – kde se zrovna stane chyba nebo poškození. Teprve prostředí pak rozhodne,
            které se udrží: alela pro trávení mléka se rozšířila u pastevců, ochrana před malárií tam, kde malárie zabíjela.
          </p>
        </Callout>
        <Callout kind="pointa" title="Surovina evoluce">
          <p>
            Bez mutací by se lidé nelišili a nevznikly by nové vlastnosti. Každá alela, kterou dnes dědíme – krevní skupiny, barva vlasů, tolerance
            mléka –, kdysi vznikla mutací.
          </p>
        </Callout>
      </Section>

      <Section kind="summary" kicker="Shrnutí" title="Co si odnést">
        <ul className="bl-recap">
          <li>Mutace je trvalá změna DNA: od jediné báze až po kusy chromozomů.</li>
          <li>Záměna báze může být tichá, záměnová nebo nesmyslná. Vložení či ztráta bází v počtu, který není násobkem tří, posune čtecí rámec.</li>
          <li>Jediná báze v genu HBB (Glu6Val) stačí, aby se krvinky bez kyslíku deformovaly. Kdo má tuto alelu dvakrát, má srpkovitou anémii.</li>
          <li>DNA v každé buňce se denně poškodí desetitisíckrát i víckrát, ale opravy skoro všechno spraví. Mutace vznikne, když oprava selže a chyba se zkopíruje.</li>
          <li>Většina mutací je neutrální, některé škodí, vzácně pomohou. Vznikají náhodně a jsou surovinou evoluce.</li>
        </ul>
        <p className={s.next}>
          Pokračuj: <ChapterLink to="puvod-mutaci">Kde a kdy mutace vznikají</ChapterLink> · <ChapterLink to="dominance">Dominance a recesivita</ChapterLink> ·{' '}
          <ChapterLink to="bilkoviny">Od genu k bílkovině</ChapterLink>
        </p>
      </Section>
      <Section kind="quiz" title="Ověř si" kicker="Tři otázky na závěr">
        <SelfCheck questions={CHECK} />
      </Section>
    </ChapterShell>
  );
}
