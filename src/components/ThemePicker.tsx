import { useDisclosure } from './useDisclosure';
import { Icon } from './Icon';
import { useMediaQuery } from '@/lib/hooks';

const options = [
  { id: 'light', name: 'Světlý', icon: 'sun' },
  { id: 'dark', name: 'Tmavý', icon: 'moon' },
  { id: 'system', name: 'Podle systému', icon: 'monitor' },
] as const;

export type ThemePref = (typeof options)[number]['id'];

export function ThemePicker({ pref, onChange }: { pref: ThemePref; onChange: (p: ThemePref) => void }) {
  const { root, trigger, open, setOpen, close, onKeyDown } = useDisclosure();
  const systemDark = useMediaQuery('(prefers-color-scheme: dark)');
  const dark = pref === 'dark' || (pref === 'system' && systemDark);

  return (
    <div className="bl-theme" ref={root} onKeyDown={onKeyDown}>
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
