# API الفواتير غير المدفوعة - تم الإنجاز ✅

## نظرة عامة
تم إنشاء API endpoint جديد لاسترجاع وتحليل الفواتير غير المدفوعة في النظام. يمكن الوصول إليه عبر المسار `/api/reports/unpaid-invoices`.

## المسار
```
POST /api/reports/unpaid-invoices
GET  /api/reports/unpaid-invoices
```

## الخصائص الرئيسية

### 1. جلب الفواتير غير المدفوعة
- يجلب جميع الفواتير من جدول `pdfInvoices` حيث `payment_status = 'unpaid'`
- يربط بيانات العميل من جدول `clients`
- يربط بيانات الشركة من جدول `companies`

### 2. حساب الإحصائيات
- **totalUnpaid**: إجمالي المبلغ المستحق
- **unpaidCount**: عدد الفواتير المستحقة  
- **overdue30**: المبلغ المتأخر أكثر من 30 يوم
- **overdue60**: المبلغ المتأخر أكثر من 60 يوم

### 3. تصنيف التأخير
- **current**: الفواتير المستحقة حالياً (أقل من 30 يوم)
- **30_days**: المتأخر 30-60 يوم
- **60_days**: المتأخر 60-90 يوم  
- **90_plus**: المتأخر أكثر من 90 يوم

### 4. التصفية المدعومة
- **التاريخ**: من تاريخ إلى تاريخ
- **العميل**: تصفية حسب معرف العميل
- **الشركة**: تصفية حسب معرف الشركة

## معاملات الطلب

### GET Request
```javascript
// بدون معاملات - يجلب جميع الفواتير غير المدفوعة
GET /api/reports/unpaid-invoices

// مع معاملات التصفية
GET /api/reports/unpaid-invoices?start_date=2024-01-01&end_date=2024-12-31&client_filter=client-id&company_filter=company-id
```

### POST Request
```javascript
POST /api/reports/unpaid-invoices
Content-Type: application/json

{
  "filters": {
    "start_date": "2024-01-01",
    "end_date": "2024-12-31", 
    "client_filter": "client-uuid-here",
    "company_filter": "company-uuid-here"
  }
}
```

## الاستجابة المتوقعة

### استجابة ناجحة
```json
{
  "success": true,
  "data": {
    "totalUnpaid": 25000.50,
    "unpaidCount": 12,
    "overdue30": 15000.25,
    "overdue60": 8000.00,
    "invoices": [
      {
        "id": "invoice-uuid",
        "invoice_number": "INV-2024-001",
        "client_name": "أحمد محمد",
        "client_company": "شركة النور للتجارة",
        "amount": 5000.00,
        "paid_amount": 0.00,
        "remaining_amount": 5000.00,
        "status": "unpaid",
        "due_date": "2024-03-15T00:00:00.000Z",
        "created_at": "2024-02-15T00:00:00.000Z",
        "overdue_days": 45,
        "overdue_category": "30_days"
      }
    ]
  },
  "message": "تم جلب بيانات الفواتير غير المدفوعة بنجاح"
}
```

### استجابة فارغة
```json
{
  "success": true,
  "data": {
    "totalUnpaid": 0,
    "unpaidCount": 0,
    "overdue30": 0,
    "overdue60": 0,
    "invoices": []
  },
  "message": "لا توجد فواتير غير مدفوعة في الفترة المحددة",
  "empty": true
}
```

### استجابة خطأ
```json
{
  "success": false,
  "error": {
    "code": "DATABASE_ERROR",
    "message": "حدث خطأ أثناء جلب بيانات الفواتير غير المدفوعة"
  }
}
```

## البيانات المستخدمة

### الجداول المستخدمة
1. **pdfInvoices**: جدول الفواتير الرئيسي
2. **clients**: بيانات العملاء  
3. **companies**: بيانات الشركات

### الحقول المستخدمة
- `pdfInvoices.payment_status`: حالة الدفع
- `pdfInvoices.total_amount`: إجمالي الفاتورة
- `pdfInvoices.paid_amount`: المبلغ المدفوع
- `pdfInvoices.invoice_number`: رقم الفاتورة
- `pdfInvoices.created_at`: تاريخ الإنشاء
- `clients.name`: اسم العميل
- `companies.name`: اسم الشركة

## معالجة الأخطاء
- **401**: غير مصرح بالوصول
- **500**: خطأ في قاعدة البيانات
- رسائل خطأ باللغة العربية

## المتطلبات التقنية
- Next.js API Routes
- Drizzle ORM مع PostgreSQL
- نظام المصادقة المدمج
- مكتبات Drizzle: `eq`, `and`, `gte`, `lte`, `desc`

## الاختبار
تم إنشاء ملف اختبار `/workspace/test-unpaid-invoices-api.js` يحتوي على أمثلة لاستخدام API.

## ملاحظات إضافية
- يدعم المصادقة المطلوبة
- يحسب التأخير بالأيام من تاريخ الاستحقاق
- يرتب النتائج حسب تاريخ الإنشاء (الأحدث أولاً)
- متوافق مع نظام التصدير الموجود في `/api/reports/unpaid-invoices/export`

---
**تم الإنجاز في**: 2025-10-26  
**المسار**: `/src/app/api/reports/unpaid-invoices/route.ts`