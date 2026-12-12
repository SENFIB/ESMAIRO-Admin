import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import worker from '../worker';

it('does not track dependency, build or local credential files', () => {
  const ignored = [
    '.env',
    '.env.preview',
    '.env.local',
    '.dev.vars',
    '.dev.vars.production',
    'private.pem',
    'secrets.json',
    'secrets/private.txt',
    'node_modules/ignored',
    'dist/client/index.html',
    '.wrangler/deploy/config.json',
  ];
  const result = execFileSync('git', ['check-ignore', '--no-index', ...ignored], { encoding: 'utf8' })
    .trim()
    .split('\n');
  expect(result).toEqual(ignored);
  expect(readFileSync('.env.example', 'utf8')).not.toMatch(/TOKEN|PASSWORD|SECRET|PRIVATE|API_KEY/);
});

it('does not link any project frontend to its own fetch target, storage or server files', () => {
  const modules = import.meta.glob<string>(
    ['../projects/*/**/*.tsx', '../projects/*/ui/*.ts', '../src/*.tsx'],
    { eager: true, query: '?raw', import: 'default' },
  );
  expect(Object.keys(modules).length).toBeGreaterThan(4);
  for (const source of Object.values(modules)) {
    expect(source).not.toMatch(
      /\b(?:localStorage|sessionStorage|XMLHttpRequest|fetch)\b|from ['"][^'"]*\/(?:server|mock|worker)\b/,
    );
    expect(source).not.toMatch(/import\.meta\.env\.(?!VITE_NATIVE_MOCK\b)[A-Z_]+/);
  }
});

it('returns CSP, blocks unexpected routes and never calls an upstream in mock mode', async () => {
  const origin = 'https://hub.invalid';
  const headers = { origin, 'content-type': 'application/json' };
  const env = {
    ASSETS: {
      fetch: async () => new Response('<html></html>', { headers: { 'content-type': 'text/html' } }),
    },
  };
  const html = await worker.fetch(new Request(origin), env);
  expect(html.headers.get('content-security-policy')).toContain("frame-src 'none'");
  expect(html.headers.get('referrer-policy')).toBe('no-referrer');
  for (const op of ['second/login', 'party/new-url', 'party/login?https://a.invalid']) {
    const response = await worker.fetch(
      new Request(`${origin}/api/${op}`, { headers, method: 'POST', body: '{}' }),
      env,
    );
    expect(response.status).toBe(404);
  }
  const response = await worker.fetch(
    new Request(`${origin}/api/party/act`, { headers, method: 'POST', body: '{}' }),
    env,
  );
  expect(response.status).toBe(401);
  expect(response.headers.get('cache-control')).toBe('no-store');
  expect(response.headers.has('access-control-allow-origin')).toBe(false);
});
