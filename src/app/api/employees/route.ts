import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { Database, User, UserWithoutPassword } from '@/lib/database';

// واجهات البيانات
interface CreateEmployeeRequest {
  username: string;
  email: string;
  password: string;
  fullName: string;
  role: 'admin' | 'employee';
  permissions: string[];
}

interface CreateEmployeeResponse {
  success: boolean;
  message?: string;
  employee?: User;
  error?: string;
}

// واجهة الاستجابة الصحيحة للموظف بدون كلمة المرور
interface CreateEmployeeResponseCorrect {
  success: boolean;
  message?: string;
  employee?: UserWithoutPassword;
  error?: string;
}

// GET /api/employees - جلب جميع الموظفين
export async function GET(request: NextRequest): Promise<NextResponse> {
  try {
    // الحصول على معاملات الطلب
    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '10');
    const search = searchParams.get('search') || '';
    const role = searchParams.get('role') || '';
    const status = searchParams.get('status') || '';

    // جلب جميع المستخدمين (الموظفين)
    const allUsers = Database.getUsers();
    
    // فلترة النتائج
    let filteredUsers = allUsers.filter(user => {
      const matchesSearch = !search || 
        user.fullName.toLowerCase().includes(search.toLowerCase()) ||
        user.email.toLowerCase().includes(search.toLowerCase()) ||
        user.username.toLowerCase().includes(search.toLowerCase());
      
      const matchesRole = !role || user.role === role;
      const matchesStatus = !status || 
        (status === 'active' && user.isActive) ||
        (status === 'inactive' && !user.isActive);
      
      return matchesSearch && matchesRole && matchesStatus;
    });

    // تطبيق التصفح
    const startIndex = (page - 1) * limit;
    const endIndex = startIndex + limit;
    const paginatedUsers = filteredUsers.slice(startIndex, endIndex);

    // حساب الإحصائيات
    const stats = {
      total: filteredUsers.length,
      active: filteredUsers.filter(u => u.isActive).length,
      inactive: filteredUsers.filter(u => !u.isActive).length,
      admins: filteredUsers.filter(u => u.role === 'admin').length,
      employees: filteredUsers.filter(u => u.role === 'employee').length,
    };

    return NextResponse.json({
      success: true,
      data: {
        employees: paginatedUsers,
        pagination: {
          page,
          limit,
          total: filteredUsers.length,
          pages: Math.ceil(filteredUsers.length / limit),
          hasNext: endIndex < filteredUsers.length,
          hasPrev: page > 1,
        },
        stats
      }
    });

  } catch (error) {
    console.error('خطأ في جلب بيانات الموظفين:', error);
    return NextResponse.json(
      { success: false, error: 'خطأ في جلب بيانات الموظفين' },
      { status: 500 }
    );
  }
}

// POST /api/employees - إنشاء موظف جديد
export async function POST(request: NextRequest): Promise<NextResponse<CreateEmployeeResponseCorrect>> {
  try {
    const body: CreateEmployeeRequest = await request.json();
    const { username, email, password, fullName, role, permissions } = body;

    // التحقق من البيانات المطلوبة
    if (!username || !email || !password || !fullName || !role) {
      return NextResponse.json<CreateEmployeeResponseCorrect>(
        { success: false, error: 'جميع الحقول مطلوبة: اسم المستخدم، البريد الإلكتروني، كلمة المرور، الاسم الكامل، والدور' },
        { status: 400 }
      );
    }

    // التحقق من صحة البريد الإلكتروني
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return NextResponse.json<CreateEmployeeResponseCorrect>(
        { success: false, error: 'البريد الإلكتروني غير صحيح' },
        { status: 400 }
      );
    }

    // التحقق من قوة كلمة المرور
    if (password.length < 8) {
      return NextResponse.json<CreateEmployeeResponseCorrect>(
        { success: false, error: 'كلمة المرور يجب أن تكون 8 أحرف على الأقل' },
        { status: 400 }
      );
    }

    // التحقق من عدم وجود اسم المستخدم مسبقاً
    const existingUserByUsername = Database.findUserByUsername(username);
    if (existingUserByUsername) {
      return NextResponse.json<CreateEmployeeResponseCorrect>(
        { success: false, error: 'اسم المستخدم موجود مسبقاً' },
        { status: 409 }
      );
    }

    // التحقق من عدم وجود البريد الإلكتروني مسبقاً
    const existingUserByEmail = Database.findUserByEmail(email);
    if (existingUserByEmail) {
      return NextResponse.json<CreateEmployeeResponseCorrect>(
        { success: false, error: 'البريد الإلكتروني موجود مسبقاً' },
        { status: 409 }
      );
    }

    // تشفير كلمة المرور
    const saltRounds = 10;
    const hashedPassword = await bcrypt.hash(password, saltRounds);

    // إعداد الصلاحيات الافتراضية
    const defaultPermissions = [
      'view_dashboard',
      'view_own_reports'
    ];

    // إضافة صلاحيات خاصة حسب الدور
    let userPermissions = [...defaultPermissions];
    if (role === 'admin') {
      userPermissions = [
        'system_settings',
        'manage_users',
        'view_reports',
        'manage_companies',
        'manage_clients',
        'manage_invoices',
        'manage_finance',
        'manage_employees'
      ];
    }

    // دمج الصلاحيات المخصصة مع الافتراضية
    if (permissions && Array.isArray(permissions)) {
      userPermissions = Array.from(new Set([...userPermissions, ...permissions]));
    }

    // إنشاء المستخدم الجديد
    const newEmployee: User = Database.addUser({
      username,
      email,
      password: hashedPassword,
      fullName,
      role,
      permissions: userPermissions,
      isActive: true
    });

    // إزالة كلمة المرور من الاستجابة
    const { password: _, ...employeeWithoutPassword } = newEmployee;

    return NextResponse.json<CreateEmployeeResponseCorrect>(
      { 
        success: true, 
        message: 'تم إنشاء حساب الموظف بنجاح',
        employee: employeeWithoutPassword as UserWithoutPassword
      },
      { status: 201 }
    );

  } catch (error) {
    console.error('خطأ في إنشاء الموظف:', error);
    return NextResponse.json<CreateEmployeeResponseCorrect>(
      { success: false, error: 'خطأ في إنشاء حساب الموظف' },
      { status: 500 }
    );
  }
}