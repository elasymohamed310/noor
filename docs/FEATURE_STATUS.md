# حالة ميزات نور — FEATURE_STATUS

> آخر تحديث: 2026-12-07. يوصف هذا الملف **الكود الفعلي** وقت الفحص، لا ما تقوله تقارير `docs/audit/` (انظر القسم 11). كل صف هنا له دليل من ملف أو أمر شُغّل فعلًا.

## 1. النسخة التي فُحصت

| البند | القيمة |
|---|---|
| الفرع المحلي | `feat/mushaf-layout-khatma` عند `078115f` |
| مقارنة بـ `main` | 22 كوميتًا، 79 ملفًا، +3326 / −295 سطرًا |
| `main` (محليًا وعلى GitHub) | `0e39a89` — Merge docs/phase-2b-adhkar-verification |
| هل الفرع موجود على GitHub؟ | **لا.** `git ls-remote --heads origin` رجّع 12 فرعًا ليس بينها `feat/mushaf-layout-khatma`. شغل المصحف والختمة وتحسينات 7 ديسمبر موجود في نسخة العمل المحلية فقط. |
| إذن ما الذي اختُبر؟ | النسخة المحلية أعلاه. `main` على GitHub أقدم ولا يحتوي هذا الشغل. |
| بيئة الفحص | Linux، Node 22، بلا جهاز أندرويد ولا محاكي |

## 2. المسارات (13 مسارًا)

| المسار | الشاشة | تحميل مؤجل | ملاحظة |
|---|---|---|---|
| `/` | `HomePage` | لا | الرئيسية: الصلاة القادمة، المواقيت، الهجري، 8 اختصارات |
| `/quran` | `QuranPage` | لا | قائمة السور + بحث آيات (worker) |
| `/quran/:surah` | `SurahPage` | نعم | آيات، صوت، تحميل السورة، تفسير، علامات |
| `/mushaf/:page` | `MushafPage` | نعم | صفحة مطبوعة 604، تعليم ختمة، انتقال |
| `/khatma` | `KhatmaPage` | نعم | خطة الورد اليومي والتقدم |
| `/bookmarks` | `BookmarksPage` | نعم | العلامات |
| `/adhkar` | `AdhkarPage` | نعم | أقسام، مفضلة، أذكار خاصة |
| `/tasbih` | `TasbihPage` | نعم | عداد وورد |
| `/qibla` | `QiblaPage` | نعم | بوصلة القبلة |
| `/calendar` | `CalendarPage` | نعم | مناسبات هجرية وصيام |
| `/times` | `MonthTimesPage` | نعم | جدول مواقيت الشهر |
| `/downloads` | `DownloadsPage` | نعم | طابور تحميل الصوت والتفسير |
| `/settings` | `SettingsPage` | نعم | الثيم، الخط، الطريقة، المذهب، التعديلات، الإشعارات، عن التطبيق |

المصدر: `src/App.tsx` (11 مسارًا مؤجلًا عبر `lazy` + الرئيسية فقط في الحزمة الأساسية).

## 3. الميزات: ما يعمل فعلًا

الرموز: ✅ يعمل ومغطّى باختبار آلي · 🟡 يعمل في الكود وغير مختبر على جهاز · 🔶 يعمل جزئيًا · ❌ ناقص أو مقطوع

