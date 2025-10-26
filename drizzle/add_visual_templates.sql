-- Migration: إضافة جدول القوالب المرئية
-- Created: 2025-10-25

CREATE TABLE IF NOT EXISTS visual_invoice_templates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(255) NOT NULL,
  description TEXT,
  template_data JSONB NOT NULL,
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMP DEFAULT NOW() NOT NULL
);

-- إنشاء index على user_id لتحسين الأداء
CREATE INDEX IF NOT EXISTS idx_visual_templates_user_id ON visual_invoice_templates(user_id);

-- إنشاء index على is_active لتحسين الأداء
CREATE INDEX IF NOT EXISTS idx_visual_templates_is_active ON visual_invoice_templates(is_active);

-- إضافة تعليق على الجدول
COMMENT ON TABLE visual_invoice_templates IS 'جدول لحفظ قوالب الفواتير المرئية القابلة للتحرير';
COMMENT ON COLUMN visual_invoice_templates.template_data IS 'بيانات القالب بصيغة JSON تحتوي على العناصر ومواقعها وخصائصها';
