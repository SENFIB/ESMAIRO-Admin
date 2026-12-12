# وضعیت قراردادهای اتصال

## Party

در مخزن Worker واقعی، مستندات API، schema، URL یا پایگاه دادهٔ ESMAIRO Party نیست؛ بنابراین `projects/party/server.ts` به mock مستقل وصل است و نه upstream. برای پیاده‌سازی adapter واقعی، مالک باید موارد غیرمحرمانهٔ زیر را تأیید کند:

1. OpenAPI/schema نسخه‌دار، origin HTTPS محیط staging و جدول method/path مجاز برای dashboard، users/details/create, password, status, subscription, orders, activation codes و settings.
2. ساختار ورودی/خروجی و مثال خطا (بدون دادهٔ مشتری)، کدهای HTTP، صفحه‌بندی، فیلتر/مرتب‌سازی، قواعد یکتایی و انتقال وضعیت سفارش.
3. ورود/خروج/تمدید نشست، عمر نشست و نقش/مجوز لازم برای هر عملیات. ترجیحاً اتصال Worker→Worker با binding/account isolation یا service token مستقل؛ هیچ credential را به UI یا پروژهٔ دیگر افشا نکنید.
4. تأیید CSP/CORS، timeout، اندازهٔ درخواست، rate limit، idempotency، audit، محیط staging و طرح بازگشت.

پس از دریافت مشخصات، adapter همان پروژه را با schemaهای تأییدشده تکمیل و تست قراردادی کنید. تا آن زمان تمامی آمار، کاربرها، سفارش‌ها، کدها و تنظیمات درون `projects/party/mock/` ساختگی‌اند؛ ورود نمونه صرفاً محلی/آزمایشی است. هیچ داده یا نشست زنده‌ای وجود ندارد.

## برنامهٔ دوم

قرارداد، URL، endpoint یا روش ورود دریافت نشده؛ هیچ درخواست شبکه‌ای برای آن وجود ندارد. برای تب وب فقط URL نهایی HTTPS ثابت، تأیید مالک و وضعیت iframe لازم است. برای ماژول داخلی، همان اقلام schema و مجوزهای مستقل پروژه باید ارائه شود. secretهای هر برنامه فقط در Secret Manager متعلق به همان استقرار قرار می‌گیرند؛ هرگز در مرورگر، manifest عمومی، کد، Git، URL، لاگ یا گفتگو نیستند.
