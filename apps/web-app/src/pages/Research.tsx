import { useEffect } from 'react';
import { useLocation } from 'react-router';
import { usePageMeta } from '../hooks/usePageMeta';
import { ResearchReport, researchMeta, type ResearchData } from '../utils/researchReport.js';
import './Research.css';

declare const __AAS_RESEARCH__: ResearchData;
const report = __AAS_RESEARCH__;
const metadata = researchMeta(report);

export default function Research() {
  const { hash } = useLocation();
  useEffect(() => {
    if (['#categories', '#risk', '#plugins', '#methods', '#skill-graph'].includes(hash)) {
      document.getElementById(hash.slice(1))?.scrollIntoView?.({ block: 'start' });
    }
  }, [hash]);
  usePageMeta(metadata);
  return <ResearchReport data={report} base={import.meta.env.BASE_URL.replace(/\/+$/, '')} />;
}
