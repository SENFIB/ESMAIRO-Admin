import { describe, expect, it } from 'vitest';
import { parseManifest, register } from '../core/manifest';
import { projects } from '../core/registry';

const base = { id: 'sample', name: 'نمونه', color: '#fdb622', icon: 'globe', order: 50 };
const web = { ...base, kind: 'web', url: 'https://site.invalid/panel', embed: false };

describe('project manifests', () => {
  it('discovers Party and an unconfigured second tab, not a made-up service', () => {
    expect(projects[0]).toMatchObject({ id: 'party', mode: 'mock' });
    expect(projects.find((p) => p.id === 'second')).toMatchObject({ kind: 'pending' });
    expect(projects.find((p) => p.id === 'second')).not.toHaveProperty('url');
  });
  it('keeps separate origins and orders projects', () => {
    expect(register([web, { ...base, kind: 'pending', order: 2, id: 'early' }])[0].id).toBe('early');
    expect(() => register([web, { ...web, id: 'other', url: `${web.url}/other` }])).toThrow();
    expect(() => register([web, web])).toThrow();
  });
  it.each([
    'http://site.invalid',
    '//site.invalid',
    'javascript:alert(1)',
    'https://un:pw@site.invalid',
    'https://site.invalid/?anything',
    'https://site.invalid/#x',
    'https://site.invalid/../foo',
    'https://127.0.0.1/',
    'https://localhost/',
    'https://site.invalid//foo',
    'https://site.invalid:8080/path',
  ])('rejects a URL that is not fixed public HTTPS: %s', (url) => {
    expect(() => parseManifest({ ...web, url })).toThrow();
  });
  it('rejects unknown fields and unsafe ids, colors, modes or icons', () => {
    for (const extras of [
      { secret: 'test' },
      { id: '../test' },
      { color: 'url(x)' },
      { icon: 'unknown' },
      { mode: 'real' },
    ]) {
      expect(() => parseManifest({ ...web, ...extras })).toThrow();
    }
  });
});
