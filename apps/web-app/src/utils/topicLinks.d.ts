import type { Skill } from '../types';
import type { SeoLandingPage as Topic } from './seo';
type Bundle = { id: string; name: string; skills: { id: string }[] };
type Link = { label: string; to: string };
export function relatedTopics(pages: Topic[], skill: Skill, limit?: number): Topic[];
export function curatedSkills(page: Topic, skills: readonly Skill[], byId: Map<string, Skill>, limit?: number): Skill[];
export function siblingTopics(pages: Topic[], page: Topic): Topic[];
export function packLinks(bundles: Bundle[], ids: string[]): Link[];
export function skillLinks(bundles: Bundle[], skill: Skill): Link[];
