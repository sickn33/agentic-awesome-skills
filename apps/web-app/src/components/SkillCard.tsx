import { LocalProse } from '../i18n/LocalProse';
import { t } from '../i18n/site';
import { catalogNavigationState } from '../utils/catalogNavigation';
import { categoryLabel, technologyLabel } from '../utils/catalogCategories';
import React from 'react';
import { Link, useLocation } from 'react-router';
import { SkillStarButton } from './SkillStarButton';
import { Icon } from './ui/Icon';
import type { Skill } from '../types';
import { toIndexableRoutePath } from '../utils/seo';

interface SkillCardProps {
  skill: Skill;
  starCount: number;
  matchExplanation?: string;
  shortlisted?: boolean;
  onToggleShortlist?: (skillId: string) => void;
}

export const SkillCard = React.memo(({ skill, starCount, matchExplanation, shortlisted = false, onToggleShortlist }: SkillCardProps) => {
  const location = useLocation();
  return (
    <article className="skill-row group">
      <Link
        state={catalogNavigationState(location)}
        to={toIndexableRoutePath(`/skill/${skill.id}`)}
        className="skill-row__link"
      >
        <div className="skill-row__mark" aria-hidden="true">
          <Icon name="book" size={22} />
        </div>
        <div className="skill-row__content">
          <div className="skill-row__titleline">
            <h3>@{skill.name}</h3>
            <span>{categoryLabel(skill.category || 'uncategorized')}</span>
          </div>
          <p><LocalProse text={skill.description} /></p>
          {matchExplanation && <p className="skill-row__match">{matchExplanation}</p>}
          <div className="skill-row__meta">
            {!!skill.technologies?.length && <span className="skill-row__technologies">
              {skill.technologies.slice(0, 3).map(technologyLabel).join(' · ')}
              {skill.technologies.length > 3 && ` +${skill.technologies.length - 3}`}
            </span>}
            <span>{t('Risk:')} <strong>{skill.risk || 'unknown'}</strong></span>
            {skill.date_added && <span>{t('Added')} {skill.date_added}</span>}
          </div>
        </div>
        <span className="skill-row__open">
          {t('Read skill')}
          <Icon name="arrowRight" size={16} className="ml-1 h-4 w-4" />
        </span>
      </Link>
      <div className="skill-row__save">
        {onToggleShortlist && (
          <button
            type="button"
            className={`skill-row__shortlist ${shortlisted ? 'is-active' : ''}`}
            aria-pressed={shortlisted}
            aria-label={shortlisted ? `${t('Remove from shortlist')} · ${skill.name}` : `${t('Add to shortlist')} · ${skill.name}`}
            onClick={() => onToggleShortlist(skill.id)}
          >
            <span>{t(shortlisted ? 'Remove from shortlist' : 'Add to shortlist')}</span>
          </button>
        )}
        <SkillStarButton
          skillId={skill.id}
          communityCount={starCount}
          variant="default"
        />
      </div>
    </article>
  );
});

SkillCard.displayName = 'SkillCard';
