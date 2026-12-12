import { projects } from '../core/registry';
import { createGateway } from './gateway';
import type { ModuleService } from './module';

const adapters = import.meta.glob<ModuleService>('../projects/*/server.ts', {
  eager: true,
  import: 'default',
});
const services = new Map<string, ModuleService>();
const frames: string[] = [];
for (const project of projects) {
  if (project.kind === 'module')
    services.set(project.id, adapters[`../projects/${project.id}/server.ts`]);
  if (project.kind === 'web' && project.embed) frames.push(new URL(project.url).origin);
}
const gateway = createGateway(services);

interface Assets {
  fetch(request: Request): Promise<Response>;
}
export default {
  async fetch(request: Request, env: { ASSETS: Assets }) {
    const url = new URL(request.url);
    if (url.pathname === '/api' || url.pathname.startsWith('/api/')) return gateway(request);
    if (request.method !== 'GET' && request.method !== 'HEAD')
      return new Response(null, { status: 405 });
    const response = await env.ASSETS.fetch(request);
    if (!response.headers.get('content-type')?.startsWith('text/html')) return response;
    const headers = new Headers(response.headers);
    headers.set('referrer-policy', 'no-referrer');
    headers.set('permissions-policy', 'camera=(), microphone=(), geolocation=()');
    headers.set('x-content-type-options', 'nosniff');
    const preview = url.hostname.endsWith('.e2b.app');
    const csp = [
      "default-src 'self'",
      "base-uri 'none'",
      "object-src 'none'",
      "form-action 'self'",
      `frame-src ${frames.join(' ') || "'none'"}`,
      "img-src 'self' data:",
      "style-src 'self' 'unsafe-inline'",
    ];
    if (!preview && !import.meta.env.DEV) csp.push("frame-ancestors 'none'");
    if (import.meta.env.DEV)
      csp.push("script-src 'self' 'unsafe-inline'", "connect-src 'self' ws: wss:");
    headers.set('content-security-policy', csp.join('; '));
    return new Response(response.body, { status: response.status, headers });
  },
};
