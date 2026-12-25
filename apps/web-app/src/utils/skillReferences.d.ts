import type { Root } from 'mdast';

export function reviewedTargets(source: string, catalog: ReadonlySet<string>): Set<string>;

interface Options {
  source: string;
  catalog: ReadonlySet<string>;
  base: string;
}
export function linkSkillReferences(tree: Root, options: Options): Set<string>;
export function remarkSkillReferences(options: Options): (tree: Root) => void;
