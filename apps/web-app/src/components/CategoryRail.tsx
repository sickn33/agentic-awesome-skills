import { t } from '../i18n/site';
import { useState } from 'react';
import { categoryGroups, categoryLabel, categoryScope } from '../utils/catalogCategories';

export function CategoryRail({ categories, stats, total, selected, onSelect }: { categories: string[]; stats: Record<string, number>; total: number; selected: string; onSelect: (category: string) => void }): React.ReactElement {
  const [query, setQuery] = useState('');
  const needle = query.trim().toLowerCase();
  const visible = categories.filter((category) => category !== 'all'
    && (category.includes(needle) || categoryLabel(category).toLowerCase().includes(needle)));
  const countLabel = (count: number) => `${count} ${count === 1 ? 'skill' : 'skills'}`;
  const button = (category: string) => {
    const count = category === 'all' ? total : stats[category] || 0;
    return (
      <button key={category} type="button" className={selected === category ? 'is-active' : ''}
        aria-pressed={selected === category} aria-label={`${categoryLabel(category)}, ${countLabel(count)}`}
        title={categoryScope(category)} onClick={() => onSelect(category)}>
        <span>{categoryLabel(category)}</span><span>{count}</span>
      </button>
    );
  };
  return <>
    <p className="catalog-rail__label">{t('Browse categories')}</p>
    <label className="category-search">{t('Find a category')}<input type="search" value={query} onChange={(event) => setQuery(event.target.value)} maxLength={100} placeholder={t('Search categories')} /></label>
    <nav aria-label={t('Categories')}>
      {button('all')}
      {selected !== 'all' && <p className="category-selected">Selected: {categoryLabel(selected)}</p>}
      {query.trim()
        ? <><p role="status">{visible.length} matching categories</p>{visible.map(button)}</>
        : categoryGroups(categories).map((group) => {
          const count = group.categories.reduce((total, category) => total + (stats[category] || 0), 0);
          return (
            <details key={t(group.name)} open={group.categories.includes(selected) || undefined}>
              <summary aria-label={`${t(group.name)}, ${countLabel(count)}`}>
                {t(group.name)}<span>{count}</span>
              </summary>
              {group.categories.map(button)}
            </details>
          );
        })}
    </nav>
  </>;
}
