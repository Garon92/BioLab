import { Callout, ChapterLink, ChapterShell, Prose, Section, SelfCheck, Term } from '@/components';
import { CHECK } from './check';
import { DonorMatrix } from './DonorMatrix';
import { RhPregnancy } from './RhPregnancy';
import s from './krevni.module.css';

export default function Chapter() {
  return (
    <ChapterShell id="krevni-skupiny">
      <Section
        title="Kdo může darovat komu"
        kicker="Transfuze"
        intro="Na krvinkách jsou značky, v plazmě protilátky. Transfuze jde, jen když se nepotkají protilátky se značkou, proti které míří."
      >
        <DonorMatrix />
        <Prose>
          <p>
            <Term id="krevni-skupina">Krevní skupina</Term> je dědičná: alely A a B jsou <Term id="kodominance">kodominantní</Term>, alela
            0 je recesivní (jak se dědí, ukazují kapitoly <ChapterLink to="dominance" /> a <ChapterLink to="krizeni" />
            ). Skupina A má na krvinkách značku A, skupina B značku B, AB obě a 0 žádnou. Druhý důležitý systém je{' '}
            <Term id="rh-faktor">Rh faktor</Term>: kdo má značku D, je Rh+.
          </p>
          <p>
            V plazmě má každý protilátky proti značkám AB0, které sám nemá. Když se setkají se svou značkou, krvinky se shluknou a
            rozpadnou. Klikni na políčko tabulky a přepni mezi krvinkami a plazmou.
          </p>
        </Prose>
        <Callout kind="zajimavost" title="Jaké skupiny mají lidé v Česku">
          <p>
            Nejčastější je skupina A, za ní 0, méně lidí má B a nejméně AB. Rh negativních je u nás asi 15 až 20 % lidí.
            Krev 0− je proto poměrně vzácná, a přitom pro nemocnice cenná: krvinky 0− může dostat i zraněný, jehož skupinu ještě
            neznají.
          </p>
        </Callout>
      </Section>

      <Section
        title="Rh faktor a těhotenství"
        kicker="Rh− matka, Rh+ dítě"
        intro="Protilátky anti-D si Rh− člověk vytvoří až po setkání s Rh+ krvinkami. V těhotenství se to může stát při porodu."
      >
        <Prose>
          <p>
            Rh+ je dominantní. Rh− matka má dvě alely d, a když má otec aspoň jednu alelu D, může být dítě Rh+. Přepni, jestli matka
            dostane injekci anti-D, a porovnej, co se stane v dalším těhotenství.
          </p>
        </Prose>
        <RhPregnancy />
        <Callout kind="pointa" title="Prevence, která funguje">
          <p>
            Než se koncem šedesátých let začaly dávat injekce anti-D, byla <Term id="hemolyticka-nemoc">hemolytická nemoc</Term> častou
            příčinou úmrtí plodů a novorozenců. Dnes je vzácná.
          </p>
        </Callout>
      </Section>

      <Section kind="summary" title="Shrnutí" kicker="Co si odnést">
        <ul className="bl-recap">
          <li>Krevní skupina je zděděná sada značek na krvinkách; proti chybějícím značkám AB0 máme v plazmě protilátky.</li>
          <li>U krvinek rozhodují značky dárce a protilátky příjemce: 0− dá krvinky komukoli, AB+ je přijme od kohokoli.</li>
          <li>U plazmy je to obráceně: AB dá plazmu všem.</li>
          <li>Rh− matka s Rh+ dítětem dostává injekci anti-D, aby si nevytvořila protilátky, které by ohrozily další dítě.</li>
        </ul>
        <div className={s.links}>
          <ChapterLink to="dominance" />
          <ChapterLink to="krizeni" />
          <ChapterLink to="chromozomy" />
        </div>
      </Section>

      <Section kind="quiz" title="Ověř si" kicker="Tři otázky na závěr">
        <SelfCheck questions={CHECK} />
      </Section>
    </ChapterShell>
  );
}
