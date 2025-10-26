import { NextRequest, NextResponse } from 'next/server';

// دالة توليد PDF للاختبار
function generateTestPDF(invoiceNumber: string, data: any) {
  const currentDate = new Date().toLocaleDateString('ar-SA');
  
  const pdfContent = `
==========================================
              فاتورة ضريبية
==========================================

رقم الفاتورة: ${invoiceNumber}
التاريخ: ${currentDate}

بيانات الشركة:
- الاسم: ${data.companyName || data.companyId || 'شركة تجريبية'}
- العنوان: ${data.companyAddress || 'عنوان الشركة'}
- البريد الإلكتروني: ${data.companyEmail || 'company@example.com'}

بيانات العميل:
- الاسم: ${data.clientName || data.clientId || 'عميل تجريبي'}
- البريد الإلكتروني: ${data.clientEmail || 'client@example.com'}

تفاصيل الفاتورة:
- الوصف: ${data.description || 'فاتورة خدمات'}
- الملاحظات: ${data.notes || 'لا توجد ملاحظات'}

المبالغ:
- المبلغ الأساسي: €${data.invoiceAmount || '0.00'}
- نسبة الضريبة: ${data.vatRate || '0'}%
- مبلغ الضريبة: €${data.vatAmount || '0.00'}
- المجموع الكلي: €${data.totalAmount || '0.00'}

==========================================
        شكراً لتعاملكم معنا
==========================================
  `;

  // إنشاء blob للتحميل
  const blob = new Blob([pdfContent], { 
    type: 'text/plain;charset=utf-8' 
  });
  
  const pdfUrl = URL.createObjectURL(blob);
  
  return {
    pdfData: pdfUrl,
    content: pdfContent
  };
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    
    console.log('🚀 تم استقبال طلب توليد PDF:', body);
    
    // توليد رقم فاتورة تجريبي
    const invoiceNumber = `TEST-${Date.now().toString().slice(-6)}`;
    
    // توليد PDF
    const pdfResult = generateTestPDF(invoiceNumber, body);
    
    console.log('✅ تم توليد PDF بنجاح');
    
    return NextResponse.json({
      success: true,
      message: 'تم توليد الفاتورة بنجاح',
      invoiceNumber: invoiceNumber,
      pdfData: pdfResult.pdfData,
      data: {
        id: 'test-invoice-id',
        invoiceNumber: invoiceNumber,
        invoiceAmount: body.invoiceAmount || 0,
        vatAmount: body.vatAmount || 0,
        totalAmount: body.totalAmount || 0,
        createdAt: new Date().toISOString()
      }
    });
    
  } catch (error) {
    console.error('❌ خطأ في توليد PDF:', error);
    
    const errorMessage = error instanceof Error ? error.message : 'خطأ غير معروف';
    
    return NextResponse.json(
      { 
        success: false, 
        message: 'خطأ في توليد PDF', 
        error: errorMessage 
      },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  return NextResponse.json({
    success: true,
    message: 'API توليد PDF يعمل بنجاح',
    timestamp: new Date().toISOString(),
    endpoints: {
      POST: '/api/invoices/pdf (توليد فاتورة جديدة)',
      GET: '/api/invoices/pdf (فحص حالة API)'
    }
  });
}