-- Script لتوليد بيانات الوسطاء التجريبية
-- Table: intermediaries

-- حذف البيانات السابقة (إذا وجدت)
DELETE FROM intermediaries WHERE user_id = '9d388672-bd58-4df5-8fdc-cbead2df0920';

-- إدراج 4 وسطاء مختلفين
INSERT INTO intermediaries (
    id, 
    user_id, 
    name, 
    type, 
    email, 
    phone, 
    initial_balance, 
    current_balance, 
    notes, 
    created_at, 
    updated_at
) VALUES 
(
    gen_random_uuid(),
    '9d388672-bd58-4df5-8fdc-cbead2df0920',
    'شركة الوساطة التجارية المتقدمة',
    'intermediary',
    'advanced.trading@broker.com',
    '+966551234567',
    25000.00,
    23500.00,
    'وسيط تجاري متخصص في التجارة الإلكترونية',
    NOW(),
    NOW()
),
(
    gen_random_uuid(),
    '9d388672-bd58-4df5-8fdc-cbead2df0920',
    'المؤسسة المالية للاستثمارات',
    'financer',
    'investments@finance.com',
    '+966552345678',
    75000.00,
    68500.00,
    'مؤسسة مالية متخصصة في التمويل والاستثمارات',
    NOW(),
    NOW()
),
(
    gen_random_uuid(),
    '9d388672-bd58-4df5-8fdc-cbead2df0920',
    'شركة البوابة الرقمية',
    'intermediary',
    'digital.gateway@portal.com',
    '+966553456789',
    15000.00,
    12800.00,
    'وسيط رقمي متخصص في الخدمات الإلكترونية',
    NOW(),
    NOW()
),
(
    gen_random_uuid(),
    '9d388672-bd58-4df5-8fdc-cbead2df0920',
    'المجموعة التجارية الدولية',
    'intermediary',
    'international@trade.com',
    '+966554567890',
    40000.00,
    35200.00,
    'مجموعة تجارية تعمل في التجارة الدولية',
    NOW(),
    NOW()
);

-- عرض الوسطاء المضافين
SELECT 'بيانات الوسطاء المضافة:' as info;
SELECT 
    id,
    name,
    type,
    email,
    initial_balance,
    current_balance,
    notes
FROM intermediaries 
WHERE user_id = '9d388672-bd58-4df5-8fdc-cbead2df0920'
ORDER BY created_at;