// اختبار API الفواتير غير المدفوعة
// يمكن تشغيل هذا الملف بـ: node test-unpaid-invoices-api.js

const testApiCall = async () => {
  try {
    console.log('🧪 اختبار API الفواتير غير المدفوعة');
    console.log('='.repeat(50));
    
    // اختبار GET بدون معاملات
    console.log('📋 اختبار جلب جميع الفواتير غير المدفوعة...');
    const response1 = await fetch('http://localhost:3000/api/reports/unpaid-invoices', {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer YOUR_TOKEN_HERE' // ضع رمز المصادقة هنا
      }
    });
    
    const result1 = await response1.json();
    console.log('✅ النتيجة:', JSON.stringify(result1, null, 2));
    
    // اختبار GET مع معاملات التاريخ
    console.log('\n📅 اختبار جلب الفواتير مع فلتر التاريخ...');
    const startDate = '2024-01-01';
    const endDate = '2024-12-31';
    
    const response2 = await fetch(
      `http://localhost:3000/api/reports/unpaid-invoices?start_date=${startDate}&end_date=${endDate}`,
      {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer YOUR_TOKEN_HERE'
        }
      }
    );
    
    const result2 = await response2.json();
    console.log('✅ النتيجة:', JSON.stringify(result2, null, 2));
    
    // اختبار POST مع مرشحات مخصصة
    console.log('\n🔍 اختبار POST مع مرشحات مخصصة...');
    const response3 = await fetch('http://localhost:3000/api/reports/unpaid-invoices', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer YOUR_TOKEN_HERE'
      },
      body: JSON.stringify({
        filters: {
          start_date: '2024-01-01',
          end_date: '2024-12-31',
          client_filter: 'client-id-here', // ضع معرف العميل هنا
          company_filter: 'company-id-here' // ضع معرف الشركة هنا
        }
      })
    });
    
    const result3 = await response3.json();
    console.log('✅ النتيجة:', JSON.stringify(result3, null, 2));
    
  } catch (error) {
    console.error('❌ خطأ في الاختبار:', error);
  }
};

// تشغيل الاختبار
testApiCall();

/*
مثال للاستجابة المتوقعة:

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

*/