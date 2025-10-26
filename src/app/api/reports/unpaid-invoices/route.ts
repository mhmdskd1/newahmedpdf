import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth-middleware';
import { db } from '@/lib/db';
import { pdfInvoices, clients, companies } from '@/lib/db/schema';
import { eq, and, gte, lte, desc } from 'drizzle-orm';

interface UnpaidInvoiceFilters {
  start_date?: string;
  end_date?: string;
  client_filter?: string;
  company_filter?: string;
}

interface InvoiceWithDetails {
  id: string;
  invoice_number: string;
  client_name: string;
  client_company: string;
  amount: number;
  paid_amount: number;
  remaining_amount: number;
  status: string;
  due_date: string;
  created_at: string;
  overdue_days: number;
  overdue_category: 'current' | '30_days' | '60_days' | '90_plus';
}

interface UnpaidInvoicesResponse {
  totalUnpaid: number;
  unpaidCount: number;
  overdue30: number;
  overdue60: number;
  invoices: InvoiceWithDetails[];
}

function calculateOverdueCategory(dueDate: Date, createdAt: Date): {
  overdueDays: number;
  category: 'current' | '30_days' | '60_days' | '90_plus';
} {
  const now = new Date();
  const dueDateObj = dueDate || createdAt;
  const diffTime = now.getTime() - dueDateObj.getTime();
  const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
  
  if (diffDays <= 0) {
    return { overdueDays: 0, category: 'current' };
  } else if (diffDays <= 30) {
    return { overdueDays: diffDays, category: 'current' };
  } else if (diffDays <= 60) {
    return { overdueDays: diffDays, category: '30_days' };
  } else if (diffDays <= 90) {
    return { overdueDays: diffDays, category: '60_days' };
  } else {
    return { overdueDays: diffDays, category: '90_plus' };
  }
}

function applyFilters(query: any, filters: UnpaidInvoiceFilters) {
  const conditions = [eq(pdfInvoices.paymentStatus, 'unpaid')];
  
  // فلترة حسب التاريخ
  if (filters.start_date) {
    const startDate = new Date(filters.start_date);
    conditions.push(gte(pdfInvoices.createdAt, startDate));
  }
  
  if (filters.end_date) {
    const endDate = new Date(filters.end_date);
    endDate.setHours(23, 59, 59, 999); // نهاية اليوم
    conditions.push(lte(pdfInvoices.createdAt, endDate));
  }
  
  // فلترة حسب العميل
  if (filters.client_filter) {
    conditions.push(eq(pdfInvoices.clientId, filters.client_filter));
  }
  
  // فلترة حسب الشركة
  if (filters.company_filter) {
    conditions.push(eq(pdfInvoices.companyId, filters.company_filter));
  }
  
  return and(...conditions);
}

export const GET = requireAuth(async (request: NextRequest, user) => {
  try {
    const { searchParams } = new URL(request.url);
    
    // استخراج المرشحات من معاملات الطلب
    const filters: UnpaidInvoiceFilters = {
      start_date: searchParams.get('start_date') || undefined,
      end_date: searchParams.get('end_date') || undefined,
      client_filter: searchParams.get('client_filter') || undefined,
      company_filter: searchParams.get('company_filter') || undefined,
    };

    // بناء الاستعلام مع JOIN للجداول الأخرى
    const whereCondition = applyFilters(db.select(), filters);
    
    const invoicesData = await db
      .select({
        id: pdfInvoices.id,
        invoice_number: pdfInvoices.invoiceNumber,
        client_name: clients.name,
        client_company: companies.name,
        amount: pdfInvoices.totalAmount,
        paid_amount: pdfInvoices.paidAmount,
        status: pdfInvoices.paymentStatus,
        created_at: pdfInvoices.createdAt,
        updated_at: pdfInvoices.updatedAt,
      })
      .from(pdfInvoices)
      .innerJoin(clients, eq(pdfInvoices.clientId, clients.id))
      .innerJoin(companies, eq(pdfInvoices.companyId, companies.id))
      .where(whereCondition)
      .orderBy(desc(pdfInvoices.createdAt));

    // معالجة البيانات وحساب المتأخرات
    const processedInvoices: InvoiceWithDetails[] = invoicesData.map(invoice => {
      const remainingAmount = Number(invoice.amount) - Number(invoice.paid_amount || 0);
      const { overdueDays, category } = calculateOverdueCategory(
        new Date(invoice.updated_at),
        new Date(invoice.created_at)
      );

      return {
        id: invoice.id,
        invoice_number: invoice.invoice_number,
        client_name: invoice.client_name,
        client_company: invoice.client_company,
        amount: Number(invoice.amount),
        paid_amount: Number(invoice.paid_amount || 0),
        remaining_amount: remainingAmount,
        status: invoice.status || 'unpaid',
        due_date: invoice.updated_at.toISOString().split('T')[0],
        created_at: invoice.created_at.toISOString().split('T')[0],
        overdue_days: overdueDays,
        overdue_category: category,
      };
    });

    // حساب الإحصائيات
    const totalUnpaid = processedInvoices.reduce((sum, invoice) => sum + invoice.remaining_amount, 0);
    const unpaidCount = processedInvoices.length;
    const overdue30 = processedInvoices
      .filter(invoice => ['30_days', '60_days', '90_plus'].includes(invoice.overdue_category))
      .reduce((sum, invoice) => sum + invoice.remaining_amount, 0);
    const overdue60 = processedInvoices
      .filter(invoice => ['60_days', '90_plus'].includes(invoice.overdue_category))
      .reduce((sum, invoice) => sum + invoice.remaining_amount, 0);

    const response: UnpaidInvoicesResponse = {
      totalUnpaid,
      unpaidCount,
      overdue30,
      overdue60,
      invoices: processedInvoices,
    };

    // إرجاع رسالة مناسبة إذا لم توجد فواتير
    if (unpaidCount === 0) {
      return NextResponse.json({
        success: true,
        data: response,
        message: 'لا توجد فواتير غير مدفوعة في الفترة المحددة',
        empty: true,
      });
    }

    return NextResponse.json({
      success: true,
      data: response,
      message: 'تم جلب بيانات الفواتير غير المدفوعة بنجاح',
    });

  } catch (error) {
    console.error('خطأ في جلب الفواتير غير المدفوعة:', error);
    
    return NextResponse.json(
      {
        success: false,
        error: {
          code: 'DATABASE_ERROR',
          message: 'حدث خطأ أثناء جلب بيانات الفواتير غير المدفوعة',
        },
      },
      { status: 500 }
    );
  }
});

