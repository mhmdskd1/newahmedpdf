# API الأرباح الخاصة بالشركة - Company Profits API

## نظرة عامة
API لتسجيل وعرض بيانات الأرباح الخاصة بالشركة مع إمكانية التصفية حسب التاريخ وإجراء حسابات شاملة للإيرادات والمصاريف والأرباح.

## المسار
```
GET /api/reports/company-profits
```

## المعلمات (Query Parameters)

| المعلمة | النوع | مطلوب | الوصف | مثال |
|---------|------|-------|--------|------|
| `startDate` | string | لا | تاريخ البداية للتصفية (ISO date format) | `2024-01-01` |
| `endDate` | string | لا | تاريخ النهاية للتصفية (ISO date format) | `2024-12-31` |
| `companyId` | string | لا | معرف الشركة للتصفية (اختياري) | `uuid-here` |

## الرد (Response)

### Success Response (200 OK)
```json
{
  "success": true,
  "data": {
    "totalRevenue": 125000.50,
    "totalExpenses": 45000.25,
    "totalTransfers": 15000.00,
    "netProfit": 65000.25,
    "totalInvoices": 45,
    "monthlyProfits": [
      {
        "month": "يناير",
        "year": 2024,
        "revenue": 25000.00,
        "expenses": 8000.00,
        "transfers": 2000.00,
        "netProfit": 15000.00,
        "invoiceCount": 8
      }
    ],
    "topClients": [
      {
        "clientId": "uuid-1",
        "clientName": "شركة النجاح للتجارة",
        "totalRevenue": 35000.00,
        "invoiceCount": 12,
        "avgInvoiceAmount": 2916.67
      }
    ],
    "profitDistribution": {
      "pdfInvoices": {
        "count": 30,
        "revenue": 85000.00,
        "percentage": 68.0
      },
      "digitalInvoices": {
        "count": 15,
        "revenue": 40000.00,
        "percentage": 32.0
      }
    },
    "summary": {
      "period": "من 01/01/2024 إلى 31/12/2024",
      "hasData": true,
      "message": "تم جلب بيانات الأرباح بنجاح"
    }
  },
  "message": "تم جلب بيانات الأرباح بنجاح"
}
```

### Error Response (500 Internal Server Error)
```json
{
  "success": false,
  "message": "خطأ في جلب بيانات الأرباح",
  "error": "تفاصيل الخطأ في بيئة التطوير"
}
```

## الحسابات

### 1. إجمالي الإيرادات (Total Revenue)
- يجمع من `pdfInvoices.totalAmount`
- يجمع من `digitalInvoices.totalAmount`
- تطبيق التصفية حسب التاريخ إن وُجدت

### 2. إجمالي المصاريف (Total Expenses)
- يجمع من `expenses.amount`
- تطبيق التصفية حسب التاريخ إن وُجدت

### 3. التحويلات (Transfers)
- يجمع من `companyTransfers.amount`
- يجب أن تكون حالة التحويل `completed`
- تطبيق التصفية حسب التاريخ إن وُجدت

### 4. صافي الربح (Net Profit)
```javascript
netProfit = totalRevenue - totalExpenses - totalTransfers
```

### 5. الأرباح الشهرية (Monthly Profits)
- تعرض آخر 12 شهر افتراضياً
- تعرض إيرادات، مصاريف، تحويلات، وصافي ربح لكل شهر
- تعرض عدد الفواتير لكل شهر

### 6. أفضل العملاء (Top Clients)
- يعرض أفضل 10 عملاء حسب الإيرادات
- يعرض إجمالي الإيرادات وعدد الفواتير ومتوسط قيمة الفاتورة
- من الجدول `pdfInvoices` مع ربط مع `clients`

### 7. توزيع الأرباح (Profit Distribution)
- نسبة الفواتير PDF مقابل الرقمية
- النسب المئوية لكل نوع

## التصفية حسب التاريخ

### بدون تصفية
```
GET /api/reports/company-profits
```
- يُظهر جميع البيانات

### تصفية بفترة محددة
```
GET /api/reports/company-profits?startDate=2024-01-01&endDate=2024-12-31
```

### تصفية من تاريخ البداية فقط
```
GET /api/reports/company-profits?startDate=2024-01-01
```

