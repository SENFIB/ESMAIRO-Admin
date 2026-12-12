import type { ModuleProject } from './manifest';

export class RequestError extends Error {}

export function moduleClient<View, Login, Action>(project: ModuleProject) {
  const root = `/api/${project.id}/`;
  async function post(operation: 'read' | 'login' | 'act' | 'logout', body: unknown): Promise<View> {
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
