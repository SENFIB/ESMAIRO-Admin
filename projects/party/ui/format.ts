import type { OrderStatus, Subscription, UserStatus } from '../contract';

const integers = new Intl.NumberFormat('fa-IR', { maximumFractionDigits: 0 });
const decimal = new Intl.NumberFormat('fa-IR', { maximumFractionDigits: 1 });
const persianDate = (options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat('fa-IR-u-ca-persian', { timeZone: 'Asia/Tehran', ...options });
const long = persianDate({ year: 'numeric', month: 'long', day: 'numeric', weekday: 'long' });
const normal = persianDate({ year: 'numeric', month: 'long', day: 'numeric' });
const short = persianDate({ month: 'short', day: 'numeric' });
const time = persianDate({ hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
export const fa = (value: number) => integers.format(value);
export const fraction = (value: number) => decimal.format(value);
function calendar(format: Intl.DateTimeFormat, value: number) {
  const { weekday, day, month, year } = Object.fromEntries(
    format.formatToParts(value).map(({ type, value }) => [type, value]),
  );
  return `${weekday ? `${weekday}، ` : ''}${day} ${month}${year ? ` ${year}` : ''}`;
}
export const fullDate = (value: number) => calendar(long, value);
export const date = (value: number) => calendar(normal, value);
export const day = (value: number) => calendar(short, value);
export const clock = (value: number) => time.format(value);
export const money = (value: number) => `${fa(value)} تومان`;
export const orderNo = (id: number) => `ORD-${id}`;
export function period(days: number) {
  if (days === 365) return 'یک ساله';
  if (days % 30 === 0 && days > 0) return `${fa(days / 30)} ماهه`;
  return `${fa(days)} روزه`;
}
export const orderLabels: Record<OrderStatus, string> = {
  paid: 'پرداخت شده',
  pending: 'در انتظار',
  cancelled: 'لغو شده',
  failed: 'ناموفق',
};
export const subLabels: Record<Subscription, string> = {
  active: 'فعال',
  expired: 'منقضی شده',
  none: 'بدون اشتراک',
};
export const statusLabels: Record<UserStatus, string> = { active: 'فعال', blocked: 'مسدود' };
export function latin(value: string) {
  return value.replace(/[۰-۹٠-٩]/g, (ch) => String(ch.charCodeAt(0) & 15));
}
export function match(text: string, query: string) {
  const normalize = (value: string) =>
    latin(value)
      .toLowerCase()
      .replaceAll('ك', 'ک')
      .replaceAll('ي', 'ی')
      .replace(/[\s\u200c]+/g, '');
  return normalize(text).includes(normalize(query));
}
