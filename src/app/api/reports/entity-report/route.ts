import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth-middleware';
import { db } from '@/lib/db';
import { 
  intermediaries, 
  companies, 
  clients, 
  pdfInvoices,
  digitalInvoices 
} from '@/lib/db/schema';
import { 
  eq, 
  gte, 
  lte, 
  count, 
  sum,
  desc
} from 'drizzle-orm';

interface EntityReportData {
  intermediaries: {
    total: number;
    active: number;
    inactive: number;
  };
  companies: {
    total: number;
    active: number;
  };
  clients: {
    total: number;
    active: number;
    inactive: number;
  };
  intermediaryPerformance: Array<{
    id: string;
    name: string;
    totalTransactions: number;
    totalRevenue: number;
    averageCommission: number;
    performanceScore: number;
  }>;
  companyPerformance: Array<{
    id: string;
    name: string;
    totalInvoices: number;
    totalRevenue: number;
    averageInvoiceValue: number;
    performanceScore: number;
  }>;
}

function calculatePerformanceScore(metric1: number, metric2: number, weight1: number = 0.6, weight2: number = 0.4): number {
  const max1 = Math.max(metric1, 1);
  const max2 = Math.max(metric2, 1);
  const score1 = Math.min((max1 / 10) * 100, 100) * weight1;
  const score2 = Math.min((max2 / 1000) * 100, 100) * weight2;
  return Math.round(score1 + score2);
}

function filterByDate<T extends { createdAt: Date }>(data: T[], startDate?: string, endDate?: string): T[] {
  if (!startDate && !endDate) return data;
  
  return data.filter(item => {
    const itemDate = new Date(item.createdAt);
    const start = startDate ? new Date(startDate) : new Date('1970-01-01');
    const end = endDate ? new Date(endDate) : new Date('2999-12-31');
    return itemDate >= start && itemDate <= end;
  });
}

