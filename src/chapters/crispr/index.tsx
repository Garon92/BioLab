import { ChapterShell, Prose, Section } from '@/components';
import { Scissors } from './Scissors';

export default function Chapter() {
  return (
    <ChapterShell id="crispr">
      <Section title="Genové nůžky" kicker="CRISPR–Cas9" intro="Bakterie se tak brání virům: zapamatují si kus jejich DNA a příště ho najdou a přestřihnou. Vědci z toho udělali nástroj, který umí přestřihnout DNA na jediném zvoleném místě.">
        <Prose>
          <p>Projdi kroky a nakonec zvol, jak buňka přestřiženou DNA opraví.</p>
        </Prose>
        <Scissors />
      </Section>
    </ChapterShell>
  );
}
