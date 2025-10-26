# API الموظفين - Employee Management API

هذا المجلد يحتوي على API endpoints شاملة لإدارة الموظفين في النظام.

## نظرة عامة

توفر هذه API مجموعة كاملة من العمليات لإدارة الموظفين بما في ذلك:
- إنشاء الموظفين الجدد
- جلب قائمة الموظفين
- تحديث بيانات الموظفين
- إدارة الصلاحيات
- تفعيل/تعطيل الموظفين
- حذف الموظفين

## هيكل قاعدة البيانات

API الموظفين يستخدم جدول `users` الموجود في قاعدة البيانات. هيكل البيانات:

```typescript
interface User {
  id: string;
  username: string;
  email: string;
  password: string; // مشفرة بـ bcrypt
  fullName: string;
  role: 'admin' | 'employee';
  permissions: string[];
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}
```

## API Endpoints

### 1. جلب جميع الموظفين - GET /api/employees

جلب قائمة الموظفين مع إمكانية الفلترة والتصفح.

**المعاملات الاختيارية:**
- `page` (افتراضي: 1) - رقم الصفحة
- `limit` (افتراضي: 10) - عدد العناصر في الصفحة
- `search` - البحث في الاسم أو البريد الإلكتروني أو اسم المستخدم
- `role` - فلترة حسب الدور ('admin' أو 'employee')
- `status` - فلترة حسب الحالة ('active' أو 'inactive')

**الاستجابة:**
```json
{
  "success": true,
  "data": {
    "employees": [...],
    "pagination": {
      "page": 1,
      "limit": 10,
      "total": 25,
      "pages": 3,
      "hasNext": true,
      "hasPrev": false
    },
    "stats": {
      "total": 25,
      "active": 20,
      "inactive": 5,
      "admins": 3,
      "employees": 22
    }
  }
}
```

**مثال الطلب:**
```bash
GET /api/employees?page=1&limit=10&search=أحمد&role=admin&status=active
```

### 2. إنشاء موظف جديد - POST /api/employees

إنشاء حساب موظف جديد مع تشفير كلمة المرور.

**البيانات المطلوبة:**
```json
{
  "username": "ahmed.admin",
  "email": "ahmed@company.com",
  "password": "securepassword123",
  "fullName": "أحمد محمد الإداري",
  "role": "admin",
  "permissions": ["manage_invoices", "view_reports"]
}
```

**التحققات:**
- التحقق من البيانات المطلوبة
- التحقق من صحة البريد الإلكتروني
- التحقق من قوة كلمة المرور (8 أحرف كحد أدنى)
- التحقق من عدم تكرار اسم المستخدم أو البريد الإلكتروني
- تشفير كلمة المرور باستخدام bcrypt

**الصلاحيات المتاحة:**
- `system_settings` - إعدادات النظام
- `manage_users` - إدارة المستخدمين
- `view_reports` - عرض التقارير
- `manage_companies` - إدارة الشركات
- `manage_clients` - إدارة العملاء
- `manage_invoices` - إدارة الفواتير
- `manage_finance` - إدارة المالية
- `manage_employees` - إدارة الموظفين
- `view_dashboard` - عرض لوحة التحكم
- `view_own_reports` - عرض التقارير الشخصية
- `create_invoices` - إنشاء فواتير
- `edit_invoices` - تعديل فواتير
- `delete_invoices` - حذف فواتير
- `view_invoices` - عرض فواتير
- `send_invoices` - إرسال فواتير
- `manage_payments` - إدارة المدفوعات
- `view_payments` - عرض المدفوعات
- `manage_expenses` - إدارة المصروفات
- `view_expenses` - عرض المصروفات
- `manage_intermediaries` - إدارة الوسطاء
- `view_intermediaries` - عرض الوسطاء
- `manage_company_fund` - إدارة صندوق الشركة
- `view_company_fund` - عرض صندوق الشركة
- `export_data` - تصدير البيانات
- `print_reports` - طباعة التقارير

### 3. جلب موظف واحد - GET /api/employees/[id]

جلب بيانات موظف محدد بالمعرف.

**الاستجابة:**
```json
{
  "success": true,
  "data": {
    "id": "9d388672-bd58-4df5-8fdc-cbead2df0920",
    "username": "admin",
    "email": "admin@system.com",
    "fullName": "مدير النظام",
    "role": "admin",
    "permissions": ["system_settings", "manage_users"],
    "isActive": true,
    "createdAt": "2025-10-19T17:59:11.597Z",
    "updatedAt": "2025-10-19T17:59:11.597Z"
  }
}
```

