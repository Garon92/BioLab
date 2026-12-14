import { Callout, ChapterLink, ChapterShell, Prose, Section, SelfCheck, Term } from '@/components';
import { CHECK } from './check';
import { Factory } from './Factory';
import { PhenotypeQuiz } from './PhenotypeQuiz';
import { Population } from './Population';
import { Polygenic } from './Polygenic';
import { MendelStory } from './Mendel';
import s from './dominance.module.css';

export default function Chapter() {
  return (
    <ChapterShell id="dominance">
      <Section title="Buněčná továrna" kicker="Dvě kopie, jedna buňka"
        intro="Vyber příklad, nastav obě kopie genu a sleduj, co buňka vyrábí."
      >
        <Factory />
        <Prose>
          <p>
            Od každého genu máš dvě kopie – jednu od mámy, druhou od táty. Každá může být v jiné verzi, v jiné{' '}
            <Term id="alela">alele</Term>. Buňka obvykle čte obě kopie a podle každé vyrábí vlastní{' '}
            <Term id="bilkovina">bílkovinu</Term>. Jak to dělá, ukazuje kapitola <ChapterLink to="bilkoviny" />.
          </p>
          <p>
            Jestli je alela <Term id="dominantni">dominantní</Term>, nebo <Term id="recesivni">recesivní</Term>, nerozhodují
            velká a malá písmena. Rozhoduje, co dělá její bílkovina – a kolik jí buňka potřebuje.
          </p>
        </Prose>
        <div className={s.calloutRow}>
          <Callout kind="pointa" title="O dominanci rozhodují bílkoviny, ne písmenka">
            <p>
              Nefunkční alela bývá recesivní: jedna funkční kopie obvykle vyrobí bílkoviny dost (cystická fibróza, skupina 0).
              Dominantní bývá alela, jejíž bílkovina škodí sama o sobě (Huntingtonova choroba). Když jedna funkční kopie nestačí
              (haploinsuficience), vznikne mezistupeň – <Term id="neuplna-dominance">neúplná dominance</Term> (FH). A když obě bílkoviny fungují, každá po svém,
              projeví se obě: <Term id="kodominance">kodominance</Term> (skupina AB).
            </p>
          </Callout>
          <Callout kind="zajimavost" title="Srpkovitá anémie: dominantní, nebo recesivní?">
            <p>
              Záleží na tom, kam se díváš. V krvince nosiče jsou oba <Term id="hemoglobin">hemoglobiny</Term> vedle sebe – na úrovni bílkovin je to kodominance.
              Nemoc se ale projeví jen se dvěma kopiemi HbS – na úrovni nemoci je to recesivita. Dominance tedy není vlastnost
              alely samotné, ale vztah dvou alel u konkrétního znaku.
            </p>
          </Callout>
        </div>
        <Callout kind="zjednoduseni">
          <p>
            Bílkoviny kreslíme jako jednoduché symboly a jejich počty jsou jen ilustrační. Zralé červené krvinky jádro nemají:
            hemoglobin i enzym pro krevní skupinu vyrábějí jejich předchůdci v kostní dřeni. Enzym genu ABO ve skutečnosti
            nikam nevyráží: cukerné značky přidává uvnitř buňky (v Golgiho aparátu) a na povrch se dostanou hotové. Huntingtin
            vzniká v buňkách celého těla, škodí ale hlavně neuronům. Hranice nemoci u CFTR je orientační a u FH se hladina
            cholesterolu liší podle konkrétní mutace.
          </p>
        </Callout>
      </Section>

      <Section title="Genotyp a fenotyp" kicker="Vyzkoušej si to">
        <Prose>
          <p>
            <Term id="genotyp">Genotyp</Term> je zápis toho, jaké alely máš – třeba A0. <Term id="fenotyp">Fenotyp</Term> je to,
            co se z nich projeví: krevní skupina A.
          </p>
          <p>
            Se dvěma stejnými alelami jsi <Term id="homozygot">homozygot</Term> (AA, 00), se dvěma různými{' '}
            <Term id="heterozygot">heterozygot</Term> (A0). Muž má od genů na chromozomu X jen jednu kopii (je hemizygot) –
            jeho druhý pohlavní chromozom je Y. Odhadni u každého genotypu obojí a pak si přečti, proč to tak je.
          </p>
        </Prose>
        <PhenotypeQuiz />
        <Callout kind="pointa" title="Stejný fenotyp, různé genotypy">
          <p>
            Skupinu A má člověk AA i A0. Z fenotypu proto genotyp často nepoznáš – a přesně tak se recesivní alely
            schovávají v přenašečích.
          </p>
        </Callout>
      </Section>

      <Section title="Co dominance neříká" kicker="Časté omyly">
        <Prose>
          <p>
            Slova dominantní a recesivní svádějí k představě, že dominantní alela „vyhrává“ a časem vytlačí tu druhou. Tak to
            nefunguje. Dominance popisuje jen to, co se stane, když se dvě různé alely sejdou v jednom člověku.
          </p>
        </Prose>
        <Callout kind="omyl" title="Dominantní neznamená častější">
          <p>
            Huntingtonova choroba je dominantní, a přesto vzácná. Krevní skupina 0 je recesivní, a přesto patří k nejčastějším.
            Jak častá alela je, určuje její historie v populaci – ne dominance. Přepni si vlastnosti v panelu níže.
          </p>
        </Callout>
        <Population />
        <div className={s.calloutRow}>
          <Callout kind="omyl" title="Dominantní neznamená lepší ani silnější">
            <p>
              Dominantní může být zdravá alela (funkční CFTR) i škodlivá (Huntingtonova choroba). Dominance neříká nic o tom, jestli
              alela člověku prospívá, ani jestli se v populaci šíří.
            </p>
          </Callout>
          <Callout kind="omyl" title="Recesivní alely nemizí">
            <p>
              Schovávají se v <Term id="prenasec">přenašečích</Term> a předávají se dál, i když se celé generace neprojeví. Proto se
              recesivní nemoc může nečekaně objevit u dítěte dvou zdravých rodičů. Jak to vypadá v rodině, ukazuje kapitola{' '}
              <ChapterLink to="rodokmen" />.
            </p>
          </Callout>
        </div>
      </Section>

      <Section title="Většina vlastností je polygenní" kicker="Výška, oči, jazyk">
        <Prose>
          <p>
            Učebnicové příklady s jedním genem a dvěma alelami jsou spíš výjimka. Výšku, barvu pleti nebo sklon k mnoha nemocem
            ovlivňuje spousta genů najednou a k tomu prostředí. Takovým vlastnostem se říká <Term id="polygenni">polygenní</Term>.
          </p>
          <p>Posuň jezdec a sleduj, jak se s přibývajícími geny mění tvar rozdělení výšky v populaci.</p>
        </Prose>
        <Polygenic />
        <div className={s.calloutRow}>
          <Callout kind="omyl" title="„Hnědé oči dominují nad modrými“ je zjednodušení">
            <p>
              <Term id="barva-oci">Barvu očí</Term> nejvíc ovlivňuje oblast genů OCA2 a HERC2 na chromozomu 15, přispívá k ní ale řada dalších genů. Odstínů je
              proto spousta a dva modroocí rodiče můžou výjimečně mít hnědooké dítě.
            </p>
          </Callout>
          <Callout kind="omyl" title="Stáčení jazyka není mendelovský znak">
            <p>
              Ve škole se často uvádí jako příklad dominance, ale neplatí to: jednovaječná dvojčata se v něm někdy liší a řada
              dětí se to naučí až s věkem.
            </p>
          </Callout>
        </div>
      </Section>

      <Section title="Mendel a hrách" kicker="Česká stopa">
        <Prose>
          <p>
            Slova dominantní a recesivní zavedl <Term id="mendelovy-zakony">Gregor Johann Mendel</Term>, augustiniánský mnich z opatství na Starém Brně. V letech
            1856–1863 tam na klášterní zahradě křížil hrách a pečlivě počítal semena.
          </p>
          <p>
            Výsledky přednesl v roce 1865 brněnským přírodovědcům a o rok později je vydal tiskem. O DNA ani chromozomech tehdy
            nikdo nevěděl – Mendel jen z poměrů čísel odvodil, že každá rostlina nese pro každý znak dva dědičné „faktory“.
            Svět jeho práci docenil až v roce 1900.
          </p>
        </Prose>
        <MendelStory />
        <Callout kind="zajimavost" title="Dobrá volba znaků">
          <p>
            Mendel sledoval znaky, které u hrachu určuje jediný gen, a počítal tisíce semen. Kdyby zkoumal třeba výšku člověka,
            žádný čistý poměr 3 : 1 by nenašel.
          </p>
        </Callout>
      </Section>

      <Section kind="summary" title="Shrnutí" kicker="Co si odnést">
        <ol className="bl-recap">
          <li>Od každého genu máš dvě kopie a buňka obvykle čte obě. Výsledek závisí na tom, co jejich bílkoviny dělají dohromady.</li>
          <li>Recesivní bývají nefunkční alely: jedna funkční kopie obvykle stačí. Proto jsou přenašeči zdraví.</li>
          <li>
            Dominantní bývá alela, jejíž bílkovina škodí sama o sobě. Když jedna funkční kopie nestačí, vzniká mezistupeň –
            neúplná dominance.
          </li>
          <li>Při kodominanci se projeví obě alely vedle sebe, jako u krevní skupiny AB.</li>
          <li>Dominantní neznamená častá ani lepší. A většina vlastností závisí na mnoha genech a prostředí.</li>
        </ol>
        <div className={s.links}>
          <span className={s.linksLabel}>Navazuje:</span>
          <ChapterLink to="krizeni" />
          <ChapterLink to="rodokmen" />
          <ChapterLink to="mutace" />
          <ChapterLink to="krevni-skupiny" />
        </div>
      </Section>
      <Section kind="quiz" title="Ověř si" kicker="Tři otázky na závěr">
        <SelfCheck questions={CHECK} />
      </Section>
    </ChapterShell>
  );
}
