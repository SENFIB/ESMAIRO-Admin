import { DAY, type PartyData, type PartyOrder, type PartyUser } from '../contract';

// Combinatorial fictional names, local-only usernames, no imported records or contact details.
const givenNames = [
  'آرین',
  'سارا',
  'مهراد',
  'نگار',
  'کیان',
  'درسا',
  'پویان',
  'نیکا',
  'آرتین',
  'آوا',
  'رادین',
  'بهار',
  'آرش',
  'باران',
  'رامین',
  'آیدا',
  'ماهان',
  'مهسا',
  'علی',
  'رویا',
  'شایان',
  'ثمین',
  'نیما',
  'الهام',
];
const familyNames = [
  'مهرآوا',
  'آبان',
  'سپهر',
  'کیان‌مهر',
  'مهتاب',
  'آذران',
  'نگین',
  'پارسا',
  'یاس',
  'آسمان',
  'بهاری',
  'سپیدار',
  'خورشید',
  'ماه‌نیا',
  'مهراز',
  'آفرین',
  'مهربان',
  'نیکان',
  'مهراد',
  'پرنیان',
  'نوید',
  'شایسته',
  'امید',
  'بامداد',
  'باران',
  'سپید',
  'آبتین',
  'آرام',
  'گلشن',
  'یگانه',
  'پارسان',
  'افرا',
  'تابان',
  'آذرخش',
  'سرو',
  'نگارین',
  'نوشین',
  'بهاران',
  'همایون',
  'مهان',
  'شبنم',
  'نوا',
  'تابش',
  'آیین',
  'راد',
  'ارمغان',
  'نیکو',
  'کاویان',
  'لاله',
  'بهزاد',
  'نیلان',
  'پارس',
  'مینا',
  'مهرگان',
];
const newUsers = [8, 12, 9, 11, 13, 9, 15, 14, 11, 14, 10, 8, 14, 16];
const sales = [
  4, 5, 8, 7, 8, 11, 9, 7, 6, 8, 9, 13, 14, 11, 10, 9, 11, 14, 17, 15, 12, 11, 13, 12, 15, 17, 14, 16,
  20, 22,
];
const plans = [
  { days: 30, amount: 59000 },
  { days: 90, amount: 129000 },
  { days: 180, amount: 219000 },
  { days: 365, amount: 359000 },
];

function users(now: number): PartyUser[] {
  const recent = newUsers
    .flatMap((n, i) => Array.from({ length: n }, () => newUsers.length - i - 1))
    .reverse();
  return Array.from({ length: 1284 }, (_, i) => {
    const id = 1284 - i;
    const first = givenNames[i % givenNames.length];
    const last =
      familyNames[((i % givenNames.length) + Math.floor(i / givenNames.length)) % familyNames.length];
    const joined = recent[i] ?? 15 + Math.floor((i - recent.length) * 0.29);
    const bucket = joined < 7 && i % 5 === 1 ? 99 : (i * 37) % 100;
    const daysRemaining =
      bucket < 68 ? 1 + ((id * 19) % 110) : bucket < 88 && joined >= 2 ? -1 - (id % (joined - 1)) : 0;
    return {
      id,
      name: `${first} ${last}`,
      username: `sample_${id}`,
      status: i % 17 === 8 ? 'blocked' : 'active',
      joinedAt: now - joined * DAY,
      expiresAt: daysRemaining ? now + daysRemaining * DAY : null,
      passwordChangedAt: null,
    };
  });
}

function orders(now: number): PartyOrder[] {
  const items: PartyOrder[] = [];
  for (let age = 0; age < 90; age++) {
    const count = sales.at(-1 - age) ?? 1 + ((age * 7) % 4);
    for (let i = 0; i < count; i++) {
      const number = items.length;
      const pending = number === 1 || (number % 37 === 13 && age < 20);
      const plan = plans[(i + 1) % plans.length];
      items.push({
        id: 10842 - number,
        userId: number < 6 ? 1284 - number : 1 + ((number * 227) % 750),
        ...plan,
        status: pending
          ? 'pending'
          : number % 17 === 3
            ? 'cancelled'
            : number % 19 === 12
              ? 'failed'
              : 'paid',
        createdAt: now - age * DAY - Math.min(i * 65_000, (now + 3.5 * 3_600_000) % DAY),
      });
    }
  }
  return items;
}

export function fixture(now = Date.now()): PartyData {
  return {
    users: users(now),
    orders: orders(now),
    codes: Array.from({ length: 24 }, (_, i) => ({
      id: 100 - i,
      code: `DEMO-${(12345678 + i * 48671).toString(36).toUpperCase()}`,
      days: plans[i % 4].days,
      createdAt: now - i * DAY,
      usedBy: i % 4 === 2 ? 100 + i : null,
    })),
    settings: { brand: 'ESMAIRO Party', email: 'support@party.invalid', contact: 'پشتیبانی آزمایشی' },
  };
}
