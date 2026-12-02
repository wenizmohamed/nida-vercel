# بالدور · BALDOUR — منصة متابعة الطلبات وإشعار العملاء

نسخة **1.3** من التسليم الأصلي، بعد إعادة التسمية وإضافة العرض العام والأسعار، وتطبيق هوية بالدور البحرية/النعناعية المرسلة، وإعادة تصميم الصفحة الرئيسية بأسلوب Coffee Rewards التحريري الطبيعي، وتحسين هوية المطاعم، ودعم رابط الفاتورة الإلكترونية الصادر من نظام نقاط البيع.

## ما الذي يعمل في هذه النسخة؟

- **موقع تعريفي عام:** `/` يعرض طريقة العمل والباقات والأسعار الشهرية والسنوية، مع تجربة حالة طلب تفاعلية.
- **العرض التفاعلي الكامل:** `/demo` يشمل الكاشير، شاشة الكاونتر ذات QR المزدوج، جوال العميل، الجولة التلقائية، تخصيص الهوية، وفلتر التقييمات.
- **صفحة العميل الحقيقية:** `/o/<signed-token>` و `/clip/o/<signed-token>` تعملان برمز HMAC موقّع، وتحديث الحالة، وإظهار هوية المطعم.
- **الفاتورة الإلكترونية:** عند وصول `receipt_url` من الـ POS، تحفظ المنصة الرابط وتعرض زر «عرض الفاتورة الإلكترونية» في صفحة العميل وواجهة App Clip. لا يظهر الزر إذا لم يرسل الـ POS رابطاً.
- **Foodics + POS عام:** `/api/webhooks/foodics` و `/api/webhooks/pos` يدعمان إنشاء/تحديث الطلبات، منع التكرار، والتوقيع عبر HMAC في وضع التشغيل.
- **الأسعار العامة:** `/api/public/plans` تعرض الباقات النشطة فقط. التعديل الفعلي متاح عبر `/api/admin/plans`، بينما استوديو العرض يحاكي شاشة التعديل.
- **هوية المطعم:** الاسم، الشعار، واللون الأساسي محفوظة عبر `/api/tenant/settings` وتظهر في صفحة العميل وشاشة الكاونتر.
- **مشروع iOS:** يمرّر لون المطعم إلى Live Activity و Dynamic Island، وينزّل شعار HTTPS ويحفظه كـ PNG داخل App Group لتقرأه إضافة الـ Widget. توجد أيقونات التطبيق ونغمة `baldour_chime.caf` ضمن المشروع.

## تشغيل سريع

```bash
npm ci
npm run dev
```

ثم افتح:

- الموقع: `http://localhost:3000`
- العرض التفاعلي: `http://localhost:3000/demo`
- شاشة كاونتر تجريبية: `http://localhost:3000/counter/ghaymah-salmiya`

حسابات العرض:

- المالك: `admin@baldour.app`
- مدير غيمة: `owner@ghaymah.kw`
- مدير سينامور: `owner@cinnamor.sa`
- كلمة المرور المشتركة للعرض: `Baldour@2026!`

غيّر بيانات الدخول والأسرار الافتراضية قبل أي استخدام حقيقي، وعطّل وضع العرض عند الإطلاق:

```env
NEXT_PUBLIC_DEMO_MODE=false
```

## البناء والاختبارات

```bash
npm run check
npm run build
npm run test:e2e
```

الاختبارات الحالية **8/8** وتشمل:

1. ملف Apple App Site Association.
2. منع الوصول المتبادل بين المطاعم.
3. توقيع QR ورفض التلاعب.
4. منع تكرار Webhooks الخاصة بـ Foodics.
5. دورة الطلب وAPNs واختبار الدفع ولوحة المالك.
6. واجهة الأسعار العامة.
7. إنشاء/تحديث طلب POS مع رابط فاتورة HTTPS وإعادة الإرسال دون تكرار.
8. رفض روابط الفواتير غير الآمنة.

## إعداد POS والفاتورة الإلكترونية

### Foodics

