import { Callout, ChapterLink, ChapterShell, Prose, Section, SelfCheck, Term } from '@/components';
import { FACTS } from '@/content/facts';
import { MITOCHONDRIAL_DNA } from '@/lib/genetics/chromosomes';
import { formatInt } from '@/lib/format';
// sbalitelný blok sdílíme se sesterskou kapitolou (stejný vzhled jako Callout)
import { Fold } from '../zapinani-genu/Fold';
import { CHECK } from './check';
import { Epigenetics } from './Epigenetics';
import { IdentityGrid } from './Identity';
import { Imprinting } from './Imprinting';
import { LineageFamily } from './Lineage';
import { MitoFate } from './MitoFate';
import { Relatedness } from './Relatedness';
import { Twins } from './Twins';
import { XInactivation } from './XInactivation';
import s from './zajimavosti.module.css';

export default function Chapter() {
  return (
    <ChapterShell id="zajimavosti">
      <Section
        title="Mitochondrie od mámy, chromozom Y od táty"
        navTitle="Mitochondrie a chromozom Y"
        kicker="Dvě zvláštní linie"
        intro="Většina DNA se při každém předání promíchá. Dvě části genomu ale putují rodem skoro beze změny: mitochondriální DNA po matkách a chromozom Y po otcích."
      >
        <LineageFamily />
        <Prose>
          <p>
            Mitochondrie, buněčné elektrárny, mají vlastní malou kruhovou <Term id="mitochondrialni-dna">DNA</Term>:{' '}
            {formatInt(MITOCHONDRIAL_DNA.lengthBp)} párů bází a {MITOCHONDRIAL_DNA.genes} genů. Mitochondrie dostane dítě jen z vajíčka. Všichni sourozenci
            proto mají stejnou mtDNA jako jejich matka, babička z matčiny strany a její matka. Synové ji mají také, ale dál ji nepředají.
          </p>
          <p>
            <Term id="pohlavni-chromozomy">Chromozom Y</Term> naopak dostává jen syn od otce. Kromě malých koncových oblastí{' '}
            <span style={{ whiteSpace: 'nowrap' }}>
              (<Term id="par">PAR</Term>),
            </span>{' '}
            kterými se v meióze páruje s X a vyměňuje si s ním úseky, se s ničím nepromíchává. Předává se proto prakticky beze změny – podobně
            jako příjmení, které se tradičně dědí po otci.
          </p>
        </Prose>
        <Prose>
          <p>
            Proč mitochondrie nedostáváme i od otce? Spermie jich do vajíčka vnese jen několik desítek (vajíčko jich má statisíce), navíc skoro bez DNA, a zárodek se jich brzy
            zbaví. Projdi si, co se při <Term id="oplozeni">oplození</Term> s mitochondriemi děje.
          </p>
        </Prose>
        <MitoFate />
        <Callout kind="zajimavost" title="Rodové značky v DNA">
          <p>
            V mtDNA i na chromozomu Y občas vznikne drobná mutace a pak se dědí dál celou linií. Podle takových značek genetici třídí lidi do
            takzvaných <Term id="haploskupina">haploskupin</Term> a sledují, kudy se naši předkové před tisíci i desetitisíci lety stěhovali.
          </p>
        </Callout>
        <Fold kind="zjednoduseni" title="Výjimky a měřítko animace">
          <p>
            Že otcova mtDNA zmizí, platí téměř vždy – popsáno je jen pár vzácných a sporných výjimek. Velikosti v animaci nejsou v měřítku: vajíčko
            má asi 0,1 mm, hlavička spermie asi 5 µm. Mitochondrií kreslíme jen hrstku.
          </p>
        </Fold>
      </Section>

      <Section
        title="Inaktivace X: každá žena je mozaika"
        navTitle="Inaktivace X"
        kicker="Umlčený chromozom"
        intro="Ženy mají dva chromozomy X, muži jeden. Aby geny na X nepracovaly u žen dvojnásob, každá buňka ženského zárodku jeden X umlčí."
      >
        <Prose>
          <p>
            Který X to bude, rozhodne v každé buňce náhoda – zhruba v době, kdy se zárodek uhnízdí v děloze. Umlčený X se sbalí do drobného{' '}
            <Term id="barrovo-telisko">Barrova tělíska</Term> a všechny dceřiné buňky pak mají umlčený tentýž X. Tělo ženy je tak mozaikou
            skvrn: v některých pracuje X od matky, v jiných X od otce. Říká se tomu <Term id="x-inaktivace">inaktivace X</Term>.
          </p>
          <p>
            Posuvníkem nastav, kolik buněk má zárodek v okamžiku umlčení, a mačkej „Zamíchat“. Sleduj, jak moc poměr kolísá, když je buněk málo.
          </p>
        </Prose>
        <XInactivation />
        <Callout kind="priklad" title="Želvovinová kočka">
          <p>
            Gen pro oranžovou barvu srsti leží u koček na chromozomu X. Kočka, která má na jednom X alelu pro oranžovou a na druhém pro černou, je
            mozaika oranžových a černých skvrn. Kocour má X jen jeden, takže bývá celý oranžový, nebo celý černý. Želvovinový kocour je vzácnost –
            obvykle má jeden X navíc (XXY), nebo je směsí buněk XX a XY. U tříbarevných koček přidává bílé skvrny jiný gen, který na X neleží.
          </p>
        </Callout>
        <Callout kind="pointa" title="Proč mají přenašečky někdy příznaky">
          <p>
            U <Term id="prenasec">přenašečky</Term> nemoci vázané na X rozhoduje náhoda, v kolika buňkách zůstal aktivní zdravý X. Když vyjde
            nepříznivě, může mít například přenašečka hemofilie mírné příznaky – snáz se jí tvoří modřiny nebo déle krvácí.
          </p>
        </Callout>
        <Fold kind="zjednoduseni" title="Skutečné skvrny jsou spíš proužky">
          <p>
            Model nechá každou buňku zárodku vyrůst v jednu souvislou skvrnu. Ve skutečnosti se potomci buněk při růstu promíchávají – v kůži
            tvoří proužky (Blaschkovy linie). A umlčení není úplné: {FACTS.xInactivationEscape.text} mu unikne a pracuje i z umlčeného
            chromozomu, mimo jiné většina genů v oblastech <Term id="par">PAR</Term>.
          </p>
        </Fold>
      </Section>

      <Section
        title="Dvojčata"
        kicker="Jedna zygota, nebo dvě?"
        intro="Jednovaječná dvojčata vzniknou rozdělením jednoho zárodku, dvojvaječná ze dvou vajíček a dvou spermií. Geneticky jde o úplně jiné páry."
      >
        <Prose>
          <p>
            Jednovaječná <Term id="dvojcata">dvojčata</Term> mají téměř stejnou DNA, protože vznikla z jediné <Term id="zygota">zygoty</Term>.
            Liší se jen hrstkou mutací, které vznikly v prvních dnech vývoje zárodku – podle velké studie islandských dvojčat v průměru asi
            pěti. Mají stejné pohlaví.
          </p>
          <p>
            Dvojvaječná dvojčata jsou geneticky obyčejní sourozenci, jen se narodila současně: sdílejí v průměru polovinu DNA a mohou mít různé
            pohlaví. Projdi si vznik obou párů a pak zamíchej – uvidíš, jak se podíl sdílené DNA u dvojvaječných pokaždé trochu liší.
          </p>
        </Prose>
        <Twins />
        <Callout kind="zajimavost" title="Otisky prstů mají jednovaječná dvojčata různé">
          <p>Vzor papilárních linií se tvoří v děloze a záleží i na náhodných drobnostech vývoje, ne jen na DNA.</p>
        </Callout>
      </Section>

      <Section
        title="Kolik DNA sdílíš s příbuznými"
        navTitle="Příbuznost a sdílená DNA"
        kicker="Příbuznost"
        intro="S každým krokem rodokmenem se sdílená DNA v průměru půlí. Skutečná čísla ale kolísají – podle toho, jak se při vzniku vajíček a spermií zrovna promíchaly chromozomy."
      >
        <Prose>
          <p>
            Od každého rodiče máš přesně jednu sadu <Term id="autozom">autozomů</Term>, takže s rodičem sdílíš přesně polovinu. U ostatních
            příbuzných rozhoduje náhoda <Term id="crossing-over">crossing-overu</Term> a rozdělení chromozomů v <Term id="meioza">meióze</Term>:
            sourozenci mají v průměru také 50&nbsp;%, ale klidně i 43 nebo 57&nbsp;%. S <Term id="polorody-sourozenec">polorodým sourozencem</Term> máš
            společného jen jednoho rodiče, a tedy v průměru čtvrtinu.
          </p>
          <p>
            Klikni na příbuzného. Uvidíš cestu přes společné předky a výsledek 200 simulovaných rodin, ve kterých se každé vajíčko a každá spermie
            poskládaly zvlášť (<Term id="sdilena-dna">sdílená DNA</Term> = úseky zděděné po stejném předkovi).
          </p>
        </Prose>
        <Relatedness />
        <Callout kind="pointa" title="Každá meióza půlí">
          <p>
            Očekávaný podíl sdílené DNA spočítáš z rodokmenu: najdi společné předky, spočítej kroky (meiózy) na cestě přes každého z nich a za každý krok
            vynásob ½. Cesty přes různé předky se sečtou. Polorodý sourozenec má s tebou jednu cestu o 2&nbsp;krocích, tedy ¼. Vlastní
            sourozenec dvě – přes mámu i přes tátu –, tedy ¼&nbsp;+&nbsp;¼&nbsp;=&nbsp;½.
          </p>
        </Callout>
        <Callout kind="zajimavost" title="Příbuzní bez společné DNA">
          <p>
            Vzdálení příbuzní nemusejí mít žádnou zjistitelnou společnou DNA. U bratranců ze čtvrtého a vzdálenějšího kolena se často nenajde ani
            jeden společný úsek, přestože podle rodokmenu příbuzní jsou.
          </p>
        </Callout>
        <IdentityGrid />
      </Section>

      <Section title="Imprinting a epigenetika" kicker="Bonus" intro="DNA není jen pořadí bází. Na genech sedí chemické značky, které rozhodují, jestli se gen čte.">
        <Prose>
          <p>
            U malé skupiny genů záleží na tom, od kterého rodiče alela přišla – to je genomický <Term id="imprinting">imprinting</Term>.
            Nejznámější je oblast 15q11–q13 na chromozomu 15. Některé geny tu pracují jen z otcovy kopie, jiný (UBE3A) v neuronech jen z matčiny.
            Když tentýž kus chybí na otcově chromozomu, vznikne Praderův–Williho syndrom, když na matčině, Angelmanův syndrom.
          </p>
        </Prose>
        <Imprinting />
        <Prose>
          <p>
            Imprinting je zvláštní případ <Term id="epigenetika">epigenetiky</Term> – zapínání a vypínání genů bez změny pořadí bází. Všechny buňky
            tvého těla mají (téměř) stejnou DNA, a přesto je jaterní buňka úplně jiná než neuron: každá má zapnutou jinou sadu genů.
          </p>
        </Prose>
        <Epigenetics />
        <Callout kind="omyl" title="Epigenetika se většinou nedědí">
          <p>
            Většina epigenetických značek se při vzniku spermií a vajíček a v raném zárodku smaže. Imprinting je výjimka: jeho značky smazání
            v raném zárodku přečkají. Přepíšou se až v buňkách, ze kterých vznikají spermie nebo vajíčka, a to podle pohlaví člověka, který je
            tvoří. Že by se jiné epigenetické změny u lidí přenášely přes několik generací, je zatím sporné.
          </p>
        </Callout>
      </Section>

      <Section kind="summary" title="Shrnutí" kicker="Co si odnést">
        <ul className="bl-recap">
          <li>Mitochondriální DNA se dědí jen po matce, chromozom Y jen z otce na syna. Obě linie putují rodem skoro beze změny.</li>
          <li>Každá buňka ženského zárodku náhodně umlčí jeden X, proto je tělo ženy mozaika – a přenašečky nemocí na X mohou mít mírné příznaky.</li>
          <li>Jednovaječná dvojčata mají téměř stejnou DNA, dvojvaječná sdílejí asi polovinu jako jiní sourozenci.</li>
          <li>S každou generací se sdílená DNA s příbuzným v průměru půlí, skutečná čísla kolísají.</li>
          <li>Imprinting a epigenetika ukazují, že nezáleží jen na pořadí bází, ale i na tom, které geny jsou zapnuté a od koho alela přišla.</li>
        </ul>
        <div className={s.links}>
          <ChapterLink to="rodokmen" />
          <ChapterLink to="oplozeni" />
          <ChapterLink to="meioza" />
          <ChapterLink to="gamety" />
          <ChapterLink to="puvod-mutaci" />
        </div>
      </Section>
      <Section kind="quiz" title="Ověř si" kicker="Tři otázky na závěr">
        <SelfCheck questions={CHECK} />
      </Section>
    </ChapterShell>
  );
}
