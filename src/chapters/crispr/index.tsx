import { Callout, ChapterLink, ChapterShell, Prose, Section, SelfCheck, Term } from '@/components';
import { CHECK } from './check';
import { Scissors } from './Scissors';
import s from './crispr.module.css';

export default function Chapter() {
  return (
    <ChapterShell id="crispr">
      <Section
        title="Genové nůžky"
        kicker="CRISPR–Cas9"
        intro="Bakterie se tak brání virům: zapamatují si kus jejich DNA a příště ho najdou a přestřihnou. Vědci z toho udělali nástroj, který umí přestřihnout DNA na jediném zvoleném místě."
      >
        <Scissors />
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
        kicker="Casgevy"
        intro="Koncem roku 2023 schválili v Británii a v USA první lék založený na CRISPR. Léčí srpkovitou anémii a β-talasémii."
      >
        <Prose>
          <p>Casgevy mutaci v genu HBB neopravuje. Místo toho znovu zapne fetální hemoglobin, který tělo vyrábí před narozením:</p>
          <ol className={s.steps}>
            <li>Pacientovi odeberou krvetvorné kmenové buňky.</li>
            <li>V laboratoři v nich Cas9 přestřihne zesilovač genu BCL11A, který po narození fetální hemoglobin vypíná.</li>
            <li>Pacient dostane chemoterapii, která uvolní místo v kostní dřeni, a pak své upravené buňky zpět.</li>
            <li>Nové krvinky vyrábějí fetální hemoglobin a ten zastoupí ten pokažený.</li>
          </ol>
          <p>
            Stříhá se tedy jen zesilovač, který gen BCL11A zapíná v krvetvorných buňkách, ne samotný gen – o zesilovačích víc v kapitole <ChapterLink to="zapinani-genu" />. Léčba je náročná
            a velmi drahá, pro mnoho nemocných je to ale první šance na život bez krizí.
          </p>
        </Prose>
      </Section>

      <Section
        title="Kde jsou hranice"
        kicker="Tělo, nebo potomci"
        intro="Rozhoduje, které buňky se upraví. Úpravu tělních buněk nese jen léčený člověk, úpravu embrya i všichni jeho potomci."
      >
        <div className={s.compare}>
          <div className={s.compareCol}>
            <p className={s.compareTitle}>Úprava tělních buněk</p>
            <p>Upraví se třeba krvetvorné buňky jednoho pacienta. Změna zůstane v něm a na děti nepřejde. Takhle funguje Casgevy.</p>
          </div>
          <div className={s.compareCol} data-strong>
            <p className={s.compareTitle}>
              <Term id="zarodecna-uprava">Úprava zárodečné linie</Term>
            </p>
            <p>Upraví se embryo, vajíčko nebo spermie. Změna je ve všech buňkách budoucího člověka a zdědí ji i jeho děti.</p>
          </div>
        </div>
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
          <li>Úpravy tělních buněk nese jen léčený člověk; úpravy embryí by zdědili potomci a v Evropě jsou zakázané.</li>
        </ul>
        <div className={s.links}>
          <ChapterLink to="mutace" />
          <ChapterLink to="zapinani-genu" />
          <ChapterLink to="bilkoviny" />
        </div>
      </Section>

      <Section kind="quiz" title="Ověř si" kicker="Tři otázky na závěr">
        <SelfCheck questions={CHECK} />
      </Section>
    </ChapterShell>
  );
}
