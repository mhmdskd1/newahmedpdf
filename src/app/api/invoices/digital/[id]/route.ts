import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';

const updateDigitalInvoiceSchema = z.object({
  invoiceAmount: z.number().optional(),
  vatRate: z.number().optional(),
  distributionData: z.object({
    mainIntermediary: z.object({
      id: z.string(),
      name: z.string(),
      percentage: z.number(),
      amount: z.number(),
    }).nullable().optional(),
    ourShare: z.object({
      percentage: z.number(),
      amount: z.number(),
    }).optional(),
    additionalIntermediaries: z.array(z.object({
      id: z.string(),
      name: z.string(),
      percentage: z.number(),
      amount: z.number(),
    })).optional(),
  }).optional(),
});

const paymentStatusSchema = z.object({
  isPaid: z.boolean(),
  paymentDate: z.string().optional(),
});

// Helper function to verify auth (محاكاة)
async function verifyAuth(request: NextRequest) {
  const authHeader = request.headers.get('authorization');
  
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return null;
  }

  // للمحاكاة، نرجع مستخدم تجريبي
  return {
    id: 'demo-user-id',
    email: 'admin@system.com'
  };
}

// Helper function to add account movement (محاكاة)
async function addAccountMovement(data: {
  userId: string;
  accountId: string;
  invoiceId: string;
  movementType: 'credit' | 'debit';
  amount: number;
  description: string;
}) {
  // في التطبيق الحقيقي، ستُحفظ حركة الحساب في قاعدة البيانات
  console.log('حركة حساب جديدة:', data);
  return null; // بدون أخطاء
}

// GET - جلب تفاصيل فاتورة رقمية محددة
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const user = await verifyAuth(request);
    if (!user) {
      return NextResponse.json(
        { success: false, message: 'غير مصرح لك بالوصول' },
        { status: 401 }
      );
    }

    const invoiceId = params.id;

    // في التطبيق الحقيقي، ستُجلب الفاتورة من قاعدة البيانات
    // هنا نرجع بيانات تجريبية
    const mockInvoice = {
      id: invoiceId,
      userId: user.id,
      invoiceNumber: 'DIG-001',
      invoiceAmount: 1210,
      amountWithoutVat: 1000,
      vatAmount: 210,
      vatRate: 21,
      totalAmount: 1210,
      isPaid: false,
      status: 'pending',
      paymentDate: null,
      responseMessage: null,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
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
        additionalIntermediaries: []
      }
    };

    if (!mockInvoice) {
      return NextResponse.json(
        { success: false, message: 'الفاتورة غير موجودة' },
        { status: 404 }
      );
    }

    // جلب distributionData من JSON
    const distributionData = mockInvoice.distributionData || {};
    
    // حساب المبالغ لكل وسيط
    const calculatedData = {
      ourShare: {
        percentage: distributionData.ourPercentage || 0,
        amount: distributionData.ourShare || 0
      },
      mainIntermediary: distributionData.mainIntermediary ? {
        id: distributionData.mainIntermediary.id,
        name: distributionData.mainIntermediary.name,
        percentage: distributionData.mainIntermediary.percentage,
        amount: distributionData.mainIntermediary.amount || 0,
        profit: distributionData.mainIntermediary.profit || 0
      } : null,
      additionalIntermediaries: (distributionData.additionalIntermediaries || []).map((intermediary: any) => ({
        id: intermediary.id,
        name: intermediary.name,
        percentage: intermediary.percentage,
        profit: intermediary.profit || 0
      }))
    };

    // إرجاع التفاصيل بالتنسيق المطلوب
    return NextResponse.json({
      success: true,
      data: {
        id: mockInvoice.id,
        invoiceNumber: mockInvoice.invoiceNumber,
        invoiceAmount: mockInvoice.invoiceAmount,
        amountWithoutVat: mockInvoice.amountWithoutVat,
        vatAmount: mockInvoice.vatAmount,
        vatRate: mockInvoice.vatRate,
        totalAmount: mockInvoice.totalAmount,
        isPaid: mockInvoice.isPaid,
        status: mockInvoice.status,
        paymentDate: mockInvoice.paymentDate,
        responseMessage: mockInvoice.responseMessage,
        createdAt: mockInvoice.createdAt,
        updatedAt: mockInvoice.updatedAt,
        distributionData: calculatedData,
        // إجماليات المحسوبة
        totals: {
          totalDistribution: (
            (calculatedData.ourShare.amount || 0) +
            (calculatedData.mainIntermediary?.amount || 0) +
            (calculatedData.additionalIntermediaries || [])
              .reduce((sum, intermediary) => sum + (intermediary.profit || 0), 0)
          ),
          remainingAmount: (mockInvoice.amountWithoutVat || 0) - (
            (calculatedData.ourShare.amount || 0) +
            (calculatedData.mainIntermediary?.profit || 0) +
            (calculatedData.additionalIntermediaries || [])
              .reduce((sum, intermediary) => sum + (intermediary.profit || 0), 0)
          )
        }
      }
    });

  } catch (error) {
    console.error('Get digital invoice error:', error);
    return NextResponse.json(
      { success: false, message: 'خطأ في جلب تفاصيل الفاتورة الرقمية' },
      { status: 500 }
    );
  }
}

