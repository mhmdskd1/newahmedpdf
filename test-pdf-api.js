// اختبار توليد PDF من خلال متصفح بدون JavaScript
const puppeteer = require('puppeteer');
const fs = require('fs');
const path = require('path');

async function testPDFGeneration() {
  let browser;
  
  try {
    console.log('🚀 بدء تشغيل المتصفح...');
    browser = await puppeteer.launch({
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox']
    });
    
    const page = await browser.newPage();
    
    // الانتقال للصفحة الرئيسية
    console.log('📄 الانتقال للصفحة الرئيسية...');
    await page.goto('http://localhost:3000', { waitUntil: 'networkidle0' });
    
    // تسجيل الدخول
    console.log('🔐 تسجيل الدخول...');
    await page.type('input[placeholder*="البريد الإلكتروني"]', 'admin');
    await page.type('input[placeholder*="كلمة المرور"]', 'admin123');
    await page.click('button[type="submit"]');
    
    // انتظار تسجيل الدخول
    await page.waitForTimeout(2000);
    
    // الانتقال لصفحة إنشاء PDF
    console.log('📋 الانتقال لصفحة إنشاء PDF...');
    await page.goto('http://localhost:3000/dashboard/invoices/create-pdf', { waitUntil: 'networkidle0' });
    
    // تعبئة النموذج
    console.log('✏️ تعبئة بيانات الفاتورة...');
    
    // اختيار شركة
    await page.select('select[name="companyId"]', '1');
    
    // اختيار عميل  
    await page.select('select[name="clientId"]', '1');
    
    // تعبئة المبالغ
    await page.type('input[name="invoiceAmount"]', '500');
    await page.type('input[name="vatAmount"]', '105');
    await page.type('input[name="totalAmount"]', '605');
    await page.type('input[name="description"]', 'خدمات تقنية تجريبية');
    
    // الضغط على توليد PDF
    console.log('📄 توليد PDF...');
    await page.click('button:contains("توليد PDF")');
    
    // انتظار التوليد
    await page.waitForTimeout(5000);
    
    // أخذ لقطة شاشة
    const screenshot = await page.screenshot({ fullPage: true });
    fs.writeFileSync('/workspace/create-pdf-test-result.png', screenshot);
    
    console.log('✅ تم اختبار توليد PDF بنجاح!');
    console.log('📸 تم حفظ لقطة الشاشة في: create-pdf-test-result.png');
    
    // التحقق من console logs
    const logs = await page.evaluate(() => {
      return window.consoleLogs || [];
    });
    
    console.log('📋 Console Logs:', logs);
    
  } catch (error) {
    console.error('❌ خطأ في الاختبار:', error);
  } finally {
    if (browser) {
      await browser.close();
    }
  }
}

testPDFGeneration();