import { Callout, ChapterLink, ChapterShell, Prose, Section, SelfCheck, Term } from '@/components';
import { FACTS } from '@/content/facts';
import { chromosome } from '@/lib/genetics/chromosomes';
import { formatNumber, formatPercent } from '@/lib/format';
import { CHECK } from './check';
import { Karyogram } from './Karyogram';
import { Anatomy } from './Anatomy';
import { CellCycle } from './CellCycle';
import { LocusExplorer } from './LocusExplorer';
import { ChromosomeFacts } from './ChromosomeFacts';
import { nb, stretchedCm } from './data';
import s from './chromozomy.module.css';

export default function Chapter() {
  const chr1Cm = formatNumber(stretchedCm(chromosome('1')), 1);
  return (
    <ChapterShell id="chromozomy">
      <Section title="23 párů chromozomů" kicker="Karyogram"
        intro="Klikni na kterýkoli pár a podívej se, jak je dlouhý, kolik nese genů a které známé geny na něm leží. Přepni si i na muže."
      >
        <Karyogram />
        <Prose>
          <p>
            Každá buňka tvého těla, která má jádro, v něm nese DNA rozdělenou do 46 dlouhých kusů – <Term id="chromozom">chromozomů</Term>.
            Seřazené do párů podle velikosti tvoří <Term id="karyotyp">karyogram</Term>. (Zralé červené krvinky jádro ani chromozomy nemají,
            přestože tvoří asi {formatPercent(FACTS.redBloodCellShare.value)} všech buněk těla. Spermie a vajíčka nesou jen 23 chromozomů.)
          </p>
          <p>
            Z každého páru máš jeden chromozom od matky – přineslo ho vajíčko – a jeden od otce, ze spermie. Prvních 22 párů tvoří{' '}
            <Term id="autozom">autozomy</Term>, stejné u žen i mužů. Poslední pár jsou <Term id="pohlavni-chromozomy">pohlavní chromozomy</Term>:
            XX u žen, XY u mužů.
          </p>
        </Prose>
        <Callout kind="zjednoduseni">
          <p>
            Chromozomy kreslíme jako hladké tyčinky, ve stejném měřítku podle skutečné délky jejich DNA. Proužky jsou jen ilustrační – skutečné
            pruhy po obarvení (<Term id="g-pruhy">G-pruhy</Term>) vypadají jinak. Barvy jen ukazují, od koho chromozom pochází.
          </p>
        </Callout>
      </Section>

      <Section title="Z čeho se chromozom skládá" kicker="Anatomie">
        <Prose>
          <p>
            Chromozom je jedna velmi dlouhá molekula <Term id="dna">DNA</Term> namotaná na bílkoviny{' '}
            <span className={s.nowrap}>
              (<Term id="chromatin">chromatin</Term>).
            </span>{' '}
            Zúžené místo, <Term id="centromera">centromera</Term>, ho dělí na kratší <Term id="ramenka">raménko p</Term> a delší raménko q.
            Konce chrání <Term id="telomera">telomery</Term>.
          </p>
          <p>
            Než se buňka rozdělí, DNA se zkopíruje{' '}
            <span className={s.nowrap}>
              (<Term id="replikace">replikace</Term>).
            </span>{' '}
            Chromozom pak tvoří dvě stejné{' '}
            <Term id="chromatida">sesterské chromatidy</Term> spojené v centromeře. Přepni si oba stavy a klikni na jednotlivé části.
          </p>
        </Prose>
        <Anatomy />
        <Callout kind="omyl" title="Chromozom nemá pořád tvar X">
          <p>
            Tvar X vzniká jen na krátkou dobu kolem dělení buňky, kdy je chromozom zdvojený a extrémně stažený. Většinu času je chromozom
            rozvolněný, ve většině buněk jako jediná chromatida – a v buňkách, které se už nedělí, třeba v neuronech, tvar X nemá nikdy. Na fotkách ho vidíš jako X proto, že
            se chromozomy fotí právě v dělení, kdy jsou nejlépe vidět.
          </p>
        </Callout>
        <Prose>
          <p>
            Projdi si jeden <Term id="bunecny-cyklus">buněčný cyklus</Term> a sleduj, kolik času chromozom stráví v jaké podobě.
          </p>
        </Prose>
        <CellCycle />
      </Section>

      <Section title="Gen, alela, lokus" kicker="Slovník dědičnosti">
        <Prose>
          <p>
            <Term id="gen">Gen</Term> je úsek DNA s návodem na jednu bílkovinu (nebo funkční RNA). Místo, kde na chromozomu leží, je jeho{' '}
            <Term id="lokus">lokus</Term> – gen ABO třeba leží na chromozomu 9 v proužku 9q34.2.
          </p>
          <p>
            Oba chromozomy jednoho páru, <Term id="homologni-chromozomy">homologní chromozomy</Term>, nesou stejné geny ve stejném pořadí. Verze
            genu se ale můžou lišit – každá verze je jedna <Term id="alela">alela</Term>. Od matky můžeš mít alelu A, od otce alelu 0.
          </p>
          <p>
            Dvojice alel, kterou máš, je tvůj <Term id="genotyp">genotyp</Term> (třeba A0). To, jak se projeví, je{' '}
            <Term id="fenotyp">fenotyp</Term> (krevní skupina A). Vyber gen a nastav alely na obou chromozomech.
          </p>
        </Prose>
        <LocusExplorer />
        <Callout kind="omyl" title="Recesivní neznamená vzácná">
          <p>
            Alela 0 je <Term id="recesivni">recesivní</Term>, a přesto je to celosvětově nejčastější alela genu ABO.{' '}
            <Term id="dominantni">Dominance</Term> jen říká, která alela se projeví u <Term id="heterozygot">heterozygota</Term> – ne jak je
            alela častá, ani jestli je „lepší“.
          </p>
        </Callout>
      </Section>

      <Section title="Největší, nejmenší, nejhustší" kicker="Čísla">
        <Prose>
          <p>
            Chromozomy se dost liší velikostí i tím, kolik nesou genů. Celý <Term id="genom">genom</Term> má {nb(FACTS.proteinCodingGenes.text)}{' '}
            a jejich kódující úseky tvoří {nb(FACTS.codingFraction.text)}. Zbytek DNA tvoří introny, regulační úseky, opakující se sekvence a úseky,
            jejichž funkci zatím neznáme.
          </p>
          <p>Klikni na kartičku a graf ukáže, o čem mluví. Zkus i seřazení podle hodnoty.</p>
        </Prose>
        <ChromosomeFacts />
        <Callout kind="zajimavost">
          <p>
            DNA chromozomu 1 by natažená měřila asi {chr1Cm}&nbsp;cm. Všech 46 chromozomů jedné buňky měří dohromady{' '}
            {nb(FACTS.dnaPerCellMeters.text)} – a vejdou se do jádra o průměru několika tisícin milimetru.
          </p>
        </Callout>
      </Section>

      <Section kind="summary" title="Shrnutí" kicker="Co si odnést">
        <Callout kind="pointa" title="Každý gen máš dvakrát">
          <p>
            Jednu kopii od matky, druhou od otce. Výjimkou jsou u mužů geny na X a Y: ty mají jen jednou (kromě krátkých společných úseků na
            koncích, <Term id="par">PAR</Term>). Obě kopie můžou být různé alely. Do každé spermie a každého vajíčka se náhodně dostane jen
            jedna z nich – proto se děti stejných rodičů můžou lišit.
          </p>
        </Callout>
        <Prose>
          <ul className="bl-recap">
            <li>46 chromozomů = 23 párů. V každém páru je jeden chromozom od matky a jeden od otce.</li>
            <li>Chromozom je jedna molekula DNA. Po replikaci má dvě sesterské chromatidy; tvar X má jen kolem dělení buňky.</li>
            <li>Gen leží na určitém místě, lokusu. Homologní chromozomy mají stejné geny, ale můžou nést různé alely.</li>
            <li>Genotyp jsou alely, které máš. Fenotyp je to, jak se projeví.</li>
          </ul>
          <p className={s.next}>Kam dál:</p>
          <ul className={s.nextList}>
            <li>
              Jak se páry rozdělí do spermie a vajíčka: <ChapterLink to="meioza" />
            </li>
            <li>
              Proč se jedna alela prosadí a druhá ne: <ChapterLink to="dominance" />
            </li>
            <li>
              Jak se chromozom před dělením zkopíruje: <ChapterLink to="replikace" />
            </li>
          </ul>
        </Prose>
      </Section>
      <Section kind="quiz" title="Ověř si" kicker="Tři otázky na závěr">
        <SelfCheck questions={CHECK} />
      </Section>
    </ChapterShell>
  );
}
