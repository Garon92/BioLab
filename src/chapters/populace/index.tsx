import { ChapterShell, Prose, Section, Term } from '@/components';
import { DriftLab } from './DriftLab';
import { SelectionLab } from './SelectionLab';

export default function Chapter() {
  return (
    <ChapterShell id="populace">
      <Section
        title="Náhoda v malé populaci"
        kicker="Genetický drift"
        intro="Ani v populaci, kde žádná alela nemá výhodu, nezůstávají četnosti alel stejné. Každá generace je jen náhodný vzorek té předchozí."
      >
        <Prose>
          <p>
            Každé dítě dostane od každého rodiče jednu ze dvou <Term id="alela">alel</Term> – náhodně. V celé populaci se proto z generace na
            generaci trochu mění, jak častá která alela je. V malé populaci jsou ty náhodné výkyvy velké a alela může během pár desítek
            generací úplně zmizet, nebo naopak zůstat jako jediná. Ve velké populaci se četnost mění jen pomalu.
          </p>
          <p>Zvol velikost populace, pusť deset populací naráz a porovnej, kolik z nich alelu ztratí.</p>
        </Prose>
        <DriftLab />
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
      </Section>
    </ChapterShell>
  );
}
