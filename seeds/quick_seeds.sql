-- Quick Seeds Script - تشغيل سريع
DELETE FROM digital_invoices WHERE user_id = '9d388672-bd58-4df5-8fdc-cbead2df0920';
DELETE FROM intermediaries WHERE user_id = '9d388672-bd58-4df5-8fdc-cbead2df0920';

DO $$
DECLARE
    int1 UUID := gen_random_uuid();
    int2 UUID := gen_random_uuid();
    int3 UUID := gen_random_uuid();
    int4 UUID := gen_random_uuid();
BEGIN
    INSERT INTO intermediaries (id, user_id, name, type, email, phone, initial_balance, current_balance, created_at, updated_at) VALUES
    (int1, '9d388672-bd58-4df5-8fdc-cbead2df0920', 'شركة الوساطة التجارية المتقدمة', 'intermediary', 'advanced.trading@broker.com', '+966551234567', 25000.00, 25000.00, NOW(), NOW()),
    (int2, '9d388672-bd58-4df5-8fdc-cbead2df0920', 'المؤسسة المالية للاستثمارات', 'financer', 'investments@finance.com', '+966552345678', 75000.00, 75000.00, NOW(), NOW()),
    (int3, '9d388672-bd58-4df5-8fdc-cbead2df0920', 'شركة البوابة الرقمية', 'intermediary', 'digital.gateway@portal.com', '+966553456789', 15000.00, 15000.00, NOW(), NOW()),
    (int4, '9d388672-bd58-4df5-8fdc-cbead2df0920', 'المجموعة التجارية الدولية', 'intermediary', 'international@trade.com', '+966554567890', 40000.00, 40000.00, NOW(), NOW());

    INSERT INTO digital_invoices (user_id, invoice_amount, vat_rate, vat_amount, total_amount, amount_without_vat, distribution_data, is_paid, created_at, updated_at) VALUES
    ('9d388672-bd58-4df5-8fdc-cbead2df0920', 100.00, 21.00, 21.00, 121.00, 100.00, jsonb_build_object('mainIntermediary', jsonb_build_object('id', int1, 'name', 'شركة الوساطة التجارية المتقدمة', 'percentage', 15.0, 'amount', 15.00), 'ourShare', jsonb_build_object('percentage', 25.0, 'amount', 25.00)), true, NOW(), NOW()),
    ('9d388672-bd58-4df5-8fdc-cbead2df0920', 250.00, 21.00, 52.50, 302.50, 250.00, jsonb_build_object('mainIntermediary', jsonb_build_object('id', int2, 'name', 'المؤسسة المالية للاستثمارات', 'percentage', 20.0, 'amount', 50.00), 'ourShare', jsonb_build_object('percentage', 30.0, 'amount', 75.00)), false, NOW(), NOW()),
    ('9d388672-bd58-4df5-8fdc-cbead2df0920', 500.00, 21.00, 105.00, 605.00, 500.00, jsonb_build_object('mainIntermediary', jsonb_build_object('id', int3, 'name', 'شركة البوابة الرقمية', 'percentage', 25.0, 'amount', 125.00), 'ourShare', jsonb_build_object('percentage', 35.0, 'amount', 175.00)), true, NOW(), NOW()),
    ('9d388672-bd58-4df5-8fdc-cbead2df0920', 750.00, 21.00, 157.50, 907.50, 750.00, jsonb_build_object('mainIntermediary', jsonb_build_object('id', int4, 'name', 'المجموعة التجارية الدولية', 'percentage', 18.0, 'amount', 135.00), 'ourShare', jsonb_build_object('percentage', 28.0, 'amount', 210.00)), false, NOW(), NOW()),
    ('9d388672-bd58-4df5-8fdc-cbead2df0920', 1000.00, 21.00, 210.00, 1210.00, 1000.00, jsonb_build_object('mainIntermediary', jsonb_build_object('id', int1, 'name', 'شركة الوساطة التجارية المتقدمة', 'percentage', 22.0, 'amount', 220.00), 'ourShare', jsonb_build_object('percentage', 32.0, 'amount', 320.00)), true, NOW(), NOW()),
    ('9d388672-bd58-4df5-8fdc-cbead2df0920', 1500.00, 21.00, 315.00, 1815.00, 1500.00, jsonb_build_object('mainIntermediary', jsonb_build_object('id', int2, 'name', 'المؤسسة المالية للاستثمارات', 'percentage', 19.0, 'amount', 285.00), 'ourShare', jsonb_build_object('percentage', 31.0, 'amount', 465.00)), false, NOW(), NOW()),
    ('9d388672-bd58-4df5-8fdc-cbead2df0920', 2000.00, 21.00, 420.00, 2420.00, 2000.00, jsonb_build_object('mainIntermediary', jsonb_build_object('id', int3, 'name', 'شركة البوابة الرقمية', 'percentage', 17.0, 'amount', 340.00), 'ourShare', jsonb_build_object('percentage', 38.0, 'amount', 760.00)), true, NOW(), NOW()),
    ('9d388672-bd58-4df5-8fdc-cbead2df0920', 2500.00, 21.00, 525.00, 3025.00, 2500.00, jsonb_build_object('mainIntermediary', jsonb_build_object('id', int4, 'name', 'المجموعة التجارية الدولية', 'percentage', 21.0, 'amount', 525.00), 'ourShare', jsonb_build_object('percentage', 29.0, 'amount', 725.00)), false, NOW(), NOW()),
    ('9d388672-bd58-4df5-8fdc-cbead2df0920', 3000.00, 21.00, 630.00, 3630.00, 3000.00, jsonb_build_object('mainIntermediary', jsonb_build_object('id', int1, 'name', 'شركة الوساطة التجارية المتقدمة', 'percentage', 16.0, 'amount', 480.00), 'ourShare', jsonb_build_object('percentage', 34.0, 'amount', 1020.00)), true, NOW(), NOW()),
    ('9d388672-bd58-4df5-8fdc-cbead2df0920', 3500.00, 21.00, 735.00, 4235.00, 3500.00, jsonb_build_object('mainIntermediary', jsonb_build_object('id', int2, 'name', 'المؤسسة المالية للاستثمارات', 'percentage', 23.0, 'amount', 805.00), 'ourShare', jsonb_build_object('percentage', 27.0, 'amount', 945.00)), false, NOW(), NOW()),
    ('9d388672-bd58-4df5-8fdc-cbead2df0920', 4000.00, 21.00, 840.00, 4840.00, 4000.00, jsonb_build_object('mainIntermediary', jsonb_build_object('id', int3, 'name', 'شركة البوابة الرقمية', 'percentage', 20.0, 'amount', 800.00), 'ourShare', jsonb_build_object('percentage', 36.0, 'amount', 1440.00)), true, NOW(), NOW()),
    ('9d388672-bd58-4df5-8fdc-cbead2df0920', 5000.00, 21.00, 1050.00, 6050.00, 5000.00, jsonb_build_object('mainIntermediary', jsonb_build_object('id', int4, 'name', 'المجموعة التجارية الدولية', 'percentage', 18.0, 'amount', 900.00), 'ourShare', jsonb_build_object('percentage', 33.0, 'amount', 1650.00)), false, NOW(), NOW());

    UPDATE intermediaries SET current_balance = initial_balance - COALESCE((
        SELECT SUM(jsonb_extract_path_text(di.distribution_data, 'mainIntermediary', 'amount')::numeric)
        FROM digital_invoices di
        WHERE jsonb_extract_path_text(di.distribution_data, 'mainIntermediary', 'id') = intermediaries.id::text
    ), 0);
END $$;

SELECT '✅ تم إنشاء البيانات التجريبية بنجاح!' as result;
SELECT COUNT(*) as intermediaries_count FROM intermediaries WHERE user_id = '9d388672-bd58-4df5-8fdc-cbead2df0920';
SELECT COUNT(*) as invoices_count, SUM(invoice_amount) as total_amount FROM digital_invoices WHERE user_id = '9d388672-bd58-4df5-8fdc-cbead2df0920';