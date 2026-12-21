import './ThordataSponsor.css';

export function ThordataSponsor({ placement }: { placement: 'Homepage' | 'Sponsors' }) {
  const homepage = placement === 'Homepage';
  const href = `https://www.thordata.com/?ls=AAS&lk=AAS-${placement}`;
  const description = 'Web data and search APIs for AI agents.';

  return (
    <div className="thordata-sponsor">
      <a href={href} rel="sponsored">
        <img src={`${import.meta.env.BASE_URL}sponsors/thordata.svg`} alt="Thordata" width="128" height="128" />
      </a>
      <div>
        {homepage && <small>Financial sponsor</small>}
        <strong>{homepage ? `Thordata - ${description}` : 'Thordata'}</strong>
        {!homepage && <span>{description}</span>}
      </div>
      <a href={href} rel="sponsored">Explore Thordata →</a>
    </div>
  );
}
