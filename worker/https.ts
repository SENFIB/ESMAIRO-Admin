import { fixedHttps } from '../core/manifest';
import { ApiError } from './module';

type Route = { method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'; path: string };

// Future server-only building block. No URL, headers or cookies are accepted from a browser.
export function fixedApi<Key extends string>(origin: string, routes: Record<Key, Route>) {
  if (fixedHttps(origin).origin !== origin) throw new Error('Expected an origin, not a URL');
  const allowed = new Map<Key, { href: string; method: Route['method'] }>();
  for (const key of Object.keys(routes) as Key[]) {
    const { method, path } = routes[key];
    const url = fixedHttps(origin + path);
    if (!path.startsWith('/') || url.origin !== origin) throw new Error('Invalid fixed route');
    allowed.set(key, { href: url.href, method });
  }
  return async (operation: Key, payload?: object) => {
    const route = allowed.get(operation);
    if (!route) throw new ApiError(404, 'route');
    const response = await fetch(route.href, {
      method: route.method,
      credentials: 'omit',
      redirect: 'manual',
      signal: AbortSignal.timeout(8000),
      headers: { 'content-type': 'application/json' },
      body: payload === undefined ? undefined : JSON.stringify(payload),
    });
    if (response.redirected || !response.ok) throw new ApiError(502, 'upstream');
    return response.json() as Promise<unknown>;
  };
}
