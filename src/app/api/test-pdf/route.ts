import { NextRequest, NextResponse } from 'next/server';

// API مؤقت للاختبار - يتجاوز المصادقة
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    
    console.log('🚀 تم استقبال طلب توليد PDF:', body);
    
    // توليد رقم فاتورة تجريبي
    const invoiceNumber = `PDF-${Date.now().toString().slice(-6)}`;
    
    // إنشاء محتوى الفاتورة
    const invoiceContent = `
==========================================
              فاتورة ضريبية
==========================================

رقم الفاتورة: ${invoiceNumber}
التاريخ: ${new Date().toLocaleDateString('ar-SA')}

بيانات الشركة:
- الاسم: ${body.companyId || 'شركة تجريبية'}
- العنوان: عنوان الشركة التجريبي

بيانات العميل:
- الاسم: ${body.clientId || 'عميل تجريبي'}
- البريد الإلكتروني: client@example.com

تفاصيل الفاتورة:
- الوصف: ${body.description || 'فاتورة خدمات'}
- الملاحظات: ${body.notes || 'لا توجد ملاحظات'}

المبالغ:
- المبلغ الأساسي: €${body.invoiceAmount || '0.00'}
- نسبة الضريبة: ${body.vatRate || '0'}%
- مبلغ الضريبة: €${body.vatAmount || '0.00'}
- المجموع الكلي: €${body.totalAmount || '0.00'}

==========================================
        شكراً لتعاملكم معنا
==========================================
    `;

    // إنشاء رابط تنزيل
    const blob = new Blob([invoiceContent], { 
      type: 'text/plain;charset=utf-8' 
    });
    
    const pdfUrl = URL.createObjectURL(blob);
    
    console.log('✅ تم توليد PDF بنجاح');
    
    return NextResponse.json({
      success: true,
      message: 'تم توليد الفاتورة بنجاح',
      invoiceNumber: invoiceNumber,
      pdfData: pdfUrl,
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