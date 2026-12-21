import { unified } from 'unified';
import remarkParse from 'remark-parse';
import remarkGfm from 'remark-gfm';
import { releaseFileUrl, skillSourcePath } from './catalogRelease';
import { linkSkillReferences } from './skillReferences.js';
import { assignHeadings } from './markdownHeadings.js';

interface MarkdownNode {
  type: string;
  value?: string;
  alt?: string | null;
  depth?: number;
  children?: MarkdownNode[];
  data?: { hProperties?: Record<string, unknown> };
}

const parser = unified().use(remarkParse).use(remarkGfm);

export function getSkillHeadings(markdown: string) {
  return assignHeadings(parser.parse(markdown));
}

export function getSkillNavigation(markdown: string, options: Parameters<typeof linkSkillReferences>[1]) {
  const tree = parser.parse(markdown);
  return { headings: assignHeadings(tree), linked: linkSkillReferences(tree, options) };
}

export function remarkSkillHeadings() {
  return (tree: MarkdownNode) => { assignHeadings(tree, true); };
}

export function skillMarkdownUrl(url: string, key: string, skillPath: string, pageUrl: string): string {
  if (/^https?:\/\//i.test(url) || (key === 'href' && /^mailto:/i.test(url))) return url;
  if (url.startsWith('#')) return key === 'href' ? `${pageUrl.split('#')[0]}${url}` : '';
  const source = skillSourcePath(skillPath);
  return source ? releaseFileUrl(url, source, key === 'src') : '';
}
