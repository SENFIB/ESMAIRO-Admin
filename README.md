# ESMAIRO Admin

مرکز فارسی و راست‌چین مدیریت پروژه‌ها با تب‌های مستقل. این مخزن برای یک UI مرکزی و Worker/assets همان مرکز تنظیم شده است؛ Worker، API، حساب Cloudflare، پایگاه داده، نشست و کاربران برنامه‌های زیرین را ادغام نمی‌کند.

> **وضعیت فعلی:** تب Party و الگوی ماژول با داده‌های کاملاً ساختگی و برچسب «آزمایشی / دادهٔ نمونه» کار می‌کنند. تب دوم عمداً آدرس یا سرویس ندارد. هیچ‌کدام به سرور واقعی ESMAIRO وصل نیستند؛ نشست آزمایشی فقط در حافظهٔ Worker محلی است و با راه‌اندازی مجدد پاک می‌شود. برای اتصال یا تغییر دادهٔ واقعی ابتدا قرارداد فنی و مجوز صریح مالک لازم است.

## پیش‌نیاز و اجرای محلی

Node.js ‏22.19 یا جدیدتر و npm همراه آن لازم است.

```sh
npm ci
npm run dev
```

نشانی محلی را Vite نمایش می‌دهد. در حالت توسعه Worker و mock محلی اجرا می‌شوند؛ درخواست API بیرونی یا ذخیرهٔ از راه دور وجود ندارد. برای شبیه‌سازی build نهایی:

```sh
npm run build
npm run preview -- --host 0.0.0.0
```

## کنترل کیفیت

```sh
npm run check       # TypeScript سخت‌گیر + Biome
npm test            # تست‌های مستقل adapter، manifest، gateway، امنیت و workflow
npx playwright install --with-deps --only-shell chromium
npm run test:e2e    # آزمون رابط، عرض موبایل، تب‌ها، نشست mock و خطای شبکه
npm run dry-run     # ساخت و بررسی Wrangler؛ بدون انتشار
```

`npm run build` علاوه بر Vite، وجود فایل‌های خروجی و نشانه‌های secret یا storage مرورگری را بررسی می‌کند. با هر push، PR یا اجرای دستی GitHub Actions، پس از موفقیت تست‌ها و dry-run، محتوای `dist/` را به‌صورت Artifact با نام `esmairo-admin-build` و مهلت نگهداری ۱۴روزه منتشر می‌کند؛ از صفحهٔ اجرای workflow در GitHub گزینهٔ **Artifacts → esmairo-admin-build** را دانلود کنید. این خروجی build است، نه deploy. آزمون‌ها با Worker/build واقعی اجرا می‌شوند؛ برای dry-run، Wrangler فقط فایل‌های محلی را می‌سازد.

## انتشار — فقط با اجازهٔ صریح مالک

هیچ انتشار خودکار PR وجود ندارد. `.github/workflows/deploy.yml` فقط با اجرای دستی، شاخهٔ `main`، عبارت تأیید `DEPLOY ESMAIRO ADMIN`، تأییدکنندهٔ محیط GitHub `esmairo-admin-production` و فهرست مجاز محافظت‌شدهٔ آن اجرا می‌شود. شناسهٔ کاربر مالک باید در Environment variable با نام `ESMAIRO_ADMIN_DEPLOYER` ثبت شود. پس از تأیید مالک/مجوزهای حساب، آن Environment در تنظیمات GitHub مخزن به Required reviewers/گروه محافظت‌شده متصل شود؛ بدون تأییدکنندهٔ محافظت‌شده deploy را فعال نکنید. مجری dispatch نیز باید با همان شناسه منطبق باشد.

در همان Environment، مخزن/حساب مالک باید دو GitHub **Actions Secret** را به‌صورت امن وارد کند: `CLOUDFLARE_API_TOKEN` با حداقل scope انتشار Worker موردنظر، و `CLOUDFLARE_ACCOUNT_ID`. ابزار هیچ‌یک از مقدارها را درخواست، چاپ یا در کد ذخیره نمی‌کند. این workflow فقط Worker مرکزی `esmairo-admin` را منتشر می‌کند؛ پروژه‌های زیرین جدا هستند. هیچ انتشار یا اتصال واقعی در این مخزن انجام نشده است.

نمونهٔ متغیرهای محلی بی‌خطر در `.env.example` است. Secret را در کد، فایل `.env` قابل commit، URL، مرورگر، فایل عمومی، لاگ یا پیام گفتگو قرار ندهید. برای secret محلی Worker از secret store خود Wrangler و برای CI فقط GitHub Environment Secrets استفاده کنید. `.gitignore` فایل‌های محلی را نادیده می‌گیرد.

## ساختار پروژه

- `src/`: قاب RTL، تب‌های قابل‌دسترسی، حفظ state تب بازدیدشده و تم.
- `projects/<id>/`: manifest و UI/adapter/contract/mock مستقل هر پروژه.
- `templates/module/`: الگوی ماژول آزمایشی و آزمون مستقل.
- `core/`: اعتبارسنجی/کشف خودکار manifest، نوع پنل و کلاینت same-origin.
- `worker/`: gateway مرکزی و نشست‌های مجزای ماژول؛ هیچ API برنامهٔ زیرین اینجا ادغام نمی‌شود.
- `tests/` و `projects/*/mock/*.test.ts`: آزمون واحد، امنیت، schema workflow و build بدون تغییر هسته.
- `docs/`: راهنمای فارسی توسعه‌دهنده و نیازهای اتصال واقعی.
- `.github/workflows/`: CI روی PR و انتشار دستی محافظت‌شده.

برای جزییات افزودن یک تب بدون ویرایش core به [راهنمای توسعه](docs/DEVELOPMENT.fa.md) رجوع کنید. کارهای باقیمانده برای adapter زنده در [قرارداد اتصال](docs/INTEGRATION.fa.md) آمده‌اند.

## نسخهٔ اندروید و ویندوز

Workflow جداگانهٔ [ساخت برنامه‌های بومی](.github/workflows/native-apps.yml) با push یا اجرای دستی، Artifact نصب‌شدنی اندروید (`app-debug.apk`) و ویندوز x64 (نصاب و portable) می‌سازد. از Actions همان اجرا `esmairo-admin-android-apk` و `esmairo-admin-windows-x64` را دریافت کنید؛ جزئیات نصب و محدودیت امضا در [راهنمای Native](docs/NATIVE.fa.md) است. این برنامه‌های بومی مستقل و **آفلاین/آزمایشی** هستند؛ هیچ کلید یا API واقعی Party در بسته وجود ندارد. این فایل‌ها در release قبلی ساخته نشده بودند؛ اکنون workflow و packageها برای ساختشان اضافه شده‌اند.

## مجوز نمایش وب‌پنل

تب وب تنها با URL ثابت HTTPS در manifest ثبت می‌شود؛ URL پارامتر، اعتبارنامه، پورت دلخواه و مسیر ناامن رد می‌شود. iframe با sandbox محدود و `referrerPolicy=no-referrer` نمایش داده می‌شود و پیوند جداگانهٔ `noopener noreferrer` همیشه موجود است. سیاست CSP و `X-Frame-Options` سایت مقصد را نمی‌توان از مرکز دور زد. اگر مقصد embed را ممنوع کرده باشد، در manifest مقدار `embed` را `false` قرار دهید تا همان ورود مستقل در تب مرورگر حفظ شود.
