import { ChapterShell, Prose, Section } from '@/components';
import { DonorMatrix } from './DonorMatrix';

export default function Chapter() {
  return (
    <ChapterShell id="krevni-skupiny">
      <Section title="Kdo může darovat komu" kicker="Transfuze" intro="Na krvinkách jsou značky, v plazmě protilátky. Transfuze jde, jen když se nepotkají protilátky se značkou, proti které míří.">
        <Prose>
          <p>Klikni na políčko tabulky a přepni mezi krvinkami a plazmou.</p>
        </Prose>
        <DonorMatrix />
      </Section>
    </ChapterShell>
  );
}
