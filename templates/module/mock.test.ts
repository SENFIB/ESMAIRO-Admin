import { expect, it } from 'vitest';
import service from './server';

it('keeps the sample counter in its own short-lived module session', async () => {
  const { session } = await service('login', { practice: true });
  await expect(service('act', { type: 'increment' })).rejects.toMatchObject({ status: 401 });
  expect((await service('act', { type: 'increment' }, session ?? undefined)).value).toEqual({
    signedIn: true,
    count: 1,
  });
  expect((await service('read', {})).value).toEqual({ signedIn: false, count: 0 });
});
