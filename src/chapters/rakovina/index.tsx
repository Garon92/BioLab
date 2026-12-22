import { Callout, ChapterLink, ChapterShell, Prose, Section, SelfCheck, Stat, Term } from '@/components';
import { RelatedChapters } from '@/components/RelatedChapters';
import { CHECK } from './check';
import { CloneGrowth } from './CloneGrowth';
import { GasBrake } from './GasBrake';
import { SmokeDose } from './SmokeDose';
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
      </Section>

      <Section
        title="Jak klon buněk přeroste ostatní"
        kicker="Klony a čas"
        intro="Než vznikne nádor, musí se v jedné buněčné linii sejít několik změn. Trvá to desítky let a většinou k tomu vůbec nedojde."
      >
        <Prose>
          <p>
            Tkáň se celý život obnovuje: staré buňky odumírají a volná místa zaplní potomci jejich sousedů. Když některá buňka dostane
            mutaci, která jí přidá plyn nebo ubere brzdu (<Term id="ridici-mutace">řídicí mutace</Term>), její potomci zaplňují místa
            častěji než ostatní. Vyroste z nich{' '}
            <Term id="klon">klon</Term>, tedy skupina buněk se stejnou změnou.
          </p>
          <p>
            Čím je klon větší, tím spíš v něm některá buňka dostane další změnu. Přehraj si jeden život a sleduj čísla v obrázku: ukazují,
            kde vznikla první, druhá a třetí změna. Pak zkus kouření, zděděnou variantu nebo jiného člověka.
          </p>
        </Prose>
        <CloneGrowth />
        <Callout kind="zajimavost" title="Klony má v těle skoro každý">
          <p>
            Ve středním věku tvoří víc než polovinu zdravého jícnu buňky se změnou v některém genu spojeném s rakovinou. Nádor z nich
            přitom vyroste jen vzácně (Martincorena a kol., 2018).
          </p>
        </Callout>
        <Callout kind="zjednoduseni" title="Kolik změn je potřeba">
          <p>
            Náš model potřebuje tři. Skutečný nádor obvykle potřebuje několik změn v různých genech, často mezi dvěma a osmi. Hromadí se
            desítky let, a proto je rakovina hlavně nemocí vyššího věku.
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
            <ChapterLink to="testy-dna" />
            ).
          </p>
        </Callout>
      </Section>

      <Section title="Mutace z prostředí" kicker="Kouření, slunce, věk" intro="Každý zásah do DNA zvyšuje šanci, že některá buňka nasbírá nebezpečnou kombinaci.">
        <Prose>
          <p>
            Mutace vznikají i bez vnějších vlivů, při každém kopírování DNA (<ChapterLink to="replikace" />
            ). Některé látky a záření jich ale přidávají mnohem víc. UV záření ze slunce a ze solárií poškozuje DNA v kůži (
            <ChapterLink to="mutace" />
            ). Kouření stojí asi za 80–90 % úmrtí na rakovinu plic a mutace přidává i v orgánech, kam se kouř nedostane. Nastav, kolik
            cigaret denně a jak dlouho.
          </p>
        </Prose>
        <SmokeDose />
        <Callout kind="pointa" title="Přestat má smysl i po letech">
          <p>
            Mutace, které už vznikly, nezmizí. U bývalých kuřáků ale v průduškách přibývají buňky, které poškození unikly: mají jich asi
            čtyřikrát víc než lidé, kteří kouří dál (Yoshida a kol., 2020).
          </p>
        </Callout>
      </Section>

      <Section kind="summary" title="Shrnutí" kicker="Co si odnést">
        <ul className="bl-recap">
          <li>Rakovina je nemoc genů jedné buněčné linie: mutace se v ní hromadí během života.</li>
          <li>Klony buněk s jednou změnou má skoro každý. Nádor vznikne, až když se jich v jednom klonu sejde víc.</li>
          <li>Onkogen (plyn) stačí změnit v jedné kopii, nádorový supresor (brzda) musí ztratit obě.</li>
          <li>Kdo zdědí jednu poškozenou brzdu, má ji ve všech buňkách – nádor u něj vzniká snáz a dřív. Dědí se sklon, ne nádor.</li>
          <li>Kouření, UV záření a věk přidávají mutace, a tím zvyšují riziko.</li>
        </ul>
        <RelatedChapters chapters={['mutace', 'puvod-mutaci', 'testy-dna']} />
      </Section>

      <Section kind="quiz" title="Ověř si" kicker="Čtyři otázky na závěr">
        <SelfCheck questions={CHECK} />
      </Section>
    </ChapterShell>
  );
}
