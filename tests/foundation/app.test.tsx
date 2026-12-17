import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import { App } from '../../src/app/App';

it('renders the foundation status without presenting a functioning simulator', () => {
  const html = renderToStaticMarkup(<App />);
  expect(html).toContain('<h1>Mekanika Orbit</h1>');
  expect(html).toContain('antarmuka simulasi interaktif belum diimplementasikan');
});