| الميزة | الحالة | الدليل | ملاحظة |
|---|---|---|---|
| مواقيت الصلاة | ✅ | `src/lib/prayer.ts` + `notifications.test.ts` | مكتبة `adhan`، طرق حساب متعددة، مذهب شافعي/حنفي، تعديل دقائق لكل صلاة. محسوبة من إحداثيات المدينة، غير مقارنة بجهة رسمية |
| الصلاة القادمة والعدّاد | ✅ | `HomePage.tsx` + `useNow(1000)` | يتحدث كل ثانية |
| التاريخ الهجري | 🟡 | `src/lib/hijri.ts` | أم القرى + إزاحة يدوية ±يوم. غير مقارن بدار الإفتاء (CONTENT-05) |
| القبلة | 🟡 | `src/features/qibla/QiblaPage.tsx` + `lib/qibla.ts` | بلا اختبار آلي، تعتمد على حساس الجهاز |
| الإشعارات والأذان | 🟡 | `src/lib/notifications.ts` | 30 يومًا × 7 منبهات = 210، منبهات دقيقة، قناة أذان منفصلة، زر «جرّب إشعار»، حالة إعادة الجدولة. **لم يُختبر على جهاز** |
| المدينة والموقع | 🟡 | `src/features/location/CityPicker.tsx` | `cities.json` + بحث Nominatim + `navigator.geolocation`؛ صلاحيات الموقع تُضاف عند البناء في CI. غير مختبر على جهاز |
| المصحف 604 صفحة | ✅ | `public/data/mushaf.json` + `src/features/quran/MushafPage.tsx` + `mushaf.test.ts` | 604 صفحة، 6236 آية، 15 سطرًا، تخطيط QPC2 مطابق للمطبوع في العينات المفحوصة (`docs/MUSHAF.md`) |
| ترقيم الصفحات | ✅ | `lib/mushaf.ts` + `scripts/build-pages.mjs` + `pages.test.ts` | مصدر واحد: `mushaf.json`، و`pages.json` بقى مولَّدًا منه، واختبار بيقارنهم آية بآية |
| البحث في الآيات | ✅ | `useAyahSearch.ts` + `workers/search.worker.ts` + `lib/links.ts` | worker مستقل، تطبيع عربي، 60 نتيجة في الصفحة وزر «اعرض المزيد»، والنتيجة بتفتح على الآية نفسها (`#a<ayah>`) |
| التفسير | ✅ | `useTafsir.ts` + `public/data/tafsir` | 3 طبعات (المنتخب/الميسر/الوسيط)، 348 ملفًا، `KNOWN_MISSING` يمنع إسناد تفسير آية لأخرى، تحميل عند الطلب |
| الأذكار | 🔶 | `AdhkarPage.tsx` + `lib/adhkarRulings.ts` | 97 ذكرًا، تقدم يومي، مفضلة، أذكار خاصة، شرائح حكم. 8 بنود غير محسومة (A2) |
| المسبحة | ✅ | `TasbihPage.tsx` + `store.ts` | عداد يومي + إجمالي + هدف، يصفّر مع تغيّر اليوم المحلي |
| الختمة | ✅ | `KhatmaPage.tsx` + `lib/khatma.ts` + `khatma.test.ts` | ورد يومي محسوب، سجل يومي، إحصاءات، تعليم الصفحة يدويًا |
| آخر موضع قراءة | ✅ | `HomePage` + `KhatmaPage` + `lib/links.ts` | كارت في الرئيسية: آخر آية معلّمة (بتفتح عليها)، آخر صفحة مصحف، وورد النهارده. صفحة الختمة بتعرض نفس الموضع |
| التنزيل والأوفلاين | ✅ | `downloads/queue.ts` + `lib/audioCache.ts` + `lib/downloaded.ts` | طابور 3 تزامن و3 محاولات، كاش المستخدم منفصل عن كاش الـSW، وأي علامة «محمّلة» بتسقط لو الملفات مش كاملة |
| مشاركة الآية كصورة | 🟡 | `share/ShareImage.tsx` | `html-to-image`، يعتمد على متصفح حقيقي |
| الإعدادات | ✅ | `SettingsPage.tsx` + `store.ts` | ثيم فاتح/غامق/تلقائي، حجم خط السور والمصحف، الطريقة، المذهب، تعديلات، إزاحة هجرية |
| نسخ احتياطي واسترجاع | ✅ | `lib/backup.ts` + `lib/migrate.ts` + `backup.test.ts` | تصدير JSON واستيراد مع إصدار متجر 5 و`migrate()`؛ الاستيراد بيسيب أي حقل مش موجود في الملف |
| شاشة خطأ | ✅ | `components/ErrorBoundary.tsx` | خطأ في العرض بيظهر رسالة وزر تحديث بدل شاشة بيضا |
| PWA | ✅ | `vite.config.ts` (workbox) | manifest كامل RTL، `navigateFallback`, precache للبيانات الأساسية |
| أندرويد | 🔶 | `.github/workflows/android-debug.yml` + `scripts/android-manifest.mjs` | CI يبني APK **debug** على `main` فقط؛ لا توقيع release ولا AAB؛ `android/` غير مُصدَّر في المستودع |

## 4. حالات التحميل والفراغ والخطأ

