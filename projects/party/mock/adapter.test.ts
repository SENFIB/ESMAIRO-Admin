import { describe, expect, it } from 'vitest';
import { DAY, type PartyView, remaining, subscription } from '../contract';
import service from '../server';
import { apply } from './adapter';
import { fixture } from './fixtures';

describe('Party mock', () => {
  it('serves a read-only sample and a public demo challenge, not a back door to mutations', async () => {
    const preview = (await service('read', {})).value as PartyView;
    expect(preview.signedIn).toBe(false);
    expect(preview.sampleLogin).toBeTruthy();
    await expect(service('login', { username: 'wrong', password: 'wrong' })).rejects.toMatchObject({
      code: 'login',
    });
    const signed = await service('login', preview.sampleLogin);
    expect(signed.value).toMatchObject({ signedIn: true, sampleLogin: null });
    const other = await service('login', preview.sampleLogin);
    await service('act', { type: 'create-codes', count: 2, days: 90 }, signed.session ?? undefined);
    const privateData = (await service('read', {}, other.session ?? undefined)).value as PartyView;
    expect(privateData.data.codes.length).toBe(preview.data.codes.length);
    await service('logout', {}, signed.session ?? undefined);
    await expect(service('act', {}, signed.session ?? undefined)).rejects.toMatchObject({ status: 401 });
  });
  it('validates actions and models the whole user and subscription lifecycle without retaining passwords', () => {
    const now = Date.now();
    const data = fixture(now);
    const user = {
      type: 'create-user',
      username: 'new_sample',
      name: 'کاربر تست',
      password: 'sample-input-only',
      days: 10,
    };
    apply(data, user, now);
    expect(() => apply(data, user, now)).toThrow('duplicate');
    const id = data.users[0].id;
    apply(data, { type: 'password', id, password: 'new-test-input' }, now);
    expect(JSON.stringify(data)).not.toContain('test-input');
    expect(JSON.stringify(data)).not.toContain(user.password);
    expect(data.users[0].passwordChangedAt).toBe(now);
    const change = (operation: string, days: number) =>
      apply(data, { type: 'subscription', id, operation, days }, now);
    expect(() => change('extend', 99999)).toThrow();
    change('extend', 5);
    expect(remaining(data.users[0], now)).toBe(15);
    change('reduce', 3);
    expect(remaining(data.users[0], now)).toBe(12);
    expect(() => change('reduce', 13)).toThrow();
    change('set', 7);
    expect(subscription(data.users[0], now + 8 * DAY)).toBe('expired');
    apply(data, { type: 'cancel', id }, now);
    expect(subscription(data.users[0], now)).toBe('none');
    apply(data, { type: 'status', id, status: 'blocked' }, now);
    expect(data.users[0].status).toBe('blocked');
    for (const invalid of [
      { ...user, path: '/' },
      { ...user, username: ' ' },
      { ...user, password: 'x' },
      { type: 'delete-code', id: -2 },
      { type: 'password', id: 99999, password: 'user-test' },
    ]) {
      expect(() => apply(data, invalid, now)).toThrow();
    }
  });
  it('validates order transitions, settings, batch size and code deletion', () => {
    const data = fixture();
    const order = data.orders[1];
    apply(data, { type: 'order', id: order.id, status: 'paid' });
    expect(order.status).toBe('paid');
    expect(() => apply(data, { type: 'order', id: order.id, status: 'pending' })).toThrow('transition');
    const settings = { ...data.settings, brand: 'برند آزمایشی' };
    apply(data, { type: 'settings', settings });
    expect(data.settings).toEqual(settings);
    expect(() => apply(data, { type: 'settings', settings: { ...settings, email: 'bad' } })).toThrow();
    expect(() => apply(data, { type: 'create-codes', count: 100, days: 90 })).toThrow();
    apply(data, { type: 'create-codes', count: 5, days: 90 });
    expect(new Set(data.codes.map((i) => i.code)).size).toBe(data.codes.length);
    const id = data.codes[0].id;
    apply(data, { type: 'delete-code', id });
    expect(data.codes.some((code) => code.id === id)).toBe(false);
  });
});
