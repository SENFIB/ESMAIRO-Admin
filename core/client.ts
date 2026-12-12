import type { ModuleProject } from './manifest';

export class RequestError extends Error {}

export function moduleClient<View, Login, Action>(project: ModuleProject) {
  const root = `/api/${project.id}/`;
  // Native packages are explicitly offline demo builds; never point them at a real API.
  const offlineDemo = import.meta.env.VITE_NATIVE_MOCK === 'true';
  let demoSession: unknown;
  async function post(operation: 'read' | 'login' | 'act' | 'logout', body: unknown): Promise<View> {
    if (offlineDemo) {
      if (project.id !== 'party') throw new RequestError('server');
      try {
        const { mockAdapter } = await import('../projects/party/mock/adapter');
        if (operation === 'login') demoSession = mockAdapter.login(body);
        else if (operation === 'logout') demoSession = undefined;
        else if (operation === 'act' && demoSession)
          mockAdapter.act(demoSession as Parameters<typeof mockAdapter.act>[0], body);
        else if (operation === 'act') throw new RequestError('session');
        return mockAdapter.read(demoSession as Parameters<typeof mockAdapter.read>[0]) as View;
      } catch (error) {
        if (error instanceof RequestError) throw error;
        throw new RequestError(error instanceof Error ? error.message : 'server');
      }
    }
    const response = await fetch(root + operation, {
      method: 'POST',
      mode: 'same-origin',
      credentials: 'same-origin',
      redirect: 'error',
      referrerPolicy: 'no-referrer',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
      cache: 'no-store',
      signal: AbortSignal.timeout(12000),
    });
    if (!response.headers.get('content-type')?.includes('application/json'))
      throw new RequestError('server');
    const result = await response.json();
    if (!response.ok) throw new RequestError(result?.error ?? 'server');
    return result;
  }
  return {
    read: () => post('read', {}),
    login: (input: Login) => post('login', input),
    act: (input: Action) => post('act', input),
    logout: () => post('logout', {}),
  };
}
