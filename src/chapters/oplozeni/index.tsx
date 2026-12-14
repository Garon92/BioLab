import { Callout, ChapterLink, ChapterShell, Prose, Section, SelfCheck, Term } from '@/components';
import { FACTS } from '@/content/facts';
import { formatPercent } from '@/lib/format';
import { CHECK } from './check';
import { BabySimulator } from './BabySimulator';
import { FertilizationPlayer } from './FertilizationPlayer';
import { InheritancePaths } from './InheritancePaths';
import { SexDetermination } from './SexDetermination';
import { ThousandChildren } from './ThousandChildren';
import { nuclearDnaFromParents } from './sim';
import s from './oplozeni.module.css';

const SON_FROM_MOM = nuclearDnaFromParents('M').momShare;

export default function Chapter() {
  return (
    <ChapterShell id="oplozeni">
      <Section title="Cesta k vajíčku a oplození" kicker="Krok za krokem"
        intro="Sleduj, co se stane s chromozomy vajíčka a spermie v jednotlivých krocích oplození."
      >
        <FertilizationPlayer />
        <Prose>
          <p>
            Vajíčko se po ovulaci dostane do <Term id="vejcovod">vejcovodu</Term> a oplodit se dá jen zhruba den. Spermie v těle ženy vydrží déle, až asi pět dní. Vyrazí
            jich obrovské množství, ale dovnitř vajíčka se nakonec dostane jediná.
          </p>
          <p>
            Projdi si <Term id="oplozeni">oplození</Term> krok za krokem. Sleduj hlavně chromozomy: vajíčko i spermie přinesou po jedné sadě 23
            chromozomů a teprve v zygotě se obě sady sejdou.
          </p>
        </Prose>
        <div className={s.calloutRow}>
          <Callout kind="pointa" title="23 + 23 = 46">
            <p>
              Vajíčko i spermie jsou <Term id="haploidni">haploidní</Term> – nesou jen jednu sadu, 23 chromozomů. Oplozením vznikne{' '}
              <Term id="diploidni">diploidní</Term> zygota se 46 chromozomy a z ní <Term id="mitoza">mitózou</Term> všechny buňky těla. Proto
              máš chromozomy v párech: v každém páru jeden od mámy a jeden od táty.
            </p>
          </Callout>
          <Callout kind="zajimavost" title="Co spermie přinese kromě DNA">
            <p>
              Centriolu. Vajíčko vlastní centrioly během zrání ztratilo, a tak centrozom zygoty – organizační centrum dělicího vřeténka – vznikne
              právě z té ze spermie. Mitochondrie spermie se do vajíčka dostanou taky, ale zárodek je cíleně rozloží.
            </p>
          </Callout>
        </div>
      </Section>

      <Section title="Kluk, nebo holka?" kicker="Určení pohlaví">
        <Prose>
          <p>
            Pohlaví se rozhodne v okamžiku oplození – podle toho, jaký pohlavní chromozom přinese spermie. Vajíčko má vždycky chromozom X: žena
            má dva X a do každého vajíčka dá jeden z nich.
          </p>
          <p>
            Muž má X a Y. Při <Term id="meioza">meióze</Term> ve varlatech vzniknou z jedné buňky čtyři spermie – dvě s X a dvě s Y. Spermií
            s X a s Y je proto stejně a o pohlaví dítěte rozhodne náhoda. Zkus to.
          </p>
        </Prose>
        <SexDetermination />
        <Prose>
          <p>
            Co přesně chromozom Y dělá? Na jeho krátkém raménku leží gen <Term id="sry">SRY</Term>. Zhruba v 6.⁠–⁠7. týdnu po oplození zapne
            v pohlavní žláze zárodku program, ze kterého vznikne varle. Varlata pak vyrábějí hormony, které řídí vývoj mužského těla. Když SRY
            chybí, vyvine se ze stejného základu vaječník.
          </p>
        </Prose>
        <div className={s.calloutRow}>
          <Callout kind="omyl" title="Pohlaví dítěte neurčuje matka">
            <p>
              Vajíčko nese vždycky X, takže o tom, jestli bude kluk, nebo holka, rozhodne spermie: s X vznikne dcera, s Y syn. Která spermie to
              bude, je náhoda.
            </p>
          </Callout>
          <Callout kind="zajimavost" title="Chlapců se rodí o trochu víc">
            <p>
              Na 100 narozených dívek připadá asi 105 chlapců. Podle velké studie (Orzack a kol., 2015) je ale poměr při početí zhruba vyrovnaný;
              převaha chlapců vzniká až během těhotenství.
            </p>
          </Callout>
        </div>
      </Section>

      <Section title="Poskládej dítě" kicker="Simulátor">
        <Prose>
          <p>
            Teď si dítě poskládej sám. Máma i táta mají každý 23 párů chromozomů – v každém páru jeden od své mámy a jeden od svého táty. Barvy
            ukazují, od kterého ze čtyř prarodičů dítěte který kus DNA pochází.
          </p>
          <p>
            Když vzniká vajíčko, každý mámin pár si při <Term id="crossing-over">crossing-overu</Term> vymění kusy a do vajíčka jde z každého
            páru jeden chromozom – většinou poskládaný z kusů od babičky i od dědy, občas celý od jednoho z nich. U spermie je to stejné,
            jen crossing-overů bývá méně. Až budou obě <Term id="gameta">gamety</Term> hotové, klikni na „Oplodit“
            a sleduj, jak se z 23 + 23 chromozomů složí 23 párů dítěte.
          </p>
        </Prose>
        <BabySimulator />
        <div className={s.calloutRow}>
          <Callout kind="pointa" title="Od rodičů přesně půlka, od prarodičů jen zhruba čtvrtina">
            <p>
              Každý <Term id="autozom">autozom</Term> dítěte má jednu kopii z vajíčka a jednu ze spermie, takže od mámy i od táty má dítě přesně
              50 % autozomální DNA. Kolik z toho je po babičce a kolik po dědovi, už je náhoda – prarodičům proto připadá jen v průměru 25 %.
            </p>
          </Callout>
          <Callout kind="zajimavost" title="Tátův X jde do dcery vcelku">
            <p>
              Muž má jen jeden X, a tak ho v meióze nemá s kým křížit – kromě drobných koncových oblastí <Term id="par">PAR</Term>, kterými se
              páruje s Y. Dcera proto dostane tátův X celý a ten pochází od babičky z otcovy strany. V simulátoru to uvidíš u každé dcery. Dvě
              sestry tak mají od táty stejný X (až na oblasti PAR a nové mutace).
            </p>
          </Callout>
        </div>
        <div className={s.calloutRow}>
          <Callout kind="pointa" title="O kombinaci rozhoduje hlavně náhoda">
            <p>
              Které vajíčko a která spermie se potkají, je v podstatě náhoda. Spermie dozrávají propojené tenkými můstky a sdílejí si
              bílkoviny, takže o tom, která dorazí první, rozhoduje spíš pohyblivost a štěstí než geny, které nese. Proto skončí každá{' '}
              <Term id="alela">alela</Term> rodiče v dítěti zhruba s pravděpodobností 50 %.
            </p>
          </Callout>
          <Callout kind="zjednoduseni">
            <p>
              Crossing-overy v modelu padají na chromozom náhodně a rovnoměrně (skutečné mají horká místa a navzájem se odpuzují; tady
              jen dodržují malý odstup). Délky genetických map jsou přibližné, oblasti PAR na X a Y i nové mutace zanedbáváme. Prarodiče
              kreslíme jednou barvou, i když jsou sami mozaikou svých předků.
            </p>
          </Callout>
        </div>
      </Section>

      <Section title="Tisíc dětí" kicker="Statistika">
        <Prose>
          <p>
            Jedno dítě je jedna náhoda. Nech stejným rodičům narodit tisíc dětí a u každého změř, kolik DNA má od babičky z matčiny strany. Každé
            dítě dostane i sourozence, ať je vidět, kolik DNA spolu sourozenci sdílejí.
          </p>
          <p>
            Proč nevychází vždycky 25 %? Chromozomy se nedědí po jednotlivých genech, ale ve velkých kusech. Vajíčko má jen asi{' '}
            {FACTS.crossoversFemale.value} crossing-overů, spermie asi {FACTS.crossoversMale.value} – na celý genom jen pár desítek přepnutí mezi
            babičkou a dědou. Je to jako hodit mincí čtyřicetkrát: klidně padne 18 orlů a 22 panen. Přepni na myšlenkové pokusy a uvidíš, co by
            udělalo méně nebo víc crossing-overů.
          </p>
        </Prose>
        <ThousandChildren />
        <Callout kind="pointa" title="Sourozenci sdílejí polovinu DNA – v průměru">
          <p>
            Každý sourozenec dostal jinou náhodnou polovinu od mámy a jinou od táty. V simulaci padne 95 % dvojic zhruba mezi 43 a 57 %{' '}
            <Term id="sdilena-dna">sdílené DNA</Term>. Skuteční sourozenci, změření ve velké studii (Visscher a kol., 2006, přes 4 000 dvojic),
            sdíleli asi 37⁠–⁠62 %.
          </p>
        </Callout>
      </Section>

      <Section title="Co dítě dostane od koho" kicker="X, Y a mitochondrie">
        <Prose>
          <p>
            Autozomy dostaneš rovným dílem od obou rodičů a v průměru po čtvrtině od každého prarodiče.{' '}
            <Term id="pohlavni-chromozomy">Pohlavní chromozomy</Term> a mitochondrie ale mají vlastní cesty – a některý prarodič do nich
            nepřispěje vůbec. Přepínej, co sleduješ, a jestli jde o dceru, nebo o syna.
          </p>
        </Prose>
        <InheritancePaths />
        <div className={s.calloutRow}>
          <Callout kind="zajimavost" title="Syn má od mámy o kousek víc DNA">
            <p>
              Dcera má od obou rodičů přesně stejně. Syn dostane od mámy velký X a od táty mnohem menší Y, takže od mámy má asi{' '}
              {formatPercent(SON_FROM_MOM, 1)} jaderné DNA – a k tomu všechnu mitochondriální.
            </p>
          </Callout>
          <Callout kind="pointa" title="Dvě linie, které se nemíchají">
            <p>
              <Term id="mitochondrialni-dna">mtDNA</Term> jde jen po ženské linii (máma, její máma, její máma…) a chromozom Y jen po mužské. Proto se
              podle nich dají sledovat předkové daleko do minulosti – víc v kapitole <ChapterLink to="zajimavosti" />.
            </p>
          </Callout>
        </div>
      </Section>

      <Section kind="summary" title="Shrnutí" kicker="Co si odnést">
        <ol className="bl-recap">
          <li>
            Vajíčko a spermie přinesou po 23 chromozomech. Vznikne zygota se 46 chromozomy; sady obou rodičů se poprvé sejdou až na vřeténku
            prvního dělení.
          </li>
          <li>Pohlaví určí spermie: s X dcera, s Y syn, zhruba 50 : 50. Gen SRY na chromozomu Y spustí vývoj varlat.</li>
          <li>
            Od mámy i od táty má dítě přesně polovinu autozomální DNA, od každého prarodiče jen v průměru čtvrtinu – chromozomy se dědí ve
            velkých kusech.
          </li>
          <li>Sourozenci sdílejí v průměru 50 % DNA, každá dvojice ale jinak. O tom, co se spojí, rozhoduje hlavně náhoda.</li>
          <li>Tátův X jde do dcery celý, Y jde z otce na syna a mitochondriální DNA dostaneš jen od mámy.</li>
        </ol>
        <Prose>
          <p>
            Kromě nové kombinace si každé dítě nese i {FACTS.deNovoPerChild.text}, většinou z tátovy spermie – víc v kapitole{' '}
            <ChapterLink to="puvod-mutaci" />.
          </p>
        </Prose>
        <nav className={s.nextLinks} aria-label="Navazující kapitoly">
          <ChapterLink to="meioza">Meióza krok za krokem – jak vznikají promíchané chromozomy gamet</ChapterLink>
          <ChapterLink to="dominance">Dominance a recesivita – které alely z nové kombinace se projeví</ChapterLink>
          <ChapterLink to="zajimavosti">Zvláštní případy dědičnosti – mtDNA, Y, dvojčata a příbuznost</ChapterLink>
        </nav>
      </Section>
      <Section kind="quiz" title="Ověř si" kicker="Tři otázky na závěr">
        <SelfCheck questions={CHECK} />
      </Section>
    </ChapterShell>
  );
}
