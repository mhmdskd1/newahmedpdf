import { NextRequest, NextResponse } from 'next/server';
import { Database, User } from '@/lib/database';

// واجهات البيانات
interface UpdatePermissionsRequest {
  permissions: string[];
}

interface PermissionsResponse {
  success: boolean;
  message?: string;
  error?: string;
}

// PATCH /api/employees/[id]/permissions - تحديث صلاحيات موظف
export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
): Promise<NextResponse<PermissionsResponse>> {
  try {
    const { id } = params;
    const body: UpdatePermissionsRequest = await request.json();

    if (!id) {
      return NextResponse.json(
        { success: false, error: 'معرف الموظف مطلوب' },
        { status: 400 }
      );
    }

    const { permissions } = body;

    if (!permissions || !Array.isArray(permissions)) {
      return NextResponse.json(
        { success: false, error: 'قائمة الصلاحيات مطلوبة ويجب أن تكون مصفوفة' },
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

    // التحقق من صحة الصلاحيات
    const validPermissions = [
      'system_settings',
      'manage_users',
      'view_reports',
      'manage_companies',
      'manage_clients',
      'manage_invoices',
      'manage_finance',
      'manage_employees',
      'view_dashboard',
      'view_own_reports',
      'create_invoices',
      'edit_invoices',
      'delete_invoices',
      'view_invoices',
      'send_invoices',
      'manage_payments',
      'view_payments',
      'manage_expenses',
      'view_expenses',
      'manage_intermediaries',
      'view_intermediaries',
      'manage_company_fund',
      'view_company_fund',
      'export_data',
      'print_reports'
    ];

    const invalidPermissions = permissions.filter(permission => 
      !validPermissions.includes(permission)
    );

    if (invalidPermissions.length > 0) {
      return NextResponse.json(
        { 
          success: false, 
          error: `صلاحيات غير صالحة: ${invalidPermissions.join(', ')}` 
        },
        { status: 400 }
      );
    }

    // تحديث صلاحيات الموظف
    const updatedEmployee = Database.updateUser(id, { permissions });

    if (!updatedEmployee) {
      return NextResponse.json(
        { success: false, error: 'فشل في تحديث صلاحيات الموظف' },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      message: 'تم تحديث صلاحيات الموظف بنجاح'
    });

  } catch (error) {
    console.error('خطأ في تحديث صلاحيات الموظف:', error);
    return NextResponse.json(
      { success: false, error: 'خطأ في تحديث صلاحيات الموظف' },
      { status: 500 }
    );
  }
}