import { Callout, ChapterLink, ChapterShell, Prose, Section, SelfCheck, Term } from '@/components';
import { FACTS } from '@/content/facts';
import { CHECK } from './check';
import { LineageTree } from './LineageTree';
import { DeNovoAge } from './DeNovoAge';
import { NondisjunctionLab } from './NondisjunctionLab';
import { AneuploidyExplorer } from './AneuploidyExplorer';
import { MaternalAge } from './MaternalAge';
import { LifeCycleRecap } from './LifeCycleRecap';
import { NB, WJ } from './text';
import s from './puvod.module.css';
import r from './recap.module.css';

export default function Chapter() {
  return (
    <ChapterShell id="puvod-mutaci">
      <Section title="Tělo, nebo zárodečná linie" kicker="Rodokmen buněk"
        intro="Vyber buňku, stiskni „Vyvolej mutaci“ a sleduj, kam se rozšíří."
      >
        <LineageTree />
        <Prose>
          <p>
            Všech asi 30{NB}bilionů buněk tvého těla pochází z jediné – ze <Term id="zygota">zygoty</Term>. Dělením z ní vznikl obrovský rodokmen. Když
            se v některé buňce objeví <Term id="mutace">mutace</Term>, zdědí ji všichni její potomci – a nikdo jiný.
          </p>
          <p>
            Proto rozhoduje, <strong>kdy</strong> a <strong>kde</strong> mutace vznikne. Dětem se předá jen to, co se dostane do zárodečné linie – do buněk, ze kterých budou spermie nebo vajíčka.
          </p>
        </Prose>
        <div className={s.calloutRow}>
          <Callout kind="pointa" title="Čím dřív, tím víc buněk">
            <p>
              Mutace v jedné z prvních buněk zárodku se dostane do kusu každého orgánu – tělo je <Term id="mozaicismus">mozaika</Term> – a často
              i do zárodečné linie. Mutace v kožní buňce dospělého zůstane v drobném <Term id="klon">klonu</Term>. <Term id="somaticka-mutace">Somatická mutace</Term>,
              která se do zárodečné linie nedostala, zanikne s tebou, ať je klon jakkoli velký.
            </p>
          </Callout>
          <Callout kind="zajimavost" title="Každá tvoje buňka je trochu jiná">
            <p>
              Mutace přibývají celý život – při kopírování DNA i poškozením (UV, kouř, vlastní chemie buňky). Kmenové buňky krve, střeva nebo jater
              přiberou zhruba 15–{WJ}50{NB}mutací za rok, takže každá buňka dospělého nese stovky až tisíce vlastních změn. V kůži, která léta chytala
              slunce, i víc.
            </p>
          </Callout>
        </div>
      </Section>

      <Section title="Nové mutace a věk rodičů" kicker="De novo">
        <Prose>
          <p>
            Každé dítě má v DNA {FACTS.deNovoPerChild.text}, které nemá ani jeden z rodičů. Říká se jim <Term id="de-novo">de novo mutace</Term>.
            Většina vznikla v zárodečné linii rodičů – asi 4 z{NB}5 v buňkách, ze kterých vznikají spermie.
          </p>
          <p>
            Posuň věk otce a matky a sleduj, kolik nových mutací dítě v průměru dostane a od koho. Skoro všechny padnou mimo úseky, které kódují
            bílkoviny, a naprostá většina nic nezmění.
          </p>
        </Prose>
        <DeNovoAge />
        <div className={s.calloutRow}>
          <Callout kind="pointa" title="Hodiny tikají hlavně otci">
            <p>
              Dítě 40letého otce má v průměru asi o 15{NB}nových mutací víc než dítě 30letého. Riziko, že některá zasáhne důležitý gen, tím roste jen
              mírně: velká většina nových mutací nic nezmění.
            </p>
          </Callout>
          <Callout kind="omyl" title={`Mutace nevznikají „k${NB}něčemu“`}>
            <p>
              Mutace nejsou cílené. Některá místa v DNA sice mutují častěji než jiná, ale buňka si nevybírá, kde by se změna hodila. Většina mutací
              je neutrální, část škodí a jen málokterá je k užitku.
            </p>
          </Callout>
        </div>
      </Section>

      <Section
        title="Chromozom navíc, nebo chybí"
        kicker="Nondisjunkce"
        intro="Při meióze se chromozomy musí rozdělit přesně: do každé gamety jeden z každého páru. Stačí jedno selhání a gameta má chromozom navíc, nebo jí chybí."
      >
        <Prose>
          <p>
            Mutace nemusí být jen změna písmen v DNA. Někdy se splete celé dělení: v <Term id="meioza">meióze</Term> se pár chromozomů – nebo dvě
            sesterské chromatidy – nerozejde a obojí odejde do stejné buňky. Tomu se říká <Term id="nondisjunkce">nondisjunkce</Term> a výsledkem
            je nesprávný počet chromozomů, <Term id="aneuploidie">aneuploidie</Term>.
          </p>
          <p>Přepni, ve kterém dělení se chyba stane, a projdi meiózu krok za krokem. Sleduj malý pár chromozomů.</p>
        </Prose>
        <NondisjunctionLab />
        <div className={s.calloutRow}>
          <Callout kind="pointa" title="Chyba v meióze I pokazí všechny čtyři gamety, v meióze II jen dvě">
            <p>
              Všimni si i barev. Po chybě v meióze I nese gameta navíc oba různé chromozomy páru (růžový i modrý), po chybě v meióze II dvě
              sesterské kopie téhož. Podobně to genetici poznají z DNA dítěte a rodičů – a proto víme, že trisomie 21 vzniká nejčastěji v meióze
              I ve vajíčku.
            </p>
          </Callout>
          <Callout kind="zjednoduseni">
            <p>
              Ukazujeme jen chyby v meióze. Chromozomy se můžou rozejít špatně i při mitóze po oplození – pak vznikne{' '}
              <Term id="mozaicismus">mozaika</Term>, kdy chromozom navíc má jen část buněk. Chromozomy zygoty kreslíme jako jednu skupinu, ve
              skutečnosti leží zprvu ve dvou <Term id="prvojadro">prvojádrech</Term>. A vajíčko dokončí meiózu II až ve chvíli oplození.
            </p>
          </Callout>
        </div>
        <Prose>
          <p>
            Co pak zárodek čeká, záleží na tom, kterého chromozomu se chyba týká. Přepni, jestli chromozom přebývá, nebo chybí, a klikni na
            chromozom.
          </p>
        </Prose>
        <AneuploidyExplorer />
        <Callout kind="pointa" title="Většina takových zárodků se nenarodí">
          <p>
            Chybný počet chromozomů má zhruba polovina zárodků z potratů v prvním trimestru – a mnoho dalších zanikne ještě dřív, často tak brzy,
            že žena o těhotenství ani neví. Narodit se dá prakticky jen s trisomií 13, 18 nebo 21, tedy autozomů s nejmenším počtem genů, a s
            chybou v počtu pohlavních chromozomů.
          </p>
        </Callout>
      </Section>

      <Section
        title="Proč záleží na věku matky"
        kicker="Trisomie 21"
        intro="Riziko trisomie 21 stoupá s věkem matky. Hlavní příčina je v tom, jak dlouho vajíčko čeká na dokončení meiózy."
      >
        <Prose>
          <p>
            Meióza I začne ve vaječníku ještě před narozením ženy – a zastaví se. Každý <Term id="oocyt">oocyt</Term> pak čeká v profázi I až do své
            ovulace: ve 20{NB}letech ženy čekal 20{NB}let, ve 40{NB}letech 40. Celou tu dobu drží jeho chromozomy pohromadě bílkovinné kroužky{' '}
            <Term id="kohezin">kohezinu</Term> a ty se během čekání skoro neobnovují.
          </p>
          <p>
            S věkem jich proto ubývá, páry chromozomů drží hůř a při dokončení meiózy se snáz rozejdou špatně. Posuň věk matky a sleduj, jak riziko
            trisomie 21 roste.
          </p>
        </Prose>
        <MaternalAge />
        <div className={s.calloutRow}>
          <Callout kind="omyl" title="„Downův syndrom se dědí“">
            <p>
              Většinou ne. Asi 95{NB}% případů je volná trisomie 21, která vznikne nově při vzniku vajíčka nebo spermie – rodiče mají chromozomy
              v pořádku. Asi 9 z{NB}10 takových chyb pochází z vajíčka, nejčastěji z meiózy I. Jen asi 3–{WJ}4{NB}% případů jsou translokační formy
              (víc v kapitole <ChapterLink to="mutace" />) a jen u části z nich nese translokaci jeden z rodičů. Zbylé asi 1–{WJ}2{NB}% tvoří
              mozaiky.
            </p>
          </Callout>
          <Callout kind="zajimavost" title="Věk otce působí jinak">
            <p>
              U otce s věkem přibývá hlavně drobných mutací v DNA – viz graf nových mutací o kus výš. Na trisomii 21 se otec podílí málo: ze
              spermie pochází chyba jen asi v 5–{WJ}10{NB}% případů.
            </p>
          </Callout>
        </div>
      </Section>

      <Section kind="summary" title="Shrnutí" kicker="Co si odnést" intro="Čtyři místa a chvíle, kdy v DNA vznikají změny – a které z nich můžou přejít na dítě.">
        <LifeCycleRecap />
        <nav className={r.nextLinks} aria-label="Navazující kapitoly">
          <ChapterLink to="prehled">Koloběh dědičnosti – DNA z generace na generaci</ChapterLink>
          <ChapterLink to="replikace">Kopírování DNA – kde se rodí chyby a jak se opravují</ChapterLink>
          <ChapterLink to="mutace">Typy mutací – co změna udělá s bílkovinou</ChapterLink>
          <ChapterLink to="gamety">Spermie a vajíčko – proč vajíčko čeká desítky let</ChapterLink>
        </nav>
      </Section>
      <Section kind="quiz" title="Ověř si" kicker="Tři otázky na závěr">
        <SelfCheck questions={CHECK} />
      </Section>
    </ChapterShell>
  );
}
