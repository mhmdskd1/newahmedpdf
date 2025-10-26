import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { 
  pdfInvoices, 
  digitalInvoices, 
  expenses, 
  companyTransfers, 
  clients,
  companies
} from '@/lib/db/schema';
import { eq, desc, sql, and, gte, lte, count, sum } from 'drizzle-orm';
import { requirePermission } from '@/lib/auth-middleware';

interface DateFilters {
  startDate?: string;
  endDate?: string;
}

interface CompanyProfitsResponse {
  totalRevenue: number;
  totalExpenses: number;
  totalTransfers: number;
  netProfit: number;
  totalInvoices: number;
  monthlyProfits: Array<{
    month: string;
    year: number;
    revenue: number;
    expenses: number;
    transfers: number;
    netProfit: number;
    invoiceCount: number;
  }>;
  topClients: Array<{
    clientId: string;
    clientName: string;
    totalRevenue: number;
    invoiceCount: number;
    avgInvoiceAmount: number;
  }>;
  profitDistribution: {
    pdfInvoices: {
      count: number;
      revenue: number;
      percentage: number;
    };
    digitalInvoices: {
      count: number;
      revenue: number;
      percentage: number;
    };
  };
  summary: {
    period: string;
    hasData: boolean;
    message: string;
  };
}

