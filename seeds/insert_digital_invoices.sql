-- Script لتوليد بيانات الفواتير الرقمية التجريبية
-- Table: digital_invoices

-- حذف البيانات السابقة (إذا وجدت)
DELETE FROM digital_invoices WHERE user_id = '9d388672-bd58-4df5-8fdc-cbead2df0920';

-- إدراج 12 فاتورة رقمية مع توزيع مختلف
-- التوزيع:
-- - مبالغ مختلفة: 100, 250, 500, 750, 1000, 1500, 2000, 2500, 3000, 3500, 4000, 5000
-- - حالات دفع مختلطة: مدفوعة وغير مدفوعة
-- - نسب توزيع مختلفة للوسطاء

-- الحصول على IDs الوسطاء
DO $$
DECLARE
    intermediary_1_id UUID := (SELECT id FROM intermediaries WHERE name = 'شركة الوساطة التجارية المتقدمة');
    intermediary_2_id UUID := (SELECT id FROM intermediaries WHERE name = 'المؤسسة المالية للاستثمارات');
    intermediary_3_id UUID := (SELECT id FROM intermediaries WHERE name = 'شركة البوابة الرقمية');
    intermediary_4_id UUID := (SELECT id FROM intermediaries WHERE name = 'المجموعة التجارية الدولية');
