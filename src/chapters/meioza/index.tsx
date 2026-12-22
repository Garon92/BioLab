import { Callout, ChapterLink, ChapterShell, Prose, Section, SelfCheck, Stat, Term } from '@/components';
import { RelatedChapters } from '@/components/RelatedChapters';
import { FACTS } from '@/content/facts';
import { formatInt } from '@/lib/format';
import { CHECK } from './check';
import { MeiosisLab } from './MeiosisLab';
import { GameteFactory } from './GameteFactory';
import { HumanGametes } from './HumanGametes';
import s from './meioza.module.css';

const NB = ' ';

export default function Chapter() {
  return (
    <ChapterShell id="meioza">
      <Section
        title="Meiotická laboratoř"
        kicker="Krok za krokem"
        intro="Jedna buňka, tři páry chromozomů, deset kroků. Na konci z ní budou čtyři buňky s poloviční sadou – a každá jiná."
        feature={<MeiosisLab />}
      >
        <Prose>
          <p>
            Spermie a vajíčka vznikají <Term id="meioza">meiózou</Term>. Buňka ve varleti nebo ve vaječníku jednou zkopíruje DNA a pak se
            dvakrát po sobě rozdělí. Ze dvou sad chromozomů{' '}
            <span className={s.nobr}>
              (<Term id="diploidni">2n</Term>)
            </span>{' '}
            tak zbude jedna{' '}
            <span className={s.nobr}>
              (<Term id="haploidni">n</Term>).
            </span>
          </p>
          <p>
            Projdi meiózou krok za krokem. Ve 4. kroku přidáváš a rušíš <Term id="crossing-over">crossing-overy</Term> kliknutím na{' '}
            <Term id="bivalent">bivalent</Term>, v 5. a 8. kroku otáčíš páry a chromozomy. Na konci uvidíš, které{' '}
            <Term id="alela">alely</Term> skončily ve kterých buňkách. Přepínačem nahoře porovnáš vznik spermií a vajíčka –{' '}
            <Term id="spermatogeneze">spermatogenezi</Term> a <Term id="oogeneze">oogenezi</Term>.
          </p>
        </Prose>
        <div className="bl-notes">
          <Callout kind="pointa" title="Crossing-over není nehoda">
            <p>
              Je to řízený proces. Buňka v profázi I sama nastřihne DNA (enzymem SPO11) a zlomy opraví podle homologního chromozomu – část
              z nich jako výměnu úseků. Řízený je hlavně počet výměn (na každém páru aspoň jedna), kde přesně proběhnou, je z velké části
              náhoda. Vzniklá <Term id="chiasma">chiasmata</Term> drží homology u sebe, dokud se v anafázi I správně nerozejdou. Bez nich
              hrozí chybné rozdělení chromozomů, takzvaná <Term id="nondisjunkce">nondisjunkce</Term>.
            </p>
          </Callout>
          <Callout kind="zjednoduseni" title="Proč vidíš jen tři páry chromozomů">
            <p>
              Ukazujeme 3 páry chromozomů místo 23 a 4 geny místo asi {formatInt(FACTS.proteinCodingGenes.value)}. Chromozomy kreslíme stažené už od 1. kroku; ve skutečnosti jsou při kopírování DNA rozvolněné a zhušťují se až v profázi I. Chromatidy kreslíme rovně a chiasmata jen jako značky – ve skutečnosti jsou chromozomy v profázi I propletené a stočené.
              Sesterské chromatidy drží pohromadě po celé délce <Term id="kohezin">kohezin</Term>, my kreslíme jen spojku v centromeře. Ani
              buňky nejsou v měřítku: vajíčko je mnohem větší a spermie dostanou bičík, až když po meióze dozrají.
            </p>
          </Callout>
        </div>
      </Section>

      <Section
        title="Továrna na gamety"
        kicker="Simulace"
        intro="Jedna meióza je jedna náhoda. Nech stejnou buňku projít meiózou desetkrát nebo stokrát a porovnej, co vyjde."
      >
        <Prose>
          <p>
            Bez crossing-overu by rozmanitost dělalo jen natočení párů v metafázi I: 3 páry dají 2³{NB}={NB}8 kombinací celých chromozomů. Geny B
            a C by pak vždy cestovaly spolu, protože leží na stejném chromozomu.
          </p>
          <p>
            S crossing-overem se B a C občas oddělí a přibude dalších 8 kombinací alel. Hlavně ale skoro žádné dvě gamety nemají stejnou
            mozaiku DNA: místa výměny se pokaždé losují znovu. Najetím na řádek dole (nebo klepnutím) zvýrazníš gamety s danou kombinací.
          </p>
        </Prose>
        <GameteFactory />
        <div className="bl-notes">
          <Callout kind="pointa" title="Geny na stejném chromozomu se dědí spolu">
            <p>
              Tomu se říká <Term id="vazba-genu">vazba genů</Term>. Rozdělit je může jen crossing-over, který proběhne mezi nimi – a čím jsou
              od sebe dál, tím častěji se to stane. Jak toho využít k předpovědi, ukazuje kapitola <ChapterLink to="krizeni" />.
            </p>
          </Callout>
          <Callout kind="omyl" title="Crossing-over nové alely skoro nevytváří">
            <p>
              Jen přeskládá, které alely leží spolu na jednom chromozomu – jako B s c v továrně nahoře. Nové alely vznikají hlavně mutacemi.
              Výjimečně vznikne nová alela i při crossing-overu: když výměna proběhne přímo uvnitř genu mezi dvěma odlišnými alelami, nebo
              když se chromozomy spárují nepřesně (nerovný crossing-over).
            </p>
          </Callout>
        </div>
      </Section>

      <Section
        title="Jak je to u člověka"
        kicker="Skutečná čísla"
        intro="Lidská buňka má 23 párů a na každém z nich proběhne zpravidla aspoň jeden crossing-over. Spolu s náhodným natočením párů to znamená, že dvě stejné gamety prakticky nevzniknou."
      >
        <div className={s.bigNumbers}>
          <Stat value={`2²³${NB}=${NB}${formatInt(FACTS.assortmentCombinations.value)}`} label="kombinací chromozomů v jedné gametě" hint="jen z náhodného natočení 23 párů v metafázi I" />
          <Stat
            value={`2⁴⁶${NB}≈${NB}${formatInt(FACTS.coupleCombinations.value / 1e12)}${NB}bilionů`}
            label="kombinací pro dítě jednoho páru"
            hint="2²³ od mámy × 2²³ od táty, ještě bez crossing-overu"
          />
          <Stat value={`≈${NB}${FACTS.crossoversFemale.value}`} label="crossing-overů v jednom vajíčku" hint={`v jedné spermii ≈${NB}${FACTS.crossoversMale.value}`} />
        </div>
        <Prose>
          <p>
            Tady je jedna gameta se všemi 23 chromozomy. Představ si, že je tvoje: růžová DNA je od tvé mámy, modrá od tvého táty – tedy od
            prarodičů tvého budoucího dítěte. Vyrob jich víc a sleduj, jak se mění mozaika i počet crossing-overů.
          </p>
        </Prose>
        <HumanGametes />
        <div className="bl-notes">
          <Callout kind="omyl" title={`„Mám přesně 25${NB}% od každého prarodiče“`}>
            <p>
              Od každého rodiče máš přesně jednu sadu <Term id="autozom">autozomů</Term> – to je opravdu polovina. Jenže chromozomy ve spermii i
              ve vajíčku jsou mozaiky DNA jejich rodičů, takže podíl od jednotlivých prarodičů kolísá. 25{NB}% platí jen v průměru. Vyzkoušej si
              to v kapitole <ChapterLink to="oplozeni" />.
            </p>
          </Callout>
          <Callout kind="pointa" title="Každé dítě je nová kombinace">
            <p>
              Nezávislá segregace a crossing-over dohromady prakticky vyloučí, aby dva sourozenci dostali stejnou sadu – s jedinou
              výjimkou: <Term id="dvojcata">jednovaječná dvojčata</Term> vzniknou z jedné oplozené buňky.
            </p>
          </Callout>
        </div>
      </Section>

      <Section kind="summary" title="Shrnutí" kicker="Co si odnést">
        <ul className="bl-recap">
          <li>
            Meióza = jedna replikace DNA a dvě dělení. Z buňky 2n vzniknou ve varleti čtyři buňky n, ve vaječníku jedno vajíčko a dvě, někdy tři pólová tělíska.
          </li>
          <li>V profázi I se homology spárují a crossing-over mezi nesesterskými chromatidami promíchá DNA od mámy a od táty.</li>
          <li>V metafázi I se každý pár natočí náhodně – u člověka to dává 2²³ kombinací chromozomů v jedné gametě.</li>
          <li>Meióza I rozděluje homologní chromozomy, meióza II sesterské chromatidy.</li>
        </ul>
        <RelatedChapters chapters={['gamety', 'oplozeni', 'krizeni']} />
        <p className={s.ants}>
          U&nbsp;mravenců to chodí jinak: samec se vyvine z&nbsp;neoplozeného vajíčka a&nbsp;má jen jednu sadu chromozomů. Víc
          o&nbsp;tom je na mravenci.info:{' '}
          <a href="https://mravenci.info/zivot-kolonie/genetika-pribuznost-a-konflikt/">Genetika mravenčí kolonie</a>
        </p>
      </Section>
      <Section kind="quiz" title="Ověř si" kicker="Tři otázky na závěr">
        <SelfCheck questions={CHECK} />
      </Section>
    </ChapterShell>
  );
}