export const GET = requireAuth(async (request, user) => {
  try {
    const { searchParams } = new URL(request.url);
    const startDate = searchParams.get('startDate') || undefined;
    const endDate = searchParams.get('endDate') || undefined;

    // جلب إحصائيات الوسطاء
    const allIntermediaries = await db
      .select()
      .from(intermediaries)
      .where(eq(intermediaries.userId, user.id));

    // جلب إحصائيات الشركات
    const allCompanies = await db
      .select()
      .from(companies)
      .where(eq(companies.userId, user.id));

    // جلب إحصائيات العملاء
    const allClients = await db
      .select()
      .from(clients)
      .where(eq(clients.userId, user.id));

    // فلترة حسب التاريخ
    const filteredIntermediaries = filterByDate(allIntermediaries, startDate, endDate);
    const filteredCompanies = filterByDate(allCompanies, startDate, endDate);
    const filteredClients = filterByDate(allClients, startDate, endDate);

    // جلب جميع الفواتير لحساب الأداء
    const allPdfInvoices = await db
      .select()
      .from(pdfInvoices)
      .where(eq(pdfInvoices.userId, user.id));

    const allDigitalInvoices = await db
      .select()
      .from(digitalInvoices)
      .where(eq(digitalInvoices.userId, user.id));

    // فلترة الفواتير حسب التاريخ
    const filteredPdfInvoices = filterByDate(allPdfInvoices, startDate, endDate);
    const filteredDigitalInvoices = filterByDate(allDigitalInvoices, startDate, endDate);

    // حساب إحصائيات الوسطاء
    const intermediariesStats = {
      total: allIntermediaries.length,
      active: filteredIntermediaries.length,
      inactive: allIntermediaries.length - filteredIntermediaries.length
    };

    // حساب إحصائيات الشركات
    const companiesStats = {
      total: allCompanies.length,
      active: filteredCompanies.length
    };

    // حساب إحصائيات العملاء
    const clientsStats = {
      total: allClients.length,
      active: filteredClients.length,
      inactive: allClients.length - filteredClients.length
    };

    // حساب أداء الوسطاء
    const intermediaryPerformanceMap = new Map();

    // معالجة الفواتير الرقمية
    filteredDigitalInvoices.forEach(invoice => {
      if (invoice.distributionData) {
        const data = invoice.distributionData as any;
        
        // الوسيط الرئيسي
        if (data.mainIntermediary) {
          const intermediaryId = data.mainIntermediary.id;
          if (!intermediaryPerformanceMap.has(intermediaryId)) {
            intermediaryPerformanceMap.set(intermediaryId, {
              id: intermediaryId,
              name: data.mainIntermediary.name,
              totalTransactions: 0,
              totalRevenue: 0,
              commissions: []
            });
          }
          const performance = intermediaryPerformanceMap.get(intermediaryId);
          performance.totalTransactions++;
          performance.totalRevenue += parseFloat(data.mainIntermediary.amount || '0');
          performance.commissions.push(data.mainIntermediary.percentage || 0);
        }

        // الوسطاء الإضافيين
        if (data.additionalIntermediaries && Array.isArray(data.additionalIntermediaries)) {
          data.additionalIntermediaries.forEach((int: any) => {
            const intermediaryId = int.id;
            if (!intermediaryPerformanceMap.has(intermediaryId)) {
              intermediaryPerformanceMap.set(intermediaryId, {
                id: intermediaryId,
                name: int.name,
                totalTransactions: 0,
                totalRevenue: 0,
                commissions: []
              });
            }
            const performance = intermediaryPerformanceMap.get(intermediaryId);
            performance.totalTransactions++;
            performance.totalRevenue += parseFloat(int.amount || '0');
            performance.commissions.push(int.percentage || 0);
          });
        }
      }
    });

    // معالجة الفواتير الحقيقية
    filteredPdfInvoices.forEach(invoice => {
      if (invoice.intermediaryId) {
        const intermediaryId = invoice.intermediaryId;
        // العثور على اسم الوسيط
        const intermediary = allIntermediaries.find(i => i.id === intermediaryId);
        const intermediaryName = intermediary?.name || 'وسيط غير معروف';

        if (!intermediaryPerformanceMap.has(intermediaryId)) {
          intermediaryPerformanceMap.set(intermediaryId, {
            id: intermediaryId,
            name: intermediaryName,
            totalTransactions: 0,
            totalRevenue: 0,
            commissions: []
          });
        }

        const performance = intermediaryPerformanceMap.get(intermediaryId);
        performance.totalTransactions++;
        const revenue = parseFloat(invoice.theirAmount || invoice.ourProfit || '0');
        performance.totalRevenue += revenue;
        performance.commissions.push(parseFloat(invoice.theirPercentage || '10'));
      }
    });

    // تحويل أداء الوسطاء إلى مصفوفة
    const intermediaryPerformance = Array.from(intermediaryPerformanceMap.values()).map(performance => ({
      id: performance.id,
      name: performance.name,
      totalTransactions: performance.totalTransactions,
      totalRevenue: Math.round(performance.totalRevenue * 100) / 100,
      averageCommission: performance.commissions.length > 0 
        ? Math.round((performance.commissions.reduce((sum: number, c: number) => sum + c, 0) / performance.commissions.length) * 100) / 100
        : 0,
      performanceScore: calculatePerformanceScore(performance.totalTransactions, performance.totalRevenue)
    })).sort((a, b) => b.performanceScore - a.performanceScore);

    // حساب أداء الشركات
    const companyPerformanceMap = new Map();

    // معالجة الفواتير الحقيقية
    filteredPdfInvoices.forEach(invoice => {
      const companyId = invoice.companyId;
      // العثور على اسم الشركة
      const company = allCompanies.find(c => c.id === companyId);
      const companyName = company?.name || 'شركة غير معروفة';

      if (!companyPerformanceMap.has(companyId)) {
        companyPerformanceMap.set(companyId, {
          id: companyId,
          name: companyName,
          totalInvoices: 0,
          totalRevenue: 0,
          invoiceValues: []
        });
      }

      const performance = companyPerformanceMap.get(companyId);
      performance.totalInvoices++;
      const revenue = parseFloat(invoice.totalAmount || '0');
      performance.totalRevenue += revenue;
      performance.invoiceValues.push(revenue);
    });

    // تحويل أداء الشركات إلى مصفوفة
    const companyPerformance = Array.from(companyPerformanceMap.values()).map(performance => ({
      id: performance.id,
      name: performance.name,
      totalInvoices: performance.totalInvoices,
      totalRevenue: Math.round(performance.totalRevenue * 100) / 100,
      averageInvoiceValue: performance.invoiceValues.length > 0
        ? Math.round((performance.invoiceValues.reduce((sum: number, v: number) => sum + v, 0) / performance.invoiceValues.length) * 100) / 100
        : 0,
      performanceScore: calculatePerformanceScore(performance.totalInvoices, performance.totalRevenue, 0.4, 0.6)
    })).sort((a, b) => b.performanceScore - a.performanceScore);

    // البيانات النهائية
    const reportData: EntityReportData = {
      intermediaries: intermediariesStats,
      companies: companiesStats,
      clients: clientsStats,
      intermediaryPerformance,
      companyPerformance
    };

    // التحقق من وجود بيانات
    const hasAnyData = intermediariesStats.total > 0 || 
                      companiesStats.total > 0 || 
                      clientsStats.total > 0 ||
                      intermediaryPerformance.length > 0 ||
                      companyPerformance.length > 0;

    if (!hasAnyData) {
      return NextResponse.json({
        success: true,
        data: reportData,
        message: 'لا توجد بيانات للإحصائيات في الفترة المحددة',
        hasData: false
      });
    }

    return NextResponse.json({
      success: true,
      data: reportData,
      message: 'تم جلب تقرير الكيانات بنجاح',
      hasData: true,
      filters: {
        startDate,
        endDate,
        dateRange: startDate && endDate ? `${startDate} إلى ${endDate}` : 'جميع التواريخ'
      }
    });

  } catch (error) {
    console.error('خطأ في جلب تقرير الكيانات:', error);
    
    return NextResponse.json({
      success: false,
      error: 'خطأ في جلب التقرير',
      message: 'حدث خطأ أثناء معالجة البيانات',
      details: error instanceof Error ? error.message : 'خطأ غير معروف'
    }, { status: 500 });
  }
});

