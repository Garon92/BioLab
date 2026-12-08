import { ChapterShell, Prose, Section, Term } from '@/components';
import { DriftLab } from './DriftLab';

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
    </ChapterShell>
  );
}