BEGIN
    -- فاتورة 1: 100 يورو - مدفوعة
    INSERT INTO digital_invoices (
        user_id, invoice_amount, vat_rate, vat_amount, total_amount, amount_without_vat,
        distribution_data, is_paid, created_at, updated_at
    ) VALUES (
        '9d388672-bd58-4df5-8fdc-cbead2df0920',
        100.00, 21.00, 21.00, 121.00, 100.00,
        jsonb_build_object(
            'mainIntermediary', jsonb_build_object(
                'id', intermediary_1_id,
                'name', 'شركة الوساطة التجارية المتقدمة',
                'percentage', 15.0,
                'amount', 15.00
            ),
            'ourShare', jsonb_build_object(
                'percentage', 25.0,
                'amount', 25.00
            ),
            'additionalIntermediaries', jsonb_build_array()
        ),
        true, NOW(), NOW()
    );

    -- فاتورة 2: 250 يورو - غير مدفوعة
    INSERT INTO digital_invoices (
        user_id, invoice_amount, vat_rate, vat_amount, total_amount, amount_without_vat,
        distribution_data, is_paid, created_at, updated_at
    ) VALUES (
        '9d388672-bd58-4df5-8fdc-cbead2df0920',
        250.00, 21.00, 52.50, 302.50, 250.00,
        jsonb_build_object(
            'mainIntermediary', jsonb_build_object(
                'id', intermediary_2_id,
                'name', 'المؤسسة المالية للاستثمارات',
                'percentage', 20.0,
                'amount', 50.00
            ),
            'ourShare', jsonb_build_object(
                'percentage', 30.0,
                'amount', 75.00
            ),
            'additionalIntermediaries', jsonb_build_array()
        ),
        false, NOW(), NOW()
    );

    -- فاتورة 3: 500 يورو - مدفوعة
    INSERT INTO digital_invoices (
        user_id, invoice_amount, vat_rate, vat_amount, total_amount, amount_without_vat,
        distribution_data, is_paid, created_at, updated_at
    ) VALUES (
        '9d388672-bd58-4df5-8fdc-cbead2df0920',
        500.00, 21.00, 105.00, 605.00, 500.00,
        jsonb_build_object(
            'mainIntermediary', jsonb_build_object(
                'id', intermediary_3_id,
                'name', 'شركة البوابة الرقمية',
                'percentage', 25.0,
                'amount', 125.00
            ),
            'ourShare', jsonb_build_object(
                'percentage', 35.0,
                'amount', 175.00
            ),
            'additionalIntermediaries', jsonb_build_array()
        ),
        true, NOW(), NOW()
    );

    -- فاتورة 4: 750 يورو - غير مدفوعة
    INSERT INTO digital_invoices (
        user_id, invoice_amount, vat_rate, vat_amount, total_amount, amount_without_vat,
        distribution_data, is_paid, created_at, updated_at
    ) VALUES (
        '9d388672-bd58-4df5-8fdc-cbead2df0920',
        750.00, 21.00, 157.50, 907.50, 750.00,
        jsonb_build_object(
            'mainIntermediary', jsonb_build_object(
                'id', intermediary_4_id,
                'name', 'المجموعة التجارية الدولية',
                'percentage', 18.0,
                'amount', 135.00
            ),
            'ourShare', jsonb_build_object(
                'percentage', 28.0,
                'amount', 210.00
            ),
            'additionalIntermediaries', jsonb_build_array()
        ),
        false, NOW(), NOW()
    );

    -- فاتورة 5: 1000 يورو - مدفوعة
    INSERT INTO digital_invoices (
        user_id, invoice_amount, vat_rate, vat_amount, total_amount, amount_without_vat,
        distribution_data, is_paid, created_at, updated_at
    ) VALUES (
        '9d388672-bd58-4df5-8fdc-cbead2df0920',
        1000.00, 21.00, 210.00, 1210.00, 1000.00,
        jsonb_build_object(
            'mainIntermediary', jsonb_build_object(
                'id', intermediary_1_id,
                'name', 'شركة الوساطة التجارية المتقدمة',
                'percentage', 22.0,
                'amount', 220.00
            ),
            'ourShare', jsonb_build_object(
                'percentage', 32.0,
                'amount', 320.00
            ),
            'additionalIntermediaries', jsonb_build_array()
        ),
        true, NOW(), NOW()
    );

    -- فاتورة 6: 1500 يورو - غير مدفوعة
    INSERT INTO digital_invoices (
        user_id, invoice_amount, vat_rate, vat_amount, total_amount, amount_without_vat,
        distribution_data, is_paid, created_at, updated_at
    ) VALUES (
        '9d388672-bd58-4df5-8fdc-cbead2df0920',
        1500.00, 21.00, 315.00, 1815.00, 1500.00,
        jsonb_build_object(
            'mainIntermediary', jsonb_build_object(
                'id', intermediary_2_id,
                'name', 'المؤسسة المالية للاستثمارات',
                'percentage', 19.0,
                'amount', 285.00
            ),
            'ourShare', jsonb_build_object(
                'percentage', 31.0,
                'amount', 465.00
            ),
            'additionalIntermediaries', jsonb_build_array()
        ),
        false, NOW(), NOW()
    );

    -- فاتورة 7: 2000 يورو - مدفوعة
    INSERT INTO digital_invoices (
        user_id, invoice_amount, vat_rate, vat_amount, total_amount, amount_without_vat,
        distribution_data, is_paid, created_at, updated_at
    ) VALUES (
        '9d388672-bd58-4df5-8fdc-cbead2df0920',
        2000.00, 21.00, 420.00, 2420.00, 2000.00,
        jsonb_build_object(
            'mainIntermediary', jsonb_build_object(
                'id', intermediary_3_id,
                'name', 'شركة البوابة الرقمية',
                'percentage', 17.0,
                'amount', 340.00
            ),
            'ourShare', jsonb_build_object(
                'percentage', 38.0,
                'amount', 760.00
            ),
            'additionalIntermediaries', jsonb_build_array()
        ),
        true, NOW(), NOW()
    );

    -- فاتورة 8: 2500 يورو - غير مدفوعة
    INSERT INTO digital_invoices (
        user_id, invoice_amount, vat_rate, vat_amount, total_amount, amount_without_vat,
        distribution_data, is_paid, created_at, updated_at
    ) VALUES (
        '9d388672-bd58-4df5-8fdc-cbead2df0920',
        2500.00, 21.00, 525.00, 3025.00, 2500.00,
        jsonb_build_object(
            'mainIntermediary', jsonb_build_object(
                'id', intermediary_4_id,
                'name', 'المجموعة التجارية الدولية',
                'percentage', 21.0,
                'amount', 525.00
            ),
            'ourShare', jsonb_build_object(
                'percentage', 29.0,
                'amount', 725.00
            ),
            'additionalIntermediaries', jsonb_build_array()
        ),
        false, NOW(), NOW()
    );

    -- فاتورة 9: 3000 يورو - مدفوعة
    INSERT INTO digital_invoices (
        user_id, invoice_amount, vat_rate, vat_amount, total_amount, amount_without_vat,
        distribution_data, is_paid, created_at, updated_at
    ) VALUES (
        '9d388672-bd58-4df5-8fdc-cbead2df0920',
        3000.00, 21.00, 630.00, 3630.00, 3000.00,
        jsonb_build_object(
            'mainIntermediary', jsonb_build_object(
                'id', intermediary_1_id,
                'name', 'شركة الوساطة التجارية المتقدمة',
                'percentage', 16.0,
                'amount', 480.00
            ),
            'ourShare', jsonb_build_object(
                'percentage', 34.0,
                'amount', 1020.00
            ),
            'additionalIntermediaries', jsonb_build_array()
        ),
        true, NOW(), NOW()
    );

    -- فاتورة 10: 3500 يورو - غير مدفوعة
    INSERT INTO digital_invoices (
        user_id, invoice_amount, vat_rate, vat_amount, total_amount, amount_without_vat,
        distribution_data, is_paid, created_at, updated_at
    ) VALUES (
        '9d388672-bd58-4df5-8fdc-cbead2df0920',
        3500.00, 21.00, 735.00, 4235.00, 3500.00,
        jsonb_build_object(
            'mainIntermediary', jsonb_build_object(
                'id', intermediary_2_id,
                'name', 'المؤسسة المالية للاستثمارات',
                'percentage', 23.0,
                'amount', 805.00
            ),
            'ourShare', jsonb_build_object(
                'percentage', 27.0,
                'amount', 945.00
            ),
            'additionalIntermediaries', jsonb_build_array()
        ),
        false, NOW(), NOW()
    );

    -- فاتورة 11: 4000 يورو - مدفوعة
    INSERT INTO digital_invoices (
        user_id, invoice_amount, vat_rate, vat_amount, total_amount, amount_without_vat,
        distribution_data, is_paid, created_at, updated_at
    ) VALUES (
        '9d388672-bd58-4df5-8fdc-cbead2df0920',
        4000.00, 21.00, 840.00, 4840.00, 4000.00,
        jsonb_build_object(
            'mainIntermediary', jsonb_build_object(
                'id', intermediary_3_id,
                'name', 'شركة البوابة الرقمية',
                'percentage', 20.0,
                'amount', 800.00
            ),
            'ourShare', jsonb_build_object(
                'percentage', 36.0,
                'amount', 1440.00
            ),
            'additionalIntermediaries', jsonb_build_array()
        ),
        true, NOW(), NOW()
    );

    -- فاتورة 12: 5000 يورو - غير مدفوعة
    INSERT INTO digital_invoices (
        user_id, invoice_amount, vat_rate, vat_amount, total_amount, amount_without_vat,
        distribution_data, is_paid, created_at, updated_at
    ) VALUES (
        '9d388672-bd58-4df5-8fdc-cbead2df0920',
        5000.00, 21.00, 1050.00, 6050.00, 5000.00,
        jsonb_build_object(
            'mainIntermediary', jsonb_build_object(
                'id', intermediary_4_id,
                'name', 'المجموعة التجارية الدولية',
                'percentage', 18.0,
                'amount', 900.00
            ),
            'ourShare', jsonb_build_object(
                'percentage', 33.0,
                'amount', 1650.00
            ),
            'additionalIntermediaries', jsonb_build_array()
        ),
        false, NOW(), NOW()
    );
