import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import { App } from '../../src/app/App';
it('renders the orbital laboratory homepage with only the real module available', () => {
  const html = renderToStaticMarkup(<App />);
  expect(html).toContain('Mekanika Orbit');
  expect(html).toContain('Buka laboratorium orbit');
  expect(html).toContain('Direncanakan');
  expect(html).toContain('href="#lab"');
});
