import { Callout, ChapterLink, ChapterShell, Prose, Section, SelfCheck, Term } from '@/components';
import { FACTS } from '@/content/facts';
import { formatBp, formatInt } from '@/lib/format';
import { CHECK } from './check';
import { ErrorLayers } from './ErrorLayers';
import { ForkFigure } from './ForkFigure';
import { Generations } from './Generations';
import { CHR1_BP, FORK_SPEED, GENOME_IDEAL_SECONDS, formatDuration, replicationSeconds } from './logic';
import { Origins } from './Origins';
import s from './replikace.module.css';

export default function Chapter() {
  return (
    <ChapterShell id="replikace">
      <Section title="Replikační vidlička" kicker="Krok za krokem"
        intro="Projdi si kroky jeden po druhém, nebo přepni na plynulé přehrávání a sleduj celý proces najednou."
      >
        <ForkFigure />
        <Prose>
          <p>
            Před každým dělením buňka zkopíruje celou svou DNA – {FACTS.genomeDiploidBp.text}. Postará se o to parta enzymů,
            které jedou po DNA společně jako malá továrna. Tomuhle zdvojení se říká <Term id="replikace">replikace</Term>.
          </p>
          <p>
            Dvoušroubovice se nejdřív rozplete do tvaru Y, <Term id="replikacni-vidlicka">replikační vidličky</Term>, a obě vlákna poslouží
            jako předlohy: ke každé bázi se přiloží její partner,
            A k T a G k C.
          </p>
        </Prose>
        <div className={s.calloutPair}>
          <Callout kind="pointa" title="Proč jedno vlákno roste plynule a druhé po kouscích">
            <p>
              <Term id="polymeraza">DNA polymeráza</Term> umí stavět jen jedním směrem, od 5′ ke 3′. Vlákna DNA jsou ale{' '}
              <Term id="protibeznost">protiběžná</Term>. Na jedné předloze proto polymeráza jede za vidličkou a staví bez
              přestávky – vzniká <Term id="vedouci-vlakno">vedoucí vlákno</Term>. Na druhé musí stavět od vidličky pryč, po{' '}
              <Term id="okazakiho-fragmenty">Okazakiho fragmentech</Term> – to je opožďující se vlákno.
            </p>
          </Callout>
          <Callout kind="zjednoduseni">
            <p>
              Ukazujeme jen jednu vidličku; z každého počátku ve skutečnosti vyjedou dvě opačnými směry. Vynecháváme
              topoizomerázu, která uvolňuje pnutí před vidličkou, bílkoviny, které drží rozpletená vlákna od sebe, i svorku,
              která drží polymerázu na DNA. Obě polymerázy navíc jedou spolu v jednom velkém komplexu. Délky nejsou v měřítku: skutečný fragment má {FACTS.okazakiLengthNt.text}, primer {FACTS.primerLengthNt.text}.
            </p>
          </Callout>
        </div>
      </Section>

      <Section title="Půl starého, půl nového" kicker="Semikonzervativní replikace">
        <Prose>
          <p>
            Vlákna se při kopírování nemíchají ani nerozpadají. Každá nová molekula si nechá jedno původní vlákno celé a druhé
            dostane úplně nové – replikace je <Term id="semikonzervativni-replikace">semikonzervativní</Term>. Mačkej <strong>Další dělení</strong> a sleduj, kam se dostanou dvě původní vlákna.
          </p>
          <p>
            Že to tak opravdu je, ukázali v roce 1958 Matthew Meselson a Franklin Stahl. Bakterie nejdřív pěstovali s těžkým
            dusíkem ¹⁵N, takže všechna jejich DNA byla „těžká“. Pak je přenesli k běžnému lehkému dusíku ¹⁴N a v odstředivce
            sledovali, jak těžká je DNA po každém dělení. Těžší DNA klesne ve zkumavce níž.
          </p>
        </Prose>
        <Generations />
        <Callout kind="pointa" title="Jedno staré vlákno v každé molekule">
          <p>
            Po prvním dělení měla všechna DNA přesně střední hustotu – každá molekula byla napůl stará a napůl nová. Tím
            padla představa, že se molekula kopíruje vcelku a stará zůstane netknutá. Přepni nahoře na „Kdyby se kopírovalo
            celé“ a uvidíš, jak jinak by vypadala zkumavka.
          </p>
        </Callout>
      </Section>

      <Section title="Kolik chyb by vzniklo?" kicker="Chyby a opravy">
        <Prose>
          <p>
            I pečlivý písař se občas splete. Polymeráza vybírá nukleotidy podle párování bází, ale zhruba jednou za sto tisíc
            bází přidá špatný. Při kopírování celého genomu by to dělalo desítky tisíc chyb při každém dělení.
          </p>
          <p>
            Buňka proto má další dvě pojistky: <Term id="kontrolni-cteni">kontrolní čtení</Term> a <Term id="oprava-chybneho-parovani">opravu
            chybného párování</Term>. Vypínej je a sleduj, kolik chyb by prošlo. Ukázka pod výsledkem přehraje, co se stane
            s jedinou chybou – jestli ji něco zachytí, nebo z ní bude trvalá změna.
          </p>
        </Prose>
        <ErrorLayers />
        <div className={s.calloutPair}>
          <Callout kind="pointa" title="Tři pojistky za sebou">
            <p>
              Žádná vrstva sama nestačí. Dohromady dají přesnost zhruba 1 chyba na miliardu bází, takže při zkopírování
              celého genomu zůstane jen pár nových chyb. Právě z nich vznikají <Term id="mutace">mutace</Term>.
            </p>
          </Callout>
          <Callout kind="zajimavost" title="Když oprava nefunguje">
            <p>
              Oprava chybného párování stojí na několika genech, například MLH1. Kdo zdědí poškozenou kopii takového genu,
              má vyšší riziko, že v některé buňce oprava přestane fungovat úplně. Taková buňka pak hromadí chyby a snáz
              se z ní stane nádor. Tak je to u Lynchova syndromu – dědičně zvýšeného rizika hlavně rakoviny tlustého střeva
              a děložní sliznice.
            </p>
          </Callout>
        </div>
      </Section>

      <Section title="Proč tolik počátků replikace" kicker="Rychlost">
        <Prose>
          <p>
            Replikační vidlička ujede zhruba {FORK_SPEED} nukleotidů za sekundu. To zní rychle, ale chromozom 1 má{' '}
            {formatBp(CHR1_BP)}. Kdyby se kopíroval z jediného <Term id="pocatek-replikace">počátku</Term>, dvě vidličky by na něm jely asi{' '}
            {formatDuration(replicationSeconds(CHR1_BP, 1))}.
          </p>
          <p>
            Buňka to řeší počtem: během jedné <Term id="s-faze">S fáze</Term> (fáze buněčného cyklu, kdy se DNA kopíruje) se v genomu zapálí desítky
            tisíc počátků replikace. Spusť S fázi a zkus, kolik počátků potřebuje chromozom 1.
          </p>
        </Prose>
        <Origins />
        <Callout kind="pointa" title="Proč to přesto trvá hodiny">
          <p>
            Kdyby všech asi {formatInt(FACTS.replicationOrigins.value)} počátků začalo naráz, celý genom by byl hotový za{' '}
            {formatDuration(GENOME_IDEAL_SECONDS)}. Skutečná S fáze ale trvá {FACTS.sPhaseHours.text}: počátky se nezapalují
            všechny najednou. Některé úseky DNA se kopírují hned na začátku S fáze, jiné až na jejím konci.
          </p>
        </Callout>
      </Section>

      <Section kind="summary" title="Shrnutí" kicker="Co si odnést">
        <ul className="bl-recap">
          <li>
            <Term id="helikaza">Helikáza</Term> rozplete DNA, primáza položí RNA primery, <strong>DNA polymeráza</strong> staví
            nová vlákna a ligáza spojí kousky.
          </li>
          <li>
            Polymeráza staví jen od 5′ ke 3′, a proto jedno nové vlákno roste plynule a druhé po Okazakiho fragmentech.
          </li>
          <li>
            Každá nová molekula má <strong>jedno staré a jedno nové vlákno</strong> (semikonzervativní replikace).
          </li>
          <li>
            Tři vrstvy kontroly sníží chybovost z 1 na 100 000 na zhruba <strong>1 na miliardu</strong> bází.
          </li>
          <li>Desítky tisíc počátků replikace stihnou genom zkopírovat za jednu S fázi, asi za 8 hodin.</li>
        </ul>
        <Callout kind="pointa" title="Chyby, které proklouznou, jsou mutace">
          <p>
            Těch pár chyb, které projdou všemi kontrolami, se při dalším dělení stane trvalou součástí DNA. Mutace v buňkách
            těla se na děti nepřenesou; zdědit se dají jen ty, které vzniknou v buňkách, z nichž se stanou spermie a vajíčka.
          </p>
        </Callout>
        <p className={s.nextLinks}>
          Pokračuj: <ChapterLink to="mutace" /> · <ChapterLink to="puvod-mutaci" /> · <ChapterLink to="mitoza-meioza" />
        </p>
      </Section>
      <Section kind="quiz" title="Ověř si" kicker="Tři otázky na závěr">
        <SelfCheck questions={CHECK} />
      </Section>
    </ChapterShell>
  );
}
