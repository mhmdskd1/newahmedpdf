import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth-middleware';
import { db } from '@/lib/db';
import { intermediaries, digitalInvoices, pdfInvoices } from '@/lib/db/schema';
import { eq, and, sql, inArray } from 'drizzle-orm';

export const GET = requireAuth(async (request, user) => {
  try {
    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '10');
    const search = searchParams.get('search') || '';
    const type = searchParams.get('type') || ''; // intermediary, financer
    const sortBy = searchParams.get('sortBy') || 'name'; // name, totalOwed, pendingAmount
    const sortOrder = searchParams.get('sortOrder') || 'asc'; // asc, desc

    // بناء الاستعلام الأساسي
    let queryBuilder = db.select({
      id: intermediaries.id,
      name: intermediaries.name,
      type: intermediaries.type,
      email: intermediaries.email,
      phone: intermediaries.phone,
      initialBalance: intermediaries.initialBalance,
      currentBalance: intermediaries.currentBalance,
      createdAt: intermediaries.createdAt,
    }).from(intermediaries).where(eq(intermediaries.userId, user.id));

    const intermediariesList = await queryBuilder;

    // تطبيق البحث والفلترة
    let filteredIntermediaries = intermediariesList;
    
    if (search) {
      filteredIntermediaries = filteredIntermediaries.filter(intermediary => 
        intermediary.name.toLowerCase().includes(search.toLowerCase())
      );
    }

    if (type) {
      filteredIntermediaries = filteredIntermediaries.filter(intermediary => 
        intermediary.type === type
      );
    }

    // الحصول على جميع الفواتير الرقمية للمستخدم
    const allDigitalInvoices = await db.select().from(digitalInvoices)
      .where(eq(digitalInvoices.userId, user.id));

    // الحصول على جميع الفواتير PDF للمستخدم
    const allPdfInvoices = await db.select().from(pdfInvoices)
      .where(eq(pdfInvoices.userId, user.id));

    // حساب الأرصدة لكل وسيط
    const intermediaryBalances = filteredIntermediaries.map(intermediary => {
      let totalOwed = 0;
      let paidAmount = 0;
      let invoiceCount = 0;

      // حساب من الفواتير الرقمية
      const digitalInvoicesForIntermediary = allDigitalInvoices.filter(invoice => {
        const distributionData = invoice.distributionData as any;
        if (!distributionData) return false;

        // البحث في mainIntermediary
        const mainIntermediaryMatch = distributionData.mainIntermediary?.id === intermediary.id;
        
        // البحث في additionalIntermediaries
        const additionalIntermediaryMatch = (distributionData.additionalIntermediaries || [])
          .some((addInt: any) => addInt.id === intermediary.id);

        return mainIntermediaryMatch || additionalIntermediaryMatch;
      });

      // حساب مبالغ الفواتير الرقمية
      digitalInvoicesForIntermediary.forEach(invoice => {
        const distributionData = invoice.distributionData as any;
        let intermediaryAmount = 0;

        if (distributionData?.mainIntermediary?.id === intermediary.id) {
          intermediaryAmount += Number(distributionData.mainIntermediary.amount || 0);
        }

        if (distributionData?.additionalIntermediaries) {
          const additionalAmount = (distributionData.additionalIntermediaries as any[])
            .filter(addInt => addInt.id === intermediary.id)
            .reduce((sum, addInt) => sum + Number(addInt.amount || 0), 0);
          intermediaryAmount += additionalAmount;
        }

        totalOwed += intermediaryAmount;
        if (invoice.isPaid) {
          paidAmount += intermediaryAmount;
        }
        invoiceCount += 1;
      });

      // حساب من فواتير PDF
      const pdfInvoicesForIntermediary = allPdfInvoices.filter(invoice => 
        invoice.intermediaryId === intermediary.id
      );

      pdfInvoicesForIntermediary.forEach(invoice => {
        totalOwed += Number(invoice.theirAmount || 0);
        paidAmount += Number(invoice.paidAmount || 0);
        invoiceCount += 1;
      });

      const pendingAmount = totalOwed - paidAmount;

      return {
        id: intermediary.id,
        intermediaryId: intermediary.id,
        name: intermediary.name,
        type: intermediary.type,
        email: intermediary.email,
        phone: intermediary.phone,
        totalOwed: Number(totalOwed.toFixed(2)),
        paidAmount: Number(paidAmount.toFixed(2)),
        pendingAmount: Number(pendingAmount.toFixed(2)),
        invoiceCount,
        initialBalance: Number(intermediary.initialBalance || 0),
        currentBalance: Number(intermediary.currentBalance || 0),
        createdAt: intermediary.createdAt.toISOString(),
        paymentStatus: pendingAmount > 0 ? 'pending' : 'settled',
      };
    });

    // ترتيب النتائج
    const sortedBalances = intermediaryBalances.sort((a, b) => {
      let aValue: any, bValue: any;

      switch (sortBy) {
        case 'totalOwed':
          aValue = a.totalOwed;
          bValue = b.totalOwed;
          break;
        case 'pendingAmount':
          aValue = a.pendingAmount;
          bValue = b.pendingAmount;
          break;
        case 'invoiceCount':
          aValue = a.invoiceCount;
          bValue = b.invoiceCount;
          break;
        case 'paymentStatus':
          aValue = a.paymentStatus;
          bValue = b.paymentStatus;
          break;
        default:
          aValue = a.name;
          bValue = b.name;
      }

      if (sortOrder === 'desc') {
        return aValue > bValue ? -1 : aValue < bValue ? 1 : 0;
      } else {
        return aValue < bValue ? -1 : aValue > bValue ? 1 : 0;
      }
    });

    // تطبيق التصفح (pagination)
    const startIndex = (page - 1) * limit;
    const endIndex = startIndex + limit;
    const paginatedBalances = sortedBalances.slice(startIndex, endIndex);

    // حساب الإحصائيات العامة
    const summary = {
      total_intermediaries: sortedBalances.length,
      total_amount_owed: sortedBalances.reduce((sum, balance) => sum + balance.totalOwed, 0),
      total_paid_amount: sortedBalances.reduce((sum, balance) => sum + balance.paidAmount, 0),
      total_pending_amount: sortedBalances.reduce((sum, balance) => sum + balance.pendingAmount, 0),
      total_invoice_count: sortedBalances.reduce((sum, balance) => sum + balance.invoiceCount, 0),
      intermediaries_with_pending: sortedBalances.filter(b => b.pendingAmount > 0).length,
      intermediaries_settled: sortedBalances.filter(b => b.pendingAmount === 0).length,
      intermediaries_with_invoices: sortedBalances.filter(b => b.invoiceCount > 0).length,
      intermediaries_without_invoices: sortedBalances.filter(b => b.invoiceCount === 0).length,
    };

    return NextResponse.json({
      success: true,
      data: paginatedBalances,
      summary,
      pagination: {
        current_page: page,
        total_pages: Math.ceil(sortedBalances.length / limit),
        total_items: sortedBalances.length,
        per_page: limit,
      },
      filters: {
        search,
        type,
        sortBy,
        sortOrder,
      },
      message: 'تم جلب أرصدة الوسطاء بنجاح',
    });

  } catch (error) {
    console.error('خطأ في جلب أرصدة الوسطاء:', error);
    return NextResponse.json({
      success: false,
      error: 'خطأ في جلب أرصدة الوسطاء',
      message: 'حدث خطأ أثناء جلب البيانات',
    }, { status: 500 });
  }
});