// PUT - تعديل فاتورة رقمية
export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const user = await verifyAuth(request);
    if (!user) {
      return NextResponse.json(
        { success: false, message: 'غير مصرح لك بالوصول' },
        { status: 401 }
      );
    }

    const body = await request.json();
    const validatedData = updateDigitalInvoiceSchema.parse(body);
    const invoiceId = params.id;

    // في التطبيق الحقيقي، ستُجلب الفاتورة وتُحدث في قاعدة البيانات
    // هنا نرجع استجابة نجاح وهمية
    
    return NextResponse.json({
      success: true,
      message: 'تم تعديل الفاتورة الرقمية بنجاح',
      data: {
        id: invoiceId,
        updatedAt: new Date().toISOString()
      }
    });

  } catch (error) {
    console.error('Update digital invoice error:', error);
    
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { success: false, message: 'بيانات غير صحيحة', errors: error.errors },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { success: false, message: 'خطأ في تعديل الفاتورة الرقمية' },
      { status: 500 }
    );
  }
}

// PATCH - تحديث حالة الدفع
export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const user = await verifyAuth(request);
    if (!user) {
      return NextResponse.json(
        { success: false, message: 'غير مصرح لك بالوصول' },
        { status: 401 }
      );
    }

    const body = await request.json();
    const validatedData = paymentStatusSchema.parse(body);
    const invoiceId = params.id;

    // في التطبيق الحقيقي، ستُحدث حالة الدفع في قاعدة البيانات
    // هنا نرجع استجابة نجاح وهمية
    
    return NextResponse.json({
      success: true,
      message: validatedData.isPaid ? 'تم تسجيل دفع الفاتورة بنجاح' : 'تم إلغاء دفع الفاتورة بنجاح',
      data: {
        id: invoiceId,
        isPaid: validatedData.isPaid,
        updatedAt: new Date().toISOString()
      }
    });

  } catch (error) {
    console.error('Update digital invoice payment status error:', error);
    
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { success: false, message: 'بيانات غير صحيحة', errors: error.errors },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { success: false, message: 'خطأ في تحديث حالة الدفع' },
      { status: 500 }
    );
  }
}

// DELETE - حذف فاتورة رقمية
export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const user = await verifyAuth(request);
    if (!user) {
      return NextResponse.json(
        { success: false, message: 'غير مصرح لك بالوصول' },
        { status: 401 }
      );
    }

    const invoiceId = params.id;

    // في التطبيق الحقيقي، ستُحذف الفاتورة من قاعدة البيانات
    return NextResponse.json({
      success: true,
      message: 'تم حذف الفاتورة الرقمية بنجاح'
    });

  } catch (error) {
    console.error('Delete digital invoice error:', error);
    return NextResponse.json(
      { success: false, message: 'خطأ في حذف الفاتورة الرقمية' },
      { status: 500 }
    );
  }
}