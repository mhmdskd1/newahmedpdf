import nodemailer from 'nodemailer';

interface EmailConfig {
  host: string;
  port: number;
  user: string;
  password: string;
  secure?: boolean;
}

interface EmailData {
  to: string;
  subject: string;
  template?: string;
  data?: any;
  attachments?: Array<{
    filename: string;
    content: string | Buffer;
    type?: string;
  }>;
}

interface EmailResult {
  success: boolean;
  messageId?: string;
  error?: string;
}

/**
 * إرسال بريد إلكتروني باستخدام إعدادات SMTP
 */
export async function sendEmail(config: EmailConfig & EmailData): Promise<EmailResult> {
  try {
    // إنشاء transporter
    const transporter = nodemailer.createTransport({
      host: config.host,
      port: config.port,
      secure: config.secure || false,
      auth: {
        user: config.user,
        pass: config.password,
      },
    });

    // تحضير محتوى البريد
    let htmlContent = '';
    
    if (config.template && config.data) {
      // يمكن هنا إضافة قوالب HTML مخصصة
      htmlContent = generateHTMLTemplate(config.template, config.data);
    } else {
      // محتوى بسيط
      htmlContent = `
        <div dir="rtl" style="font-family: Arial, sans-serif;">
          <h2>${config.subject}</h2>
          ${config.data ? '<pre>' + JSON.stringify(config.data, null, 2) + '</pre>' : ''}
          <p>تم الإرسال في: ${new Date().toLocaleString('ar-SA')}</p>
        </div>
      `;
    }

    // إرسال البريد
    const info = await transporter.sendMail({
      from: `"نظام الفواتير" <${config.user}>`,
      to: config.to,
      subject: config.subject,
      html: htmlContent,
      attachments: config.attachments,
    });

    console.log('Email sent:', info.messageId);
    
    return {
      success: true,
      messageId: info.messageId,
    };
  } catch (error) {
    console.error('Email sending error:', error);
    
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

/**
 * إنشاء قالب HTML للفاتورة الرقمية
 */
function generateHTMLTemplate(template: string, data: any): string {
  switch (template) {
    case 'digital-invoice-resend':
      return `
        <div dir="rtl" style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <div style="background: #f8f9fa; padding: 20px; border-radius: 8px;">
            <h2 style="color: #2c3e50; text-align: center;">فاتورة رقمية - إعادة إرسال</h2>
            
            <div style="background: white; padding: 20px; border-radius: 8px; margin: 20px 0;">
              <h3 style="color: #34495e;">تفاصيل الفاتورة:</h3>
              <p><strong>رقم الفاتورة:</strong> ${data.invoiceNumber}</p>
              <p><strong>اسم الشركة:</strong> ${data.companyName}</p>
              <p><strong>المبلغ الإجمالي:</strong> ${data.totalAmount} €</p>
              <p><strong>ضريبة VAT:</strong> ${data.vatAmount} €</p>
              <p><strong>عدد مرات إعادة الإرسال:</strong> ${data.resendCount}</p>
            </div>

            <div style="background: #e8f5e8; padding: 15px; border-radius: 8px; margin: 20px 0;">
              <p style="margin: 0; color: #27ae60;"><strong>تم إعادة الإرسال بنجاح</strong></p>
              <p style="margin: 5px 0 0 0; color: #666; font-size: 14px;">
                ${new Date(data.resentAt).toLocaleString('ar-SA')}
              </p>
            </div>

            <div style="text-align: center; margin-top: 30px; color: #7f8c8d; font-size: 12px;">
              <p>هذا البريد تم إرساله تلقائياً من نظام إدارة الفواتير</p>
            </div>
          </div>
        </div>
      `;
    
    default:
      return `
        <div dir="rtl" style="font-family: Arial, sans-serif;">
          <h2>${data.subject || 'رسالة من نظام الفواتير'}</h2>
          <pre style="background: #f8f9fa; padding: 15px; border-radius: 5px;">${JSON.stringify(data, null, 2)}</pre>
        </div>
      `;
  }
}

/**
 * التحقق من صحة إعدادات SMTP
 */
export async function validateEmailConfig(config: EmailConfig): Promise<boolean> {
  try {
    const transporter = nodemailer.createTransport({
      host: config.host,
      port: config.port,
      secure: config.secure || false,
      auth: {
        user: config.user,
        pass: config.password,
      },
    });

    await transporter.verify();
    return true;
  } catch (error) {
    console.error('Email config validation failed:', error);
    return false;
  }
}