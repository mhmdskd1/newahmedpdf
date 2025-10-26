import { NextRequest, NextResponse } from 'next/server';
import { Database } from '@/lib/database';

// GET - جلب جميع القوالب المرئية
export async function GET(request: NextRequest) {
  try {
    const templates = Database.getVisualTemplates();
    return NextResponse.json(templates);
  } catch (error) {
    console.error('Error fetching visual templates:', error);
    return NextResponse.json(
      { error: 'فشل في جلب القوالب' },
      { status: 500 }
    );
  }
}

// POST - إنشاء قالب مرئي جديد
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { name, description, templateData, userId } = body;

    if (!name || !templateData) {
      return NextResponse.json(
        { error: 'الاسم وبيانات القالب مطلوبة' },
        { status: 400 }
      );
    }

    const newTemplate = Database.addVisualTemplate({
      name,
      description: description || '',
      templateData,
      userId: userId || undefined,
      isActive: true,
    });

    return NextResponse.json(newTemplate, { status: 201 });
  } catch (error) {
    console.error('Error creating visual template:', error);
    return NextResponse.json(
      { error: 'فشل في إنشاء القالب' },
      { status: 500 }
    );
  }
}
