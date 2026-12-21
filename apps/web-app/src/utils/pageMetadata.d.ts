export function catalogMetadata(count: number): { title: string; description: string };
export function guideTitle(doc?: { slug: string; title: string } | null): string;
export function informationMetadata(page: { path: string; title: string; description: string }): {
  title: string;
  description: string;
  canonicalPath: string;
};
