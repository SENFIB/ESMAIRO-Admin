import { afterEach, describe, expect, it, vi } from 'vitest';
import { createGateway } from '../worker/gateway';
import { fixedApi } from '../worker/https';
import { defineModule, SESSION_SECONDS } from '../worker/module';

const origin = 'https://hub.invalid';
function example() {
  return defineModule({
    read: (state) => state?.count ?? 'guest',
    login: () => ({ count: 0 }),
    act: (state) => {
      state.count++;
    },
  });
}
const call = createGateway(
  new Map([
    ['one', example()],
    ['two', example()],
  ]),
);
function send(path: string, extra: Record<string, string> = {}, body = '{}', method = 'POST') {
  return call(
    new Request(origin + path, {
      method,
      headers: { 'Content-Type': 'application/json', origin, ...extra },
      body: method === 'GET' ? undefined : body,
    }),
  );
}

describe('gateway', () => {
  afterEach(() => vi.useRealTimers());
  it('rejects cross-origin requests, malformed bodies and arbitrary paths', async () => {
    const read = '/api/one/read';
    expect(
      (await send(read, { origin: 'https://other.invalid', 'x-forwarded-host': 'other.invalid' }))
        .status,
    ).toBe(403);
    expect((await send(read, { origin: '' })).status).toBe(403);
    expect((await send(read, { 'sec-fetch-site': 'cross-site' })).status).toBe(403);
    expect((await send(read, { 'content-type': 'text/plain' })).status).toBe(415);
    expect((await send(read, {}, '{}', 'GET')).status).toBe(405);
    expect((await send(read, {}, 'not json')).status).toBe(400);
    expect((await send(read, {}, '{"path":"/all"}')).status).toBe(400);
    expect((await send(read, {}, ' '.repeat(8193))).status).toBe(413);
    expect((await send(read, { 'content-length': '999999' })).status).toBe(413);
    for (const path of [
      '/api/one/read?q=1',
      '/api/one/read/other',
      '/api/missing/read',
      '/api/one/proxy',
      '/api/one/%2Fread',
    ]) {
      expect((await send(path)).status).toBe(404);
    }
  });
  it('authorizes on the server, separates cookies and data, revokes only this session', async () => {
    const login = await send('/api/one/login');
    const setCookie = login.headers.get('set-cookie') ?? '';
    expect(setCookie).toContain('Path=/api/one/');
    expect(setCookie).toMatch(/HttpOnly; Secure; SameSite=Strict/);
    expect(setCookie).not.toContain('Domain');
    const one = setCookie.split(';')[0];
    const two = (await send('/api/two/login')).headers.get('set-cookie')?.split(';')[0];
    const headers = { cookie: `${one}; ${two}` };
    expect((await send('/api/one/act')).status).toBe(401);
    expect((await send('/api/two/act', { cookie: one.replace('one', 'two') })).status).toBe(401);
    expect(await (await send('/api/one/act', headers)).json()).toEqual(1);
    expect(await (await send('/api/two/read', headers)).json()).toEqual(0);
    expect(await (await send('/api/one/read')).json()).toEqual('guest');
    await send('/api/one/logout', headers);
    expect((await send('/api/one/act', headers)).status).toBe(401);
    expect(await (await send('/api/two/act', headers)).json()).toEqual(1);
    vi.useFakeTimers();
    vi.advanceTimersByTime(SESSION_SECONDS * 1000 + 1);
    expect((await send('/api/two/act', headers)).status).toBe(401);
  });
});

describe('future fixed server adapter', () => {
  afterEach(() => vi.unstubAllGlobals());
  it('forbids non-HTTPS, path tricks, unknown operations and redirects', async () => {
    const routes = { list: { method: 'GET', path: '/permitted' } } as const;
    expect(() => fixedApi('http://a.invalid', routes)).toThrow();
    for (const path of ['//b.invalid/', '/../x', '/%2e%2e', '/x?url=attacker', 'https://b.invalid/']) {
      expect(() => fixedApi('https://a.invalid', { bad: { method: 'GET', path } })).toThrow();
    }
    const fetch = vi.fn(async () => Response.redirect('https://b.invalid/'));
    vi.stubGlobal('fetch', fetch);
    const adapter = fixedApi('https://a.invalid', routes);
    await expect(adapter('unlisted' as 'list')).rejects.toThrow();
    expect(fetch).not.toHaveBeenCalled();
    await expect(adapter('list')).rejects.toThrow();
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(fetch).toHaveBeenCalledWith(
      'https://a.invalid/permitted',
      expect.objectContaining({ redirect: 'manual', credentials: 'omit' }),
    );
  });
});
