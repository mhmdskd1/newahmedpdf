-- Test Query للتحقق من صحة البيانات المولدة
-- اختبار البيانات التجريبية

-- 1. التحقق من الوسطاء
SELECT '=== اختبار الوسطاء ===' as test_section;
SELECT 
    COUNT(*) as total_intermediaries,
    COUNT(*) FILTER (WHERE type = 'intermediary') as pure_intermediaries,
    COUNT(*) FILTER (WHERE type = 'financer') as financiers,
    SUM(initial_balance) as total_initial_balance,
    SUM(current_balance) as total_current_balance
FROM intermediaries 
WHERE user_id = '9d388672-bd58-4df5-8fdc-cbead2df0920';

-- 2. التحقق من الفواتير
SELECT '=== اختبار الفواتير الرقمية ===' as test_section;
SELECT 
    COUNT(*) as total_invoices,
    COUNT(*) FILTER (WHERE is_paid = true) as paid_invoices,
    COUNT(*) FILTER (WHERE is_paid = false) as unpaid_invoices,
    SUM(invoice_amount) as total_amount,
    SUM(vat_amount) as total_vat,
    SUM(total_amount) as grand_total,
    ROUND(AVG(invoice_amount), 2) as avg_amount
FROM digital_invoices 
WHERE user_id = '9d388672-bd58-4df5-8fdc-cbead2df0920';

-- 3. التحقق من توزيع المبالغ
SELECT '=== اختبار توزيع المبالغ ===' as test_section;
SELECT 
    jsonb_extract_path_text(distribution_data, 'mainIntermediary', 'name') as intermediary_name,
    COUNT(*) as invoice_count,
    SUM(jsonb_extract_path_text(distribution_data, 'mainIntermediary', 'amount')::numeric) as total_intermediary_amount,
    SUM(jsonb_extract_path_text(distribution_data, 'ourShare', 'amount')::numeric) as total_company_amount,
    ROUND(AVG(jsonb_extract_path_text(distribution_data, 'mainIntermediary', 'percentage')::numeric), 2) as avg_intermediary_percentage
FROM digital_invoices 
WHERE user_id = '9d388672-bd58-4df5-8fdc-cbead2df0920'
GROUP BY jsonb_extract_path_text(distribution_data, 'mainIntermediary', 'name')
ORDER BY total_intermediary_amount DESC;

-- 4. التحقق من صحة الأرصدة
SELECT '=== اختبار أرصدة الوسطاء ===' as test_section;
SELECT 
    i.name,
    i.initial_balance,
    i.current_balance,
    (i.initial_balance - i.current_balance) as distributed_amount,
    CASE 
        WHEN i.current_balance < i.initial_balance THEN '✅ صحيح'
        ELSE '⚠️ مشكلة'
    END as balance_status
FROM intermediaries i
WHERE i.user_id = '9d388672-bd58-4df5-8fdc-cbead2df0920';

-- 5. اختبار البيانات المفقودة
SELECT '=== اختبار البيانات المفقودة ===' as test_section;
SELECT 
    'Intermediaries with NULL user_id' as issue,
    COUNT(*) as count
FROM intermediaries 
WHERE user_id IS NULL
UNION ALL
SELECT 
    'DigitalInvoices with NULL user_id' as issue,
    COUNT(*) as count
FROM digital_invoices 
WHERE user_id IS NULL
UNION ALL
SELECT 
    'DigitalInvoices with NULL distribution' as issue,
    COUNT(*) as count
FROM digital_invoices 
WHERE distribution_data IS NULL;

-- 6. اختبار اتساق البيانات
SELECT '=== اختبار اتساق البيانات ===' as test_section;
SELECT 
    'Total invoice amounts' as metric,
    SUM(invoice_amount) as value
FROM digital_invoices 
WHERE user_id = '9d388672-bd58-4df5-8fdc-cbead2df0920'
UNION ALL
SELECT 
    'Total intermediary distributions' as metric,
    SUM(jsonb_extract_path_text(distribution_data, 'mainIntermediary', 'amount')::numeric) as value
FROM digital_invoices 
WHERE user_id = '9d388672-bd58-4df5-8fdc-cbead2df0920'
UNION ALL
SELECT 
    'Total company shares' as metric,
    SUM(jsonb_extract_path_text(distribution_data, 'ourShare', 'amount')::numeric) as value
FROM digital_invoices 
WHERE user_id = '9d388672-bd58-4df5-8fdc-cbead2df0920';

-- 7. ملخص النتائج
SELECT '=== ملخص نتائج الاختبار ===' as test_summary;
SELECT 
    CASE 
        WHEN COUNT(*) = 4 THEN '✅ الوسطاء: صحيح (4 وسطاء)'
        ELSE '❌ الوسطاء: مشكلة'
    END as intermediaries_status,
    CASE 
        WHEN COUNT(*) = 12 THEN '✅ الفواتير: صحيح (12 فاتورة)'
        ELSE '❌ الفواتير: مشكلة'
    END as invoices_status,
    CASE 
        WHEN SUM(CASE WHEN is_paid = true THEN 1 ELSE 0 END) = 6 
         AND SUM(CASE WHEN is_paid = false THEN 1 ELSE 0 END) = 6 
        THEN '✅ حالات الدفع: صحيح (6 مدفوعة + 6 غير مدفوعة)'
        ELSE '❌ حالات الدفع: مشكلة'
    END as payment_status,
    CASE 
        WHEN COUNT(*) FILTER (WHERE amount_without_vat * 1.21 = total_amount) = 12 
        THEN '✅ حساب الضريبة: صحيح'
        ELSE '❌ حساب الضريبة: مشكلة'
    END as vat_status
FROM digital_invoices 
WHERE user_id = '9d388672-bd58-4df5-8fdc-cbead2df0920';