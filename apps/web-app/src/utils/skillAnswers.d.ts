import type { ReactElement } from 'react';
import type { Skill } from '../types';

export function SkillAnswer(props: { skill: Skill }): ReactElement;
export function SkillComparison(props: {
  skill: Skill;
  alternatives: Skill[];
  renderLink: (entry: Skill) => ReactElement;
}): ReactElement | null;
