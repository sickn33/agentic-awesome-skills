import { screen } from '@testing-library/react';
import { expect, it } from 'vitest';
import { renderWithRouter } from '../../utils/testUtils';
import Contribute from '../Contribute';

it('keeps contribution actions on this page even with the site-wide base URL', () => {
  renderWithRouter(<Contribute />, { route: '/contribute/', path: '/contribute', useProvider: false });
  expect(document.title).toBe('Support & contribute | Agentic Awesome Skills');
  for (const [label, id] of [['Sponsor AAS', 'sponsor'], ['Ways to contribute', 'contribute']]) {
    expect(screen.getByRole('link', { name: label })).toHaveAttribute('href', '/contribute/#' + id);
    expect(document.getElementById(id)).toBeInTheDocument();
  }
});
