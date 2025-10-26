// اختبار API endpoints للموظفين
// يمكن تشغيل هذا الملف بأمر: node test-employees.js

const baseURL = 'http://localhost:3000/api/employees';

// دالة مساعدة للطلبات
async function makeRequest(url, options = {}) {
  try {
    const response = await fetch(url, {
      headers: {
        'Content-Type': 'application/json',
        ...options.headers
      },
      ...options
    });
    
    const data = await response.json();
    
    console.log(`${options.method || 'GET'} ${url}`);
    console.log(`Status: ${response.status}`);
    console.log(`Response:`, JSON.stringify(data, null, 2));
    console.log('---');
    
    return { response, data };
  } catch (error) {
    console.error(`خطأ في الطلب ${url}:`, error.message);
    return { error: error.message };
  }
}

// دالة للانتظار
const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));

async function testEmployeesAPI() {
  console.log('🧪 بدء اختبار API الموظفين\n');
  
  let testEmployeeId = null;
  
  try {
    // 1. اختبار جلب جميع الموظفين
    console.log('1️⃣ اختبار جلب جميع الموظفين');
    await makeRequest(baseURL);
    
    // 2. اختبار إنشاء موظف جديد
    console.log('2️⃣ اختبار إنشاء موظف جديد');
    const createResponse = await makeRequest(baseURL, {
      method: 'POST',
      body: JSON.stringify({
        username: `test_employee_${Date.now()}`,
        email: `test_${Date.now()}@company.com`,
        password: 'testpass123',
        fullName: 'موظف اختبار',
        role: 'employee',
        permissions: ['view_invoices', 'create_invoices']
      })
    });
    
    if (createResponse.data?.success && createResponse.data?.employee?.id) {
      testEmployeeId = createResponse.data.employee.id;
      console.log(`✅ تم إنشاء موظف جديد بالمعرف: ${testEmployeeId}`);
    }
    
    await sleep(500);
    
    if (testEmployeeId) {
      // 3. اختبار جلب موظف واحد
      console.log('3️⃣ اختبار جلب موظف واحد');
      await makeRequest(`${baseURL}/${testEmployeeId}`);
      
      await sleep(500);
      
      // 4. اختبار تحديث بيانات الموظف
      console.log('4️⃣ اختبار تحديث بيانات الموظف');
      await makeRequest(`${baseURL}/${testEmployeeId}`, {
        method: 'PUT',
        body: JSON.stringify({
          fullName: 'موظف اختبار محدث',
          role: 'employee',
          isActive: true
        })
      });
      
      await sleep(500);
      
      // 5. اختبار تحديث الصلاحيات
      console.log('5️⃣ اختبار تحديث الصلاحيات');
      await makeRequest(`${baseURL}/${testEmployeeId}/permissions`, {
        method: 'PATCH',
        body: JSON.stringify({
          permissions: ['view_invoices', 'create_invoices', 'edit_invoices']
        })
      });
      
      await sleep(500);
      
      // 6. اختبار تغيير حالة النشاط
      console.log('6️⃣ اختبار تغيير حالة النشاط');
      await makeRequest(`${baseURL}/${testEmployeeId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({
          isActive: false
        })
      });
      
      await sleep(500);
      
      // 7. اختبار حذف الموظف
      console.log('7️⃣ اختبار حذف الموظف');
      await makeRequest(`${baseURL}/${testEmployeeId}`, {
        method: 'DELETE'
      });
    }
    
    // 8. اختبار جلب الموظفين مع فلترة
    console.log('8️⃣ اختبار جلب الموظفين مع فلترة');
    await makeRequest(`${baseURL}?role=admin&status=active&page=1&limit=5`);
    
    console.log('\n✅ انتهى اختبار API الموظفين بنجاح!');
    
  } catch (error) {
    console.error('❌ خطأ في الاختبار:', error);
  }
}

// تشغيل الاختبار إذا تم استدعاء الملف مباشرة
if (require.main === module) {
  testEmployeesAPI();
}

module.exports = { testEmployeesAPI };