| الشاشة | تحميل | خطأ | فراغ |
|---|---|---|---|
| المصحف | «بتحمّل…» | نص خطأ بلا إعادة محاولة (`MushafPage.tsx:103`) | — |
| السور | «بتحمّل…» | نص خطأ (`SurahPage.tsx:78-79`) | — |
| الأذكار | «بتحمّل…» | خطأ + زر إعادة محاولة | «مفيش مفضلة لسه…» |
| التفسير | مؤشر داخل الشيت | «مش قادر أحمّل التفسير…» | — |
| البحث | «بيدوّر…» و«لسه بيفهرس» | — | «مفيش آية فيها الكلمة دي…» / «مفيش سورة بالاسم ده» |
| العلامات | — | — | «مفيش علامات لسه…» |
| الختمة | — | — | شاشة بداية لو مفيش ختمة |
| التنزيل | عدّاد سورة/آية | نص خطأ | — |
| الإشعارات | — | «آخر تحديث للجدول فشل…» | «لسه ما اتجدولش أي إشعار» |
| الموقع | — | «مش قادر أحدد موقعك…» | — |

## 5. البيانات والأصول

| الملف | الحجم | المصدر | يُستخدم في |
|---|---|---|---|
| `public/data/quran.json` | 1.37 MB | مجهول الأصل (مستخرج من `noor.html`) | السور، البحث، الصوت |
| `public/data/mushaf.json` | 1.61 MB | Quran.com API v4 (QPC2) عبر `scripts/build-mushaf.mjs` | المصحف |
| `public/data/pages.json` | 42 KB | مجهول الأصل | `lib/pages.ts` واختباره فقط |
| `public/data/adhkar.json` | 42 KB | مجهول الأصل | الأذكار |
| `public/data/cities.json` | 1.4 KB | مجهول الأصل | المدينة |
| `public/data/tafsir/` | 21 MB (الوسيط 17) | مجهول الأصل | التفسير |
| `public/audio/adhan-tobar.mp3` | 1.8 MB | مجهول الأصل | صوت الأذان في أندرويد |
| `src/assets/amiri-quran-arabic.woff2` | — | Amiri Quran، SIL OFL 1.1 | خط المصحف |

## 6. الاتصالات الخارجية

| الوجهة | الغرض | الموضع | بديل؟ |
|---|---|---|---|
| `everyayah.com` | تلاوات 3 قراء، ملف لكل آية | `src/lib/reciters.ts:25` | لا |
| `nominatim.openstreetmap.org` | بحث المدينة والرجوع الجغرافي | `src/features/location/CityPicker.tsx:16,34` | لا |

لا تحليلات، لا تتبّع، لا إعلانات، ولا سكربتات خارجية في `index.html`.

## 7. ما يُخزَّن محليًا

- `noor-settings` (نسخة 5، zustand persist → localStorage، مع `migrate` للإصدارات الأقدم): المدينة، الثيم، حجم الخط، الطريقة، المذهب، التعديلات، الإزاحة الهجرية، الختمة، العلامات، المفضلة، الأذكار الخاصة، السبحة، آخر موضع قراءة، المحمَّل، إعدادات الإشعارات.
- مفتاح حالة الإشعارات منفصل عن المتجر (`notifications.ts:154`).
- Cache Storage: `noor-audio-v1` (التطبيق والـSW)، `noor-data`، `noor-assets`، وكاش precache.
- لا شيء يُرسل إلى خادم؛ لا حساب ولا مزامنة. النسخ الاحتياطي يدوي: ملف JSON من الإعدادات.

## 8. الصلاحيات

تُضاف عند البناء عبر `scripts/android-manifest.mjs` (لأن `android/` غير مُصدَّر):

`ACCESS_COARSE_LOCATION`, `ACCESS_FINE_LOCATION`, `POST_NOTIFICATIONS`, `SCHEDULE_EXACT_ALARM`, `RECEIVE_BOOT_COMPLETED`, `VIBRATE`.

داخل التطبيق: طلب إذن الإشعارات عبر `ensurePermission()`، وفتح شاشة «المنبهات والتذكيرات» بزر فقط، بلا فتح تلقائي.

## 9. التراخيص

