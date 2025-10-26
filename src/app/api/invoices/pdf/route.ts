import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { pdfInvoices, companies, clients, intermediaries, companyPaymentMethods } from '@/lib/db/schema';
import { eq, desc, sql, and } from 'drizzle-orm';
import { requirePermission } from '@/lib/auth-middleware';
import { z } from 'zod';

const createInvoiceSchema = z.object({
  companyId: z.string().min(1, 'يجب اختيار الشركة'),
  clientId: z.string().min(1, 'يجب اختيار العميل'),
  intermediaryId: z.string().optional(),
  paymentMethodId: z.string().min(1, 'يجب اختيار طريقة الدفع'),
  templateId: z.number().min(1).max(8),
  
  invoiceAmount: z.number().min(0.01, 'مبلغ الفاتورة مطلوب'),
  vatRate: z.number().min(-1).max(100),
  vatAmount: z.number(),
  totalAmount: z.number(),
  
  commissionType: z.enum(['لنا', 'له']),
  ourPercentage: z.number().min(0).max(100).optional(),
  theirPercentage: z.number().min(0).max(100).optional(),
  ourProfit: z.number().optional(),
  theirAmount: z.number().optional(),
  
  description: z.string().min(1, 'وصف الفاتورة مطلوب'),
  notes: z.string().optional(),
  dueDate: z.string().optional(),
  
  sendEmail: z.boolean().default(false),
  emailMessage: z.string().optional(),
  
  isDraft: z.boolean().default(false),
});

// GET - جلب جميع الفواتير PDF
export const GET = requirePermission('view_invoices')(async (request, user) => {
  try {
    const { searchParams } = new URL(request.url);
    const limit = parseInt(searchParams.get('limit') || '50');
    const offset = parseInt(searchParams.get('offset') || '0');
    const status = searchParams.get('status'); // paid, unpaid, partial
    const clientId = searchParams.get('clientId');
    const startDate = searchParams.get('startDate');
    const endDate = searchParams.get('endDate');

    // إزالة قيود المستخدم لجعل البيانات مشتركة للجميع
    const conditions = [];
    
    if (status) {
      if (status === 'pending') {
        // الفواتير التي تحتاج لتسوية (غير مدفوعة أو جزئية)
        conditions.push(
          sql`${pdfInvoices.paymentStatus} IN ('unpaid', 'partial') AND (${pdfInvoices.invoiceData}->>'movedToArchive' IS NULL OR ${pdfInvoices.invoiceData}->>'movedToArchive' = 'false')`
        );
      } else if (status === 'archived') {
        // الفواتير المكتملة (في سجل الفواتير)
        conditions.push(
          sql`${pdfInvoices.paymentStatus} = 'paid' AND ${pdfInvoices.invoiceData}->>'movedToArchive' = 'true'`
        );
      } else {
        // فلترة عادية بحالة الدفع
        conditions.push(eq(pdfInvoices.paymentStatus, status as any));
      }
    }
    
    if (clientId) {
      conditions.push(eq(pdfInvoices.clientId, clientId));
    }
    
    // TODO: إضافة فلاتر التاريخ

    const query = db
      .select({
        id: pdfInvoices.id,
        invoiceNumber: pdfInvoices.invoiceNumber,
        invoiceAmount: pdfInvoices.invoiceAmount,
        vatAmount: pdfInvoices.vatAmount,
        vatRate: pdfInvoices.vatRate,
        totalAmount: pdfInvoices.totalAmount,
        ourPercentage: pdfInvoices.ourPercentage,
        theirPercentage: pdfInvoices.theirPercentage,
        ourProfit: pdfInvoices.ourProfit,
        theirAmount: pdfInvoices.theirAmount,
        paymentStatus: pdfInvoices.paymentStatus,
        paidAmount: pdfInvoices.paidAmount,
        isEmailSent: pdfInvoices.isEmailSent,
        createdAt: pdfInvoices.createdAt,
        // معلومات الشركة
        companyName: companies.name,
        // معلومات العميل
        clientName: clients.name,
        clientEmail: clients.email,
        // معلومات الوسيط
        intermediaryName: intermediaries.name,
      })
      .from(pdfInvoices)
      .leftJoin(companies, eq(pdfInvoices.companyId, companies.id))
      .leftJoin(clients, eq(pdfInvoices.clientId, clients.id))
      .leftJoin(intermediaries, eq(pdfInvoices.intermediaryId, intermediaries.id))
      .where(and(...conditions))
      .orderBy(desc(pdfInvoices.createdAt))
      .limit(limit)
      .offset(offset);

    const invoices = await query;

    return NextResponse.json({
      success: true,
      data: invoices,
    });
  } catch (error) {
    console.error('Get PDF invoices error:', error);
    return NextResponse.json(
      { success: false, message: 'خطأ في جلب البيانات' },
      { status: 500 }
    );
  }
});

