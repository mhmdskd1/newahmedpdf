import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { Database, User } from '@/lib/database';

// واجهات البيانات
interface UpdateEmployeeRequest {
  username?: string;
  email?: string;
  fullName?: string;
  role?: 'admin' | 'employee';
  isActive?: boolean;
  permissions?: string[];
  password?: string; // كلمة مرور جديدة (اختيارية)
}

// واجهة المستخدم بدون كلمة المرور
interface UserWithoutPassword {
  id: string;
  username: string;
  email: string;
  fullName: string;
  role: 'admin' | 'employee';
  permissions: string[];
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

interface EmployeeResponse {
  success: boolean;
  data?: UserWithoutPassword;
  message?: string;
  error?: string;
}

// GET /api/employees/[id] - جلب موظف واحد
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
): Promise<NextResponse<EmployeeResponse>> {
  try {
    const { id } = params;

    if (!id) {
      return NextResponse.json(
        { success: false, error: 'معرف الموظف مطلوب' },
        { status: 400 }
      );
    }

    // البحث عن الموظف
    const allUsers = Database.getUsers();
    const employee = allUsers.find(user => user.id === id);

    if (!employee) {
      return NextResponse.json(
        { success: false, error: 'الموظف غير موجود' },
        { status: 404 }
      );
    }

    // إزالة كلمة المرور من الاستجابة
    const { password, ...employeeWithoutPassword } = employee;

    return NextResponse.json({
      success: true,
      data: employeeWithoutPassword
    });

  } catch (error) {
    console.error('خطأ في جلب بيانات الموظف:', error);
    return NextResponse.json(
      { success: false, error: 'خطأ في جلب بيانات الموظف' },
      { status: 500 }
    );
  }
}

// PUT /api/employees/[id] - تعديل بيانات موظف
export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
): Promise<NextResponse<EmployeeResponse>> {
  try {
    const { id } = params;
    const body: UpdateEmployeeRequest = await request.json();

    if (!id) {
      return NextResponse.json(
        { success: false, error: 'معرف الموظف مطلوب' },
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

    // التحقق من صحة البيانات
    if (body.email) {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(body.email)) {
        return NextResponse.json(
          { success: false, error: 'البريد الإلكتروني غير صحيح' },
          { status: 400 }
        );
      }
    }

    if (body.password && body.password.length < 8) {
      return NextResponse.json(
        { success: false, error: 'كلمة المرور يجب أن تكون 8 أحرف على الأقل' },
        { status: 400 }
      );
    }

    // التحقق من عدم تضارب أسماء المستخدمين
    if (body.username && body.username !== existingEmployee.username) {
      const userWithSameUsername = Database.findUserByUsername(body.username);
      if (userWithSameUsername && userWithSameUsername.id !== id) {
        return NextResponse.json(
          { success: false, error: 'اسم المستخدم موجود مسبقاً' },
          { status: 409 }
        );
      }
    }

    // التحقق من عدم تضارب البريد الإلكتروني
    if (body.email && body.email !== existingEmployee.email) {
      const userWithSameEmail = Database.findUserByEmail(body.email);
      if (userWithSameEmail && userWithSameEmail.id !== id) {
        return NextResponse.json(
          { success: false, error: 'البريد الإلكتروني موجود مسبقاً' },
          { status: 409 }
        );
      }
    }

    // إعداد التحديثات
    const updates: Partial<User> = {};

    if (body.username) updates.username = body.username;
    if (body.email) updates.email = body.email;
    if (body.fullName) updates.fullName = body.fullName;
    if (body.role) updates.role = body.role;
    if (typeof body.isActive === 'boolean') updates.isActive = body.isActive;
    if (body.permissions) updates.permissions = body.permissions;

    // تشفير كلمة المرور الجديدة إذا تم توفيرها
    if (body.password) {
      const saltRounds = 10;
      updates.password = await bcrypt.hash(body.password, saltRounds);
    }

    // تحديث الموظف
    const updatedEmployee = Database.updateUser(id, updates);

    if (!updatedEmployee) {
      return NextResponse.json(
        { success: false, error: 'فشل في تحديث بيانات الموظف' },
        { status: 500 }
      );
    }

    // إزالة كلمة المرور من الاستجابة
    const { password, ...employeeWithoutPassword } = updatedEmployee;

    return NextResponse.json({
      success: true,
      message: 'تم تحديث بيانات الموظف بنجاح',
      data: employeeWithoutPassword
    });

  } catch (error) {
    console.error('خطأ في تحديث الموظف:', error);
    return NextResponse.json(
      { success: false, error: 'خطأ في تحديث بيانات الموظف' },
      { status: 500 }
    );
  }
}

// DELETE /api/employees/[id] - حذف موظف
export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
): Promise<NextResponse<EmployeeResponse>> {
  try {
    const { id } = params;

    if (!id) {
      return NextResponse.json(
        { success: false, error: 'معرف الموظف مطلوب' },
        { status: 400 }
      );
    }

    // التحقق من وجود الموظف
    const allUsers = Database.getUsers();
    const employeeToDelete = allUsers.find(user => user.id === id);

    if (!employeeToDelete) {
      return NextResponse.json(
        { success: false, error: 'الموظف غير موجود' },
        { status: 404 }
      );
    }

    // منع حذف مدير النظام الوحيد
    if (employeeToDelete.role === 'admin') {
      const adminUsers = allUsers.filter(user => user.role === 'admin' && user.isActive);
      if (adminUsers.length <= 1) {
        return NextResponse.json(
          { success: false, error: 'لا يمكن حذف آخر مدير نشط في النظام' },
          { status: 400 }
        );
      }
    }

    // حذف الموظف
    const deleted = Database.deleteUser(id);

    if (!deleted) {
      return NextResponse.json(
        { success: false, error: 'فشل في حذف الموظف' },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      message: 'تم حذف الموظف بنجاح'
    });

  } catch (error) {
    console.error('خطأ في حذف الموظف:', error);
    return NextResponse.json(
      { success: false, error: 'خطأ في حذف الموظف' },
      { status: 500 }
    );
  }
}