import { useEffect, useRef, useState } from 'react';
import { Icon } from './Icon';
import { useMediaQuery } from '@/lib/hooks';

const options = [
  { id: 'light', name: 'Světlý', icon: 'sun' },
  { id: 'dark', name: 'Tmavý', icon: 'moon' },
  { id: 'system', name: 'Podle systému', icon: 'monitor' },
] as const;

export type ThemePref = (typeof options)[number]['id'];

export function ThemePicker({ pref, onChange }: { pref: ThemePref; onChange: (p: ThemePref) => void }) {
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const systemDark = useMediaQuery('(prefers-color-scheme: dark)');
  const dark = pref === 'dark' || (pref === 'system' && systemDark);

  useEffect(() => {
    if (!open) return;
    const dismiss = (e: Event) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', dismiss);
    document.addEventListener('focusin', dismiss);
    return () => {
      document.removeEventListener('pointerdown', dismiss);
      document.removeEventListener('focusin', dismiss);
    };
  }, [open]);

  function close() {
    setOpen(false);
    trigger.current?.focus();
  }

  return (
    <div className="bl-theme" ref={root} onKeyDown={(e) => {
      if (e.key === 'Escape' && open) close();
    }}>
      <button
        type="button"
        ref={trigger}
        className="bl-tool"
        aria-label="Vzhled"
        title="Vzhled"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        <Icon name={dark ? 'sun' : 'moon'} size={21} />
      </button>
      {open && (
        <div className="bl-theme__options" role="group" aria-label="Vzhled">
          {options.map(({ id, name, icon }) => (
            <button type="button" key={id} aria-pressed={pref === id} onClick={() => {
              onChange(id);
              close();
            }}>
              <Icon name={icon} />
              {name}
              {pref === id && <Icon name="check" size={16} />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
