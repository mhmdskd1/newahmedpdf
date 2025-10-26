import jwt from 'jsonwebtoken';
import { NextRequest } from 'next/server';
import { db } from '@/lib/db';
import { users } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';

export interface AuthUser {
  id: string;
  username: string;
  email: string;
  fullName: string;
  role: 'admin' | 'employee';
  permissions: string[];
}

// مستخدمين مؤقتين للاختبار والعمل بدون قاعدة بيانات
const TEMP_USERS = [
  {
    id: '11111111-1111-1111-1111-111111111111',
    username: 'admin',
    password: '$2a$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/lewfBmdBX8DF1.mTe', // admin123
    email: 'admin@invoicesystem.com',
    fullName: 'مدير النظام',
    role: 'admin' as const,
    permissions: ['*'], // جميع الصلاحيات
    isActive: true,
    createdAt: '2024-01-01T00:00:00.000Z',
    updatedAt: '2024-01-01T00:00:00.000Z',
  },
  {
    id: '22222222-2222-2222-2222-222222222222',
    username: 'employee',
    password: '$2a$12$QH0WvgT5Nh3L7VdG9oXhOOmQqr/k4VrLx2L/1nJ5.CryGKj7HVjxm', // emp123
    email: 'employee@invoicesystem.com',
    fullName: 'موظف النظام',
    role: 'employee' as const,
    permissions: ['*'], // جميع الصلاحيات للموظف أيضاً
    isActive: true,
    createdAt: '2024-01-01T00:00:00.000Z',
    updatedAt: '2024-01-01T00:00:00.000Z',
  },
];

export async function verifyAuth(request: NextRequest): Promise<AuthUser | null> {
  try {
    const authHeader = request.headers.get('Authorization');
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return null;
    }

    const token = authHeader.substring(7);
    const decoded = jwt.verify(
      token,
      process.env.NEXTAUTH_SECRET || '8f2a9e4c6d1b5a3f7e9c2d8b4f6a1e5c9d7b3f8a2e6c4d9b7f1a5e8c3d6b9f2a4e'
    ) as any;

    // أولاً: البحث في المستخدمين المؤقتين
    const tempUser = TEMP_USERS.find(u => u.id === decoded.userId);
    if (tempUser) {
      return {
        id: tempUser.id,
        username: tempUser.username,
        email: tempUser.email,
        fullName: tempUser.fullName,
        role: tempUser.role,
        permissions: tempUser.permissions,
      };
    }

    // ثانياً: إذا لم يجد في المؤقتين، ابحث في قاعدة البيانات
    try {
      const [user] = await db
        .select()
        .from(users)
        .where(eq(users.id, decoded.userId))
        .limit(1);

      if (!user || !user.isActive) {
        return null;
      }

      return {
        id: user.id,
        username: user.username,
        email: user.email,
        fullName: user.fullName,
        role: user.role as 'admin' | 'employee',
        permissions: user.permissions || [],
      };
    } catch (dbError) {
      console.log('Database not connected, using temp users only');
      // إذا فشل الاتصال بقاعدة البيانات، استمر مع المستخدمين المؤقتين فقط
      return null;
    }
  } catch (error) {
    console.error('Auth verification error:', error);
    return null;
  }
}

export function hasPermission(user: AuthUser, permission: string): boolean {
  if (user.role === 'admin') return true;
  return user.permissions.includes(permission);
}

export function requireAuth(handler: (request: NextRequest, user: AuthUser) => Promise<Response>) {
  return async (request: NextRequest) => {
    const user = await verifyAuth(request);
    
    if (!user) {
      return new Response(
        JSON.stringify({ success: false, message: 'غير مصرح لك بالوصول' }),
        { status: 401, headers: { 'Content-Type': 'application/json' } }
      );
    }

    return handler(request, user);
  };
}

export function requirePermission(permission: string) {
  return function(handler: (request: NextRequest, user: AuthUser) => Promise<Response>) {
    return async (request: NextRequest) => {
      const user = await verifyAuth(request);
      
      if (!user) {
        return new Response(
          JSON.stringify({ success: false, message: 'غير مصرح لك بالوصول' }),
          { status: 401, headers: { 'Content-Type': 'application/json' } }
        );
      }

      if (!hasPermission(user, permission)) {
        return new Response(
          JSON.stringify({ success: false, message: 'ليس لديك صلاحية للقيام بهذا الإجراء' }),
          { status: 403, headers: { 'Content-Type': 'application/json' } }
        );
      }

      return handler(request, user);
    };
  };
}