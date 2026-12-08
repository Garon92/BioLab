import { Callout, ChapterLink, ChapterShell, Prose, Section, SelfCheck, Term } from '@/components';
import { FACTS } from '@/content/facts';
import { formatPercent } from '@/lib/format';
import { CHECK } from './check';
import { GenomeLibrary, PrintedGenome } from './GenomeLibrary';
import { NucleusCalculator } from './NucleusCalculator';
import { formatZoom, keepNum } from './scale';
import { ZoomJourney } from './ZoomJourney';
import { LEVELS } from './zoomLevels';
import s from './meritko.module.css';

export default function Chapter() {
  return (
    <ChapterShell id="meritko">
      <Section
        title="Zoom z těla až k písmenům"
        kicker="Osm úrovní"
        intro="Posuň jezdec, klikni na rámeček v obrázku nebo použij šipky na klávesnici. Měřítko vlevo dole vždy odpovídá tomu, co právě vidíš."
      >
        <Prose>
          <p>
            Vlákno DNA je asi stokrát tenčí, než kolik dokáže rozlišit běžný světelný mikroskop – a přitom ho má každá tvoje
            buňka s jádrem {keepNum(FACTS.dnaPerCellMeters.text)}. Abys DNA uviděl až na úroveň písmen, musíš obraz zvětšit
            skoro miliardkrát.
          </p>
          <p>
            Cestou potkáš všechno, s čím budou pracovat další kapitoly: buňku, jádro, <Term id="chromozom">chromozom</Term>,{' '}
            <Term id="chromatin">chromatin</Term>, <Term id="nukleozom">nukleozomy</Term>,{' '}
            <Term id="dvousroubovice">dvoušroubovici</Term> a <Term id="par-bazi">páry bází</Term>.
          </p>
        </Prose>
        <ZoomJourney />
        <div className={s.callouts}>
          <Callout kind="pointa" title="Navinout, ne zmenšit">
            <p>
              Dva metry DNA se do jádra o průměru šesti tisícin milimetru vejdou díky navíjení: dvoušroubovice se omotá kolem
              histonů (nukleozomy), vlákno nukleozomů tvoří smyčky a při dělení se smyčky ještě hustě složí do chromozomu.
            </p>
          </Callout>
          <Callout kind="omyl" title="Chromozom nemá pořád tvar X">
            <p>
              Tvar X má chromozom jen krátce při dělení, když už je DNA zkopírovaná – jsou to dvě stejné kopie, sesterské
              chromatidy. Většinu času je chromozom rozvolněný a je to jedna dlouhá molekula DNA.
            </p>
          </Callout>
        </div>
        <Callout kind="zjednoduseni">
          <p>
            Kresby jsou schematické, ale velikosti sedí: každý záběr je ve skutečném měřítku a další úroveň leží v rámečku té
            předchozí. Výjimkou je skok z člověka na buňky (asi {formatZoom(LEVELS[0].frameM / LEVELS[1].frameM)}). Mezi
            jádrem a chromozomem navíc přeskakujeme v čase – do chvíle, kdy se buňka dělí. Žebřík párů bází kreslíme
            narovnaný, ve skutečnosti je stočený. Růžová barva DNA jen připomíná, že sledujeme chromozom od mámy.
          </p>
        </Callout>
      </Section>

      <Section title="Kolik DNA se vejde do jádra" kicker="Představ si to ve velkém">
        <Prose>
          <p>
            „Dva metry v šesti mikrometrech“ si těžko představíš. Zvětši si to: vyber, jak tlustá by DNA byla, a stejným
            poměrem se zvětší i její délka a jádro. U obrázku najdeš i celý výpočet.
          </p>
        </Prose>
        <NucleusCalculator />
      </Section>

      <Section title="Každá buňka má stejnou knihovnu" kicker="Stejná DNA, jiné geny">
        <Prose>
          <p>
            Každá buňka tvého těla, která má jádro, nese celou tvoji DNA – 46&nbsp;chromozomů. Představ si je jako knihovnu
            o&nbsp;46&nbsp;svazcích: 23 od mámy a 23 od táty. Nervová buňka i buňka kůže tak mají stejné recepty, liší se
            jen tím, které z nich čtou. Každý typ buňky má „otevřené“ jiné <Term id="gen">geny</Term>.
          </p>
          <p>
            Výjimkou jsou zralé červené krvinky: jádro při dozrávání vyloučí, takže DNA nemají vůbec. A přitom jich je ze
            všech buněk nejvíc – asi {formatPercent(FACTS.redBloodCellShare.value)}. Spermie a vajíčka zase nesou jen
            polovinu, jednu sadu.
          </p>
          <p>
            Samotné recepty na <Term id="bilkovina">bílkoviny</Term> tvoří {FACTS.codingFraction.text}. Zbytek jsou vypínače,
            které řídí, kdy a kde se gen čte, <Term id="exon-intron">introny</Term> (kusy genů, které se z opisu vystřihnou),
            geny pro RNA, opakující se úseky a místa, jejichž funkci zatím neznáme.
          </p>
        </Prose>
        <GenomeLibrary />
        <PrintedGenome />
      </Section>

      <Section title="Shrnutí" kicker="Co si odnést">
        <div className={s.summary}>
          <ul className={s.summaryList}>
            <li>
              Každá buňka s jádrem má {keepNum(FACTS.dnaPerCellMeters.text)} DNA v jádře o průměru{' '}
              {FACTS.nucleusDiameterUm.text}.
            </li>
            <li>Vejde se tam díky navíjení: dvoušroubovice → nukleozomy → smyčky → při dělení hutný chromozom.</li>
            <li>Tvar X má chromozom jen při dělení: dvě kopie téže DNA spojené v centromeře.</li>
            <li>Všechny buňky s jádrem mají stejné geny, liší se tím, které čtou. Červené krvinky jádro nemají.</li>
            <li>Recepty na bílkoviny jsou {FACTS.codingFraction.text}.</li>
          </ul>
          <div className={s.next}>
            <p>
              <ChapterLink to="dvousroubovice" /> – podívej se zblízka, jak se páruje A s T a G s C a proč je informace uložená
              dvakrát.
            </p>
            <p>
              <ChapterLink to="chromozomy" /> – co je gen, alela a proč máš od každého chromozomu dvě verze.
            </p>
          </div>
        </div>
      </Section>
      <Section title="Ověř si" kicker="Tři otázky na závěr">
        <SelfCheck questions={CHECK} />
      </Section>
    </ChapterShell>
  );
}
