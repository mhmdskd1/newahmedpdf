import { NextRequest, NextResponse } from 'next/server';
import { Database } from '@/lib/database';

// في التطبيق الحقيقي، هذا سيأتي من نظام المصادقة
function getCurrentUser(request: NextRequest) {
  // للمحاكاة، نستخدم المستخدم التجريبي
  const authHeader = request.headers.get('authorization');
  if (authHeader && authHeader.includes('demo-token')) {
    return Database.findUserByEmail('admin@system.com');
  }
  return Database.findUserByEmail('admin@system.com');
}

// أنواع البيانات
interface DigitalInvoice {
  id: string;
  userId: string;
  invoiceNumber: string;
  invoiceAmount: number;
  vatRate: number;
  vatAmount: number;
  totalAmount: number;
  amountWithoutVat: number;
  distributionData: any;
  isPaid: boolean;
  status: string;
  paymentDate?: string;
  responseMessage?: string;
  createdAt: string;
  updatedAt: string;
}

// POST - إنشاء فاتورة رقمية جديدة
export async function POST(request: NextRequest) {
  try {
    const user = getCurrentUser(request);
    if (!user) {
      return NextResponse.json(
        { success: false, message: 'غير مصرح لك بالوصول' },
        { status: 401 }
      );
    }

    const body = await request.json();
    
    // التحقق من البيانات المطلوبة
    if (!body.invoiceAmount || body.invoiceAmount <= 0) {
      return NextResponse.json(
        { success: false, message: 'مبلغ الفاتورة مطلوب ويجب أن يكون أكبر من صفر' },
        { status: 400 }
      );
    }

    // حساب المبلغ الأساسي من الإجمالي
    const totalWithVat = body.invoiceAmount || 0;
    const vatRate = body.vatRate || 0;
    
    let amountWithoutVat = 0;
    let vatAmount = 0;
    
    if (vatRate === -1) {
      // VAT Verlicht (9%)
      amountWithoutVat = totalWithVat / 1.09;
      vatAmount = totalWithVat - amountWithoutVat;
    } else if (vatRate > 0) {
      amountWithoutVat = totalWithVat / (1 + vatRate / 100);
      vatAmount = totalWithVat - amountWithoutVat;
    } else {
      amountWithoutVat = totalWithVat;
      vatAmount = 0;
    }

    // حساب توزيع الأرباح
    const ourShare = amountWithoutVat * (body.ourPercentage / 100);
    
    let mainIntermediaryProfit = 0;
    let mainIntermediaryAmount = 0;
    if (body.mainIntermediary && body.mainIntermediary.percentage > 0) {
      mainIntermediaryProfit = amountWithoutVat * (body.mainIntermediary.percentage / 100);
      mainIntermediaryAmount = amountWithoutVat + mainIntermediaryProfit;
    }
    
    // حساب أرباح الوسطاء الإضافيين
    let additionalProfitsTotal = 0;
    (body.additionalIntermediaries || []).forEach((item: any) => {
      additionalProfitsTotal += amountWithoutVat * (item.percentage / 100);
    });

    // إعداد بيانات التوزيع
    const distributionData = {
      ourPercentage: body.ourPercentage,
      ourShare: ourShare,
      mainIntermediary: body.mainIntermediary ? {
        ...body.mainIntermediary,
        amount: mainIntermediaryAmount,
        profit: mainIntermediaryProfit
      } : null,
      additionalIntermediaries: (body.additionalIntermediaries || []).map((item: any) => ({
        ...item,
        profit: amountWithoutVat * (item.percentage / 100)
      })),
      totalProfits: ourShare + mainIntermediaryProfit + additionalProfitsTotal,
    };

    const invoiceId = crypto.randomUUID();
    const invoiceNumber = `DIG-${Date.now()}`;

    // حفظ الفاتورة (في التطبيق الحقيقي ستُحفظ في قاعدة البيانات)
    const invoiceData: DigitalInvoice = {
      id: invoiceId,
      userId: user.id,
      invoiceNumber,
      invoiceAmount: totalWithVat,
      vatRate,
      vatAmount,
      totalAmount: totalWithVat,
      amountWithoutVat,
      distributionData,
      isPaid: false,
      status: 'pending',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    // إرجاع البيانات الكاملة
    return NextResponse.json({
      success: true,
      message: 'تم حفظ الفاتورة الرقمية بنجاح',
      data: {
        invoice: invoiceData,
        calculations: {
          amountWithoutVat,
          vatAmount,
          ourShare,
          mainIntermediaryAmount,
          mainIntermediaryProfit,
          additionalIntermediariesProfitsTotal: additionalProfitsTotal,
          totalProfits: ourShare + mainIntermediaryProfit + additionalProfitsTotal,
          totalVatAmount: vatAmount,
        }
      }
    });

  } catch (error) {
    console.error('خطأ في معالجة الفاتورة الرقمية:', error);
    return NextResponse.json(
      { 
        success: false, 
        message: 'خطأ في الخادم',
        error: error instanceof Error ? error.message : 'خطأ غير معروف'
      },
      { status: 500 }
    );
  }
}

// GET - جلب جميع الفواتير الرقمية
export async function GET(request: NextRequest) {
  try {
    const user = getCurrentUser(request);
    if (!user) {
      return NextResponse.json(
        { success: false, message: 'غير مصرح لك بالوصول' },
        { status: 401 }
      );
    }

    // جلب معاملات الاستعلام
    const { searchParams } = new URL(request.url);
    const isPaid = searchParams.get('isPaid');
    
    // في التطبيق الحقيقي، ستُجلب الفواتير من قاعدة البيانات
    // هنا نرجع بيانات تجريبية
    const mockInvoices: DigitalInvoice[] = [
      {
        id: '1',
        userId: user.id,
        invoiceNumber: 'DIG-001',
        invoiceAmount: 1210,
        vatRate: 21,
        vatAmount: 210,
        totalAmount: 1210,
        amountWithoutVat: 1000,
        distributionData: {
          ourPercentage: 15,
          ourShare: 150,
          mainIntermediary: {
            id: 'int1',
            name: 'الوسيط الأول',
            percentage: 25,
            amount: 250,
            profit: 50
          },
          additionalIntermediaries: [],
          totalProfits: 200
        },
        isPaid: false,
        status: 'pending',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      },
      {
        id: '2',
        userId: user.id,
        invoiceNumber: 'DIG-002',
        invoiceAmount: 2420,
        vatRate: 21,
        vatAmount: 420,
        totalAmount: 2420,
        amountWithoutVat: 2000,
        distributionData: {
          ourPercentage: 10,
          ourShare: 200,
          mainIntermediary: {
            id: 'int2',
            name: 'الوسيط الثاني',
            percentage: 30,
            amount: 600,
            profit: 100
          },
          additionalIntermediaries: [
            {
              id: 'int3',
              name: 'الوسيط الثالث',
              percentage: 5,
              profit: 100
            }
          ],
          totalProfits: 400
        },
        isPaid: true,
        status: 'completed',
        paymentDate: new Date().toISOString(),
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      }
    ];

    // تطبيق فلتر isPaid إذا تم تحديده
    let filteredInvoices = mockInvoices;
    if (isPaid !== null) {
      const paidFilter = isPaid === 'true';
      filteredInvoices = mockInvoices.filter(invoice => invoice.isPaid === paidFilter);
    }

    // حساب الإحصائيات
    const totalInvoices = filteredInvoices.length;
    const paidInvoices = filteredInvoices.filter(invoice => invoice.isPaid).length;
    const unpaidInvoices = totalInvoices - paidInvoices;
    
    const totalAmount = filteredInvoices.reduce((sum, invoice) => sum + invoice.amountWithoutVat, 0);
    const totalVatAmount = filteredInvoices.reduce((sum, invoice) => sum + invoice.vatAmount, 0);

    // حساب إجمالي الأرباح
    const totalOurShare = filteredInvoices.reduce((sum, invoice) => {
      const distribution = invoice.distributionData;
      return sum + (distribution?.ourShare || 0);
    }, 0);

    const totalMainIntermediaryAmount = filteredInvoices.reduce((sum, invoice) => {
      const distribution = invoice.distributionData;
      return sum + (distribution?.mainIntermediary?.amount || 0);
    }, 0);

    const totalAdditionalIntermediariesAmount = filteredInvoices.reduce((sum, invoice) => {
      const distribution = invoice.distributionData;
      const additionalIntermediaries = distribution?.additionalIntermediaries || [];
      return sum + additionalIntermediaries.reduce((intermediarySum: number, intermediary: any) => 
        intermediarySum + (intermediary.profit || 0), 0);
    }, 0);

    // تنسيق البيانات للإرجاع
    const formattedInvoices = filteredInvoices.map(invoice => {
      const distribution = invoice.distributionData || {};
      
      return {
        id: invoice.id,
        invoiceNumber: invoice.invoiceNumber,
        invoiceAmount: invoice.invoiceAmount,
        amountWithoutVat: Math.round(invoice.amountWithoutVat * 100) / 100,
        vatAmount: Math.round(invoice.vatAmount * 100) / 100,
        vatRate: invoice.vatRate,
        isPaid: invoice.isPaid,
        status: invoice.status,
        createdAt: invoice.createdAt,
        updatedAt: invoice.updatedAt,
        distributionData: {
          ourShare: {
            percentage: distribution.ourPercentage || 0,
            amount: Math.round((distribution.ourShare || 0) * 100) / 100
          },
          mainIntermediary: distribution.mainIntermediary ? {
            id: distribution.mainIntermediary.id,
            name: distribution.mainIntermediary.name,
            percentage: distribution.mainIntermediary.percentage,
            amount: Math.round((distribution.mainIntermediary.amount || 0) * 100) / 100,
            profit: Math.round((distribution.mainIntermediary.profit || 0) * 100) / 100
          } : null,
          additionalIntermediaries: (distribution.additionalIntermediaries || []).map((intermediary: any) => ({
            id: intermediary.id,
            name: intermediary.name,
            percentage: intermediary.percentage,
            profit: Math.round((intermediary.profit || 0) * 100) / 100
          }))
        },
        totals: {
          totalDistribution: Math.round((
            (distribution.ourShare || 0) +
            (distribution.mainIntermediary?.amount || 0) +
            (distribution.additionalIntermediaries || [])
              .reduce((sum: number, intermediary: any) => sum + (intermediary.profit || 0), 0)
          ) * 100) / 100,
          remainingAmount: Math.round((invoice.amountWithoutVat - (
            (distribution.ourShare || 0) +
            (distribution.mainIntermediary?.profit || 0) +
            (distribution.additionalIntermediaries || [])
              .reduce((sum: number, intermediary: any) => sum + (intermediary.profit || 0), 0)
          )) * 100) / 100
        }
      };
    });

    // إرجاع البيانات مع الإحصائيات
    return NextResponse.json({
      success: true,
      message: 'تم جلب الفواتير الرقمية بنجاح',
      data: {
        invoices: formattedInvoices,
        pagination: {
          total: totalInvoices,
          paid: paidInvoices,
          unpaid: unpaidInvoices,
          page: 1,
          limit: totalInvoices,
          hasNext: false,
          hasPrevious: false
        },
        statistics: {
          totalAmount: Math.round(totalAmount * 100) / 100,
          totalVatAmount: Math.round(totalVatAmount * 100) / 100,
          totalWithVat: Math.round((totalAmount + totalVatAmount) * 100) / 100,
          totalOurShare: Math.round(totalOurShare * 100) / 100,
          totalMainIntermediaryAmount: Math.round(totalMainIntermediaryAmount * 100) / 100,
          totalAdditionalIntermediariesAmount: Math.round(totalAdditionalIntermediariesAmount * 100) / 100,
          totalDistributionAmount: Math.round((totalOurShare + totalMainIntermediaryAmount + totalAdditionalIntermediariesAmount) * 100) / 100
        },
        filters: {
          isPaid: isPaid !== null ? (isPaid === 'true') : null
        }
      }
    });

  } catch (error) {
    console.error('خطأ في جلب الفواتير الرقمية:', error);
    return NextResponse.json(
      { 
        success: false, 
        message: 'خطأ في الخادم',
        error: error instanceof Error ? error.message : 'خطأ غير معروف'
      },
      { status: 500 }
    );
  }
}