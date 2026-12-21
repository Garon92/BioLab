import { Callout, ChapterLink, ChapterShell, Prose, Section, SelfCheck, Term } from '@/components';
import { RelatedChapters } from '@/components/RelatedChapters';
import { FACTS } from '@/content/facts';
import { formatNumber } from '@/lib/format';
import { CHECK } from './check';
import { EnvHeight } from './EnvHeight';
import { EnvPku } from './EnvPku';
import { EnvPots } from './EnvPots';
import { CZ_HEIGHT, PHE, SCREEN_HOURS } from './envModel';

/** Kolik nemocí hledá novorozenecký screening v ČR (Metodický návod MZ ČR, účinný od 1. 1. 2024). */
const SCREENED_CONDITIONS = 20;
/** z toho dědičné poruchy látkové výměny (tamtéž: 15; dále CH, CAH, CF, SMA a SCID) */
const SCREENED_METABOLIC = 15;
/** Rok zavedení celoplošného screeningu fenylketonurie (T. Honzík, VFN a 1. LF UK, 2025; 50. výročí v roce 2025). */
const PKU_SCREENING_SINCE = 1975;
/** PKU a hyperfenylalaninemie v ČR 2010–2023: 1 : 4 856 z 1,53 milionu novorozenců (tamtéž) → zaokrouhleno. */
const PKU_CZ_ONE_IN = 5000;
/** Krátkozrakost ve městech východní Asie u mladých lidí končících školu (Morgan, Ohno-Matsui a Saw, Lancet 2012). */
const MYOPIA_EAST_ASIA = '80–90 %';
/** Lidé s nedostatkem enzymu G6PD na světě (MedlinePlus Genetics). */
const G6PD_MILLIONS = 400;

/** nezlomitelná mezera (za řadovou číslovkou ji typografie aplikace sama nedoplní) */
const NB = '\u00a0';

const gain = (series: typeof CZ_HEIGHT.men) => series[series.length - 1].mean - series[0].mean;

