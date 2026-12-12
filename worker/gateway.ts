import { ApiError, type ModuleService, SESSION_SECONDS } from './module';

const maxBody = 8192;
async function jsonBody(request: Request) {
  const headers = request.headers;
  if (
    !/^application\/json(?:;\s*charset=utf-8)?$/i.test(headers.get('content-type') ?? '') ||
    headers.has('content-encoding')
  ) {
    throw new ApiError(415, 'format');
  }
  if (Number(headers.get('content-length')) > maxBody) throw new ApiError(413, 'size');
  const reader = request.body?.getReader();
  if (!reader) throw new ApiError(400, 'invalid');
  const bytes = new Uint8Array(maxBody);
  let offset = 0;
  for (;;) {
    const chunk = await reader.read();
    if (chunk.done) break;
    if (offset + chunk.value.length > maxBody) {
      void reader.cancel();
      throw new ApiError(413, 'size');
    }
    bytes.set(chunk.value, offset);
    offset += chunk.value.length;
  }
  try {
    const value: unknown = JSON.parse(
      new TextDecoder('utf-8', { fatal: true }).decode(bytes.subarray(0, offset)),
    );
    if (value && typeof value === 'object' && !Array.isArray(value)) return value;
  } catch {
    /* do not echo request contents */
  }
  throw new ApiError(400, 'invalid');
}

function cookieValue(request: Request, name: string) {
  const entry = request.headers
    .get('cookie')
    ?.split(';')
    .map((s) => s.trim())
    .find((s) => s.startsWith(`${name}=`));
  return entry?.slice(name.length + 1);
}

export function createGateway(services: ReadonlyMap<string, ModuleService>) {
  return async (request: Request) => {
    const headers = new Headers({
      'cache-control': 'no-store',
      'x-content-type-options': 'nosniff',
      'referrer-policy': 'no-referrer',
      'content-security-policy': "default-src 'none'; frame-ancestors 'none'",
    });
    try {
      const url = new URL(request.url);
      const match = /^\/api\/([a-z][a-z0-9-]{0,31})\/(login|logout|act|read)$/.exec(url.pathname);
      if (!match || url.search || url.hash) throw new ApiError(404, 'route');
      const [, project, operation] = match;
      const service = services.get(project);
      if (!service) throw new ApiError(404, 'route');
      if (request.method !== 'POST') throw new ApiError(405, 'method');
      const site = request.headers.get('sec-fetch-site');
      // The local preview proxy terminates HTTPS. Never trust forwarded hosts or arbitrary origins.
      const preview = url.hostname.endsWith('.e2b.app');
      const origin = preview ? `https://${url.host}` : url.origin;
      if (request.headers.get('origin') !== origin || (site && site !== 'same-origin'))
        throw new ApiError(403, 'origin');
      const value = await jsonBody(request);
      if ((operation === 'read' || operation === 'logout') && Object.keys(value).length)
        throw new ApiError(400, 'invalid');
      const name = `__Secure-esmairo-${project}`;
      const result = await service(
        operation as Parameters<ModuleService>[0],
        value,
        cookieValue(request, name),
      );
      if (result.session !== undefined) {
        const policy = preview ? 'None; Partitioned' : 'Strict';
        const age = result.session ? SESSION_SECONDS : 0;
        headers.set(
          'set-cookie',
          `${name}=${result.session ?? ''}; Path=/api/${project}/; HttpOnly; Secure; SameSite=${policy}; Max-Age=${age}`,
        );
      }
      return Response.json(result.value, { headers });
    } catch (error) {
      const { status, code } = error instanceof ApiError ? error : new ApiError(500, 'server');
      return Response.json({ error: code }, { status, headers });
    }
  };
}