export const POST = requireAuth(async (request, user) => {
  try {
    const body = await request.json();
    
    // التحقق من وجود مرشحات التاريخ
    const { startDate, endDate } = body;
    
    if (!startDate || !endDate) {
      return NextResponse.json({
        success: false,
        error: 'مرشحات التاريخ مطلوبة',
        message: 'يجب تحديد تاريخ البداية والنهاية'
      }, { status: 400 });
    }

    // التحقق من صحة التواريخ
    const start = new Date(startDate);
    const end = new Date(endDate);
    
    if (isNaN(start.getTime()) || isNaN(end.getTime())) {
      return NextResponse.json({
        success: false,
        error: 'صيغة التاريخ غير صحيحة',
        message: 'يرجى استخدام صيغة التاريخ الصحيحة (YYYY-MM-DD)'
      }, { status: 400 });
    }
    
    if (start > end) {
      return NextResponse.json({
        success: false,
        error: 'تاريخ البداية بعد تاريخ النهاية',
        message: 'تاريخ البداية يجب أن يكون قبل تاريخ النهاية'
      }, { status: 400 });
    }

    // إعادة توجيه طلب POST إلى GET مع المرشحات
    const url = new URL(request.url);
    url.searchParams.set('startDate', startDate);
    url.searchParams.set('endDate', endDate);
    
    const filteredRequest = new Request(url.toString(), {
      method: 'GET',
      headers: request.headers
    });

    return GET(filteredRequest as any);

  } catch (error) {
    console.error('خطأ في فلترة تقرير الكيانات:', error);
    
    return NextResponse.json({
      success: false,
      error: 'خطأ في فلترة التقرير',
      message: 'حدث خطأ أثناء معالجة المرشحات',
      details: error instanceof Error ? error.message : 'خطأ غير معروف'
    }, { status: 500 });
  }
});