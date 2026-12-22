import { Callout, ChapterLink, ChapterShell, Prose, Section, SelfCheck, Term } from '@/components';
import { RelatedChapters } from '@/components/RelatedChapters';
import { CHECK } from './check';
import { Scissors } from './Scissors';
import { Therapies } from './Therapies';
import { WhoInherits } from './WhoInherits';

export default function Chapter() {
  return (
    <ChapterShell id="crispr">
      <Section
        title="Genové nůžky"
        kicker="CRISPR–Cas9"
        intro="Bakterie se tak brání virům: zapamatují si kus jejich DNA a příště ho najdou a přestřihnou. Vědci z toho udělali nástroj, který umí přestřihnout DNA na jediném zvoleném místě."
        feature={<Scissors />}
      >
        <Prose>
          <p>
            <Term id="crispr">CRISPR–Cas9</Term> má dvě části. Bílkovina Cas9 je nůžky, <Term id="vodici-rna">vodicí RNA</Term> je
            adresa: asi 20 písmen, která se spárují jen s jedním úsekem DNA. Stříhat se dá jen tam, kde hned vedle leží krátký signál{' '}
            <Term id="pam">PAM</Term>. Emmanuelle Charpentier a Jennifer Doudna z bakteriálního systému v roce 2012 udělaly nástroj, za
            který v roce 2020 dostaly Nobelovu cenu za chemii.
          </p>
          <p>
            Vyzkoušej to na genu pro β-globin s mutací, která způsobuje srpkovitou anémii (víc v kapitole <ChapterLink to="mutace" />
            ). Projdi kroky a nakonec zvol, jak buňka přestřiženou DNA opraví.
          </p>
        </Prose>
        <Callout kind="zjednoduseni" title="Oprava podle předlohy je vzácná">
          <p>
            Přesná <Term id="nhej-hdr">oprava podle předlohy</Term> funguje hlavně v buňkách, které se zrovna dělí, a i tam jen u části
            z nich. Většina střihů skončí slepením konců. Proto se dnes CRISPR častěji používá k vyřazení genu nebo úseku, který ho zapíná, než
            k přesné opravě písmene.
          </p>
        </Callout>
      </Section>

      <Section
        title="Léčba, která už funguje"
        kicker="Od Casgevy k úpravám přímo v těle"
        intro="Koncem roku 2023 schválili v Británii a v USA první lék založený na CRISPR, v únoru 2024 i v Evropské unii. Jmenuje se Casgevy a léčí srpkovitou anémii a β-talasémii."
      >
        <Prose>
          <p>
            U Casgevy se buňky upravují mimo tělo. Novější léčby posílají nástroj rovnou do jater a jedna z nich vznikla pro jediné dítě.
            Vyber si léčbu a projdi ji krok za krokem.
          </p>
        </Prose>
        <Therapies />
        <Prose>
          <p>
            Casgevy mutaci neopravuje, jen znovu zapne fetální hemoglobin. Proč k tomu stačí přestřihnout zesilovač a ne samotný gen, vysvětluje
            kapitola <ChapterLink to="zapinani-genu" />. Léčba je náročná a velmi drahá, pro mnoho nemocných je to ale první šance na život
            bez krizí. V USA ji od července 2026 smějí dostat už děti od dvou let, v Evropské unii ji schválili pro pacienty od 12 let.
          </p>
          <p>
            Nástroj, který dostal KJ, se jmenuje <Term id="editor-bazi">editor bází</Term>. Většina vzácných nemocí má mnoho různých mutací,
            a tak se teď hledá způsob, jak podobné léky na míru připravovat a schvalovat rychleji.
          </p>
        </Prose>
      </Section>

      <Section
        title="Kde jsou hranice"
        kicker="Tělo, nebo potomci"
        intro="Rozhoduje, které buňky se upraví. Úpravu tělních buněk nese jen léčený člověk, úpravu embrya i všichni jeho potomci."
      >
        <Prose>
          <p>
            Úprava tělních buněk, třeba krvetvorných, zůstane v jednom člověku. <Term id="zarodecna-uprava">Úprava zárodečné linie</Term>, tedy
            embrya, vajíčka nebo spermie, přejde i na potomky. Vyber, které buňky se upraví, a sleduj, kdo změnu ponese.
          </p>
        </Prose>
        <WhoInherits />
        <Callout kind="omyl" title="„Upravené děti už se rodí“">
          <p>
            V roce 2018 oznámil čínský vědec Che Ťien-kchuej (He Jiankui) narození dvojčat, kterým jako embryím upravil gen CCR5. Vědecký svět to
            odsoudil: zásah nebyl potřeba, nebyl bezpečný a rodiče nebyli řádně informováni. Dostal tři roky vězení. V Česku a ve většině
            Evropy úpravy, které by zdědili potomci, zakazuje Úmluva o lidských právech a biomedicíně (článek 13).
          </p>
        </Callout>
        <Callout kind="zjednoduseni" title="Rizika úprav">
          <p>
            Vodicí RNA může pasovat i na podobné místo jinde v genomu a Cas9 tam střihne omylem. V embryu se navíc úprava nemusí povést ve
            všech buňkách, takže vznikne <Term id="mozaicismus">mozaika</Term>. I proto se úpravy embryí k narození dětí nepoužívají.
          </p>
        </Callout>
      </Section>

      <Section kind="summary" title="Shrnutí" kicker="Co si odnést">
        <ul className="bl-recap">
          <li>CRISPR–Cas9 přestřihne DNA tam, kde vodicí RNA najde svých 20 písmen vedle signálu PAM.</li>
          <li>Buňka střih většinou jen slepí s malou chybou a gen tím vyřadí. Přesná oprava podle předlohy je vzácnější.</li>
          <li>První léčba (Casgevy) přestřihne zesilovač genu BCL11A, a tím znovu zapne fetální hemoglobin.</li>
          <li>Casgevy upravuje buňky v laboratoři. Novější léčby posílají nástroj v tukových kapénkách rovnou do jater.</li>
          <li>Úpravy tělních buněk nese jen léčený člověk; úpravy embryí by zdědili potomci a v Evropě jsou zakázané.</li>
        </ul>
        <RelatedChapters chapters={['mutace', 'zapinani-genu', 'bilkoviny']} />
      </Section>

      <Section kind="quiz" title="Ověř si" kicker="Čtyři otázky na závěr">
        <SelfCheck questions={CHECK} />
      </Section>
    </ChapterShell>
  );
}
