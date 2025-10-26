#!/usr/bin/env python3
# -*- coding: utf-8 -*-

from selenium import webdriver
from selenium.webdriver.common.by import By
from selenium.webdriver.support.ui import WebDriverWait
from selenium.webdriver.support import expected_conditions as EC
from selenium.webdriver.chrome.options import Options
from selenium.webdriver.common.keys import Keys
import time
import json

def create_pdf_test_screenshot():
    """إنشاء لقطة شاشة لاختبار توليد PDF"""
    
    # إعداد Chrome options
    chrome_options = Options()
    chrome_options.add_argument('--headless')
    chrome_options.add_argument('--no-sandbox')
    chrome_options.add_argument('--disable-dev-shm-usage')
    chrome_options.add_argument('--window-size=1920,1080')
    chrome_options.add_argument('--disable-gpu')
    chrome_options.add_argument('--user-agent=Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36')
    
    try:
        print("🚀 بدء تشغيل المتصفح...")
        driver = webdriver.Chrome(options=chrome_options)
        
        # الانتقال للصفحة الرئيسية
        print("📄 الانتقال للصفحة الرئيسية...")
        driver.get('http://localhost:3000')
        time.sleep(3)
        
        # تسجيل الدخول
        print("🔐 تسجيل الدخول...")
        try:
            # البحث عن حقول تسجيل الدخول
            email_field = WebDriverWait(driver, 10).until(
                EC.presence_of_element_located((By.CSS_SELECTOR, "input[placeholder*='البريد الإلكتروني'], input[type='email'], input[name='email']"))
            )
            password_field = driver.find_element(By.CSS_SELECTOR, "input[placeholder*='كلمة المرور'], input[type='password'], input[name='password']")
            
            # تعبئة البيانات
            email_field.clear()
            email_field.send_keys("admin")
            password_field.clear()
            password_field.send_keys("admin123")
            
            # الضغط على زر تسجيل الدخول
            login_button = driver.find_element(By.CSS_SELECTOR, "button[type='submit'], input[type='submit'], button:contains('تسجيل')")
            login_button.click()
            
            # انتظار تسجيل الدخول
            time.sleep(5)
            
        except Exception as e:
            print(f"⚠️ خطأ في تسجيل الدخول: {e}")
            print("🔄 محاولة المتابعة بدون تسجيل دخول...")
        
        # الانتقال لصفحة إنشاء PDF
        print("📋 الانتقال لصفحة إنشاء PDF...")
        try:
            driver.get('http://localhost:3000/dashboard/invoices/create-pdf')
            time.sleep(5)
            
            # أخذ لقطة شاشة
            print("📸 أخذ لقطة شاشة...")
            driver.save_screenshot('/workspace/create-pdf-final-test.png')
            print("✅ تم حفظ لقطة الشاشة في: create-pdf-final-test.png")
            
            # التحقق من وجود العناصر
            page_source = driver.page_source
            if "توليد PDF" in page_source:
                print("✅ تم العثور على زر 'توليد PDF' في الصفحة")
            if "company" in page_source.lower() or "شركة" in page_source:
                print("✅ تم العثور على حقول الشركة")
            if "client" in page_source.lower() or "عميل" in page_source:
                print("✅ تم العثور على حقول العميل")
                
            # محاولة تعبئة النموذج إذا كان متاحاً
            try:
                print("✏️ محاولة تعبئة النموذج...")
                
                # البحث عن dropdown للشركات
                company_selects = driver.find_elements(By.TAG_NAME, "select")
                for select in company_selects:
                    try:
                        options = select.find_elements(By.TAG_NAME, "option")
                        if len(options) > 1:  # إذا كان هناك خيارات أكثر من خيار واحد
                            select.click()
                            time.sleep(1)
                            if options:
                                options[1].click()  # اختيار الخيار الثاني
                                print("✅ تم اختيار شركة")
                                break
                    except:
                        continue
                
                # البحث عن dropdown للعملاء
                client_selects = driver.find_elements(By.TAG_NAME, "select")
                for select in client_selects:
                    try:
                        options = select.find_elements(By.TAG_NAME, "option")
                        if len(options) > 1:
                            select.click()
                            time.sleep(1)
                            if options:
                                options[1].click()  # اختيار الخيار الثاني
                                print("✅ تم اختيار عميل")
                                break
                    except:
                        continue
                
                # تعبئة المبالغ
                input_fields = driver.find_elements(By.TAG_NAME, "input")
                for field in input_fields:
                    try:
                        field_type = field.get_attribute('type')
                        name = field.get_attribute('name') or ''
                        placeholder = field.get_attribute('placeholder') or ''
                        
                        if 'amount' in name.lower() or 'invoice' in name.lower():
                            field.clear()
                            field.send_keys("500")
                            print("✅ تم تعبئة مبلغ الفاتورة")
                        elif 'vat' in name.lower() or 'ضريبة' in placeholder:
                            field.clear()
                            field.send_keys("105")
                            print("✅ تم تعبئة مبلغ الضريبة")
                        elif 'total' in name.lower() or 'مجموع' in placeholder:
                            field.clear()
                            field.send_keys("605")
                            print("✅ تم تعبئة المجموع")
                        elif 'description' in name.lower() or 'وصف' in placeholder:
                            field.clear()
                            field.send_keys("خدمات تقنية تجريبية")
                            print("✅ تم تعبئة الوصف")
                    except:
                        continue
                
                # أخذ لقطة شاشة للنموذج المعبأ
                time.sleep(2)
                driver.save_screenshot('/workspace/create-pdf-filled-form.png')
                print("✅ تم حفظ لقطة شاشة للنموذج المعبأ")
                
                # محاولة الضغط على زر توليد PDF
                pdf_buttons = driver.find_elements(By.XPATH, "//button[contains(text(), 'توليد PDF') or contains(text(), 'PDF')]")
                if pdf_buttons:
                    print("🔘 العثور على زر توليد PDF...")
                    pdf_buttons[0].click()
                    print("⚡ تم الضغط على زر توليد PDF")
                    
                    # انتظار التوليد
                    time.sleep(5)
                    
                    # أخذ لقطة شاشة بعد التوليد
                    driver.save_screenshot('/workspace/create-pdf-after-generation.png')
                    print("✅ تم حفظ لقطة شاشة بعد التوليد")
                    
                else:
                    print("⚠️ لم يتم العثور على زر توليد PDF")
                    
            except Exception as e:
                print(f"⚠️ خطأ في تعبئة النموذج: {e}")
            
        except Exception as e:
            print(f"❌ خطأ في الانتقال لصفحة PDF: {e}")
        
    except Exception as e:
        print(f"❌ خطأ عام: {e}")
    
    finally:
        try:
            driver.quit()
        except:
            pass
    
    print("🏁 انتهى الاختبار")

if __name__ == "__main__":
    create_pdf_test_screenshot()