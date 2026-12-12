import { DAY, type PartyView, type Subscription, subscription } from '../contract';
import { subLabels } from './format';

const tehranDay = (timestamp: number) => Math.floor((timestamp + 3.5 * 3_600_000) / DAY);
export function report({ data, now }: PartyView) {
  const today = tehranDay(now);
  const buckets = Array.from({ length: 90 }, (_, i) => ({
    date: now - (89 - i) * DAY,
    users: 0,
    active: 0,
    orders: 0,
    sales: 0,
  }));
  const count: Record<Subscription, number> = { active: 0, expired: 0, none: 0 };
  let totalSales = 0;
  for (const user of data.users) {
    const status = subscription(user, now);
    count[status]++;
    const bucket = buckets[89 + tehranDay(user.joinedAt) - today];
    if (bucket) {
      bucket.users++;
      if (status === 'active') bucket.active++;
    }
  }
  for (const order of data.orders) {
    const amount = order.status === 'paid' ? order.amount : 0;
    totalSales += amount;
    const bucket = buckets[89 + tehranDay(order.createdAt) - today];
    if (bucket) {
      bucket.orders++;
      bucket.sales += amount;
    }
  }
  const totals = {
    users: data.users.length,
    active: count.active,
    orders: data.orders.length,
    sales: totalSales,
  };
  const stats = (Object.keys(totals) as Array<keyof typeof totals>).map((key) => {
    const values = buckets.slice(-14).map((bucket) => bucket[key]);
    const sum = (values: number[]) => values.reduce((a, b) => a + b, 0);
    const previous = sum(values.slice(0, 7));
    return {
      key,
      total: totals[key],
      values,
      growth: previous ? (sum(values.slice(7)) / previous - 1) * 100 : null,
    };
  });
  const distribution = (Object.keys(count) as Subscription[]).map((key) => ({
    key,
    value: count[key],
    label: subLabels[key],
    percent: (count[key] / Math.max(1, totals.users)) * 100,
  }));
  return { stats, distribution, buckets };
}
export type Report = ReturnType<typeof report>;

// A slope-limited cubic keeps the line smooth without overshooting local extrema.
export function linePath(series: number[], height: number, low: number, high: number) {
  const step = 600 / (series.length - 1);
  const y = series.map((value) => height - ((value - low) / Math.max(high - low, 1)) * height);
  const slopes = y.map((value, index) => {
    if (!index) return y[1] - value;
    if (index === y.length - 1) return value - y[index - 1];
    const a = value - y[index - 1];
    const b = y[index + 1] - value;
    return a * b <= 0 ? 0 : (2 * a * b) / (a + b);
  });
  return y.reduce(
    (path, value, i) =>
      i === 0
        ? `M0 ${value}`
        : `${path} C${step * (i - 2 / 3)} ${y[i - 1] + slopes[i - 1] / 3},${step * (i - 1 / 3)} ${value - slopes[i] / 3},${i * step} ${value}`,
    '',
  );
}