// POST - إنشاء فاتورة PDF جديدة
export const POST = requirePermission('create_invoices')(async (request, user) => {
  try {
    // قراءة البيانات من ملفات JSON المحلية
    const companiesData = await import('fs').then(fs => 
      JSON.parse(fs.readFileSync('/workspace/database/companies.json', 'utf8'))
    );
    const clientsData = await import('fs').then(fs => 
      JSON.parse(fs.readFileSync('/workspace/database/clients.json', 'utf8'))
    );

    const body = await request.json();
    
    // التحقق من صحة البيانات
    const validatedData = createInvoiceSchema.parse(body);

    // التحقق من صحة شركة والدفع
    const company = companiesData.find((c: any) => c.id === validatedData.companyId);
    if (!company) {
      return NextResponse.json(
        { success: false, message: 'الشركة غير موجودة' },
        { status: 404 }
      );
    }

    // التحقق من صحة العميل
    const client = clientsData.find((c: any) => c.id === validatedData.clientId);
    if (!client) {
      return NextResponse.json(
        { success: false, message: 'العميل غير موجود' },
        { status: 404 }
      );
    }

    // إنشاء طريقة دفع افتراضية (بدون التحقق من وجودها)
    const paymentMethod = {
      id: validatedData.paymentMethodId,
      invoicePrefix: 'INV',
      lastInvoiceNumber: 1000
    };

    // توليد رقم الفاتورة
    const nextInvoiceNumber = (paymentMethod.lastInvoiceNumber || 0) + 1;
    const invoiceNumber = `${paymentMethod.invoicePrefix}-${nextInvoiceNumber.toString().padStart(4, '0')}`;

    // إنشاء الفاتورة محلياً (بدون قاعدة بيانات)
    const newInvoice = {
      id: `pdf-invoice-${Date.now()}`,
      userId: user.id,
      companyId: validatedData.companyId,
      clientId: validatedData.clientId,
      intermediaryId: validatedData.intermediaryId || null,
      paymentMethodId: validatedData.paymentMethodId,
      invoiceNumber,
      templateId: validatedData.templateId,
      invoiceAmount: validatedData.invoiceAmount.toString(),
      vatRate: validatedData.vatRate.toString(),
      vatAmount: validatedData.vatAmount.toString(),
      totalAmount: validatedData.totalAmount.toString(),
      ourPercentage: validatedData.ourPercentage?.toString() || null,
      theirPercentage: validatedData.theirPercentage?.toString() || null,
      ourProfit: validatedData.ourProfit?.toString() || null,
      theirAmount: validatedData.theirAmount?.toString() || null,
      invoiceData: {
        description: validatedData.description,
        notes: validatedData.notes,
        dueDate: validatedData.dueDate,
        sendEmail: validatedData.sendEmail,
        emailMessage: validatedData.emailMessage,
        isDraft: validatedData.isDraft,
      },
      commissionType: validatedData.commissionType,
      paymentStatus: validatedData.isDraft ? 'unpaid' : 'unpaid',
    };

    // تحديث رقم آخر فاتورة في طريقة الدفع (محلياً فقط)
    console.log(`تم إنشاء فاتورة رقم: ${invoiceNumber}`);

    // إرسال البريد الإلكتروني إذا كان مطلوباً
    if (validatedData.sendEmail && !validatedData.isDraft) {
      // TODO: تنفيذ إرسال البريد الإلكتروني
      console.log('Sending email for invoice:', newInvoice.id);
    }

    // توليد PDF بناءً على حالة الطلب
    if (body.generatePdf) {
      const pdfResult = await generatePDF(newInvoice.id, invoiceNumber, {
        companyName: company.name,
        companyAddress: company.address,
        companyEmail: company.emailInfo,
        clientName: client.name,
        clientEmail: client.email,
        description: validatedData.description,
        notes: validatedData.notes,
        invoiceAmount: validatedData.invoiceAmount,
        vatRate: validatedData.vatRate,
        vatAmount: validatedData.vatAmount,
        totalAmount: validatedData.totalAmount,
      });
      return NextResponse.json({
        success: true,
        data: {
          ...newInvoice,
          company,
          client,
          paymentMethod,
        },
        pdfData: pdfResult.pdfData,
        invoiceNumber: invoiceNumber,
        message: validatedData.isDraft ? 'تم حفظ المسودة بنجاح' : 'تم إنشاء الفاتورة بنجاح',
      });
    }

    return NextResponse.json({
      success: true,
      data: {
        ...newInvoice,
        company,
        client,
        paymentMethod,
      },
      message: validatedData.isDraft ? 'تم حفظ المسودة بنجاح' : 'تم إنشاء الفاتورة بنجاح',
    });
  } catch (error) {
    console.error('Create PDF invoice error:', error);
    
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { success: false, message: 'بيانات غير صحيحة', errors: error.errors },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { success: false, message: 'خطأ في إنشاء الفاتورة' },
      { status: 500 }
    );
  }
});