// GET - جلب بيانات الأرباح الشركة
export const GET = requirePermission('view_reports')(async (request, user) => {
  try {
    const { searchParams } = new URL(request.url);
    const startDate = searchParams.get('startDate');
    const endDate = searchParams.get('endDate');
    const companyId = searchParams.get('companyId'); // اختياري - تصفية حسب شركة معينة

    // بناء شروط التصفية بالتاريخ
    const dateConditions = [];
    if (startDate) {
      dateConditions.push(gte(pdfInvoices.createdAt, new Date(startDate)));
    }
    if (endDate) {
      dateConditions.push(lte(pdfInvoices.createdAt, new Date(endDate)));
    }
    const pdfDateFilter = and(...dateConditions);
    
    // شروط منفصلة للجداول الأخرى
    const expensesDateConditions = [];
    if (startDate) {
      expensesDateConditions.push(gte(expenses.createdAt, new Date(startDate)));
    }
    if (endDate) {
      expensesDateConditions.push(lte(expenses.createdAt, new Date(endDate)));
    }
    const expensesDateFilter = and(...expensesDateConditions);
    
    // شروط التحويلات
    const transfersDateConditions = [];
    if (startDate) {
      transfersDateConditions.push(gte(companyTransfers.createdAt, new Date(startDate)));
    }
    if (endDate) {
      transfersDateConditions.push(lte(companyTransfers.createdAt, new Date(endDate)));
    }
    const transfersDateFilter = and(...transfersDateConditions);
    
    // شروط الفواتير الرقمية
    const digitalDateConditions = [];
    if (startDate) {
      digitalDateConditions.push(gte(digitalInvoices.createdAt, new Date(startDate)));
    }
    if (endDate) {
      digitalDateConditions.push(lte(digitalInvoices.createdAt, new Date(endDate)));
    }
    const digitalDateFilter = and(...digitalDateConditions);
    
    // 1. حساب إجمالي الإيرادات من الفواتير PDF
    const pdfInvoicesResult = await db
      .select({
        totalAmount: sum(pdfInvoices.totalAmount),
        count: count(pdfInvoices.id),
      })
      .from(pdfInvoices)
      .where(pdfDateFilter);

    const pdfRevenue = parseFloat(pdfInvoicesResult[0]?.totalAmount || '0');
    const pdfInvoiceCount = Number(pdfInvoicesResult[0]?.count || 0);

    // 2. حساب إجمالي الإيرادات من الفواتير الرقمية
    const digitalInvoicesResult = await db
      .select({
        totalAmount: sum(digitalInvoices.totalAmount),
        count: count(digitalInvoices.id),
      })
      .from(digitalInvoices)
      .where(digitalDateFilter);

    const digitalRevenue = parseFloat(digitalInvoicesResult[0]?.totalAmount || '0');
    const digitalInvoiceCount = Number(digitalInvoicesResult[0]?.count || 0);

    // 3. إجمالي الإيرادات
    const totalRevenue = pdfRevenue + digitalRevenue;
    const totalInvoices = pdfInvoiceCount + digitalInvoiceCount;

    // 4. حساب المصاريف
    const expensesResult = await db
      .select({
        totalAmount: sum(expenses.amount),
        count: count(expenses.id),
      })
      .from(expenses)
      .where(expensesDateFilter);

    const totalExpenses = parseFloat(expensesResult[0]?.totalAmount || '0');

    // 5. حساب التحويلات
    const transfersResult = await db
      .select({
        totalAmount: sum(companyTransfers.amount),
        count: count(companyTransfers.id),
      })
      .from(companyTransfers)
      .where(and(
        transfersDateFilter,
        eq(companyTransfers.status, 'completed')
      ));

    const totalTransfers = parseFloat(transfersResult[0]?.totalAmount || '0');

    // 6. حساب صافي الربح
    const netProfit = totalRevenue - totalExpenses - totalTransfers;

    // 7. حساب الأرباح الشهرية
    const monthlyProfits = await calculateMonthlyProfits(startDate, endDate);

    // 8. حساب أفضل العملاء ربحية
    const topClients = await calculateTopClients(startDate, endDate);

    // 9. حساب توزيع الأرباح
    const profitDistribution = {
      pdfInvoices: {
        count: pdfInvoiceCount,
        revenue: pdfRevenue,
        percentage: totalRevenue > 0 ? (pdfRevenue / totalRevenue) * 100 : 0,
      },
      digitalInvoices: {
        count: digitalInvoiceCount,
        revenue: digitalRevenue,
        percentage: totalRevenue > 0 ? (digitalRevenue / totalRevenue) * 100 : 0,
      },
    };

    // 10. تحديد رسالة الفترة
    const periodMessage = getPeriodMessage(startDate, endDate);

    const response: CompanyProfitsResponse = {
      totalRevenue,
      totalExpenses,
      totalTransfers,
      netProfit,
      totalInvoices,
      monthlyProfits,
      topClients,
      profitDistribution,
      summary: {
        period: periodMessage,
        hasData: totalRevenue > 0 || totalExpenses > 0 || totalTransfers > 0,
        message: totalRevenue > 0 || totalExpenses > 0 || totalTransfers > 0 
          ? 'تم جلب بيانات الأرباح بنجاح' 
          : 'لا توجد بيانات في الفترة المحددة',
      },
    };

    return NextResponse.json({
      success: true,
      data: response,
      message: 'تم جلب بيانات الأرباح بنجاح',
    });

  } catch (error) {
    console.error('Company profits error:', error);
    return NextResponse.json(
      { 
        success: false, 
        message: 'خطأ في جلب بيانات الأرباح',
        error: process.env.NODE_ENV === 'development' ? (error instanceof Error ? error.message : 'خطأ غير معروف') : undefined
      },
      { status: 500 }
    );
  }
});

