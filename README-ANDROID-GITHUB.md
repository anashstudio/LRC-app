# راهنمای ساخت فایل APK اندروید برای مخزن https://github.com/anashstudio/LRC-app

این بسته شامل سورس کامل اپلیکیشن، تنظیمات متصل به دیتابیس ساب‌دامین `https://LRC.zaiem-co.ir`، تنظیمات Capacitor Android (شناسه `ir.zaiemco.lrc`) و ورک‌فلو خودکار GitHub Actions برای ساخت فایل نصب اندروید (.apk) برای برنامه «سامانه کتابخانه» است.

## مراحل پوش به مخزن گیت‌هاب و دریافت فایل APK

1. این فایل ZIP را در یک پوشه روی سیستم خود اکسترکت کنید.
2. دستورات زیر را داخل همان پوشه اجرا کنید تا مستقیم به مخزن شما پوش شود:

```bash
git init
git add .
git commit -m "Initial LRC-app Android & Web build"
git branch -M main
git remote add origin https://github.com/anashstudio/LRC-app.git
git push -u origin main --force
```

3. پس از Push، وارد لینک Actions مخزن خود شوید:
   https://github.com/anashstudio/LRC-app/actions
4. ورک‌فلو **Build LRC-App Android APK** به‌صورت خودکار اجرا می‌شود (حدود ۳ تا ۵ دقیقه).
5. پس از اتمام، روی **LRC-App-Android-APK** در بخش Artifacts کلیک کنید و فایل `app-debug.apk` را دانلود و روی گوشی اندروید نصب کنید.
