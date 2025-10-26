# محرر قوالب الفواتير المتقدم

نظام شامل لإنشاء وتخصيص قوالب فواتير احترافية باستخدام واجهة مرئية بالكامل.

<div dir="rtl">

## المميزات الرئيسية

### واجهة مرئية بالكامل
- Canvas بحجم A4 احترافي
- نظام Grid للمحاذاة الدقيقة
- Drag & Drop سهل الاستخدام
- معاينة فورية للتغييرات

### عناصر متنوعة
- **بيانات الشركة**: اسم، عنوان، BTW، KVK، IBAN، BIC
- **بيانات العميل**: معلومات كاملة للعميل
- **جدول المنتجات**: جدول احترافي قابل للتخصيص
- **مولد التاريخ والرقم**: توليد تلقائي لبيانات الفاتورة
- **نص ثابت**: نصوص قابلة للتخصيص الكامل
- **خط**: خطوط فاصلة أفقية ورأسية
- **مربع**: مربعات للمعلومات الإضافية

### أدوات احترافية
- تكبير/تصغير (50% - 200%)
- حفظ واستعادة القوالب
- تحرير الخصائص في الوقت الفعلي
- نسخ وحذف العناصر

## التثبيت والتشغيل

### المتطلبات
- Node.js 18+
- PostgreSQL
- npm أو yarn

### خطوات التثبيت

#### 1. تثبيت المكتبات
```bash
cd /workspace
npm install
```

#### 2. تشغيل Migration
```bash
# باستخدام TypeScript
npm run ts-node scripts/migrate-visual-templates.ts

# أو SQL مباشرة
psql -U username -d database -f drizzle/add_visual_templates.sql
```

#### 3. تشغيل التطبيق
```bash
npm run dev
```

#### 4. افتح المحرر
```
http://localhost:3000/template-editor
```

## الاستخدام السريع

### إنشاء قالب جديد

1. **اسحب العناصر** من صندوق الأدوات (يسار)
2. **أفلتها** على Canvas (منتصف)
3. **خصص الخصائص** في لوحة الخصائص (يمين)
4. **احفظ القالب** من الشريط العلوي

### تحرير عنصر

1. **انقر** على العنصر لتحديده
2. **عدّل الخصائص** في لوحة الخصائص:
   - حجم الخط
   - اللون
   - لون الخلفية
   - النص
3. **التغييرات فورية** على Canvas

## البنية التقنية

### Backend
```
API Endpoints:
├── GET    /api/visual-templates      # جلب جميع القوالب
├── POST   /api/visual-templates      # إنشاء قالب جديد
├── GET    /api/visual-templates/:id  # جلب قالب محدد
├── PUT    /api/visual-templates/:id  # تحديث قالب
└── DELETE /api/visual-templates/:id  # حذف قالب
```

### Database
```sql
visual_invoice_templates (
  id UUID PRIMARY KEY,
  name VARCHAR(255),
  description TEXT,
  template_data JSONB,
  user_id UUID,
  is_active BOOLEAN,
  created_at TIMESTAMP,
  updated_at TIMESTAMP
)
```

### Frontend
```
/template-editor
├── Toolbar (يسار)      # صندوق الأدوات
├── Canvas (منتصف)       # منطقة العمل
├── Properties (يمين)    # لوحة الخصائص
└── Top Bar              # أدوات التحكم
```

## الوثائق

### للمستخدمين
- [دليل المستخدم الكامل](./docs/template-editor-guide.md)
- [دليل البدء السريع](./docs/template-editor-quickstart.md)

### للمطورين
- [دليل المطور](./docs/template-editor-developer.md)
- [ملخص المشروع](./docs/TEMPLATE_EDITOR_SUMMARY.md)

## الملفات الرئيسية

```
workspace/
├── src/
│   ├── app/
│   │   ├── api/visual-templates/
│   │   │   ├── route.ts
│   │   │   └── [id]/route.ts
│   │   └── template-editor/
│   │       └── page.tsx
│   └── lib/db/
│       └── schema.ts
├── drizzle/
│   └── add_visual_templates.sql
├── scripts/
│   └── migrate-visual-templates.ts
├── docs/
│   ├── template-editor-guide.md
│   ├── template-editor-developer.md
│   ├── template-editor-quickstart.md
│   └── TEMPLATE_EDITOR_SUMMARY.md
└── user_input_files/
    └── create-invoice.tsx (updated)
```

## الميزات المستقبلية

### قريباً
- [ ] Undo/Redo
- [ ] Keyboard shortcuts
- [ ] تحميل القوالب المحفوظة
- [ ] Multi-select
- [ ] Resize handles

### مستقبلاً
- [ ] دعم الصور والشعارات
- [ ] Layers system
- [ ] Copy/Paste بين القوالب
- [ ] تصدير كـ PDF
- [ ] استيراد من ملفات خارجية

## المشاكل الشائعة

### لا يمكن حفظ القالب
**الحل**: تأكد من تشغيل migration أولاً

### العناصر لا تظهر
**الحل**: تحقق من أن الموقع داخل حدود Canvas

### لا يمكن تحديد العنصر
**الحل**: انقر مباشرة على العنصر، وليس الخلفية

## المساهمة

نرحب بالمساهمات! يرجى:
1. Fork المشروع
2. إنشاء branch للميزة الجديدة
3. Commit التغييرات
4. Push إلى Branch
5. فتح Pull Request

## الترخيص

هذا المشروع مرخص تحت [MIT License](LICENSE)

## الدعم

للمساعدة أو الإبلاغ عن مشاكل:
- افتح Issue على GitHub
- راسل فريق الدعم

## الشكر

شكراً لاستخدام محرر قوالب الفواتير!

---

**الإصدار**: 1.0.0  
**تاريخ الإصدار**: 2025-10-25  
**المطور**: MiniMax Agent

</div>