// دالة حساب الأرباح الشهرية
async function calculateMonthlyProfits(startDate?: string | null, endDate?: string | null) {
  try {
    // تحديد فترة زمنية (آخر 12 شهر افتراضياً)
    const endDateObj = endDate ? new Date(endDate) : new Date();
    const startDateObj = startDate ? new Date(startDate) : new Date(endDateObj.getFullYear(), endDateObj.getMonth() - 11, 1);

    const monthlyData = [];

    for (let i = 0; i < 12; i++) {
      const currentMonth = new Date(startDateObj.getFullYear(), startDateObj.getMonth() + i, 1);
      const nextMonth = new Date(startDateObj.getFullYear(), startDateObj.getMonth() + i + 1, 1);
      
      const monthStart = currentMonth;
      const monthEnd = new Date(nextMonth.getTime() - 1);

      // إيرادات الفواتير PDF للشهر
      const pdfMonthResult = await db
        .select({
          total: sum(pdfInvoices.totalAmount),
          count: count(pdfInvoices.id),
        })
        .from(pdfInvoices)
        .where(and(
          gte(pdfInvoices.createdAt, monthStart),
          lte(pdfInvoices.createdAt, monthEnd)
        ));

      // إيرادات الفواتير الرقمية للشهر
      const digitalMonthResult = await db
        .select({
          total: sum(digitalInvoices.totalAmount),
          count: count(digitalInvoices.id),
        })
        .from(digitalInvoices)
        .where(and(
          gte(digitalInvoices.createdAt, monthStart),
          lte(digitalInvoices.createdAt, monthEnd)
        ));

      // مصاريف الشهر
      const expensesMonthResult = await db
        .select({
          total: sum(expenses.amount),
        })
        .from(expenses)
        .where(and(
          gte(expenses.createdAt, monthStart),
          lte(expenses.createdAt, monthEnd)
        ));

      // تحويلات الشهر
      const transfersMonthResult = await db
        .select({
          total: sum(companyTransfers.amount),
        })
        .from(companyTransfers)
        .where(and(
          gte(companyTransfers.createdAt, monthStart),
          lte(companyTransfers.createdAt, monthEnd),
          eq(companyTransfers.status, 'completed')
        ));

      const pdfRevenue = parseFloat(pdfMonthResult[0]?.total || '0');
      const digitalRevenue = parseFloat(digitalMonthResult[0]?.total || '0');
      const revenue = pdfRevenue + digitalRevenue;
      const expensesTotal = parseFloat(expensesMonthResult[0]?.total || '0');
      const transfers = parseFloat(transfersMonthResult[0]?.total || '0');
      const netProfit = revenue - expensesTotal - transfers;

      monthlyData.push({
        month: currentMonth.toLocaleDateString('ar-SA', { month: 'long' }),
        year: currentMonth.getFullYear(),
        revenue,
        expenses: expensesTotal,
        transfers,
        netProfit,
        invoiceCount: Number(pdfMonthResult[0]?.count || 0) + Number(digitalMonthResult[0]?.count || 0),
      });
    }

    return monthlyData;
  } catch (error) {
    console.error('Error calculating monthly profits:', error);
    return [];
  }
}

// دالة حساب أفضل العملاء ربحية
async function calculateTopClients(startDate?: string | null, endDate?: string | null) {
  try {
    const dateConditions = [];
    if (startDate) {
      dateConditions.push(gte(pdfInvoices.createdAt, new Date(startDate)));
    }
    if (endDate) {
      dateConditions.push(lte(pdfInvoices.createdAt, new Date(endDate)));
    }
    const pdfDateFilter = and(...dateConditions);

    // جلب أفضل 10 عملاء حسب الإيرادات
    const topClientsResult = await db
      .select({
        clientId: pdfInvoices.clientId,
        clientName: clients.name,
        totalRevenue: sum(pdfInvoices.totalAmount),
        invoiceCount: count(pdfInvoices.id),
      })
      .from(pdfInvoices)
      .leftJoin(clients, eq(pdfInvoices.clientId, clients.id))
      .where(pdfDateFilter)
      .groupBy(pdfInvoices.clientId, clients.name)
      .orderBy(desc(sum(pdfInvoices.totalAmount)))
      .limit(10);

    return topClientsResult.map(client => ({
      clientId: client.clientId,
      clientName: client.clientName || 'عميل غير محدد',
      totalRevenue: parseFloat(client.totalRevenue || '0'),
      invoiceCount: Number(client.invoiceCount || 0),
      avgInvoiceAmount: Number(client.invoiceCount || 0) > 0 
        ? parseFloat(client.totalRevenue || '0') / Number(client.invoiceCount || 0)
        : 0,
    }));
  } catch (error) {
    console.error('Error calculating top clients:', error);
    return [];
  }
}

// دالة تحديد رسالة الفترة
function getPeriodMessage(startDate?: string | null, endDate?: string | null): string {
  if (!startDate && !endDate) {
    return 'جميع الفترات';
  }
  
  if (startDate && endDate) {
    return `من ${new Date(startDate).toLocaleDateString('ar-SA')} إلى ${new Date(endDate).toLocaleDateString('ar-SA')}`;
  }
  
  if (startDate) {
    return `من ${new Date(startDate).toLocaleDateString('ar-SA')}`;
  }
  
  return `حتى ${new Date(endDate!).toLocaleDateString('ar-SA')}`;
}