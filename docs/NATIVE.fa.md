# برنامهٔ اندروید و ویندوز

GitHub Actions فایل نصب Android (`app-debug.apk`) و برنامهٔ Windows x64 (نصاب NSIS و نسخهٔ portable) را می‌سازد. پس از push یا اجرای دستی workflow با نام **Build ESMAIRO Admin for Android and Windows**، در صفحهٔ Actions همان اجرا Artifactهای `esmairo-admin-android-apk` و `esmairo-admin-windows-x64` را دریافت کنید. لینک هر اجرا در GitHub به بخش Artifacts می‌رسد؛ نگهداری artifact چهارده روز است.

این خروجی‌ها نسخهٔ **آزمایشیِ مستقل** هستند: UI و mock ساختگی Party به‌صورت local/offline داخل بسته قرار دارند و به Worker، کاربران واقعی یا API پروژه وصل نمی‌شوند. کلید API یا اطلاعات حساب داخل برنامه نیست. هر صفحهٔ Party همچنان برچسب «دادهٔ نمونه» دارد. APK برای نصب شخصی با کلید debug خود Gradle امضا می‌شود و برای انتشار Play Store باید بعداً با keystore محرمانهٔ مالک، در Secret Manager امن امضای release شود. فایل‌های Windows امضای code-signing ندارند؛ SmartScreen ممکن است هشدار نشان دهد.

## ساخت محلی

```sh
npm ci
npm run build:native
npm run android:sync
cd android && ./gradlew assembleDebug
```

نیازها: JDK 17، Android SDK platform 36/build-tools 36 و Node 22.19+. برای Windows x64 نصاب و نسخهٔ portable، روی Windows اجرا کنید:

```powershell
npm ci
npm run windows:build -- --publish never
```

این shellها فقط fixtureهای صریحاً ساختگی را در UI نمایش می‌دهند. اتصال واقعی Party نیازمند adapter بومی/سمت‌سرور امن، مجوز مالک، روش نگهداری credential خارج از bundle و قرارداد API تأییدشده است؛ این build هیچ credential یا شبکهٔ واقعی ندارد.