### تصفية حتى تاريخ النهاية
```
GET /api/reports/company-profits?endDate=2024-12-31
```

## الجداول المستخدمة

1. **pdfInvoices** - الفواتير PDF
   - `totalAmount` - إجمالي قيمة الفاتورة
   - `createdAt` - تاريخ الإنشاء للتصفية

2. **digitalInvoices** - الفواتير الرقمية
   - `totalAmount` - إجمالي قيمة الفاتورة
   - `createdAt` - تاريخ الإنشاء للتصفية

3. **expenses** - المصاريف
   - `amount` - قيمة المصروف
   - `createdAt` - تاريخ الإنشاء للتصفية

4. **companyTransfers** - التحويلات بين الشركات
   - `amount` - قيمة التحويل
   - `status` - يجب أن تكون 'completed'
   - `createdAt` - تاريخ الإنشاء للتصفية

5. **clients** - العملاء
   - `name` - اسم العميل
   - للربط مع الفواتير في حساب أفضل العملاء

## الصلاحيات المطلوبة

- يجب أن يكون المستخدم مسجل دخول
- يجب أن يكون له صلاحية `view_reports`
- يتم التحقق من الصلاحية عبر `requirePermission('view_reports')`

## معالجة الأخطاء

### الحالات التي قد تسبب خطأ:
1. مشكلة في قاعدة البيانات
2. خطأ في استعلام SQL
3. مشكلة في الاتصال بقاعدة البيانات
4. تصفية بتاريخ غير صالح

### رسالة الخطأ:
```json
{
  "success": false,
  "message": "خطأ في جلب بيانات الأرباح",
  "error": "تفاصيل الخطأ (في بيئة التطوير فقط)"
}
```

## ملاحظات مهمة

1. **الأداء**: API يُظهر بيانات شاملة وقد يستغرق وقتاً في الاستجابة عند وجود كمية كبيرة من البيانات
2. **التنسيق**: جميع المبالغ تُعرض كأرقام عشرية
3. **التوقيت**: يستخدم التوقيت المحلي للنظام
4. **الوحدة**: جميع المبالغ بالريال السعودي (افتراضي)
5. **التصفية**: جميع التواريخ بتنسيق ISO (YYYY-MM-DD)

## أمثلة على الاستخدام

### Frontend - JavaScript
```javascript
// جلب جميع البيانات
const response = await fetch('/api/reports/company-profits');
const data = await response.json();

// جلب بيانات فترة محددة
const response = await fetch('/api/reports/company-profits?startDate=2024-01-01&endDate=2024-12-31');
const data = await response.json();

// عرض البيانات
if (data.success) {
  console.log('إجمالي الإيرادات:', data.data.totalRevenue);
  console.log('صافي الربح:', data.data.netProfit);
  console.log('أفضل العملاء:', data.data.topClients);
} else {
  console.error('خطأ:', data.message);
}
```

### Frontend - React
```tsx
import React, { useState, useEffect } from 'react';

interface ProfitsData {
  totalRevenue: number;
  totalExpenses: number;
  totalTransfers: number;
  netProfit: number;
  totalInvoices: number;
  monthlyProfits: any[];
  topClients: any[];
  profitDistribution: any;
}

const CompanyProfits: React.FC = () => {
  const [data, setData] = useState<ProfitsData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const response = await fetch('/api/reports/company-profits?startDate=2024-01-01&endDate=2024-12-31');
        const result = await response.json();
        if (result.success) {
          setData(result.data);
        }
      } catch (error) {
        console.error('Error fetching profits:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  if (loading) return <div>جاري التحميل...</div>;
  if (!data) return <div>لا توجد بيانات</div>;

  return (
    <div className="profit-report">
      <h2>تقرير الأرباح</h2>
      <div className="summary-cards">
        <div className="card">
          <h3>إجمالي الإيرادات</h3>
          <span>{data.totalRevenue.toLocaleString('ar-SA')} ر.س</span>
        </div>
        <div className="card">
          <h3>صافي الربح</h3>
          <span>{data.netProfit.toLocaleString('ar-SA')} ر.س</span>
        </div>
      </div>
    </div>
  );
};

export default CompanyProfits;
```