// اختبار الحسابات للفاتورة الرقمية - التحقق من المنطق الصحيح

function testInvoiceCalculations() {
    console.log("🧪 اختبار نظام حساب الفواتير الرقمية");
    console.log("==================================================");
    
    // البيانات المدخلة (حسب طلب المستخدم)
    const inputData = {
        totalWithVat: 2420,
        vatRate: 21,
        ourPercentage: 10,
        mainIntermediaryPercentage: 9,
        secondaryIntermediaryPercentage: 2
    };
    
    console.log("📥 البيانات المدخلة:");
    console.log(`   المبلغ الإجمالي: ${inputData.totalWithVat}€`);
    console.log(`   نسبة VAT: ${inputData.vatRate}%`);
    console.log(`   نسبتنا: ${inputData.ourPercentage}%`);
    console.log(`   الوسيط الرئيسي: ${inputData.mainIntermediaryPercentage}%`);
    console.log(`   الوسيط الثانوي: ${inputData.secondaryIntermediaryPercentage}%`);
    console.log();
    
    // الخطوة 1: حساب المبلغ الأساسي
    const amountWithoutVat = inputData.totalWithVat / (1 + inputData.vatRate / 100);
    
    // الخطوة 2: حساب قيمة VAT
    const vatAmount = inputData.totalWithVat - amountWithoutVat;
    
    // الخطوة 3: حساب الأرباح من المبلغ الأساسي
    const ourShare = amountWithoutVat * (inputData.ourPercentage / 100);
    const mainIntermediaryProfit = amountWithoutVat * (inputData.mainIntermediaryPercentage / 100);
    const secondaryIntermediaryProfit = amountWithoutVat * (inputData.secondaryIntermediaryPercentage / 100);
    
    // الخطوة 4: حساب المبالغ النهائية
    const mainIntermediaryAmount = amountWithoutVat + mainIntermediaryProfit;
    
    // التحقق من صحة النسب
    const totalPercentageUsed = inputData.ourPercentage + inputData.mainIntermediaryPercentage + inputData.secondaryIntermediaryPercentage;
    const percentagesValid = totalPercentageUsed === inputData.vatRate;
    
    // التحقق من صحة التوزيع
    const totalProfits = ourShare + mainIntermediaryProfit + secondaryIntermediaryProfit;
    const distributionValid = Math.abs(totalProfits - vatAmount) < 0.01; // تفاوت 1 سنت
    
    // عرض النتائج
    console.log("📊 النتائج المحسوبة:");
    console.log("==================================================");
    console.log(`💰 المبلغ الأساسي (بدون VAT): ${amountWithoutVat.toFixed(2)}€`);
    console.log(`🧾 قيمة VAT (${inputData.vatRate}%): ${vatAmount.toFixed(2)}€`);
    console.log();
    console.log("📈 توزيع الأرباح:");
    console.log(`   🤝 أرباحنا (${inputData.ourPercentage}%): ${ourShare.toFixed(2)}€`);
    console.log(`   👑 الوسيط الرئيسي ربحه: ${mainIntermediaryProfit.toFixed(2)}€`);
    console.log(`   📋 الوسيط الثانوي: ${secondaryIntermediaryProfit.toFixed(2)}€`);
    console.log();
    console.log("💵 المبالغ النهائية:");
    console.log(`   👑 الوسيط الرئيسي الإجمالي: ${mainIntermediaryAmount.toFixed(2)}€`);
    console.log(`      (${amountWithoutVat.toFixed(2)}€ + ${mainIntermediaryProfit.toFixed(2)}€)`);
    console.log(`   📋 الوسيط الثانوي: ${secondaryIntermediaryProfit.toFixed(2)}€`);
    console.log();
    console.log("🔍 التحقق من الصحة:");
    console.log("==================================================");
    console.log(`✅ مجموع النسب: ${totalPercentageUsed}% (${percentagesValid ? 'صحيح' : 'خطأ'})`);
    console.log(`✅ توزيع VAT: ${totalProfits.toFixed(2)}€ = ${vatAmount.toFixed(2)}€ (${distributionValid ? 'صحيح' : 'خطأ'})`);
    console.log(`✅ الفرق المتبقي: ${Math.abs(totalProfits - vatAmount).toFixed(2)}€`);
    console.log();
    
    // التحقق النهائي
    if (percentagesValid && distributionValid) {
        console.log("🎉 جميع الحسابات صحيحة!");
        console.log("✅ النسب متوافقة مع نسبة VAT");
        console.log("✅ التوزيع يحافظ على قيمة VAT");
        console.log("✅ الوسيط الرئيسي يحصل على المبلغ الأساسي + ربحه");
    } else {
        console.log("❌ هناك خطأ في الحسابات!");
        if (!percentagesValid) {
            console.log(`   - مجموع النسب (${totalPercentageUsed}%) ≠ نسبة VAT (${inputData.vatRate}%)`);
        }
        if (!distributionValid) {
            console.log(`   - مجموع الأرباح (${totalProfits.toFixed(2)}€) ≠ قيمة VAT (${vatAmount.toFixed(2)}€)`);
        }
    }
    
    console.log();
    console.log("📝 ملخص النتائج النهائية:");
    console.log("==================================================");
    console.log(`   المبلغ الأساسي: ${amountWithoutVat.toFixed(2)}€`);
    console.log(`   قيمة VAT: ${vatAmount.toFixed(2)}€`);
    console.log(`   أرباحنا: ${ourShare.toFixed(2)}€`);
    console.log(`   الوسيط الرئيسي: ${mainIntermediaryAmount.toFixed(2)}€`);
    console.log(`   الوسيط الثانوي: ${secondaryIntermediaryProfit.toFixed(2)}€`);
    
    return {
        amountWithoutVat,
        vatAmount,
        ourShare,
        mainIntermediaryAmount,
        mainIntermediaryProfit,
        secondaryIntermediaryProfit,
        totalProfits,
        isValid: percentagesValid && distributionValid
    };
}

