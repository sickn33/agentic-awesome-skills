import { informationMetadata } from '../utils/pageMetadata.js';
import { Link } from 'react-router';
import { GithubLogo, Heart, BookOpen, Code, ChatCircle, FileText } from '@phosphor-icons/react';
import { usePageMeta } from '../hooks/usePageMeta';
import pages from '../data/informationPages.json';
import './Contribute.css';
const repo = 'https://github.com/sickn33/agentic-awesome-skills';
const sponsorPage = pages.find(page => page.path === '/sponsors/')!;
const supporters = [['Codex','openai.svg'],['Vercel','vercel-mark.svg'],['Snyk','snyk-mark.svg'],['CodeRabbit','coderabbit-mark.svg'],['BrowserStack','browserstack-mark.svg']];
const contributions = [
  { title: 'Share a skill', text: 'Turn a method you use into reusable instructions. Include examples, requirements and source credits.', href: `${repo}/blob/main/docs/contributors/skill-template.md`, label: 'Open the skill template', Icon: FileText },
  { title: 'Improve the guides', text: 'Clarify a step, add a working example or translate a guide. You can propose edits directly on GitHub.', href: `${repo}/tree/main/docs`, label: 'Browse documentation', Icon: BookOpen },
  { title: 'Improve the code', text: 'Fix a bug or improve the installer, catalog or Core. Start with an issue and keep the change focused.', href: `${repo}/issues`, label: 'Browse open issues', Icon: Code },
  { title: 'Test and share feedback', text: 'Try a skill in your agent. Report reproducible problems; use Discussions for questions and early ideas.', href: `${repo}/discussions`, label: 'Join the discussion', Icon: ChatCircle },
];
export default function Contribute() {
  const page = pages.find(entry => entry.path === '/contribute/')!;
  usePageMeta({
    ...informationMetadata(page),
    jsonLd: (url: string) => ({ '@context': 'https://schema.org', '@type': 'WebPage', name: page.title, url }),
  });
  return <div className="contribute-page brand-wrap">
    <header className="contribute-hero"><div><h1>Support AAS.<br/><span>Contribute to AAS.</span></h1><p>Sponsor maintenance, share a skill or improve the project.</p><div className="contribute-actions"><a className="contribute-button primary" href={`${import.meta.env.BASE_URL}contribute/#sponsor`}>Sponsor AAS</a><a className="contribute-button secondary" href={`${import.meta.env.BASE_URL}contribute/#contribute`}>Ways to contribute</a></div></div><div className="contribute-maintainer"><img src={`${import.meta.env.BASE_URL}maintainer-avatar.jpg`} width="96" height="96" alt=""/><div><span>Independently maintained by</span><a href="https://github.com/sickn33">Nick · @sickn33</a></div><p>Built with community contributions and credited upstream work.</p><Link to="/trust/">Trust & transparency</Link></div></header>
    <section className="contribute-funding" id="sponsor" aria-labelledby="funding-title"><div><h2 id="funding-title">Sponsor AAS</h2><p>Financial support helps with maintenance, skill reviews and releases.</p></div><div className="contribute-funding-actions"><a className="funding-link funding-github" href="https://github.com/sponsors/sickn33"><Heart size={32} aria-hidden="true"/><span><strong>Sponsor AAS</strong><small>On GitHub Sponsors</small></span></a><a className="funding-link funding-coffee" href="https://buymeacoffee.com/sickn33"><img src={`${import.meta.env.BASE_URL}sponsors/buy-me-a-coffee.svg`} width="32" height="40" alt=""/><span><strong>Buy me a coffee</strong><small>Support the maintainer</small></span></a></div></section>
    <section className="contribute-work" id="contribute" aria-labelledby="contribute-title"><header><h2 id="contribute-title">Ways to contribute</h2></header><div className="contribute-paths">{contributions.map(({title,text,href,label,Icon})=><article key={title}><Icon size={28} aria-hidden="true"/><h3>{title}</h3><p>{text}</p><a href={href}>{label}</a></article>)}</div></section>
    <section className="contribute-process" aria-labelledby="process-title"><div><h2 id="process-title">Submit a contribution</h2><a className="contribute-button secondary" href={`${repo}/blob/main/CONTRIBUTING.md`}><GithubLogo size={20} aria-hidden="true"/>Read the contributor guide</a></div><ol><li><h3>Choose one change</h3><p>Check existing issues and skills first. Discuss larger changes before building them.</p></li><li><h3>Make it reviewable</h3><p>Use the skill template, preserve attribution and test your change. Explain what works and where the limits are.</p></li><li><h3>Open a pull request</h3><p>Follow the contribution checklist and allow maintainer edits. Reviews and automated checks happen on GitHub.</p></li></ol></section>
    <section className="contribute-supporters" aria-labelledby="supporters-title"><header><h2 id="supporters-title">Infrastructure & tooling supporters</h2><p>Tools, platform access and credits through open-source programs. Separate from financial sponsorship.</p></header><div>{supporters.map(([name,file],index)=><a key={name} href={sponsorPage.sections[index+2].links[0].href}><img src={`${import.meta.env.BASE_URL}sponsors/${file}`} alt="" width="40" height="40"/><span>{name}</span></a>)}</div><Link to="/sponsors/">Meet the supporters</Link></section>
    <aside className="contribute-report"><div><h2>Found a problem?</h2><p>Include the skill or tool, your agent and the steps to reproduce it.</p></div><div><a href={`${repo}/issues/new/choose`}>Report an issue</a><a href={`${repo}/security/advisories/new`}>Report a vulnerability privately</a></div></aside>
  </div>;
}
