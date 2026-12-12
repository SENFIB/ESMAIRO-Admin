export class ApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
  ) {
    super(code);
  }
}

export const SESSION_SECONDS = 30 * 60;
const MAX_MOCK_SESSIONS = 32;
type Operation = 'login' | 'logout' | 'act' | 'read';
type MaybePromise<T> = T | Promise<T>;

// Only a module's validated body and its own session are in scope. Never the Request, env or cookies.
interface Adapter<S> {
  login(input: unknown): MaybePromise<S>;
  read(state: S | undefined): MaybePromise<unknown>;
  act(state: S, input: unknown): MaybePromise<void>;
  logout?(state: S): MaybePromise<void>;
}
export type ModuleService = (
  operation: Operation,
  input: unknown,
  id?: string,
) => Promise<{
  value: unknown;
  session?: string | null;
}>;

// Per-module, per-isolate RAM. Short-lived and deliberately non-durable: mock only.
export function defineModule<S>(adapter: Adapter<S>): ModuleService {
  const sessions = new Map<string, { state: S; expires: number }>();
  return async (operation, input, id) => {
    const now = Date.now();
    for (const [key, session] of sessions) if (session.expires <= now) sessions.delete(key);
    const current = id ? sessions.get(id) : undefined;
    if (operation === 'login') {
      const state = await adapter.login(input);
      if (id) sessions.delete(id);
      if (sessions.size >= MAX_MOCK_SESSIONS) {
        const oldest = sessions.keys().next().value;
        if (oldest) sessions.delete(oldest);
      }
      const session = crypto.randomUUID();
      sessions.set(session, { state, expires: now + SESSION_SECONDS * 1000 });
      return { value: await adapter.read(state), session };
    }
    if (operation === 'logout') {
      if (id) sessions.delete(id);
      if (current) await adapter.logout?.(current.state);
      return { value: await adapter.read(undefined), session: null };
    }
    if (operation === 'act') {
      if (!current) throw new ApiError(401, 'session');
      await adapter.act(current.state, input);
    }
    return { value: await adapter.read(current?.state) };
  };
}