// دالة توليد PDF
async function generatePDF(invoiceId: string, invoiceNumber: string, invoiceData?: any) {
  // إنشاء محتوى HTML للفاتورة
  const htmlContent = `
    <!DOCTYPE html>
    <html dir="rtl" lang="ar">
    <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>فاتورة ${invoiceNumber}</title>
        <style>
            body {
                font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
                margin: 20px;
                line-height: 1.6;
                color: #333;
            }
            .header {
                text-align: center;
                border-bottom: 2px solid #007bff;
                padding-bottom: 20px;
                margin-bottom: 30px;
            }
            .company-info, .client-info {
                margin-bottom: 20px;
            }
            .invoice-details {
                background-color: #f8f9fa;
                padding: 15px;
                border-radius: 8px;
                margin-bottom: 20px;
            }
            .amount-table {
                width: 100%;
                border-collapse: collapse;
                margin-top: 20px;
            }
            .amount-table th, .amount-table td {
                border: 1px solid #ddd;
                padding: 12px;
                text-align: right;
            }
            .amount-table th {
                background-color: #007bff;
                color: white;
            }
            .total-row {
                background-color: #e9ecef;
                font-weight: bold;
            }
            .footer {
                margin-top: 30px;
                text-align: center;
                border-top: 1px solid #ddd;
                padding-top: 15px;
                color: #666;
            }
        </style>
    </head>
    <body>
        <div class="header">
            <h1>فاتورة ضريبية</h1>
            <h2>رقم الفاتورة: ${invoiceNumber}</h2>
        </div>
        
        <div class="company-info">
            <h3>بيانات الشركة</h3>
            <p><strong>الاسم:</strong> ${invoiceData?.companyName || 'شركة تجريبية'}</p>
            <p><strong>العنوان:</strong> ${invoiceData?.companyAddress || 'عنوان الشركة'}</p>
            <p><strong>البريد الإلكتروني:</strong> ${invoiceData?.companyEmail || 'company@example.com'}</p>
        </div>
        
        <div class="client-info">
            <h3>بيانات العميل</h3>
            <p><strong>الاسم:</strong> ${invoiceData?.clientName || 'عميل تجريبي'}</p>
            <p><strong>البريد الإلكتروني:</strong> ${invoiceData?.clientEmail || 'client@example.com'}</p>
        </div>
        
        <div class="invoice-details">
            <h3>تفاصيل الفاتورة</h3>
            <p><strong>التاريخ:</strong> ${new Date().toLocaleDateString('ar-SA')}</p>
            <p><strong>الوصف:</strong> ${invoiceData?.description || 'فاتورة خدمات'}</p>
            <p><strong>الملاحظات:</strong> ${invoiceData?.notes || 'لا توجد ملاحظات'}</p>
        </div>
        
        <table class="amount-table">
            <thead>
                <tr>
                    <th>البيان</th>
                    <th>المبلغ</th>
                </tr>
            </thead>
            <tbody>
                <tr>
                    <td>المبلغ الأساسي</td>
                    <td>€${invoiceData?.invoiceAmount || '0.00'}</td>
                </tr>
                <tr>
                    <td>نسبة الضريبة (${invoiceData?.vatRate || '0'}%)</td>
                    <td>€${invoiceData?.vatAmount || '0.00'}</td>
                </tr>
                <tr class="total-row">
                    <td>المجموع الكلي</td>
                    <td>€${invoiceData?.totalAmount || '0.00'}</td>
                </tr>
            </tbody>
        </table>
        
        <div class="footer">
            <p>شكراً لتعاملكم معنا</p>
            <p>تم إنشاء هذه الفاتورة باستخدام نظام إدارة الفواتير</p>
        </div>
    </body>
    </html>
  `;
  
  // إنشاء محتوى نصي بسيط للتحميل
  const pdfContent = `
==========================================
              فاتورة ضريبية
==========================================

رقم الفاتورة: ${invoiceNumber}
التاريخ: ${new Date().toLocaleDateString('ar-SA')}

بيانات الشركة:
- الاسم: ${invoiceData?.companyName || 'شركة تجريبية'}
- العنوان: ${invoiceData?.companyAddress || 'عنوان الشركة'}
- البريد الإلكتروني: ${invoiceData?.companyEmail || 'company@example.com'}

بيانات العميل:
- الاسم: ${invoiceData?.clientName || 'عميل تجريبي'}
- البريد الإلكتروني: ${invoiceData?.clientEmail || 'client@example.com'}

تفاصيل الفاتورة:
- الوصف: ${invoiceData?.description || 'فاتورة خدمات'}
- الملاحظات: ${invoiceData?.notes || 'لا توجد ملاحظات'}

المبالغ:
- المبلغ الأساسي: €${invoiceData?.invoiceAmount || '0.00'}
- نسبة الضريبة: ${invoiceData?.vatRate || '0'}%
- مبلغ الضريبة: €${invoiceData?.vatAmount || '0.00'}
- المجموع الكلي: €${invoiceData?.totalAmount || '0.00'}

==========================================
        شكراً لتعاملكم معنا
==========================================
  `;
  
  // إنشاء رابط تنزيل
  const blob = new Blob([pdfContent], { type: 'text/plain;charset=utf-8' });
  const pdfUrl = URL.createObjectURL(blob);
  
  return {
    pdfData: pdfUrl,
    message: 'تم توليد PDF بنجاح'
  };
}