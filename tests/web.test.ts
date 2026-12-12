import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, expect, it, vi } from 'vitest';
import { WebPanel } from '../src/OtherPanels';

afterEach(() => vi.unstubAllGlobals());
it('always supplies a safe alternative to framing, without passing account data', () => {
  vi.stubGlobal('location', { origin: 'https://hub.invalid' });
  function markup(embed: boolean, url = 'https://separate.invalid/admin') {
    return renderToStaticMarkup(
      createElement(WebPanel, {
        project: {
          id: 'web',
          kind: 'web',
          name: 'وب',
          icon: 'globe',
          color: '#ffffff',
          order: 4,
          url,
          embed,
        },
      }),
    );
  }
  expect(markup(false)).not.toContain('<iframe');
  const embedded = markup(true);
  expect(embedded).toContain('باز کردن در برگهٔ جدا');
  expect(embedded).toContain('rel="noopener noreferrer"');
  expect(embedded).toContain('sandbox="allow-scripts allow-same-origin allow-forms"');
  expect(embedded).toContain('src="https://separate.invalid/admin"');
  expect(embedded).not.toMatch(/cookie|credential|token|password|party/i);
  expect(markup(true, 'https://hub.invalid/panel')).not.toContain('<iframe');
});
