import type { ReactElement } from 'react';
import type { SeoMeta } from '../types';

type Distribution = { label: string | null; count: number }[];
export interface ResearchData {
  schemaVersion: number;
  version: string;
  versionSource: 'package.json';
  datasetVersion: string;
  sourcePath: string;
  changelogDate: string | null;
  source: string;
  sourceSha256: string;
  total: number;
  categories: Distribution;
  risks: Distribution;
  setup: Distribution;
  pluginSupport: Distribution;
  criticalOnBoth: number;
  checkpoints: { version: string; commit: string; total: number }[];
}
export function ResearchReport(props: { data: ResearchData; base: string }): ReactElement;
export function researchMeta(data: ResearchData): SeoMeta;
