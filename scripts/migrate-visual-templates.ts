import { db } from '../src/lib/db';
import { sql } from 'drizzle-orm';
import * as fs from 'fs';
import * as path from 'path';

async function runMigration() {
  try {
    console.log('بدء تشغيل migration للقوالب المرئية...');
    
    // قراءة ملف SQL
    const migrationPath = path.join(__dirname, '../drizzle/add_visual_templates.sql');
    const migrationSQL = fs.readFileSync(migrationPath, 'utf-8');
    
    // تشغيل SQL
    await db.execute(sql.raw(migrationSQL));
    
    console.log('تم إنشاء جدول القوالب المرئية بنجاح!');
    process.exit(0);
  } catch (error) {
    console.error('خطأ في تشغيل Migration:', error);
    process.exit(1);
  }
}

runMigration();
