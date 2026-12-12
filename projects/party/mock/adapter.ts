import { z } from 'zod';
import { ApiError } from '../../../worker/module';
import {
  DAY,
  type PartyAction,
  type PartyData,
  type PartyView,
  remaining,
  transitions,
} from '../contract';
import { fixture } from './fixtures';

const id = z.int().positive();
const days = z.int().min(1).max(3650);
const password = z
  .string()
  .min(8)
  .max(64)
  .refine((value) => Boolean(value.trim()));
const title = z
  .string()
  .trim()
  .min(2)
  .max(60)
  .regex(/^[\p{L}\p{N}\p{M} ._\-\u200c]+$/u);
const actionSchema = z.discriminatedUnion('type', [
  z.strictObject({
    type: z.literal('create-user'),
    name: title,
    username: z
      .string()
      .trim()
      .toLowerCase()
      .regex(/^[a-z0-9_]{3,32}$/),
    password,
    days: z.int().min(0).max(3650),
  }),
  z.strictObject({ type: z.literal('status'), id, status: z.enum(['active', 'blocked']) }),
  z.strictObject({ type: z.literal('password'), id, password }),
  z.strictObject({
    type: z.literal('subscription'),
    id,
    operation: z.enum(['set', 'extend', 'reduce']),
    days,
  }),
  z.strictObject({ type: z.literal('cancel'), id }),
  z.strictObject({
    type: z.literal('order'),
    id,
    status: z.enum(['paid', 'failed', 'pending', 'cancelled']),
  }),
  z.strictObject({ type: z.literal('create-codes'), days, count: z.int().min(1).max(50) }),
  z.strictObject({ type: z.literal('delete-code'), id }),
  z.strictObject({
    type: z.literal('settings'),
    settings: z.strictObject({
      brand: title,
      email: z.email().max(120),
      contact: z.string().trim().min(2).max(120),
    }),
  }),
]);

function byId<T extends { id: number }>(items: T[], id: number) {
  const found = items.find((item) => item.id === id);
  if (!found) throw new ApiError(404, 'missing');
  return found;
}

export function apply(data: PartyData, input: unknown, now = Date.now()) {
  const parsed = actionSchema.safeParse(input);
  if (!parsed.success) throw new ApiError(400, 'invalid');
  const action: PartyAction = parsed.data;
  switch (action.type) {
    case 'create-user': {
      if (data.users.length >= 1800) throw new ApiError(409, 'limit');
      if (data.users.some((user) => user.username === action.username))
        throw new ApiError(409, 'duplicate');
      data.users.unshift({
        id: data.users[0].id + 1,
        username: action.username,
        name: action.name,
        status: 'active',
        joinedAt: now,
        expiresAt: action.days ? now + action.days * DAY : null,
        passwordChangedAt: null,
      });
      break;
    }
    case 'password':
      // There is no real account in this mock. Only the time of the simulated change is kept.
      byId(data.users, action.id).passwordChangedAt = now;
      break;
    case 'status':
      byId(data.users, action.id).status = action.status;
      break;
    case 'subscription': {
      const user = byId(data.users, action.id);
      const current = remaining(user, now);
      if (action.operation === 'reduce' && current < action.days) throw new ApiError(409, 'duration');
      if (action.operation === 'extend' && current + action.days > 3650)
        throw new ApiError(409, 'duration');
      const base = action.operation === 'set' ? now : Math.max(now, user.expiresAt ?? 0);
      user.expiresAt = base + action.days * DAY * (action.operation === 'reduce' ? -1 : 1);
      break;
    }
    case 'cancel':
      byId(data.users, action.id).expiresAt = null;
      break;
    case 'order': {
      const order = byId(data.orders, action.id);
      if (!transitions[order.status].includes(action.status)) throw new ApiError(409, 'transition');
      order.status = action.status;
      break;
    }
    case 'create-codes':
      if (data.codes.length + action.count > 500) throw new ApiError(409, 'limit');
      for (let i = 0; i < action.count; i++) {
        const id = (data.codes[0]?.id ?? 0) + 1;
        const code = `DEMO-${id}-${crypto.randomUUID().slice(0, 6).toUpperCase()}`;
        data.codes.unshift({ id, code, days: action.days, createdAt: now, usedBy: null });
      }
      break;
    case 'delete-code':
      byId(data.codes, action.id);
      data.codes = data.codes.filter((c) => c.id !== action.id);
      break;
    case 'settings':
      data.settings = action.settings;
  }
}

// Intentionally public, non-secret practice values. This is not authentication for any real service.
function sampleLogin() {
  return { username: 'demo', password: String(100000 + (Math.floor(Date.now() / DAY) % 900000)) };
}
const credentials = z.strictObject({ username: z.string().max(32), password: z.string().max(64) });
export const mockAdapter = {
  login(input: unknown) {
    const parsed = credentials.safeParse(input);
    const example = sampleLogin();
    if (
      !parsed.success ||
      parsed.data.username !== example.username ||
      parsed.data.password !== example.password
    ) {
      throw new ApiError(401, 'login');
    }
    return fixture();
  },
  read(session?: PartyData): PartyView {
    return {
      data: session ?? fixture(),
      sampleLogin: session ? null : sampleLogin(),
      signedIn: !!session,
      now: Date.now(),
    };
  },
  act: apply,
};
