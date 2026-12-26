import { curatedSkills, relatedTopics } from '../utils/topicLinks.js';
import rawLandingPages from './seoLandingPages.json';
import type { Skill } from '../types';
import type { SeoLandingPage } from '../utils/seo';

export const seoLandingPages = rawLandingPages as SeoLandingPage[];

export function getSeoLandingPage(slug: string | undefined): SeoLandingPage | undefined {
  if (!slug) {
    return undefined;
  }

  return seoLandingPages.find((page) => page.slug === slug);
}

export function getCuratedSkillsForSeoLandingPage(page: SeoLandingPage, skills: readonly Skill[], limit = 12) {
  return curatedSkills(page, skills, new Map(skills.map(skill => [skill.id, skill])), limit);
}

export function getRelatedSeoLandingPagesForSkill(skill: Skill, limit = 3) {
  return relatedTopics(seoLandingPages, skill, limit);
}