// تشغيل الاختبار
const results = testInvoiceCalculations();

// اختبار إضافي ببيانات مختلفة
console.log("\n\n🔄 اختبار إضافي - بيانات مختلفة:");
console.log("==================================================");

function testWithDifferentData() {
    const testCases = [
        { totalWithVat: 1210, vatRate: 21, ourPercent: 15, mainPercent: 6, secondaryPercent: 0 },
        { totalWithVat: 3630, vatRate: 21, ourPercent: 8, mainPercent: 8, secondaryPercent: 5 }
    ];
    
    testCases.forEach((testCase, index) => {
        console.log(`\n📋 اختبار ${index + 1}:`);
        const amountWithoutVat = testCase.totalWithVat / (1 + testCase.vatRate / 100);
        const vatAmount = testCase.totalWithVat - amountWithoutVat;
        const ourShare = amountWithoutVat * (testCase.ourPercent / 100);
        const mainProfit = amountWithoutVat * (testCase.mainPercent / 100);
        const secondaryProfit = amountWithoutVat * (testCase.secondaryPercent / 100);
        const totalPercent = testCase.ourPercent + testCase.mainPercent + testCase.secondaryPercent;
        
        console.log(`   المبلغ: ${testCase.totalWithVat}€, VAT: ${testCase.vatRate}%`);
        console.log(`   النسب: ${testCase.ourPercent}% + ${testCase.mainPercent}% + ${testCase.secondaryPercent}% = ${totalPercent}%`);
        console.log(`   المبلغ الأساسي: ${amountWithoutVat.toFixed(2)}€, قيمة VAT: ${vatAmount.toFixed(2)}€`);
        console.log(`   النتائج: لنا ${ourShare.toFixed(2)}€, رئيسي ${(amountWithoutVat + mainProfit).toFixed(2)}€, ثانوي ${secondaryProfit.toFixed(2)}€`);
        console.log(`   ✅ ${totalPercent === testCase.vatRate ? 'صحيح' : 'خطأ'}`);
    });
}

testWithDifferentData();