import { t } from '../i18n/site';
import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { technologyLabel, technologyNames } from '../utils/catalogCategories';

interface Props {
  options: [string, number][];
  adding: boolean;
  onSelect: (id: string) => void;
}

const pageSize = 60;

function searchKey(value: string) {
  // Match "Node.js", "node js" and "nodejs" without merging C, C++ and C#.
  return value.normalize('NFKD').toLowerCase().replace(/[^a-z0-9+#]/g, '');
}

export function TechnologyFilter({ options, adding, onSelect }: Props) {
  const listId = useId();
  const activeOption = useRef<HTMLLIElement>(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [cursor, setCursor] = useState(0);
  const [limit, setLimit] = useState(pageSize);
  const needle = searchKey(query);
  const matches = useMemo(() => {
    if (!open) return [];
    if (!needle) return query.trim() ? [] : options;
    // Keep exact tools ahead of related libraries, e.g. Go before Google,
    // Python before Biopython, and C# before an SDK whose name includes C#.
    const exact: Props['options'] = [];
    const prefixes: Props['options'] = [];
    const partial: Props['options'] = [];
    for (const option of options) {
      const [id] = option;
      const keys = technologyNames(id).map(searchKey);
      if (keys.includes(needle)) exact.push(option);
      else if (keys.some((key) => key.startsWith(needle))) prefixes.push(option);
      else if (keys.some((key) => key.includes(needle))) partial.push(option);
    }
    return [...exact, ...prefixes, ...partial];
  }, [needle, open, options, query]);
  const active = cursor < matches.length ? cursor : 0;

  useEffect(() => {
    activeOption.current?.scrollIntoView?.({ block: 'nearest' });
  }, [active, needle, open]);

  function close() {
    setOpen(false);
    setCursor(0);
    setLimit(pageSize);
    setQuery('');
  }

  function select(id: string) {
    close();
    onSelect(id);
  }

  return (
    <div className="technology-filter">
      <input
        role="combobox" aria-label={t('Filter by technology')} aria-autocomplete="list"
        aria-expanded={open} aria-controls={open ? listId : undefined}
        aria-activedescendant={matches.length ? `${listId}-${active}` : undefined}
        autoComplete="off" maxLength={100}
        disabled={!options.length}
        placeholder={t(!options.length ? 'No more technologies' : adding ? 'Add technology' : 'Find technology')} value={query}
        onFocus={() => setOpen(true)} onClick={() => setOpen(true)} onBlur={close}
        onChange={(event) => {
          setQuery(event.target.value);
          setLimit(pageSize);
          setCursor(0);
          setOpen(true);
        }}
        onKeyDown={(event) => {
          if (event.nativeEvent.isComposing) return;
          if (event.key === 'Escape') close();
          if (event.key === 'Enter' && matches.length) {
            event.preventDefault();
            select(matches[active][0]);
          }
          if (open && matches.length && (event.key === 'Home' || event.key === 'End')) {
            event.preventDefault();
            setCursor(event.key === 'Home' ? 0 : matches.length - 1);
          }
          if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
            event.preventDefault();
            setOpen(true);
            const next = active + (event.key === 'ArrowDown' ? 1 : -1);
            setCursor(open && matches.length ? (next + matches.length) % matches.length : 0);
          }
        }}
      />
      {open && <span className="sr-only" role="status">{matches.length} matching technologies</span>}
      {open && <ul id={listId} role="listbox" aria-label="Matching technologies"
        onMouseDown={(event) => event.preventDefault()}
        onScroll={({ currentTarget: list }) => {
          if (limit < matches.length && list.scrollHeight - list.scrollTop - list.clientHeight < 120) {
            setLimit((value) => value + pageSize);
          }
        }}>
        {matches.slice(0, Math.max(limit, active + 1)).map(([id, count], index) => (
          <li key={id} role="option" aria-selected={index === active} id={`${listId}-${index}`}
            aria-posinset={index + 1} aria-setsize={matches.length}
            ref={index === active ? activeOption : undefined}
            onClick={() => select(id)}>
            {technologyLabel(id)} ({count})
          </li>
        ))}
        {!matches.length && <li role="option" aria-disabled="true">{t('No matching technologies')}</li>}
      </ul>}
    </div>
  );
}
