-- Script لتحديث أرصدة الوسطاء بناءً على الفواتير المضافة
-- Table: intermediaries (تحديث current_balance)

-- تحديث أرصدة الوسطاء بناءً على مبالغ التوزيع
UPDATE intermediaries 
SET current_balance = initial_balance - total_intermediary_amount
FROM (
    SELECT 
        i.id,
        COALESCE(SUM(
            jsonb_extract_path_text(di.distribution_data, 'mainIntermediary', 'amount')::numeric
        ), 0) as total_intermediary_amount
    FROM intermediaries i
    LEFT JOIN digital_invoices di ON jsonb_extract_path_text(di.distribution_data, 'mainIntermediary', 'id') = i.id::text
    WHERE i.user_id = '9d388672-bd58-4df5-8fdc-cbead2df0920'
    GROUP BY i.id
) intermediary_calculations
WHERE intermediaries.id = intermediary_calculations.id
AND intermediaries.user_id = '9d388672-bd58-4df5-8fdc-cbead2df0920';

-- عرض تقرير شامل للأرصدة والتوزيعات
SELECT 'تقرير أرصدة الوسطاء بعد تحديث الفواتير:' as report;

SELECT 
    i.name as intermediary_name,
    i.type,
    i.initial_balance,
    COALESCE(SUM(
        jsonb_extract_path_text(di.distribution_data, 'mainIntermediary', 'amount')::numeric
    ), 0) as total_distributed_amount,
    i.current_balance,
    COUNT(di.id) as number_of_invoices,
    ROUND(AVG(jsonb_extract_path_text(di.distribution_data, 'mainIntermediary', 'amount')::numeric), 2) as avg_distribution
FROM intermediaries i
LEFT JOIN digital_invoices di ON jsonb_extract_path_text(di.distribution_data, 'mainIntermediary', 'id') = i.id::text
WHERE i.user_id = '9d388672-bd58-4df5-8fdc-cbead2df0920'
GROUP BY i.id, i.name, i.type, i.initial_balance, i.current_balance
ORDER BY i.name;

-- تقرير مفصل لكل فاتورة
SELECT 'تقرير مفصل للفواتير وتوزيعات الوساطة:' as detailed_report;

SELECT 
    di.invoice_amount,
    di.total_amount,
    di.is_paid,
    CASE 
        WHEN di.is_paid = true THEN 'مدفوعة'
        ELSE 'غير مدفوعة'
    END as payment_status,
    jsonb_extract_path_text(di.distribution_data, 'mainIntermediary', 'name') as intermediary_name,
    jsonb_extract_path_text(di.distribution_data, 'mainIntermediary', 'percentage')::numeric as intermediary_percentage,
    jsonb_extract_path_text(di.distribution_data, 'mainIntermediary', 'amount')::numeric as intermediary_amount,
    jsonb_extract_path_text(di.distribution_data, 'ourShare', 'percentage')::numeric as our_percentage,
    jsonb_extract_path_text(di.distribution_data, 'ourShare', 'amount')::numeric as our_amount
FROM digital_invoices di
WHERE di.user_id = '9d388672-bd58-4df5-8fdc-cbead2df0920'
ORDER BY di.invoice_amount;

-- إحصائيات مقارنة بين المدفوع وغير المدفوع
SELECT 'مقارنة بين الفواتير المدفوعة وغير المدفوعة:' as comparison;

SELECT 
    CASE 
        WHEN is_paid = true THEN 'مدفوعة'
        ELSE 'غير مدفوعة'
    END as payment_status,
    COUNT(*) as count,
    SUM(invoice_amount) as total_amount,
    SUM(total_amount) as total_with_vat,
    ROUND(AVG(invoice_amount), 2) as avg_amount,
    MIN(invoice_amount) as min_amount,
    MAX(invoice_amount) as max_amount,
    SUM(jsonb_extract_path_text(distribution_data, 'mainIntermediary', 'amount')::numeric) as total_intermediary_amount,
    SUM(jsonb_extract_path_text(distribution_data, 'ourShare', 'amount')::numeric) as total_our_amount
FROM digital_invoices 
WHERE user_id = '9d388672-bd58-4df5-8fdc-cbead2df0920'
GROUP BY is_paid
ORDER BY is_paid;