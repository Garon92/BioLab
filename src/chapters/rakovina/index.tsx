import { ChapterShell, Prose, Section, Term } from '@/components';
import { TwoHit } from './TwoHit';

export default function Chapter() {
  return (
    <ChapterShell id="rakovina">
      <Section
        title="Dva zásahy do jednoho genu"
        kicker="Dvouzásahová hypotéza"
        intro="Retinoblastom je vzácný nádor sítnice malých dětí. Na něm v roce 1971 Alfred Knudson ukázal, proč se sklon k rakovině může dědit."
      >
        <Prose>
          <p>
            Gen RB1 je v buňce jako brzda dělení. Každá buňka ho má ve dvou kopiích – jednu od matky, jednu od otce – a dokud funguje
            aspoň jedna, buňka se dělí normálně. Nádor vznikne až v buňce, kde náhodné <Term id="somaticka-mutace">mutace</Term>{' '}
            vyřadí obě kopie.
          </p>
          <p>
            Většina dětí se rodí se dvěma funkčními kopiemi. Některé ale jednu poškozenou zdědí – pak ji má každá buňka jejich těla a stačí
            jediný zásah. Přepni, jestli dítě poškozenou kopii zdědilo, a spusť prvních pět let života.
          </p>
        </Prose>
        <TwoHit />
      </Section>
    </ChapterShell>
  );
}
