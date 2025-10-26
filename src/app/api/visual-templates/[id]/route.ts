import { NextRequest, NextResponse } from 'next/server';
import { Database } from '@/lib/database';

// GET - جلب قالب محدد
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const template = Database.findVisualTemplateById(params.id);

    if (!template) {
      return NextResponse.json(
        { error: 'القالب غير موجود' },
        { status: 404 }
      );
    }

    return NextResponse.json(template);
  } catch (error) {
    console.error('Error fetching template:', error);
    return NextResponse.json(
      { error: 'فشل في جلب القالب' },
      { status: 500 }
    );
  }
}

// PUT - تحديث قالب
export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const body = await request.json();
    const { name, description, templateData } = body;

    const updatedTemplate = Database.updateVisualTemplate(params.id, {
      name,
      description,
      templateData,
    });

    if (!updatedTemplate) {
      return NextResponse.json(
        { error: 'القالب غير موجود' },
        { status: 404 }
      );
    }

    return NextResponse.json(updatedTemplate);
  } catch (error) {
    console.error('Error updating template:', error);
    return NextResponse.json(
      { error: 'فشل في تحديث القالب' },
      { status: 500 }
    );
  }
}

// DELETE - حذف قالب (soft delete)
export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const success = Database.deleteVisualTemplate(params.id);

    if (!success) {
      return NextResponse.json(
        { error: 'القالب غير موجود' },
        { status: 404 }
      );
    }

    return NextResponse.json({ message: 'تم حذف القالب بنجاح' });
  } catch (error) {
    console.error('Error deleting template:', error);
    return NextResponse.json(
      { error: 'فشل في حذف القالب' },
      { status: 500 }
    );
  }
}
