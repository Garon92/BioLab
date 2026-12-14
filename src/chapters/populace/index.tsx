import { Callout, ChapterLink, ChapterShell, Prose, Section, SelfCheck, Term } from '@/components';
import { CarrierCalc } from './CarrierCalc';
import { CHECK } from './check';
import { DriftLab } from './DriftLab';
import { SelectionLab } from './SelectionLab';
import s from './populace.module.css';

export default function Chapter() {
  return (
    <ChapterShell id="populace">
      <Section
        title="Náhoda v malé populaci"
        kicker="Genetický drift"
        intro="Ani v populaci, kde žádná alela nemá výhodu, nezůstávají četnosti alel stejné. Každá generace je jen náhodný vzorek té předchozí."
      >
        <DriftLab />
        <Prose>
          <p>
            Každé dítě dostane od každého rodiče jednu ze dvou <Term id="alela">alel</Term> – náhodně. V celé populaci se proto z generace na
            generaci trochu mění, jak častá která alela je. V malé populaci jsou ty náhodné výkyvy velké a alela může během pár desítek
            generací úplně zmizet, nebo naopak zůstat jako jediná. Ve velké populaci se četnost mění jen pomalu.
          </p>
          <p>Zvol velikost populace, pusť deset populací naráz a porovnej, kolik z nich alelu ztratí.</p>
        </Prose>
      </Section>

      <Section
        title="Výhodná alela se šíří"
        kicker="Přirozený výběr"
        intro="Když alela dává o něco víc přeživších dětí, její četnost roste z generace na generaci – pomalu, ale jistě."
      >
        <Prose>
          <p>
            Výhoda nemusí být velká. Stačí, aby nositelé alely měli v průměru o pár procent víc dětí, které se samy dožijí dospělosti.
            Za stovky generací se pak z alely, kterou měla hrstka lidí, stane alela většiny. Záleží ale i na tom, jestli výhodu dá už jedna
            kopie (<Term id="dominantni">dominantní</Term> výhoda), nebo až dvě (<Term id="recesivni">recesivní</Term>) – vzácnou
            recesivní alelu mají ve dvou kopiích jen málokteří, a tak se zpočátku šíří velmi pomalu.
          </p>
          <p>Nastav výhodu a sleduj, za jak dlouho by alela převládla.</p>
        </Prose>
        <SelectionLab />
        <Callout kind="priklad" title="Trávení mléka se rozšířilo za pár tisíc let">
          <p>
            Varianta, která udrží <Term id="laktaza">laktázu</Term> zapnutou i v dospělosti, byla podle staré DNA ještě před několika
            tisíci lety v Evropě vzácná. Dnes ji mají v severní a střední Evropě skoro všichni nebo většina dospělých. Tak rychlé
            rozšíření vyžaduje velkou výhodu – odhady se pohybují zhruba od 1 do 19 % na generaci. Jak ta varianta funguje, ukazuje
            kapitola <ChapterLink to="zapinani-genu" />.
          </p>
        </Callout>
      </Section>

      <Section
        title="Proč se recesivní nemoci drží"
        kicker="Hardyho–Weinbergova rovnováha"
        intro="Recesivní nemoc má jen ten, kdo zdědil dvě kopie alely. Většina kopií se ale skrývá ve zdravých přenašečích."
      >
        <Prose>
          <p>
            Když víš, jak častá je recesivní nemoc, dá se spočítat, kolik lidí nese jednu kopii alely. Ve velké populaci, kde se lidé páří
            náhodně, platí <Term id="hardy-weinberg">Hardyho–Weinbergova rovnováha</Term>: je-li <Term id="alelova-frekvence">četnost</Term>{' '}
            recesivní alely q, mají nemoc lidé s podílem q² a přenašečů je 2pq. U cystické fibrózy vychází přenašečem asi každý 25. člověk –
            proto mají dva zdraví rodiče nemocné dítě častěji, než by se zdálo (jak, ukazuje <ChapterLink to="krizeni" />).
          </p>
        </Prose>
        <CarrierCalc />
        <Callout kind="pointa" title="Výběr na přenašeče nedosáhne">
          <p>
            Přenašeči jsou zdraví, a tak na ně přirozený výběr nepůsobí. Skoro všechny kopie recesivní alely přitom nesou právě oni.
            Proto alela i vážné recesivní nemoci z populace mizí jen velmi pomalu – a nové mutace ji mezitím zase doplňují.
          </p>
        </Callout>
        <Callout kind="zajimavost" title="Srpkovitá anémie a malárie">
          <p>
            Někdy má přenašeč dokonce výhodu. Lidé s jednou kopií alely HbS jsou chránění před těžkou malárií, lidé se dvěma kopiemi
            mají <Term id="srpkovita-anemie">srpkovitou anémii</Term>. Tam, kde je malárie, se proto alela drží na vysoké četnosti – je
            to <Term id="heterozygotni-vyhoda">výhoda heterozygota</Term>.
          </p>
        </Callout>
      </Section>

      <Section kind="summary" title="Shrnutí" kicker="Co si odnést">
        <ul className="bl-recap">
          <li>Četnost alel se v populaci mění náhodou (genetický drift) – v malé populaci rychle, ve velké pomalu.</li>
          <li>Alela, která dává víc přeživších dětí, se šíří; za stovky generací může převládnout.</li>
          <li>Výhoda, kterou dá už jedna kopie, se šíří rychle. Recesivní výhoda se zpočátku skoro neprojeví.</li>
          <li>Recesivní alela se skrývá hlavně v přenašečích: u cystické fibrózy je jich asi stokrát víc než nemocných.</li>
        </ul>
        <div className={s.links}>
          <ChapterLink to="krizeni" />
          <ChapterLink to="rodokmen" />
          <ChapterLink to="zapinani-genu" />
          <ChapterLink to="mutace" />
        </div>
      </Section>

      <Section kind="quiz" title="Ověř si" kicker="Tři otázky na závěr">
        <SelfCheck questions={CHECK} />
      </Section>
    </ChapterShell>
  );
}
