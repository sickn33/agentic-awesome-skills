import './CrawlbaseSponsor.css';

export function CrawlbaseSponsor({ placement }: { placement: 'Homepage' | 'Sponsors' }) {
  const homepage = placement === 'Homepage';
  const content = homepage ? 'homepage' : 'sponsors_page';
  const href = `https://crawlbase.com/?utm_source=aaskills.tech&utm_medium=sponsorship&utm_campaign=aas_2026_12&utm_content=${content}`;

  return (
    <div className="crawlbase-sponsor">
      <a href={href} rel="sponsored">
        <img src={`${import.meta.env.BASE_URL}sponsors/crawlbase.svg`} alt="Crawlbase" width="128" height="128" />
      </a>
      <div>
        {homepage && <small>Financial sponsor</small>}
        <strong>
          <a href={href} rel="sponsored">
            {homepage ? 'Crawlbase: Live web data for AI agents. 5,000 free requests.' : 'Crawlbase'}
          </a>
        </strong>
        {!homepage && <span>Live web pages as clean data for Claude, Cursor and any MCP agent. 5,000 free requests, no credit card.</span>}
      </div>
      <a href={href} rel="sponsored">Start free →</a>
    </div>
  );
}
