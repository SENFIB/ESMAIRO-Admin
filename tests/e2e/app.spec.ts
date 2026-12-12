import { expect, test } from '@playwright/test';

test('first-party sample is clearly labeled, RTL, responsive, and tabs retain their page', async ({
  page,
}) => {
  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
  await expect(page.getByText('دادهٔ نمونه', { exact: true }).first()).toBeVisible();
  const viewport = await page.evaluate(() => ({
    width: document.documentElement.clientWidth,
    scroll: document.documentElement.scrollWidth,
  }));
  expect(viewport.scroll).toBeLessThanOrEqual(viewport.width + 1);
  await page.getByRole('button', { name: 'نمایش همه کاربران' }).click();
  await expect(page.getByRole('heading', { name: 'کاربران' })).toBeVisible();
  await page.getByRole('tab', { name: 'ESMAIRO Party' }).focus();
  await page.keyboard.press('ArrowLeft');
  await expect(page.getByRole('tab', { name: 'برنامه دوم' })).toHaveAttribute('aria-selected', 'true');
  await expect(page.getByText('اطلاعات اتصال این برنامه هنوز تنظیم نشده است')).toBeVisible();
  await expect(page.getByText('آزمایشی', { exact: true })).toBeVisible();
  await page.getByRole('tab', { name: 'ESMAIRO Party' }).click();
  await expect(page.getByRole('heading', { name: 'کاربران' })).toBeVisible();
  if (await page.locator('body').evaluate(() => innerWidth === 360)) {
    const widths = await page.evaluate(() => ({
      document: document.documentElement.scrollWidth,
      viewport: document.documentElement.clientWidth,
    }));
    expect(widths.document).toBeLessThanOrEqual(widths.viewport + 1);
  }
});

test('invalid mock login is rejected; valid login is scoped to Party; logout is isolated', async ({
  page,
  context,
}) => {
  const calls: string[] = [];
  page.on('request', (request) => {
    if (request.url().includes('/api/')) calls.push(request.url());
  });
  await page.goto('/');
  const nativeDemo = (await page.locator('.hub').getAttribute('data-native-demo')) === 'true';
  await page.getByRole('button', { name: 'نمایش همه کاربران' }).click();
  await page.getByRole('button', { name: 'کاربر جدید' }).click();
  await expect(page.getByRole('heading', { name: 'ورود آزمایشی به Party' })).toBeVisible();
  await page.getByLabel('نام کاربری', { exact: true }).fill('invalid_user');
  await page.getByLabel('رمز آزمایشی').fill('Definitely-fake-123');
  await page.getByRole('button', { name: 'ورود به پنل' }).click();
  await expect(page.getByText('نام کاربری یا رمز آزمایشی نادرست است.')).toBeVisible();
  await page.getByRole('button', { name: 'پر کردن خودکار' }).click();
  await page.getByRole('button', { name: 'ورود به پنل' }).click();
  await expect(page.getByRole('heading', { name: 'کاربر جدید' })).toBeVisible();
  await page.getByRole('button', { name: 'بستن', exact: true }).click();
  const cookies = await context.cookies();
  expect(cookies.some((cookie) => cookie.name === '__Secure-esmairo-party' && cookie.httpOnly)).toBe(
    !nativeDemo,
  );
  await page.getByRole('tab', { name: 'برنامه دوم' }).click();
  await expect(page.getByText('اطلاعات اتصال این برنامه هنوز تنظیم نشده است')).toBeVisible();
  const independent = await context.cookies();
  expect(independent.filter((cookie) => cookie.name.includes('esmairo'))).toHaveLength(
    nativeDemo ? 0 : 1,
  );
  await page.getByRole('tab', { name: 'ESMAIRO Party' }).click();
  await page.getByRole('button', { name: 'حساب آزمایشی' }).click();
  await page.getByRole('banner').getByRole('button', { name: 'خروج از پنل', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'تأیید خروج از پنل' })).toBeVisible();
  await page.getByRole('button', { name: 'تأیید' }).click();
  await expect(page.getByText('دادهٔ نمونه', { exact: true }).first()).toBeVisible();
  expect(
    nativeDemo
      ? calls.length === 0
      : calls.every((url) => new URL(url).origin === new URL(page.url()).origin),
  ).toBe(true);
  expect(await context.cookies()).toEqual([]);
  expect(
    await page.evaluate(() => ({ local: localStorage.length, session: sessionStorage.length })),
  ).toEqual({ local: 0, session: 0 });
});

test('same-origin request failure is reported accessibly', async ({ page }) => {
  await page.route('**/api/party/read', (route) => route.abort('failed'));
  await page.goto('/');
  if ((await page.locator('.hub').getAttribute('data-native-demo')) === 'true')
    test.skip(true, 'Native app uses its isolated offline mock adapter.');
  await expect(
    page.getByRole('alert').filter({ hasText: 'ارتباط با سرور پنل برقرار نشد' }),
  ).toBeVisible();
  await expect(page.getByRole('button', { name: 'تلاش دوباره' })).toBeVisible();
});
