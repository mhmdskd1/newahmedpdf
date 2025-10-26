import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { digitalInvoices, companies, notifications, users } from '@/lib/db/schema';
import { eq, and, not } from 'drizzle-orm';
import { verifyAuth, hasPermission } from '@/lib/auth-middleware';
import { sendEmail } from '@/lib/email-service';

interface Params {
  id: string;
}

// POST - إعادة إرسال فاتورة رقمية
export async function POST(request: NextRequest, { params }: { params: Params }) {
  const startTime = Date.now();
  
  try {
    // التحقق من المصادقة والصلاحيات
    const user = await verifyAuth(request);
    if (!user) {
      return NextResponse.json(
        { 
          success: false, 
          message: 'غير مصرح لك بالوصول',
          error: 'UNAUTHORIZED'
        },
        { status: 401 }
      );
    }
    
    if (!hasPermission(user, 'manage_invoices')) {
      return NextResponse.json(
        { 
          success: false, 
          message: 'ليس لديك صلاحية لإعادة إرسال الفواتير',
          error: 'FORBIDDEN'
        },
        { status: 403 }
      );
    }

    const invoiceId = params.id;

    // التحقق من صحة معرف الفاتورة
    if (!invoiceId || typeof invoiceId !== 'string' || invoiceId.trim() === '') {
      return NextResponse.json(
        { 
          success: false, 
          message: 'معرف الفاتورة غير صحيح',
          error: 'INVALID_INVOICE_ID'
        },
        { status: 400 }
      );
    }

    console.log(`[RESEND] User ${user.id} attempting to resend invoice ${invoiceId}`);

    // جلب بيانات الفاتورة الرقمية من قاعدة البيانات
    const [digitalInvoice] = await db
      .select({
        invoice: digitalInvoices,
        company: companies,
      })
      .from(digitalInvoices)
      .leftJoin(companies, eq(digitalInvoices.userId, companies.userId))
      .where(and(
        eq(digitalInvoices.id, invoiceId),
        eq(digitalInvoices.userId, user.id)
      ))
      .limit(1);

    // التحقق من وجود الفاتورة
    if (!digitalInvoice || !digitalInvoice.invoice) {
      return NextResponse.json(
        { 
          success: false, 
          message: 'الفاتورة الرقمية غير موجودة أو غير متاحة لك',
          error: 'INVOICE_NOT_FOUND'
        },
        { status: 404 }
      );
    }

    const invoice = digitalInvoice.invoice;
    const company = digitalInvoice.company;

    // التحقق من صحة البيانات الأساسية للفاتورة
    if (!invoice.invoiceNumber || !invoice.totalAmount) {
      return NextResponse.json(
        { 
          success: false, 
          message: 'بيانات الفاتورة غير مكتملة',
          error: 'INCOMPLETE_INVOICE_DATA'
        },
        { status: 400 }
      );
    }

    // التحقق من حالة الفاتورة - يجب أن تكون صالحة للإرسال
    if (invoice.status === 'cancelled') {
      return NextResponse.json(
        { 
          success: false, 
          message: 'لا يمكن إعادة إرسال فاتورة ملغية',
          error: 'CANCELLED_INVOICE'
        },
        { status: 400 }
      );
    }

    // جلب بيانات الشركة إذا لم تكن متوفرة
    let companyData = company;
    if (!companyData) {
      const [userCompany] = await db
        .select()
        .from(companies)
        .where(eq(companies.userId, user.id))
        .limit(1);

      if (!userCompany) {
        return NextResponse.json(
          { 
            success: false, 
            message: 'لا توجد بيانات شركة للمستخدم',
            error: 'COMPANY_NOT_FOUND'
          },
          { status: 400 }
        );
      }
      companyData = userCompany;
    }

    // التحقق من وجود إعدادات البريد الإلكتروني
    if (!companyData.emailConfig) {
      return NextResponse.json(
        { 
          success: false, 
          message: 'إعدادات البريد الإلكتروني للشركة غير مكونة',
          error: 'EMAIL_CONFIG_MISSING'
        },
        { status: 400 }
      );
    }

    // التحقق من وجود إعدادات SMTP
    const smtpConfig = companyData.emailConfig;
    if (!smtpConfig || !smtpConfig.host || !smtpConfig.user || !smtpConfig.password) {
      return NextResponse.json(
        { 
          success: false, 
          message: 'إعدادات SMTP غير مكتملة',
          error: 'SMTP_CONFIG_INCOMPLETE'
        },
        { status: 400 }
      );
    }

    // التحقق من عدد محاولات إعادة الإرسال (منع الإرسال المفرط)
    const maxResendAttempts = 5;
    const resendAttempts = invoice.resendCount || 0;
    
    if (resendAttempts >= maxResendAttempts) {
      return NextResponse.json(
        { 
          success: false, 
          message: `تم تجاوز الحد الأقصى لمحاولات إعادة الإرسال (${maxResendAttempts})`,
          error: 'MAX_RESEND_ATTEMPTS_EXCEEDED'
        },
        { status: 429 }
      );
    }

    // إنشاء تقرير الفاتورة الرقمية
    const invoiceReport = {
      invoiceId: invoice.id,
      invoiceNumber: invoice.invoiceNumber,
      invoiceAmount: Number(invoice.invoiceAmount),
      vatRate: Number(invoice.vatRate) || 0,
      vatAmount: Number(invoice.vatAmount) || 0,
      totalAmount: Number(invoice.totalAmount),
      amountWithoutVat: Number(invoice.amountWithoutVat) || 0,
      distributionData: invoice.distributionData,
      isPaid: Boolean(invoice.isPaid),
      status: invoice.status,
      createdAt: invoice.createdAt,
      reportGeneratedAt: new Date().toISOString(),
    };

    // تحضير بيانات البريد الإلكتروني
    const emailData = {
      to: user.email,
      subject: `إعادة إرسال: الفاتورة الرقمية ${invoice.invoiceNumber}`,
      template: 'digital-invoice-resend',
      data: {
        companyName: companyData.name,
        invoiceNumber: invoice.invoiceNumber,
        totalAmount: invoice.totalAmount,
        vatAmount: invoice.vatAmount,
        invoiceAmount: invoice.invoiceAmount,
        reportData: invoiceReport,
        resentAt: new Date().toISOString(),
        resendCount: resendAttempts + 1
      },
      attachments: [{
        filename: `invoice-${invoice.invoiceNumber}.pdf`,
        content: JSON.stringify(invoiceReport, null, 2),
        type: 'application/json'
      }]
    };

    // إرسال البريد الإلكتروني الفعلي
    console.log(`[RESEND] Sending email for invoice ${invoiceId} to ${user.email}`);
    
    const emailResult = await sendEmail({
      host: smtpConfig.host,
      port: smtpConfig.port,
      user: smtpConfig.user,
      password: smtpConfig.password,
      ...emailData
    });

    if (!emailResult.success) {
      console.error(`[RESEND] Email sending failed: ${emailResult.error}`);
      return NextResponse.json(
        { 
          success: false, 
          message: 'فشل في إرسال البريد الإلكتروني',
          error: 'EMAIL_SEND_FAILED',
          details: emailResult.error
        },
        { status: 500 }
      );
    }

    // تحديث timestamp آخر إرسال وعداد المحاولات
    const currentDate = new Date();
    const resentAt = currentDate.toISOString();

    await db
      .update(digitalInvoices)
      .set({
        lastResentAt: currentDate,
        resendCount: resendAttempts + 1,
        updatedAt: currentDate,
      })
      .where(eq(digitalInvoices.id, invoiceId));

    // إضافة notification للمستخدم
    await db.insert(notifications).values({
      userId: user.id,
      title: 'تم إعادة إرسال الفاتورة الرقمية',
      message: `تم إعادة إرسال الفاتورة الرقمية ${invoice.invoiceNumber} بنجاح إلى ${user.email}`,
      type: 'invoice_resent',
      isRead: false,
      createdAt: currentDate,
      metadata: {
        invoiceId: invoice.id,
        invoiceNumber: invoice.invoiceNumber,
        resentAt: resentAt,
        emailSent: emailResult.success
      }
    });

    const processingTime = Date.now() - startTime;
    console.log(`[RESEND] Successfully resent invoice ${invoiceId} in ${processingTime}ms`);

    // إرجاع response النجاح
    return NextResponse.json({
      success: true,
      message: 'تم إعادة إرسال الفاتورة الرقمية بنجاح',
      data: {
        invoiceId,
        invoiceNumber: invoice.invoiceNumber,
        resentAt: resentAt,
        resendCount: resendAttempts + 1,
        emailSent: emailResult.success,
        emailMessageId: emailResult.messageId,
        reportData: invoiceReport,
        status: 'sent',
        type: 'digital',
        processingTimeMs: processingTime
      }
    });

  } catch (error) {
    const processingTime = Date.now() - startTime;
    console.error(`[RESEND] Error after ${processingTime}ms:`, error);
    
    // تحديد نوع الخطأ ورسالة مناسبة
    let errorType = 'INTERNAL_SERVER_ERROR';
    let errorMessage = 'حدث خطأ غير متوقع أثناء إعادة إرسال الفاتورة';
    let statusCode = 500;

    if (error instanceof Error) {
      // تحليل نوع الخطأ
      if (error.message.includes('Database') || error.message.includes('SQL')) {
        errorType = 'DATABASE_ERROR';
        errorMessage = 'خطأ في قاعدة البيانات';
        statusCode = 503;
      } else if (error.message.includes('Email') || error.message.includes('SMTP')) {
        errorType = 'EMAIL_SERVICE_ERROR';
        errorMessage = 'خطأ في خدمة البريد الإلكتروني';
        statusCode = 503;
      } else if (error.message.includes('Authentication')) {
        errorType = 'AUTHENTICATION_ERROR';
        errorMessage = 'خطأ في المصادقة';
        statusCode = 401;
      }
    }

    return NextResponse.json(
      { 
        success: false, 
        message: errorMessage,
        error: errorType,
        processingTimeMs: processingTime,
        timestamp: new Date().toISOString()
      },
      { status: statusCode }
    );
  }
}