أرسل الحدث إلى `POST /api/webhooks/foodics` مع `X-Foodics-Signature` و `Idempotency-Key`. إذا كان النظام يوفر رابط فاتورة، ضعه في `order.receipt_url`.

### أي POS آخر

أرسل إلى `POST /api/webhooks/pos`:

```json
{
  "event": "order.created",
  "provider": "your-pos-name",
  "tenant_slug": "ghaymah-coffee",
  "branch_slug": "ghaymah-salmiya",
  "order": {
    "id": "pos-order-9001",
    "reference": "515",
    "status": "received",
    "receipt_url": "https://pos.example.com/receipts/9001"
  }
}
```

في التشغيل الفعلي، وقّع جسم JSON الخام باستخدام `POS_WEBHOOK_SECRET` وأرسل:

```text
X-POS-Signature: sha256=<HMAC-SHA256-hex>
Idempotency-Key: <unique-event-id>
```

راجع `docs/API_REFERENCE.md` لتفاصيل الحقول والاستجابات.

## iOS / App Clip / Live Activities

المتطلبات غير المضمنة في الملف: macOS، Xcode، XcodeGen، حساب Apple Developer مفعّل، ونطاق HTTPS خاص بالعميل.

```bash
cd ios
export APPLE_TEAM_ID=<your-team-id>
export BALDOUR_DOMAIN=<your-domain.com>
xcodegen generate
```

ثم راجع الـ Bundle IDs والـ App Group `group.com.baldour.shared` وسجّلها في حساب المطور. يجب أن يكون الشعار الممرّر للتطبيق رابط HTTPS صالحاً حتى يمكن تنزيله ومشاركته مع الـ Widget.

للنشر الآلي، أضف `APPLE_TEAM_ID` و `ASC_API_KEY_ID` و `ASC_API_ISSUER_ID` و `ASC_API_PRIVATE_KEY_P8` إلى أسرار GitHub، ثم شغّل workflow الخاص بـ TestFlight وأدخل النطاق.

**مهم:** تم فحص بنية الويب واختباراته داخل بيئة Linux. لم يتم تجميع مشروع iOS أو اختبار App Clip / Live Activity على جهاز أو Xcode هنا؛ يلزم تنفيذ هذه الخطوة على macOS قبل النشر.

## قاعدة البيانات والنشر

- يوجد مخطط PostgreSQL 16 مع RLS في `db/migrations/`.
- يمكن تطبيق الترحيلات عبر `DATABASE_URL=... npm run db:migrate`.
- يوجد `Dockerfile` و `docker-compose.yml` للتشغيل على خادم مناسب.

**حدود مهمة يجب معرفتها قبل اعتبارها نسخة إنتاجية:** طبقة البيانات المستخدمة من مسارات Next.js ما زالت مخزناً تجريبياً داخل الذاكرة (`src/lib/store.ts`)، ولوحات الاستوديو واجهات عرض تفاعلية وليست كل أزرارها مربوطة بقاعدة البيانات. مخطط PostgreSQL موجود لكنه غير موصول بطبقة القراءة/الكتابة الحالية. SSE والغرف وحدود المعدل داخل العملية أيضاً، وتحتاج مخزناً مشتركاً عند تعدد النسخ. مفاتيح Foodics وKNET وApple ومراجعة App Store والاختبار الميداني تظل متطلبات خارجية.

## بنية مختصرة

```text
src/app/                         صفحات الموقع والعميل ومسارات API
src/components/BaldourMarketing.tsx
src/components/BaldourStudioWorkspace.tsx
src/components/CustomerPagerClient.tsx
src/lib/store.ts                 مخزن العرض داخل الذاكرة
src/lib/receipts.ts              التحقق من روابط الفواتير
public/baldour-studio/           محرك العرض التفاعلي وتصميمه
ios/                             تطبيق + App Clip + Live Activity + App Group
db/migrations/                   مخطط PostgreSQL وترحيل الفاتورة
tests/baldour.test.mjs           اختبارات التكامل
```
