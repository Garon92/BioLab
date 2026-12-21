import { Callout, ChapterLink, ChapterShell, Prose, Section, SelfCheck, Term } from '@/components';
import { RelatedChapters } from '@/components/RelatedChapters';
import { FACTS } from '@/content/facts';
import { formatPercent } from '@/lib/format';
import { CHECK } from './check';
import { RegLactase } from './RegLactase';
import { CZ_GENOTYPE_SHARE } from './regModel';
import { RegSwitch } from './RegSwitch';

export default function Chapter() {
  return (
    <ChapterShell id="zapinani-genu">
      <Section
        title="Jak se gen zapíná"
        kicker="Vypínače v DNA"
        intro="Gen se nezapíná sám. Rozhodují o tom bílkoviny, které si sednou na DNA, a krátké úseky DNA, na které sedají."
        feature={<RegSwitch />}
      >
        <Prose>
          <p>
            Lidé mají {FACTS.proteinCodingGenes.text}, ale každá buňka jich používá jen část – to znáš z kapitoly <ChapterLink to="meritko" />.
            Tomu, jak buňka řídí, který gen se kdy a jak moc přepisuje, se říká <Term id="regulace-genu">regulace genů</Term>.
          </p>
          <p>
            <Term id="transkripce">Přepis genu</Term> začíná na <Term id="promotor">promotoru</Term>. Tam nasedá <Term id="rna-polymeraza">RNA polymeráza</Term> a gen přepisuje do{' '}
            <Term id="mrna">mRNA</Term> (jak, ukazuje kapitola <ChapterLink to="bilkoviny" />). Sama ale nasedá jen zřídka. Pomáhají jí{' '}
            <Term id="transkripcni-faktor">transkripční faktory</Term>: bílkoviny, které poznají krátký úsek DNA s určitým pořadím bází a sednou si na
            něj. Aktivátory polymeráze pomáhají, represory jí překážejí.
          </p>
          <p>
            Aktivátory často sedí na <Term id="zesilovac">zesilovači</Term>, který může ležet desítky tisíc bází od genu. K polymeráze se dostanou, když
            se DNA ohne do smyčky. Nic z toho ale nejde, když je DNA pevně namotaná na <Term id="nukleozom">nukleozomech</Term>: v zavřeném{' '}
            <Term id="chromatin">chromatinu</Term> nemají bílkoviny kam sednout. Vyber situaci, nebo přepínej sám, a sleduj, kolik mRNA z genu vzniká.
          </p>
        </Prose>

        <div className="bl-notes">
          <Callout kind="pointa" title="Gen se nemění, mění se to, co sedí kolem něj">
            <p>
              Pořadí bází v genu je ve všech situacích stejné. Jestli se gen přepisuje a jak moc, rozhodují bílkoviny na DNA a to, jak těsně je DNA
              zabalená. Proto může mít každá buňka stejnou DNA, a přece jinou práci. Tomu, kolik se z genu vyrábí, se říká{' '}
              <Term id="exprese-genu">exprese genu</Term>.
            </p>
          </Callout>
          <Callout kind="zjednoduseni" title="Skutečná regulace je složitější">
            <p>
              Lidé mají asi 1 600 různých transkripčních faktorů a na jeden zesilovač jich obvykle sedá několik naráz. Mezi aktivátorem a polymerázou
              stojí další bílkoviny (třeba komplex Mediátor) a gen se nepřepisuje plynule, ale v dávkách. Represory nemusejí jen stát v cestě: často
              přivolají enzymy, které chromatin zavřou. A některé faktory, takzvané průkopnické, umějí sednout i na zabalenou DNA a chromatin otevřít.
            </p>
          </Callout>
        </div>

        <Prose>
          <h3>Rychle, nebo na celý život</h3>
          <p>
            <strong>Rychle:</strong> když buňka dostane signál – hormon, růstový faktor, horko –, aktivuje transkripční faktory, které v ní už čekají.
            Některé geny pak naskočí během pár minut. Stresový hormon kortizol třeba projde do buňky, naváže se na svůj receptor a ten jako
            transkripční faktor zamíří do jádra.
          </p>
          <p>
            <strong>Pomalu:</strong> během vývoje si každý typ buňky některé úseky DNA dlouhodobě zabalí a označí chemickými značkami. Dceřiné buňky ten
            stav zdědí, a proto z jaterní buňky vznikne zase jaterní. To je <Term id="epigenetika">epigenetika</Term> (víc v kapitole{' '}
            <ChapterLink to="zajimavosti" />
            ). Pomalu, během let, se přepíná i vypínač pro trávení mléka.
          </p>
        </Prose>
      </Section>

      <Section title="Skutečný vypínač: trávení mléka" kicker="Laktáza" navTitle="Trávení mléka">
        <Prose>
          <p>
            Mléčný cukr laktózu štěpí ve střevě enzym <Term id="laktaza">laktáza</Term>. Vzniká podle genu LCT na chromozomu 2. U kojenců ten gen
            jede naplno, u většiny lidí na světě – asi u dvou třetin – se ale po odstavení utlumí.
          </p>
          <p>
            V Evropě je častá varianta −13910 C&gt;T – v Česku ji má aspoň na jedné ze dvou kopií asi{' '}
            {formatPercent(CZ_GENOTYPE_SHARE.CT + CZ_GENOTYPE_SHARE.TT)} dospělých. Ta varianta neleží v samotném genu LCT, ale v jeho zesilovači
            13 910 bází před ním, uvnitř úplně jiného genu: MCM6, podle kterého vzniká část <Term id="helikaza">helikázy</Term>. Písmeno T vytvoří lepší místo pro aktivátor Oct‑1 a zesilovač zůstane
            aktivní celý život. Gen LCT na kopii s C se během dětství ztlumí. U dospělých s C/C je zesilovač hustě pokrytý chemickými značkami
            (<Term id="methylace-dna">methylací</Term>), u lidí s T/T je jich na něm mnohem méně – nejspíš právě tyhle značky gen vypínají. Stačí jedna kopie s T, a proto se
            schopnost trávit mléko v dospělosti dědí <Term id="dominantni">dominantně</Term>.
          </p>
          <p>
            Vyber <Term id="genotyp">genotyp</Term>, posuň věk a dej si mléko.
          </p>
        </Prose>

        <RegLactase />

        <div className="bl-notes">
          <Callout kind="zajimavost" title="Stejný vypínač, objevený několikrát">
            <p>
              Ve východní Africe a na Blízkém východě trávení mléka v dospělosti také přetrvává, hlavně u pastevců – jenže díky jiným variantám, třeba
              −14010 G&gt;C nebo −13915 T&gt;G. Leží ve stejném zesilovači, nejvýš asi sto bází od −13910, a vznikly nezávisle (proč se takové
              varianty šíří, vysvětluje kapitola <ChapterLink to="mutace" />). Test, který čte jen místo −13910, proto u lidí afrického původu často
              chybuje.
            </p>
          </Callout>
          <Callout kind="zjednoduseni" title="Gen LCT nezapíná jen jeden aktivátor">
            <p>
              Kreslíme jediný aktivátor; gen LCT ve střevě zapínají i další transkripční faktory a u kojence ho drží v chodu bez ohledu na variantu.
              Proč se kopie s C s věkem vypne, se ještě zkoumá – hromadění chemických značek je zatím nejlepší stopa. Potíže po mléce závisejí i na
              dávce, na tom, s čím mléko piješ, a na střevních bakteriích. Zralé tvrdé sýry obsahují laktózy jen stopy.
            </p>
          </Callout>
          <Callout kind="omyl" title="„Co není gen, je odpad“">
            <p>
              Bílkoviny kóduje {FACTS.codingFraction.text} a zbytku se kdysi říkalo odpadní DNA. Leží v něm ale i vypínače. Zesilovač ZRS řídí gen SHH
              ze vzdálenosti asi milionu bází a jediná změněná báze v něm může způsobit prst navíc. A přes 90 % variant spojených s běžnými nemocemi leží mimo
              kódující úseky.
            </p>
            <p>
              Neplatí ale ani opak. Podle srovnání genomů 240 druhů savců hlídá evoluce zhruba desetinu lidského genomu. Změna jinde většinou nic
              nezmění.
            </p>
          </Callout>
          <Callout kind="zajimavost" title="Lék, který povolí brzdu">
            <p>
              Před narozením vyrábějí krvinky fetální hemoglobin, který má místo β‑globinu γ‑globin. Kolem narození jeho výrobu vypne hlavně
              represor BCL11A a krvinky přejdou na <Term id="hemoglobin">dospělý hemoglobin</Term> s β‑globinem – tím, který se při{' '}
              <Term id="srpkovita-anemie">srpkovité anémii</Term> pokazí.
            </p>
            <p>
              První lék založený na metodě CRISPR (Casgevy, schválený koncem roku 2023 v Británii a v USA) rozstřihne zesilovač genu BCL11A
              v krvetvorných buňkách, které pacientovi odeberou a po úpravě vrátí. Ten zesilovač funguje jen v předchůdcích červených krvinek, takže
              represoru ubude jen v nich. Fetální hemoglobin se znovu zapne a zastoupí ten pokažený.
            </p>
          </Callout>
        </div>
      </Section>
      <Section kind="summary" title="Shrnutí" kicker="Co si odnést">
        <ul className="bl-recap">
          <li>
            Gen se zapíná a vypíná, aniž se změní pořadí jeho bází. Rozhodují o tom transkripční faktory na promotoru a zesilovačích a to, jak
            těsně je DNA zabalená. Proto má každá buňka stejnou DNA, a přece jinou práci.
          </li>
          <li>
            Na signál, třeba na hormon, umí buňka gen zapnout během minut. Zabalení DNA a chemické značky naopak vydrží roky a dědí je i dceřiné
            buňky – z jaterní buňky proto vznikne zase jaterní.
          </li>
          <li>
            Jestli gen pro laktázu zůstane zapnutý i v dospělosti, rozhoduje v Evropě hlavně jediné písmeno v zesilovači 13 910 bází před genem
            LCT. Stačí jedna kopie s T, a proto se trávení mléka dědí dominantně.
          </li>
          <li>
            Většina DNA bílkoviny nekóduje, leží v ní ale i vypínače genů. Změna daleko od genu proto může změnit, kdy a kolik se z něj vyrábí.
          </li>
        </ul>
        <RelatedChapters
          chapters={[
            { id: 'bilkoviny', description: 'Jak RNA polymeráza přepíše gen do mRNA a jak podle ní vznikne bílkovina.' },
            { id: 'geny-a-prostredi', description: 'Proč ani správně zapnutý gen o výsledku nerozhoduje sám.' },
            { id: 'zajimavosti', description: 'Epigenetika a imprinting: geny, u kterých záleží na tom, od kterého rodiče jsou.' },
            { id: 'crispr', description: 'Jak genové nůžky vypnou zesilovač a tím vyléčí srpkovitou anémii.' },
          ]}
        />
      </Section>
      <Section kind="quiz" title="Ověř si" kicker="Tři otázky na závěr">
        <SelfCheck questions={CHECK} />
      </Section>
    </ChapterShell>
  );
}
