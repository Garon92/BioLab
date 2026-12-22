import type { ReactNode } from 'react';
import { Callout, ChapterLink, ChapterShell, Icon, Prose, Section, SelfCheck, Term, type IconName } from '@/components';
import { RelatedChapters } from '@/components/RelatedChapters';
import { FACTS } from '@/content/facts';
import { formatPercent } from '@/lib/format';
import { CHECK } from './check';
import { SeqNipt } from './SeqNipt';
import { SeqPpv } from './SeqPpv';
import { SeqReadout } from './SeqReadout';
import s from './seq.module.css';

export default function Chapter() {
  return (
    <ChapterShell id="testy-dna">
      <Section
        title="Čip, exom, nebo celý genom"
        kicker="Co test opravdu čte"
        intro="Žádný test nečte „všechno“. Každý se na DNA ptá jinak – a co nehledá, to nenajde."
        feature={<SeqReadout />}
      >
        <Prose>
          <p>
            Nejlevnější je <Term id="dna-cip">DNA čip</Term>. Nečte písmena jedno po druhém, jen se na statisících předem vybraných míst (<Term id="snp">SNP</Term>) zeptá,
            jakou dvojici písmen tam máš (jedno z každé kopie chromozomu). Tak pracují testy původu a příbuznosti.
          </p>
          <p>
            <Term id="sekvenovani">Sekvenování</Term> čte písmena jedno po druhém. DNA se rozláme na kousky, z každého se přečte asi 150 písmen
            a počítač kousky poskládá podle <Term id="referencni-genom">referenčního genomu</Term> – jako puzzle podle obrázku na krabici. Když
            se na stejném místě od reference liší víc čtení, máš tam variantu. Čte se buď jen <Term id="exom">exom</Term>, tedy všechny{' '}
            <Term id="exon-intron">exony</Term> genů dohromady, nebo celý genom. Každé místo se přitom přečte mnohokrát – u celého genomu
            v průměru asi třicetkrát. Tomu se říká <Term id="pokryti">pokrytí</Term>.
          </p>
          <p>
            Vyber test a podívej se, které ze čtyř změn v tomhle úseku DNA najde. Klikni na změnu a uvidíš ji v lupě zblízka. Jaké změny v DNA
            vůbec bývají, ukazuje kapitola <ChapterLink to="mutace" />.
          </p>
        </Prose>

        <div className="bl-notes">
          <Callout kind="pointa" title="Co test nečetl, o tom nic neřekne">
            <p>
              „Nic jsme nenašli“ platí jen pro místa, která test opravdu četl. Čip z testu původu proto nevyloučí vzácnou dědičnou nemoc a ani
              exom neuvidí změnu v zesilovači. Exom se přesto vyplatí: v exonech leží odhadem 85 % mutací, které mají na nemoci velký vliv.
              Varianty s drobným vlivem na běžné nemoci leží naopak většinou mimo exony.
            </p>
          </Callout>
          <Callout kind="omyl" title="„Čip mi našel vzácnou mutaci“">
            <p>
              Na běžné varianty jsou čipy přesné, na velmi vzácné ne. U skoro 50 000 lidí z britské databáze UK Biobank potvrdilo sekvenování jen 16 % velmi
              vzácných variant, které ohlásil čip, a u genů BRCA1 a BRCA2 dokonce jen asi 4 % (Weedon a kol., 2021). Takový nález je potřeba
              ověřit sekvenováním dřív, než podle něj kdokoli cokoli udělá.
            </p>
          </Callout>
          <Callout kind="zjednoduseni" title="Úsek DNA je stylizovaný">
            <p>
              Úsek DNA je stylizovaný: odpovídal by asi 25 000 bázím (tolik připadá na pět sond čipu), ale exony a čtení jsou v něm několikrát
              větší, než by odpovídalo měřítku, a kreslíme jen asi sedm čtení na místo. Ani „celý genom“ navíc není úplně celý: krátká čtení se
              v dlouhých opakujících se úsecích nedají jednoznačně umístit.
            </p>
          </Callout>
        </div>

      </Section>

      <Section title="Test z krve těhotné ženy" kicker="NIPT" navTitle="Test z krve těhotné">
        <Prose>
          <p>
            V krvi každého z nás plavou drobné úlomky DNA z odumřelých buněk. V těhotenství k nim přibydou úlomky z placenty – kolem 10. týdne
            tvoří asi desetinu veškeré takové DNA v krvi matky (<Term id="fetalni-frakce">fetální frakce</Term>). Placenta vznikla ze stejné oplozené buňky jako plod, takže má obvykle stejné
            chromozomy. Proto <Term id="nipt">NIPT</Term> stačí obyčejný odběr krve.
          </p>
          <p>
            Chromozomy ale test nevidí. Přečte miliony úlomků, u každého zjistí, ze kterého chromozomu pochází, a spočítá je. Má-li placenta{' '}
            <Term id="trisomie">trisomii</Term> 21 (ta způsobuje <Term id="downuv-syndrom">Downův syndrom</Term>), je úlomků z chromozomu 21
            o trochu víc. Přebytek se měří v násobcích běžného náhodného kolísání mezi zdravými těhotenstvími a tomu číslu se říká{' '}
            <span className={s.nowrap}>z-skóre</span>. Když přesáhne 3, náhoda to už skoro nevysvětlí. Jak trisomie vzniká a proč jí s věkem
            matky přibývá, ukazuje kapitola <ChapterLink to="puvod-mutaci" />.
          </p>
          <p>Posuň podíl DNA z placenty, přepínej, kdo trisomii má, a sleduj, kam padne tvůj vzorek.</p>
        </Prose>

        <SeqNipt />

        <div className="bl-notes">
          <Callout kind="pointa" title="NIPT čte placentu, ne plod">
            <p>
              Asi u 1–2 % těhotenství má část buněk placenty jiné chromozomy než plod – říká se tomu placentární{' '}
              <Term id="mozaicismus">mozaika</Term>. Test pak může hlásit trisomii, kterou plod nemá (přepni na „jen placenta“), a vzácně i
              naopak. Falešný poplach způsobí také odumřelé dvojče nebo změny v DNA samotné matky.
            </p>
          </Callout>
          <Callout kind="zjednoduseni" title="Skutečná mozaika dává slabší signál">
            <p>
              V modelu nese trisomii celá placenta. U skutečné mozaiky ji má jen část buněk, takže je signál slabší. Skutečné testy navíc
              opravují zkreslení při čtení (některé úseky DNA se přečtou snáz než jiné) a některé místo počítání porovnávají varianty matky
              a placenty.
            </p>
          </Callout>
        </div>

        <Prose>
          <p>
            Stejně jako screening novorozenců i NIPT jen vytipuje těhotenství s vysokým rizikem, diagnózu neurčí. Jak moc pozitivnímu
            výsledku věřit (<Term id="prediktivni-hodnota">prediktivní hodnota</Term>), záleží i na tom, jak častá je trisomie 21 u žen v daném věku. U mladých žen je vzácná, a tak mezi pozitivními výsledky
            tvoří falešné poplachy větší díl. Posuň věk a přepni na starší kombinovaný test z prvního trimestru (ultrazvuk a krev).
          </p>
        </Prose>

        <SeqPpv />

        <Callout kind="pointa" title="Jistotu dá až diagnostické vyšetření">
          <p>
            Pozitivní screening ověří vyšetření buněk z plodové vody (<Term id="amniocenteza">amniocentéza</Term>, obvykle od 15. týdne) nebo
            z <Term id="biopsie-klku">choriových klků</Term> (obvykle mezi 11. a 14. týdnem). Obojí nese malé riziko potratu. Klky jsou ale také placenta, a tak u nálezů, které bývají jen v placentě, lékaři
            spíš volí plodovou vodu. Negativní NIPT je naopak velmi spolehlivý.
          </p>
        </Callout>

      </Section>

      <Section title="Původ, skóre a přenašeči – a kde mají testy meze" kicker="Co z testů vyčteš" navTitle="Původ, skóre, přenašeči">
        <Prose>
          <p>Testů DNA se dnes dělá spousta, od testů původu po vyšetření před plánovaným těhotenstvím. Co z nich vyčteš – a co ne:</p>
        </Prose>

        <div className="bl-notes">
          <Callout kind="omyl" title="„Jsem z 23 % Skandinávec“">
            <p>
              Procenta původu nejsou změřený fakt, ale odhad. Firma porovná výsledek tvého čipu s referenčními skupinami lidí, jejichž předkové
              žili dlouho v jednom kraji, a spočítá, kterým se podobáš. Jiná firma s jinými skupinami spočítá jiná procenta a s novými daty se
              mění i u téže firmy.
              Sourozenci dostanou jiná čísla, přestože mají stejné rodiče – každý zdědil jinou náhodnou polovinu (víc v kapitole{' '}
              <ChapterLink to="oplozeni" />).
            </p>
          </Callout>
          <Callout kind="zajimavost" title="Polygenní skóre platí pro skupiny">
            <p>
              <Term id="polygenni-skore">Polygenní skóre</Term> sečte drobné vlivy tisíců variant, které přečte čip. Pro výšku jich je přes
              12 000. U lidí evropského původu vysvětlí asi 40 % rozdílů ve výšce, u jiných populací jen 10–20 % (Yengo a kol., 2022).
              {` Dědivost výšky je přitom kolem ${formatPercent(FACTS.heightHeritability.value)}, takže i u Evropanů skóre zachytí jen zhruba polovinu vlivu genů.`} Ve velkých skupinách skóre oddělí víc a méně ohrožené. Jednomu člověku dá jen hrubý odhad: vysoké skóre neznamená nemoc
              a nízké ji nevylučuje.
            </p>
          </Callout>
          <Callout kind="priklad" title="Jsem přenašeč cystické fibrózy?">
            <p>
              Přenašeči recesivní nemoci jsou zdraví, a tak o sobě nevědí (proč, vysvětluje kapitola{' '}
              <ChapterLink to="dominance" />
              ). V genu CFTR známe přes 2 000 mutací, běžná souprava jich hledá kolem 50 nejčastějších. Negativní výsledek proto riziko jen sníží,
              nevynuluje. Když jsou přenašeči oba partneři, má každé jejich dítě šanci 1 ze 4, že bude nemocné (<ChapterLink to="krizeni" />).
            </p>
          </Callout>
        </div>

        <div className={s.limits}>
          <h3 className={s.limitsTitle}>Test čte DNA, ne osud</h3>
          <ul className={s.limitsList}>
            {LIMITS.map((l) => (
              <li key={l.title}>
                <Icon name={l.icon} size={20} className={s.limitsIcon} />
                <div>
                  <span className={s.limitsHead}>{l.title}</span>
                  <p>{l.text}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </Section>
      <Section kind="summary" title="Shrnutí" kicker="Co si odnést">
        <ul className="bl-recap">
          <li>
            Test najde jen to, co čte. Čip se ptá na statisíce předem vybraných míst, exom čte exony ({FACTS.codingFraction.text}), celý genom
            skoro všechno. „Nic jsme nenašli“ platí jen pro přečtená místa.
          </li>
          <li>
            Screening novorozenců i NIPT v těhotenství jen vytipují riziko, diagnózu neurčí. NIPT navíc čte placentu, ne plod, a kolik jeho
            pozitivních výsledků je pravdivých, záleží i na věku matky.
          </li>
          <li>
            Procenta původu a polygenní skóre jsou odhady podle srovnávacích skupin. Jiná firma nebo jiná skupina dá jiná čísla.
          </li>
          <li>
            Tvoje DNA vypovídá i o příbuzných. Když může mít výsledek vážný dopad, patří k testu genetické poradenství.
          </li>
        </ul>
        <RelatedChapters
          chapters={[
            { id: 'mutace', description: 'Jaké změny v DNA vůbec bývají a co dělají s bílkovinou.' },
            { id: 'puvod-mutaci', description: 'Proč trisomie 21 přibývá s věkem matky.' },
            { id: 'geny-a-prostredi', description: 'Proč ani přesně přečtený gen neurčí, jak člověk dopadne.' },
            { id: 'zajimavosti', description: 'Kolik DNA sdílíš s příbuznými a co prozradí mtDNA a chromozom Y.' },
          ]}
        />
      </Section>
      <Section kind="quiz" title="Ověř si" kicker="Tři otázky na závěr">
        <SelfCheck questions={CHECK} />
      </Section>
    </ChapterShell>
  );
}

const LIMITS: readonly { icon: IconName; title: string; text: ReactNode }[] = [
  {
    icon: 'info',
    title: 'Riziko není diagnóza',
    text: (
      <>
        Většina variant riziko jen trochu zvýší nebo sníží. I u dědičných nemocí záleží na <Term id="penetrance">penetranci</Term> a na
        prostředí, jako u fenylketonurie (<ChapterLink to="geny-a-prostredi" />
        ).
      </>
    ),
  },
  {
    icon: 'eye',
    title: 'Náhodné nálezy',
    text: 'Exom nebo genom může ukázat i to, co se nehledalo – třeba vysoké riziko nádoru. Předem se domlouvá, co chceš vědět.',
  },
  {
    icon: 'warning',
    title: 'Soukromí celé rodiny',
    text: 'Tvoje DNA prozradí něco i o příbuzných. V USA tak policie v roce 2018 našla vraha přes jeho vzdálené příbuzné v databázi testů původu. Firma s daty navíc může zkrachovat: 23andMe v roce 2025 zbankrotovala a byla prodána i s daty víc než 15 milionů zákazníků.',
  },
  {
    icon: 'bulb',
    title: 'Genetické poradenství',
    text: (
      <>
        Když může mít výsledek vážný dopad na zdraví tvoje nebo příbuzných, musí ti podle českého zákona lékař doporučit{' '}
        <Term id="geneticke-poradenstvi">genetické poradenství</Term> před vyšetřením i po něm. Poskytují ho lékaři oboru lékařská genetika.
        Výsledky nesmějí bez tvého písemného souhlasu dostat třetí osoby.
      </>
    ),
  },
];
