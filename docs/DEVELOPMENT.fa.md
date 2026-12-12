# راهنمای افزودن تب

## انتخاب نوع

- اگر محصول خودش وب‌پنل و ورود/کوکی مستقل دارد، `kind: web` انتخاب کنید. به مبدأ دقیق HTTPS متعلق به همان محصول نیاز دارید. از ابتدا `embed: false` بگذارید مگر مالک و CSP مقصد مجاز بودن iframe را تأیید کنند؛ دکمهٔ بازکردن در تب تازه همواره وجود دارد.
- اگر API اختصاصی و مجوز نوشتن دارید و UI یکپارچه لازم است، `kind: module` با adapter سمت Worker، DTO مستقل و mock محلی انتخاب کنید. رابط مرورگر فقط با مسیر same-origin و شناسهٔ پروژه صحبت می‌کند. آدرس upstream از manifest مرورگر پذیرفته نمی‌شود.
- تا دریافت قرارداد یا URL واقعی، از `kind: pending` استفاده کنید؛ تب دوم عمداً همین حالت را دارد.

## پوشه و ثبت خودکار

هر پوشهٔ مستقیم `projects/<id>/` با `manifest.json` وارد رجیستری می‌شود. شناسه باید دقیقاً با نام پوشه یکسان، یکتا و مطابق `^[a-z][a-z0-9-]{0,31}$` باشد. `order` عدد صحیح نامنفی و `icon` یکی از گزینه‌های تعریف‌شده در `core/manifest.ts` است. نام فارسی، رنگ hex مانند `#d8ad58` و ترتیب را تعیین کنید. کشف UI و adapter از glob است؛ برای ثبت تب جدید فایل `src/App.tsx` یا `core/registry.ts` را تغییر ندهید.

نمونهٔ تب وب:

```json
{
  "id": "example-web",
  "name": "پنل نمونه",
  "icon": "globe",
  "color": "#8bcdb5",
  "order": 30,
  "kind": "web",
  "url": "https://admin.example.org/",
  "embed": false
}
```

نمونهٔ ماژول mock:

```json
{
  "id": "example-module",
  "name": "ماژول نمونه",
  "icon": "box",
  "color": "#8bcdb5",
  "order": 30,
  "kind": "module",
  "mode": "mock"
}
```

`templates/module/` را به `projects/<id>/` کپی کنید و شناسه‌ها، DTOها و رفتارهای آزمایشی را در پوشهٔ تازه تکمیل کنید. قالب شامل `Panel.tsx`، `contract.ts`، `mock.ts`، `server.ts` و `mock.test.ts` است. برای UI فقط `PanelProps` و `moduleClient`؛ برای سرور adapter فقط `defineModule`. Fixture باید مصنوعی باشد، با Zod اعتبارسنجی شود و هیچ راز/دادهٔ مشتری واقعی نداشته باشد. نشست هر ماژول در gateway، مستقل و کوتاه‌عمر است. پس از افزودن، `npm test`, `npm run check`, `npm run build` و E2E را اجرا کنید.

## اتصال واقعی: چه چیزهایی لازم است

این موارد را جداگانه از مالک/توسعه‌دهندهٔ همان محصول بگیرید: قرارداد OpenAPI یا schema نسخه‌دار؛ فهرست method/path، نمونهٔ DTO/خطا و کدهای وضعیت؛ جریان login/refresh/logout و انقضا/CSRF؛ مجوزهای دقیق هر عملیات و مدل نقش؛ origin HTTPS ثابت، محدودیت CORS در صورت لزوم، سیاست redirect/rate limit؛ قواعد timeout/retry/idempotency؛ صفحه‌بندی/جست‌وجو؛ مالکیت داده، محیط staging و روش تهیهٔ backup/recovery. برای پنل وب مجوز iframe و رفتار کوکی را از CSP/frame-ancestors/X-Frame-Options خود مقصد بررسی کنید. کلید یا credential را در گفتگو، manifest، fixture، کد مرورگر، فایل `.env` commitشده، URL، خروجی build یا لاگ نگذارید. مقدار credential واقعی را فقط مالک در Secret Manager مخزن/حساب همان پروژه تنظیم کند. کد واقعی را تا بررسی/تأیید مالک فعال نکنید.