| الأصل | الحالة | الدليل |
|---|---|---|
| خط Amiri Quran | ✅ SIL OFL 1.1 | `src/assets/amiri-quran-OFL.txt` |
| نص القرآن | 🔷 قرار المالك (2026-12-07) | `DATA_SOURCES.md` — يعتبرها محتوى عامًا؛ لا ادعاء رخصة |
| التفسير (3 طبعات) | 🔷 قرار المالك (2026-12-07) | نفس الملف |
| الأذكار | 🔷 قرار المالك (2026-12-07) | نفس الملف |
| صوت أذان طوبار | 🔷 على مسؤولية المالك (2026-12-07) | نفس الملف |
| تلاوات everyayah | ⚠️ لا رخصة مسجلة | `src/lib/reciters.ts` |
| أيقونات التطبيق | ⚠️ لا سجل لمصدرها | `public/icons/` |

لا توجد صفحة سياسة خصوصية داخل التطبيق؛ «عن التطبيق» في الإعدادات تذكر بيانات Quran.com ورخصة الخط فقط.

## 10. الاختبارات والبناء وCI

| البند | الأمر | النتيجة (2026-12-07) |
|---|---|---|
| فحص الأنواع | `npx tsc -b` | بلا أخطاء |
| الاختبارات | `npx vitest run` | 20 ملفًا، 122 اختبارًا، كلها ناجحة |
| البناء | `npm run build` | ناجح في 2.89 ثانية |
| الحزمة الأساسية | — | 328.54 kB (106.41 kB gzip) |
| أكبر حزمة مؤجلة | — | `SurahPage` 12.40 kB |
| precache | — | 38 ملفًا، 3564 KiB |
| `dist` | — | 27 MB (معظمها `public/data`) |
| الثغرات | `npm audit` | 9 (5 متوسطة، 1 عالية، 3 حرجة) — كلها أدوات بناء واختبار؛ `npm audit --omit=dev` = 0 |
| CI | `.github/workflows/` | `ci.yml` → `test.yml` (tsc + vitest + build) على كل فرع غير `main` وPR؛ `pages.yml` و`android-debug.yml` على `main` فقط. الفرع الحالي لم يشغّل أي CI بعد |

أول اختبار مكوّن دخل المشروع هو `ErrorBoundary.test.tsx` (jsdom + Testing Library)؛ الباقي لسه منطق ودوال نقية، فمفيش تغطية لبقية الواجهة.

## 11. الوثائق التاريخية

الملفات التالية كُتبت في تدقيق المرحلة 0 (2026-11-28) على `main` عند `5bba081` تقريبًا، وأرقامها وحالاتها لا تصف الفرع الحالي. أُضيف عليها تنبيه «تاريخي» في رأس كل ملف، ولم يُحذف أي منها:

| الملف | الحالة الآن |
|---|---|
| `docs/audit/EXECUTIVE_SUMMARY.md` | تاريخي |
| `docs/audit/KNOWN_ISSUES.md` | تاريخي — نصف بنوده أُغلقت في هذا الفرع |
| `docs/audit/TEST_RESULTS.md` | تاريخي — 17 اختبارًا وقتها، والآن 89 |
| `docs/audit/DEVELOPMENT_ROADMAP.md` | تاريخي — استُبدل بـ`PRODUCT_ROADMAP.md` |
| `docs/audit/TECHNICAL_AUDIT.md` | تاريخي |
| `docs/audit/ISLAMIC_CONTENT_AUDIT.md` | تاريخي (التفاصيل الحيّة في `ADHKAR_VERIFICATION.md`) |
| `docs/audit/SECURITY_AUDIT.md` | تاريخي |
| `docs/audit/FEATURE_INVENTORY.md` | تاريخي — استُبدل بهذا الملف |
| `docs/audit/PROJECT_OVERVIEW.md` | تاريخي |

الوثائق الحيّة: `MUSHAF.md`, `KHATMA.md`, `DATA_SOURCES.md`, `ADHKAR_VERIFICATION.md`, `PHASE_3_NOTIFICATIONS_REPORT.md`, `PHASE_4_LOCATION_REPORT.md`, `PHASE_5_DOWNLOAD_QUEUE_REPORT.md`, `PHASE_6_CONTENT_VERIFICATION.md`, وهذا الملف و`PRODUCT_ROADMAP.md`.
