import { Callout, ChapterLink, ChapterShell, Prose, Section, SelfCheck, Stat, Term } from '@/components';
import { RelatedChapters } from '@/components/RelatedChapters';
import { CHECK } from './check';
import { GasBrake } from './GasBrake';
import { TwoHit } from './TwoHit';
import s from './rakovina.module.css';

export default function Chapter() {
  return (
    <ChapterShell id="rakovina">
      <Section
        title="Dva zásahy do jednoho genu"
        kicker="Dvouzásahová hypotéza"
        intro="Retinoblastom je vzácný nádor sítnice malých dětí. Na něm v roce 1971 Alfred Knudson ukázal, proč se sklon k rakovině může dědit."
        feature={<TwoHit />}
      >
        <Prose>
          <p>
            Gen RB1 je v buňce jako brzda dělení. Každá buňka ho má ve dvou kopiích – jednu od matky, jednu od otce – a dokud funguje
            aspoň jedna, buňka se dělí normálně. Nádor vznikne až v buňce, kde náhodné <Term id="somaticka-mutace">mutace</Term>{' '}
            vyřadí obě kopie.
          </p>
          <p>
            Většina dětí se rodí se dvěma funkčními kopiemi. Některé ale jednu poškozenou zdědí – pak ji má každá buňka jejich těla a stačí
            jediný zásah. Přepni, jestli dítě poškozenou kopii zdědilo, a spusť prvních pět let života.
          </p>
        </Prose>
        <Callout kind="pointa" title="Dědí se sklon, ne nádor">
          <p>
            Dítě nezdědí nádor, ale buňky, které jsou o jeden krok blíž k němu. Proto se u dědičné formy nádor objeví dřív a často v obou
            očích. Tomu se říká <Term id="dvouzasahova-hypoteza">dvouzásahová hypotéza</Term>.
          </p>
        </Callout>
      </Section>

      <Section
        title="Plyn a brzdy"
        kicker="Onkogeny a nádorové supresory"
        intro="O dělení buňky rozhodují geny, které ho pohánějí, a geny, které ho brzdí. Nádor vzniká, když se pokazí obojí."
      >
        <Prose>
          <p>
            <Term id="onkogen">Onkogeny</Term> jsou jako plyn: jejich změněná verze pošle buňce signál k dělení, i když nemá. Stačí k tomu
            jedna změněná kopie. <Term id="nadorovy-supresor">Nádorové supresory</Term> jsou brzdy – zastaví dělení, třeba když je DNA
            poškozená. Tady musí vypadnout obě kopie, protože jedna funkční brzda stačí. Klikni na kopie genů a sleduj, co dělá buňka.
          </p>
        </Prose>
        <GasBrake />
        <Callout kind="zjednoduseni" title="Jak se změny v buňce hromadí">
          <p>
            Skutečný nádor obvykle potřebuje několik takových změn v různých genech – často mezi dvěma a osmi. Hromadí se v jedné buněčné
            linii postupně, často desítky let, a proto je rakovina hlavně nemocí vyššího věku.
          </p>
        </Callout>
      </Section>

      <Section
        title="Když se sklon dědí"
        kicker="Dědičná predispozice"
        intro="Asi 5–10 % nádorů souvisí se zděděnou variantou, která buňkám chybějící krok ušetří. Nejznámější jsou geny BRCA1 a BRCA2."
      >
        <Prose>
          <p>
            <Term id="brca">BRCA1 a BRCA2</Term> pomáhají opravovat poškozenou DNA. Kdo zdědí škodlivou variantu, má v každé buňce jen
            jednu funkční kopii – stejně jako dítě s dědičným retinoblastomem. Riziko rakoviny prsu je pak mnohem vyšší:
          </p>
        </Prose>
        <div className={s.riskStats}>
          <Stat value="asi 13 %" label="všechny ženy" hint="riziko rakoviny prsu během života" />
          <Stat value="asi 72 %" label="se škodlivou variantou BRCA1" hint="do 80 let (Kuchenbaecker a kol. 2017)" />
          <Stat value="asi 69 %" label="se škodlivou variantou BRCA2" hint="do 80 let (Kuchenbaecker a kol. 2017)" />
        </div>
        <Callout kind="priklad" title="Co s tím">
          <p>
            Nositelka varianty nemusí onemocnět. Může ale chodit na častější prohlídky nebo zvážit preventivní operaci – a o variantě říct
            příbuzným: její sourozenci i děti ji mohli zdědit s pravděpodobností 1/2. Test se dělá po genetickém poradenství (víc v kapitole{' '}
            <ChapterLink to="zapinani-genu" />
            ).
          </p>
        </Callout>
      </Section>

      <Section title="Mutace z prostředí" kicker="Kouření, slunce, věk" intro="Každý zásah do DNA zvyšuje šanci, že některá buňka nasbírá nebezpečnou kombinaci.">
        <Prose>
          <p>
            Mutace vznikají i bez vnějších vlivů – při každém kopírování DNA (<ChapterLink to="replikace" />
            ). Některé látky a záření jich ale přidávají mnohem víc. Kouření stojí asi za 80–90 % úmrtí na rakovinu plic. UV záření ze
            slunce a ze solárií poškozuje DNA v kůži (<ChapterLink to="mutace" />
            ). Čím déle člověk žije a čím víc zásahů jeho buňky dostanou, tím větší je šance, že se v jedné z nich sejde plyn i chybějící
            brzdy.
          </p>
        </Prose>
      </Section>

      <Section kind="summary" title="Shrnutí" kicker="Co si odnést">
        <ul className="bl-recap">
          <li>Rakovina je nemoc genů jedné buněčné linie: mutace se v ní hromadí během života.</li>
          <li>Onkogen (plyn) stačí změnit v jedné kopii, nádorový supresor (brzda) musí ztratit obě.</li>
          <li>Kdo zdědí jednu poškozenou brzdu, má ji ve všech buňkách – nádor u něj vzniká snáz a dřív. Dědí se sklon, ne nádor.</li>
          <li>Kouření, UV záření a věk přidávají mutace, a tím zvyšují riziko.</li>
        </ul>
        <RelatedChapters chapters={['mutace', 'puvod-mutaci', 'zapinani-genu']} />
      </Section>

      <Section kind="quiz" title="Ověř si" kicker="Tři otázky na závěr">
        <SelfCheck questions={CHECK} />
      </Section>
    </ChapterShell>
  );
}
