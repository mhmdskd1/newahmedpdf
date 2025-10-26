#!/bin/bash
# =========================================
# Script لتشغيل البيانات التجريبية
# تشغيل تلقائي لجميع الـ SQL scripts
# =========================================

echo "========================================="
echo "تشغيل البيانات التجريبية للنظام المالي"
echo "========================================="

# التحقق من وجود psql
if ! command -v psql &> /dev/null; then
    echo "خطأ: psql غير مثبت أو غير متوفر في PATH"
    exit 1
fi

# طلب معاملات الاتصال
echo "يرجى إدخال معاملات قاعدة البيانات:"
read -p "اسم المستخدم (Database Username): " DB_USER
read -s -p "كلمة المرور (Database Password): " DB_PASSWORD
echo
read -p "اسم قاعدة البيانات (Database Name): " DB_NAME
read -p "المضيف (Host) [localhost]: " DB_HOST
DB_HOST=${DB_HOST:-localhost}
read -p "المنفذ (Port) [5432]: " DB_PORT
DB_PORT=${DB_PORT:-5432}

echo
echo "بدء تشغيل البيانات التجريبية..."
echo "المضيف: $DB_HOST"
echo "المنفذ: $DB_PORT"
echo "قاعدة البيانات: $DB_NAME"
echo "المستخدم: $DB_USER"
echo

# تشغيل الـ scripts بالتسلسل
echo "1. تشغيل script إضافة الوسطاء..."
PGPASSWORD=$DB_PASSWORD psql -h $DB_HOST -p $DB_PORT -U $DB_USER -d $DB_NAME -f insert_intermediaries.sql

if [ $? -eq 0 ]; then
    echo "✅ تم تشغيل script الوسطاء بنجاح"
else
    echo "❌ خطأ في تشغيل script الوسطاء"
    exit 1
fi

echo
echo "2. تشغيل script إضافة الفواتير الرقمية..."
PGPASSWORD=$DB_PASSWORD psql -h $DB_HOST -p $DB_PORT -U $DB_USER -d $DB_NAME -f insert_digital_invoices.sql

if [ $? -eq 0 ]; then
    echo "✅ تم تشغيل script الفواتير الرقمية بنجاح"
else
    echo "❌ خطأ في تشغيل script الفواتير الرقمية"
    exit 1
fi

echo
echo "3. تشغيل script تحديث أرصدة الوسطاء..."
PGPASSWORD=$DB_PASSWORD psql -h $DB_HOST -p $DB_PORT -U $DB_USER -d $DB_NAME -f update_intermediary_balances.sql

if [ $? -eq 0 ]; then
    echo "✅ تم تشغيل script تحديث الأرصدة بنجاح"
else
    echo "❌ خطأ في تشغيل script تحديث الأرصدة"
    exit 1
fi

echo
echo "========================================="
echo "✅ تم تشغيل جميع البيانات التجريبية بنجاح!"
echo "========================================="
echo
echo "البيانات المولدة:"
echo "- 4 وسطاء مختلفين"
echo "- 12 فاتورة رقمية"
echo "- مبالغ من 100 إلى 5000 يورو"
echo "- 6 فواتير مدفوعة + 6 غير مدفوعة"
echo
echo "للتحقق من النتائج، قم بتشغيل:"
echo "SELECT * FROM intermediaries WHERE user_id = '9d388672-bd58-4df5-8fdc-cbead2df0920';"
echo "SELECT * FROM digital_invoices WHERE user_id = '9d388672-bd58-4df5-8fdc-cbead2df0920';"
echo

# تشغيل الاستعلامات للتحقق
echo "4. تشغيل استعلامات التحقق..."
PGPASSWORD=$DB_PASSWORD psql -h $DB_HOST -p $DB_PORT -U $DB_USER -d $DB_NAME -c "
SELECT 'تقرير الوسطاء:' as info;
SELECT name, type, initial_balance, current_balance FROM intermediaries WHERE user_id = '9d388672-bd58-4df5-8fdc-cbead2df0920';

SELECT 'تقرير الفواتير:' as info;
SELECT 
    COUNT(*) as total,
    COUNT(*) FILTER (WHERE is_paid = true) as paid,
    COUNT(*) FILTER (WHERE is_paid = false) as unpaid,
    SUM(invoice_amount) as total_amount
FROM digital_invoices 
WHERE user_id = '9d388672-bd58-4df5-8fdc-cbead2df0920';
"