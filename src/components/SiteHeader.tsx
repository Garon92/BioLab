import { useEffect, useRef, useState, type MouseEvent } from 'react';
import { getChapter, NUMBERED, PARTS, type ChapterId } from '@/content/chapters';
import { useMediaQuery } from '@/lib/hooks';
import { chapterHref } from '@/lib/route';
import { useBookmarks } from './Bookmarks';
import { GlossarySearch } from './GlossarySearch';
import { Icon } from './Icon';
import { ThemePicker, type ThemePref } from './ThemePicker';
import { prefersReducedMotion } from './sectionNav';
// ?inline: logo je přímo v kódu (data-URI), takže ho má i jednosouborová verze BioLab.html
import logo from '@/assets/logo.svg?inline';

const links = [
  { id: 'uvod', label: 'Kapitoly', icon: 'grid' },
  { id: 'prehled', label: 'Koloběh dědičnosti', icon: 'cycle' },
  { id: 'slovnicek', label: 'Slovníček', icon: 'book' },
  { id: 'ulozene', label: 'Uložené', icon: 'bookmark' },
] as const;

export function SiteHeader({ route, pref, onChange }: {
  route: ChapterId | 'komponenty';
  pref: ThemePref;
  onChange: (pref: ThemePref) => void;
}) {
  const saved = useBookmarks();
  const narrow = useMediaQuery('(max-width: 860px)');
  const menu = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const chapter = route !== 'komponenty' && getChapter(route).number !== null ? getChapter(route) : null;

  useEffect(() => {
    menu.current?.close();
    setOpen(false);
  }, [route, narrow]);

  function navigate(e: MouseEvent<HTMLAnchorElement>, id: ChapterId) {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    menu.current?.close();
    if (route !== id) return;
    e.preventDefault();
    window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? 'instant' : 'smooth' });
    document.querySelector<HTMLElement>('[data-chapter-title]')?.focus({ preventScroll: true });
  }

  const nav = (
    <nav className="bl-global" aria-label="Hlavní navigace">
      {links.map(({ id, label, icon }) => (
        <a key={id} href={chapterHref(id)} onClick={(e) => navigate(e, id)}
          aria-current={route === id ? 'page' : chapter && id === 'uvod' ? 'true' : undefined}>
          <Icon name={icon} size={18} />
          {label}
          {id === 'ulozene' && saved.size > 0 && <span className="bl-saved-count">{saved.size}</span>}
        </a>
      ))}
    </nav>
  );

  return (
    <header className="bl-topbar">
      <div className="bl-topbar__inner">
        {narrow && (
          <button type="button" className="bl-tool bl-menu-toggle" aria-label="Otevřít menu" aria-expanded={open}
            aria-controls="bl-menu" aria-haspopup="dialog"
            onClick={() => {
              menu.current?.showModal();
              setOpen(true);
            }}>
            <Icon name="menu" size={23} />
          </button>
        )}
        <a href={chapterHref('uvod')} className="bl-brand" onClick={(e) => navigate(e, 'uvod')}>
          <img src={logo} alt="" width="34" height="34" />
          <span>Bio<em>Lab</em></span>
        </a>
        {!narrow && nav}
        <GlossarySearch />
        <ThemePicker pref={pref} onChange={onChange} />
      </div>
      {narrow && (
        <dialog className="bl-menu" ref={menu} id="bl-menu" aria-label="Menu" onClose={() => setOpen(false)}
          onClick={(e) => { if (e.target === e.currentTarget) menu.current?.close(); }}>
          <div className="bl-menu__body">
            <div className="bl-menu__head">
              Menu
              <button type="button" className="bl-tool" aria-label="Zavřít menu" onClick={() => menu.current?.close()}>
                <Icon name="close" size={22} />
              </button>
            </div>
            {nav}
            <nav className="bl-topics" aria-label="Kapitoly podle témat" key={route}>
              <p>Podle témat</p>
              {PARTS.filter(({ id }) => id !== 'uvod').map(part => (
                <details key={part.id} open={chapter?.part === part.id}>
                  <summary>{part.title}<Icon name="chevronDown" size={16} /></summary>
                  {NUMBERED.filter(c => c.part === part.id).map(c => (
                    <a href={chapterHref(c.id)} aria-current={route === c.id ? 'page' : undefined}
                      key={c.id} onClick={(e) => navigate(e, c.id)}>
                      <span>{String(c.number).padStart(2, '0')}</span>{c.title}
                    </a>
                  ))}
                </details>
              ))}
            </nav>
          </div>
        </dialog>
      )}
    </header>
  );
}
