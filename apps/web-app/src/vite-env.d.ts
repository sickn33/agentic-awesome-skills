/// <reference types="vite/client" />
declare const __DOCS_METADATA__: Record<string, { commit: string; modified?: string; sourcePath: string }>;

declare const __CATALOG_COUNT__: number;
declare const __AAS_WEB_SKILLS__: import('../scripts/web-skill-sources.js').WebSkillSources;

declare module 'aas-evidence-trace' {
  const evidenceTrace: {
    traceIssue(trace: import('./utils/workbenchReview').SelectionEvidenceReview['payload']['processTrace']): { code: string } | null;
  };
  export default evidenceTrace;
}

declare module 'aas-search-text' {
  const searchText: {
    normalizeCategory(value: string): string;
    normalizeSearchText(value: string): string;
    normalizeToken(value: string): string;
    tokenize(value: string | string[]): string[];
  };
  export default searchText;
}
