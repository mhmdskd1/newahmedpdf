import { NextRequest, NextResponse } from 'next/server';
import { Database, User } from '@/lib/database';

// واجهات البيانات
interface UpdateStatusRequest {
  isActive: boolean;
}

interface StatusResponse {
  success: boolean;
  message?: string;
  error?: string;
}

// PATCH /api/employees/[id]/status - تفعيل/تعطيل موظف
export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
): Promise<NextResponse<StatusResponse>> {
  try {
    const { id } = params;
    const body: UpdateStatusRequest = await request.json();

    if (!id) {
      return NextResponse.json(
        { success: false, error: 'معرف الموظف مطلوب' },
        { status: 400 }
      );
    }

    const { isActive } = body;

    if (typeof isActive !== 'boolean') {
      return NextResponse.json(
        { success: false, error: 'حالة النشاط يجب أن تكون قيمة منطقية (true/false)' },
        { status: 400 }
      );
    }

    // التحقق من وجود الموظف
    const allUsers = Database.getUsers();
    const existingEmployee = allUsers.find(user => user.id === id);

    if (!existingEmployee) {
      return NextResponse.json(
        { success: false, error: 'الموظف غير موجود' },
        { status: 404 }
      );
    }

    // منع تعطيل آخر مدير نشط
    if (existingEmployee.role === 'admin' && existingEmployee.isActive && !isActive) {
      const activeAdmins = allUsers.filter(user => 
        user.role === 'admin' && user.isActive && user.id !== id
      );

      if (activeAdmins.length === 0) {
        return NextResponse.json(
          { success: false, error: 'لا يمكن تعطيل آخر مدير نشط في النظام' },
          { status: 400 }
        );
      }
    }

    // تحديث حالة النشاط
    const updatedEmployee = Database.updateUser(id, { isActive });

    if (!updatedEmployee) {
      return NextResponse.json(
        { success: false, error: 'فشل في تحديث حالة الموظف' },
        { status: 500 }
      );
    }

    const statusMessage = isActive ? 'تم تفعيل الموظف بنجاح' : 'تم تعطيل الموظف بنجاح';

    return NextResponse.json({
      success: true,
      message: statusMessage
    });

  } catch (error) {
    console.error('خطأ في تحديث حالة الموظف:', error);
    return NextResponse.json(
      { success: false, error: 'خطأ في تحديث حالة الموظف' },
      { status: 500 }
    );
  }
}