### 4. تحديث موظف - PUT /api/employees/[id]

تحديث بيانات موظف محدد. يمكن تحديث:
- اسم المستخدم
- البريد الإلكتروني
- الاسم الكامل
- الدور
- الحالة (نشط/معطل)
- الصلاحيات
- كلمة المرور (اختياري)

**البيانات القابلة للتحديث:**
```json
{
  "username": "new.username",
  "email": "new@email.com",
  "fullName": "اسم جديد",
  "role": "employee",
  "isActive": false,
  "permissions": ["view_invoices", "create_invoices"],
  "password": "newpassword123" // اختياري
}
```

**التحققات:**
- التحقق من وجود الموظف
- التحقق من عدم تكرار اسم المستخدم أو البريد الإلكتروني
- التحقق من صحة البيانات
- تشفير كلمة المرور الجديدة إذا تم توفيرها

### 5. تحديث صلاحيات موظف - PATCH /api/employees/[id]/permissions

تحديث صلاحيات موظف محدد.

**البيانات المطلوبة:**
```json
{
  "permissions": [
    "manage_invoices",
    "view_reports",
    "create_invoices"
  ]
}
```

**التحققات:**
- التحقق من وجود الموظف
- التحقق من صحة الصلاحيات (يجب أن تكون من القائمة المعتمدة)
- منع حذف آخر مدير نشط

### 6. تفعيل/تعطيل موظف - PATCH /api/employees/[id]/status

تفعيل أو تعطيل موظف محدد.

**البيانات المطلوبة:**
```json
{
  "isActive": false // أو true للتفعيل
}
```

**التحققات:**
- التحقق من وجود الموظف
- منع تعطيل آخر مدير نشط في النظام

### 7. حذف موظف - DELETE /api/employees/[id]

حذف موظف محدد من النظام.

**التحققات:**
- التحقق من وجود الموظف
- منع حذف آخر مدير نشط في النظام

## رسائل الخطأ

جميع endpoints ترجع رسائل خطأ موحدة:

```json
{
  "success": false,
  "error": "رسالة الخطأ باللغة العربية"
}
```

**أكواد الحالة:**
- `200` - نجح الطلب
- `201` - تم إنشاء المورد بنجاح
- `400` - طلب غير صحيح (بيانات مفقودة أو غير صحيحة)
- `404` - المورد غير موجود
- `409` - تضارب في البيانات (اسم مستخدم أو بريد إلكتروني موجود)
- `500` - خطأ داخلي في الخادم

## أمثلة الاستخدام

### إنشاء موظف جديد:
```bash
curl -X POST http://localhost:3000/api/employees \
  -H "Content-Type: application/json" \
  -d '{
    "username": "sara.employee",
    "email": "sara@company.com",
    "password": "securepass123",
    "fullName": "سارة خالد الموظفة",
    "role": "employee",
    "permissions": ["view_invoices", "create_invoices"]
  }'
```

### تحديث صلاحيات موظف:
```bash
curl -X PATCH http://localhost:3000/api/employees/[ID]/permissions \
  -H "Content-Type: application/json" \
  -d '{
    "permissions": ["view_invoices", "create_invoices", "edit_invoices"]
  }'
```

### تعطيل موظف:
```bash
curl -X PATCH http://localhost:3000/api/employees/[ID]/status \
  -H "Content-Type: application/json" \
  -d '{"isActive": false}'
```

## ملاحظات أمنية

1. **تشفير كلمات المرور:** جميع كلمات المرور يتم تشفيرها باستخدام bcrypt
2. **منع حذف المدير الأخير:** النظام يمنع حذف آخر مدير نشط
3. **منع تعطيل المدير الأخير:** النظام يمنع تعطيل آخر مدير نشط
4. **التحقق من البيانات:** جميع البيانات يتم التحقق منها قبل المعالجة
5. **منع التكرار:** لا يمكن إنشاء مستخدمين بنفس اسم المستخدم أو البريد الإلكتروني

## الأذونات المطلوبة

لتنفيذ هذه العمليات، يجب أن يكون المستخدم الحالي:
- مدير نظام لديه صلاحية `manage_employees`
- أو المدير العام للنظام

## التحديثات المستقبلية

- إضافة نظام المصادقة JWT
- إضافة سجل عمليات الموظفين (Audit Log)
- إضافة إشعارات البريد الإلكتروني عند إنشاء موظف جديد
- إضافة التحقق الثنائي (2FA)
- إضافة محدودية عدد محاولات تسجيل الدخول
- إضافة استرداد كلمة المرور عبر البريد الإلكتروني