import type { ReactNode } from 'react';
import { getChapter, getPart, type ChapterId } from '@/content/chapters';

/** Obal kapitoly: nadpis, štítek a úvodní odstavec z registru kapitol. */
export function ChapterShell({ id, children }: { id: ChapterId; children: ReactNode }) {
  const meta = getChapter(id);
  const part = getPart(meta.part);
  return (
    <article className="bl-chapter" aria-labelledby={`${id}-title`}>
      <header className="bl-chapter__head">
        <p className="bl-eyebrow">
          {meta.number !== null ? `Kapitola ${meta.number}` : part.title} · {meta.number !== null ? part.title : 'BioLab'}
        </p>
        <h1 id={`${id}-title`} tabIndex={-1} data-chapter-title>
          {meta.title}
        </h1>
        <p className="bl-lead">{meta.lead}</p>
      </header>
      <div className="bl-chapter__body">{children}</div>
    </article>
  );
}

/** Oddíl kapitoly s nadpisem h2. */
export function Section({
  title,
  kicker,
  intro,
  id,
  children,
}: {
  title: string;
  /** drobný štítek nad nadpisem */
  kicker?: string;
  /** úvodní odstavec pod nadpisem */
  intro?: ReactNode;
  id?: string;
  children?: ReactNode;
}) {
  return (
    <section className="bl-section" id={id}>
      <div className="bl-section__head">
        {kicker && <p className="bl-section__kicker">{kicker}</p>}
        <h2>{title}</h2>
        {intro && <p className="bl-lead">{intro}</p>}
      </div>
      {children}
    </section>
  );
}

/** Blok textu s rozumnou šířkou řádku (~66 znaků). */
export function Prose({ children }: { children: ReactNode }) {
  return <div className="bl-prose">{children}</div>;
}

/** Dva sloupce vedle sebe (text + obrázek); na užších obrazovkách pod sebou. */
export function Split({
  children,
  variant = 'default',
}: {
  children: ReactNode;
  variant?: 'default' | 'even' | 'reverse';
}) {
  const cls = variant === 'default' ? 'bl-split' : `bl-split bl-split--${variant}`;
  return <div className={cls}>{children}</div>;
}