END $$;

-- عرض ملخص الفواتير الرقمية
SELECT 'بيانات الفواتير الرقمية المضافة:' as info;
SELECT 
    invoice_amount,
    vat_amount,
    total_amount,
    is_paid,
    CASE 
        WHEN is_paid = true THEN 'مدفوعة'
        ELSE 'غير مدفوعة'
    END as payment_status,
    jsonb_extract_path_text(distribution_data, 'mainIntermediary', 'name') as main_intermediary,
    jsonb_extract_path_text(distribution_data, 'mainIntermediary', 'percentage')::numeric as intermediary_percentage,
    jsonb_extract_path_text(distribution_data, 'mainIntermediary', 'amount')::numeric as intermediary_amount
FROM digital_invoices 
WHERE user_id = '9d388672-bd58-4df5-8fdc-cbead2df0920'
ORDER BY invoice_amount;

-- إحصائيات شاملة
SELECT 'إحصائيات الفواتير:' as summary;
SELECT 
    COUNT(*) as total_invoices,
    COUNT(*) FILTER (WHERE is_paid = true) as paid_invoices,
    COUNT(*) FILTER (WHERE is_paid = false) as unpaid_invoices,
    ROUND(AVG(invoice_amount), 2) as avg_amount,
    MIN(invoice_amount) as min_amount,
    MAX(invoice_amount) as max_amount,
    SUM(invoice_amount) as total_amount,
    SUM(invoice_amount) FILTER (WHERE is_paid = true) as paid_amount,
    SUM(invoice_amount) FILTER (WHERE is_paid = false) as unpaid_amount
FROM digital_invoices 
WHERE user_id = '9d388672-bd58-4df5-8fdc-cbead2df0920';