export default function Chapter() {
  const menGain = formatNumber(gain(CZ_HEIGHT.men), 0);
  const womenGain = formatNumber(gain(CZ_HEIGHT.women), 0);
  return (
    <ChapterShell id="geny-a-prostredi">
      <Section
        title="Nemoc z genů, kterou léčí jídlo"
        kicker="Fenylketonurie"
        navTitle="Nemoc, kterou léčí jídlo"
        intro="Způsobí ji vada jediného genu, a přesto o zdraví dítěte rozhoduje to, co jí."
        feature={<EnvPku />}
      >
        <Prose>
          <p>
            <Term id="fenylketonurie">Fenylketonurie</Term> (PKU) je <Term id="recesivni">recesivní</Term>{' '}
            porucha genu PAH na chromozomu 12. Podle něj vyrábějí játra enzym, který přebytečný fenylalanin – jednu z{NB}
            <Term id="aminokyselina">aminokyselin</Term> v bílkovinách jídla – mění na jinou aminokyselinu, tyrozin. Jedna funkční kopie genu
            stačí, takový člověk je zdravý <Term id="prenasec">přenašeč</Term>. Kdo nemá funkční ani jednu, fenylalanin nestačí odbourávat. Hromadí
            se v krvi i v mozku a mozek, který v prvních letech nejrychleji roste, poškozuje.
          </p>
          <p>
            Fenylalanin si ale tělo neumí vyrobit, dostává ho jen z jídla. Když dítě od prvních dnů jí stravu, ve které ho je velmi málo, hladina
            zůstane nízko a mozek se vyvíjí normálně. Gen se nezmění – změní se prostředí. Vyber, kolik funkčních kopií genu dítě má a jak jí, a projdi jeho
            prvních šest let.
          </p>
        </Prose>

        <Prose>
          <p>
            {`Aby dieta stihla začít včas, hledá se PKU u všech novorozenců. Mezi ${SCREEN_HOURS[0]}. a ${SCREEN_HOURS[1]}.${NB}hodinou po porodu se dítěti píchne do patičky a pár kapek krve se nechá zaschnout na filtračním papírku – to je `}
            <Term id="novorozenecky-screening">novorozenecký screening</Term>
            {`. Fenylketonurie byla první nemocí, kvůli které se u nás v roce ${PKU_SCREENING_SINCE} začali testovat všichni novorozenci. Dnes se ze stejných kapek hledá ${SCREENED_CONDITIONS} vzácných, ale léčitelných nemocí: dvě hormonální (vrozená porucha štítné žlázy a nadledvin), ${SCREENED_METABOLIC} dědičných poruch látkové výměny včetně PKU, cystická fibróza, spinální muskulární atrofie a těžké vrozené poruchy imunity (SCID).`}
          </p>
          <p>
            {`Fenylketonurii nebo její mírnější formu najde screening v Česku zhruba u 1 z ${formatNumber(PKU_CZ_ONE_IN, 0)} dětí. Jako každý `}
            <Term id="screening">screening</Term> ale jen vytipuje podezření: u všech hledaných nemocí dohromady se asi tři čtvrtiny podezřelých
            nálezů dalším vyšetřením nepotvrdí. U klasické PKU
            se dieta drží celý život, nejpřísněji v dětství. Fenylalanin z ní nezmizí úplně – tělo z něj staví vlastní bílkoviny, takže ho dítě
            {` dostává přesně odměřené množství a hladinu má držet mezi ${PHE.targetLow} a ${PHE.targetHigh} µmol/l.`}
          </p>
        </Prose>

        <div className="bl-notes">
          <Callout kind="pointa" title="Dědičné neznamená neměnné">
            <p>
              Fenylketonurie je dědičná, jak jen něco může být – a přesto o tom, jak dítě dopadne, rozhoduje jídlo. Prostředí je součástí výsledku
              stejně jako geny.
            </p>
            <p>
              Podobně krátkozrakost: v rodinách se dědí hodně, a přesto ji vyrovnají obyčejné brýle. Ve městech východní Asie je dnes krátkozrakých{' '}
              {MYOPIA_EAST_ASIA} mladých lidí, kteří končí střední školu, a podíl tam za pár desetiletí prudce stoupl. Tak rychle se geny měnit
              nemohou – změnil se hlavně způsob života: víc učení a čtení zblízka, míň času venku.
            </p>
          </Callout>
          <Callout collapsible kind="priklad" title="Jestli se alela projeví, záleží i na prostředí">
            <p>
              Podílu nositelů <Term id="alela">alely</Term>, u kterých se vlastnost opravdu projeví, se říká <Term id="penetrance">penetrance</Term>.
              U klasické PKU vidíš extrém: bez diety se těžké poškození mozku objeví téměř u každého dítěte, s dietou od prvních dnů prakticky
              u žádného.
            </p>
            <p>
              {`Jiný příklad: asi ${G6PD_MILLIONS} milionů lidí na světě má nedostatek enzymu G6PD, jehož gen leží na chromozomu X.`} Mnozí z nich
              nikdy nemají žádné potíže. Červené krvinky se jim začnou rozpadat, až když dostanou určité léky, prodělají infekci nebo snědí boby
              (reakci na boby se říká favismus).
            </p>
            <p>
              Rodokmeny v kapitole <ChapterLink to="rodokmen" /> pro jednoduchost počítají s úplnou penetrancí. Když je neúplná, může nemoc
              v rodokmenu zdánlivě přeskočit generaci – i u dominantní alely, kterou člověk bez potíží nese a předá dál.
            </p>
          </Callout>
        </div>

      </Section>

      <Section title="Dědivost: kolik rozdílů jde na vrub genům" kicker="Myšlenkový pokus" navTitle="Dědivost">
        <Prose>
          <p>
            Většina vlastností ale nezávisí na jednom genu jako PKU. Výška, váha nebo krátkozrakost jsou <Term id="polygenni">polygenní</Term>:
            přispívají k nim stovky až tisíce variant DNA a k tomu prostředí. Genetici se proto ptají jinak: jak velká část rozdílů mezi lidmi v určité
            skupině jde na vrub rozdílům v genech? Tomu podílu se říká <Term id="heritabilita">dědivost</Term> (heritabilita, h²). Spočítá se jako
            rozptyl vlastnosti způsobený rozdíly v genech dělený celkovým rozptylem.
          </p>
          <p>
            Co to číslo znamená a co ne, ukazuje myšlenkový pokus genetika Richarda Lewontina z roku 1970. Vezmi dvě hrsti semínek z jednoho pytle,
            ve kterém je spousta genetické rozmanitosti. Jednu zasej do půdy se všemi živinami, druhou do chudé půdy. Posouvej jezdce a sleduj dvě
            čísla: dědivost uvnitř květináče a rozdíl mezi květináči.
          </p>
        </Prose>

        <EnvPots />

        <div className="bl-notes">
          <Callout kind="pointa" title="Rozdíl mezi skupinami může být celý z prostředí">
            <p>
              Když je půda uvnitř květináčů stejnoměrná, je dědivost v obou vysoká, a přesto rozdíl mezi nimi nemá s geny nic společného.
              Z dědivosti uvnitř skupin se proto nedá usoudit, proč se od sebe liší skupiny – třeba dvě generace nebo lidé ze dvou zemí. A když je
              půda flekatější, dědivost klesne, i když se geny nezmění: je to vlastnost skupiny v daném prostředí, ne vlastnost genů.
            </p>
          </Callout>
          <Callout kind="omyl" title="Dědivost 80 % neznamená, že 80 % tvé výšky je z genů">
            <p>
              Dědivost popisuje rozdíly mezi lidmi ve skupině, ne jednoho člověka. Tvoje výška nevznikla tak, že geny dodaly 80 % centimetrů
              a jídlo zbytek. Geny a prostředí na ní pracují spolu, podobně jako délka a šířka na ploše obdélníku: bez kterékoli z nich žádná
              plocha není a nedá se říct, kolik procent plochy je „z délky“.
            </p>
            <p>
              Vysoká dědivost také neznamená, že prostředí nemá vliv. Říká jen, že se lidé v té skupině a v tom prostředí liší hlavně kvůli genům.
            </p>
          </Callout>
        </div>

      </Section>

      <Section title="Výška: velmi dědivá, a přesto rostla" kicker="Data z Česka" navTitle="Výška">
        <Prose>
          <p>
            U lidí se dědivost odhaduje ze srovnání příbuzných, klasicky jednovaječných a dvojvaječných <Term id="dvojcata">dvojčat</Term>: když
            se jednovaječná podobají výrazně víc než dvojvaječná, mají na rozdílech velký podíl geny. Jak se oba druhy dvojčat liší, ukazuje kapitola{' '}
            <ChapterLink to="zajimavosti" />.
          </p>
          <p>
            Pro výšku dospělých vychází dědivost v dobře živených populacích kolem {formatNumber(FACTS.heightHeritability.value, 1)} – ve studii dvojčat
            z osmi zemí u mužů 0,87–0,93, u žen 0,68–0,84. Výška tak patří k nejdědivějším vlastnostem člověka. Jak z mnoha genů najednou
            vznikne plynulá „zvonová“ křivka výšek, uvidíš v kapitole <ChapterLink to="dominance" />. A teď se podívej, co se s výškou stalo
            za jediné století.
          </p>
        </Prose>

        <EnvHeight />

        <Prose>
          <p>
            {`Čeští muži narození v roce 1996 jsou v průměru o ${menGain} cm vyšší než muži narození o sto let dřív, ženy dokonce o ${womenGain} cm. `}
            Češky dnes patří k nejvyšším ženám na světě. Za čtyři generace se genetická výbava populace takhle změnit nemohla. Změnila se „půda“:
            lepší výživa už v děloze a pak v dětství a méně infekcí, které růst brzdí. Ročníky 1896 a 1996 jsou jako dva Lewontinovy květináče –
            vysoká dědivost výšky uvnitř generace neříká nic o tom, proč se generace od sebe liší.
          </p>
        </Prose>

        <Callout kind="zjednoduseni" title="Křivky PKU i semínka jsou jen model">
          <p>
            Křivky fenylalaninu i ukazatel vývoje mozku jsou kvalitativní model, ne předpověď pro konkrétní dítě: skutečné hladiny se liší podle
            mutace a dítě od dítěte a některým dětem s mírnější formou PKU pomáhá i lék (sapropterin). Ani včasná dieta není všemocná – i u lidí
            léčených od narození se občas najdou drobné potíže s pozorností nebo plánováním. V modelu semínek se vliv genů a půdy prostě
            sčítá a obě skupiny mají stejnou směs genů. Ve skutečnosti spolu geny a prostředí často souvisejí a ovlivňují se – a i to mění dědivost.
          </p>
        </Callout>
      </Section>
      <Section kind="summary" title="Shrnutí" kicker="Co si odnést">
        <ul className="bl-recap">
          <li>
            Dědičné neznamená neměnné. Dítě s fenylketonurií se s dietou od prvních dnů vyvíjí normálně – proto se PKU hledá u všech
            novorozenců.
          </li>
          <li>
            Dědivost říká, jaká část rozdílů mezi lidmi v jedné skupině a v jednom prostředí jde na vrub genům. O jednom člověku nic neříká.
          </li>
          <li>
            Neříká nic ani o tom, proč se liší dvě skupiny. Rozdíl mezi nimi může být celý z prostředí, i když je vlastnost uvnitř obou velmi
            dědivá.
          </li>
          <li>{`Výška to ukazuje na skutečných lidech: patří k nejdědivějším vlastnostem, a přesto Češi za sto let vyrostli o ${menGain}–${womenGain} cm.`}</li>
        </ul>
        <RelatedChapters
          chapters={[
            { id: 'dominance', description: 'Proč jsou přenašeči recesivní nemoci zdraví a jak z mnoha genů vznikne zvonová křivka výšek.' },
            { id: 'zajimavosti', description: 'Jednovaječná a dvojvaječná dvojčata, na kterých se dědivost měří.' },
            { id: 'testy-dna', description: 'Co o tvém riziku řekne test a co ne.' },
            { id: 'zapinani-genu', description: 'Jak buňka geny zapíná a vypíná – i podle toho, co se děje kolem ní.' },
          ]}
        />
      </Section>
      <Section kind="quiz" title="Ověř si" kicker="Tři otázky na závěr">
        <SelfCheck questions={CHECK} />
      </Section>
    </ChapterShell>
  );
}