export const POST = requireAuth(async (request: NextRequest, user) => {
  try {
    const body = await request.json();
    const filters = body.filters || {};

    // استخدام نفس منطق GET ولكن مع البيانات المرسلة في الطلب
    const whereCondition = applyFilters(db.select(), filters);
    
    const invoicesData = await db
      .select({
        id: pdfInvoices.id,
        invoice_number: pdfInvoices.invoiceNumber,
        client_name: clients.name,
        client_company: companies.name,
        amount: pdfInvoices.totalAmount,
        paid_amount: pdfInvoices.paidAmount,
        status: pdfInvoices.paymentStatus,
        created_at: pdfInvoices.createdAt,
        updated_at: pdfInvoices.updatedAt,
      })
      .from(pdfInvoices)
      .innerJoin(clients, eq(pdfInvoices.clientId, clients.id))
      .innerJoin(companies, eq(pdfInvoices.companyId, companies.id))
      .where(whereCondition)
      .orderBy(desc(pdfInvoices.createdAt));

    // معالجة البيانات بنفس الطريقة
    const processedInvoices: InvoiceWithDetails[] = invoicesData.map(invoice => {
      const remainingAmount = Number(invoice.amount) - Number(invoice.paid_amount || 0);
      const { overdueDays, category } = calculateOverdueCategory(
        new Date(invoice.updated_at),
        new Date(invoice.created_at)
      );

      return {
        id: invoice.id,
        invoice_number: invoice.invoice_number,
        client_name: invoice.client_name,
        client_company: invoice.client_company,
        amount: Number(invoice.amount),
        paid_amount: Number(invoice.paid_amount || 0),
        remaining_amount: remainingAmount,
        status: invoice.status || 'unpaid',
        due_date: invoice.updated_at.toISOString().split('T')[0],
        created_at: invoice.created_at.toISOString().split('T')[0],
        overdue_days: overdueDays,
        overdue_category: category,
      };
    });

    const totalUnpaid = processedInvoices.reduce((sum, invoice) => sum + invoice.remaining_amount, 0);
    const unpaidCount = processedInvoices.length;
    const overdue30 = processedInvoices
      .filter(invoice => ['30_days', '60_days', '90_plus'].includes(invoice.overdue_category))
      .reduce((sum, invoice) => sum + invoice.remaining_amount, 0);
    const overdue60 = processedInvoices
      .filter(invoice => ['60_days', '90_plus'].includes(invoice.overdue_category))
      .reduce((sum, invoice) => sum + invoice.remaining_amount, 0);

    const response: UnpaidInvoicesResponse = {
      totalUnpaid,
      unpaidCount,
      overdue30,
      overdue60,
      invoices: processedInvoices,
    };

    return NextResponse.json({
      success: true,
      data: response,
      message: 'تم جلب تقرير الفواتير غير المدفوعة بنجاح',
    });

  } catch (error) {
    console.error('خطأ في إنشاء تقرير الفواتير غير المدفوعة:', error);
    
    return NextResponse.json(
      {
        success: false,
        error: {
          code: 'REPORT_GENERATION_ERROR',
          message: 'حدث خطأ أثناء إنشاء تقرير الفواتير غير المدفوعة',
        },
      },
      { status: 500 }
    );
  }
});