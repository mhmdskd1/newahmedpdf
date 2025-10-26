'use client';

import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/hooks/use-auth';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { 
  Calculator, 
  Plus,
  Trash2,
  AlertCircle,
  CheckCircle,
  DollarSign,
  Percent,
  UserCheck,
  TrendingUp,
  Save
} from 'lucide-react';
import type { Intermediary } from '@/types';

interface DistributionItem {
  id: string;
  intermediaryId: string;
  intermediaryName: string;
  percentage: number;
  amount: number;
}

interface DigitalInvoiceData {
  // المبلغ الإجمالي (مع VAT) - المدخل من المستخدم
  invoiceAmount: number;
  vatRate: number;
  
  // حسابات النظام
  vatAmount: number;
  amountWithoutVat: number;
  totalAmount: number;
  
  // نسبتنا من المبلغ الأساسي
  ourPercentage: number;
  ourShare: {
    percentage: number;
    amount: number;
    originalAmount?: number;
    isAdjusted?: boolean;
    adjustmentRatio?: number;
  };
  
  // الوسيط الرئيسي (يأخذ: المبلغ الأساسي + أرباحه من المبلغ الأساسي)
  mainIntermediary: {
    id: string;
    name: string;
    percentage: number;
    amount: number;
    type: string;
    profit: number;
    originalProfit?: number;
    isAdjusted?: boolean;
    adjustmentRatio?: number;
  } | null;
  
  // الوسطاء الإضافيين (يأخذون: أرباحهم من المبلغ الأساسي فقط)
  additionalIntermediaries: (DistributionItem & {
    adjustedPercentage?: number;
  })[];
  
  // معلومات التعديل
  calculationInfo?: {
    baseAmount: number;
    totalVatAmount: number;
    totalPercentageUsed: number;
    totalProfits: number;
    isAdjusted: boolean;
    adjustmentRatio: number;
    remainingAmount: number;
  };
}

export default function CreateDigitalInvoicePage() {
  const [invoiceData, setInvoiceData] = useState<DigitalInvoiceData>({
    invoiceAmount: 0,
    vatRate: 21,
    vatAmount: 0,
    totalAmount: 0,
    amountWithoutVat: 0,
    ourPercentage: 0,
    ourShare: { percentage: 0, amount: 0 },
    mainIntermediary: null,
    additionalIntermediaries: [],
  });
  
  const [isSaving, setIsSaving] = useState(false);
  
  const { hasPermission } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // جلب الوسطاء
  const { data: intermediaries } = useQuery<Intermediary[]>({
    queryKey: ['intermediaries'],
    queryFn: async () => {
      const response = await fetch('/api/intermediaries', {
        headers: {
          Authorization: `Bearer ${localStorage.getItem('auth_token')}`,
        },
      });
      const result = await response.json();
      return result.data || [];
    },
  });

  // حفظ الفاتورة الرقمية
  const saveDigitalInvoiceMutation = useMutation({
    mutationFn: async (data: DigitalInvoiceData) => {
      const response = await fetch('/api/invoices/digital', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('auth_token')}`,
        },
        body: JSON.stringify(data),
      });
      const result = await response.json();
      if (!result.success) {
        throw new Error(result.message);
      }
      return result;
    },
    onSuccess: () => {
      toast({
        title: 'تم حفظ الفاتورة الرقمية',
        description: 'تم حفظ فاتورة توزيع الأموال بنجاح',
        variant: 'default',
      });
      queryClient.invalidateQueries({ queryKey: ['digital-invoices'] });
      // إعادة تعيين النموذج
      setInvoiceData({
        invoiceAmount: 0,
        vatRate: 21,
        vatAmount: 0,
        totalAmount: 0,
        amountWithoutVat: 0,
        ourPercentage: 0,
        ourShare: { percentage: 0, amount: 0 },
        mainIntermediary: null,
        additionalIntermediaries: [],
      });
    },
    onError: (error: any) => {
      toast({
        title: 'خطأ في الحفظ',
        description: error.message,
        variant: 'destructive',
      });
    },
  });

  // حساب المبلغ الأساسي من المبلغ الإجمالي وVAT
  useEffect(() => {
    const totalWithVat = invoiceData.invoiceAmount || 0;
    const vatRate = invoiceData.vatRate || 0;
    
    // حساب المبلغ الأساسي (بدون VAT) من الإجمالي
    let amountWithoutVat = 0;
    let vatAmount = 0;
    
    if (vatRate === -1) {
      // VAT Verlicht (9%)
      amountWithoutVat = totalWithVat / 1.09;
      vatAmount = totalWithVat - amountWithoutVat;
    } else if (vatRate > 0) {
      amountWithoutVat = totalWithVat / (1 + vatRate / 100);
      vatAmount = totalWithVat - amountWithoutVat;
    } else {
      // بدون VAT
      amountWithoutVat = totalWithVat;
      vatAmount = 0;
    }
    
    setInvoiceData(prev => ({
      ...prev,
      vatAmount,
      amountWithoutVat,
      totalAmount: totalWithVat,
    }));
  }, [invoiceData.invoiceAmount, invoiceData.vatRate]);

  // حساب توزيع الأرباح حسب المنطق الصحيح
  // الأرباح تحسب من المبلغ الأساسي (وليس من قيمة VAT)
  // نسبتنا + الوسيط الرئيسي + الوسطاء الإضافيين = نسبة VAT
  useEffect(() => {
    const amountWithoutVat = invoiceData.amountWithoutVat;
    const vatAmount = invoiceData.vatAmount;
    
    // حساب أرباحنا من المبلغ الأساسي
    const ourShare = amountWithoutVat * (invoiceData.ourPercentage / 100);
    
    // حساب ربح الوسيط الرئيسي من المبلغ الأساسي
    let mainIntermediaryProfit = 0;
    if (invoiceData.mainIntermediary && invoiceData.mainIntermediary.percentage > 0) {
      mainIntermediaryProfit = amountWithoutVat * (invoiceData.mainIntermediary.percentage / 100);
    }
    
    // حساب أرباح الوسطاء الإضافيين من المبلغ الأساسي
    let additionalProfitsTotal = 0;
    invoiceData.additionalIntermediaries.forEach(item => {
      additionalProfitsTotal += amountWithoutVat * (item.percentage / 100);
    });
    
    // حساب إجمالي النسب المستخدمة
    const totalPercentageUsed = invoiceData.ourPercentage + 
      (invoiceData.mainIntermediary?.percentage || 0) + 
      invoiceData.additionalIntermediaries.reduce((sum, item) => sum + item.percentage, 0);
    
    // التحقق من أن النسب لا تتجاوز نسبة VAT
    let adjustmentRatio = 1;
    let isAdjusted = false;
    let adjustedOurShare = ourShare;
    let adjustedMainIntermediaryProfit = mainIntermediaryProfit;
    let adjustedAdditionalProfitsTotal = additionalProfitsTotal;
    
    if (totalPercentageUsed > invoiceData.vatRate) {
      adjustmentRatio = invoiceData.vatRate / totalPercentageUsed;
      isAdjusted = true;
      adjustedOurShare = ourShare * adjustmentRatio;
      adjustedMainIntermediaryProfit = mainIntermediaryProfit * adjustmentRatio;
      adjustedAdditionalProfitsTotal = additionalProfitsTotal * adjustmentRatio;
    }
    
    // حساب المبلغ النهائي للوسيط الرئيسي (المبلغ الأساسي + أرباحه)
    let mainIntermediaryAmount = 0;
    if (invoiceData.mainIntermediary) {
      mainIntermediaryAmount = amountWithoutVat + adjustedMainIntermediaryProfit;
    }
    
    // حساب نصيب الوسطاء الإضافيين
    const additionalIntermediariesWithAmounts = invoiceData.additionalIntermediaries.map(item => ({
      ...item,
      amount: (amountWithoutVat * (item.percentage / 100)) * adjustmentRatio,
      adjustedPercentage: item.percentage * adjustmentRatio
    }));
    
    setInvoiceData(prev => ({
      ...prev,
      mainIntermediary: prev.mainIntermediary ? {
        ...prev.mainIntermediary,
        amount: mainIntermediaryAmount,
        profit: adjustedMainIntermediaryProfit,
        originalProfit: mainIntermediaryProfit,
        isAdjusted: isAdjusted,
        adjustmentRatio: adjustmentRatio,
      } : null,
      additionalIntermediaries: additionalIntermediariesWithAmounts,
      ourShare: {
        percentage: invoiceData.ourPercentage * adjustmentRatio,
        amount: adjustedOurShare,
        originalAmount: ourShare,
        isAdjusted: isAdjusted,
        adjustmentRatio: adjustmentRatio,
      },
      calculationInfo: {
        baseAmount: amountWithoutVat,
        totalVatAmount: vatAmount,
        totalPercentageUsed,
        totalProfits: adjustedOurShare + adjustedMainIntermediaryProfit + adjustedAdditionalProfitsTotal,
        isAdjusted,
        adjustmentRatio,
        remainingAmount: vatAmount - (adjustedOurShare + adjustedMainIntermediaryProfit + adjustedAdditionalProfitsTotal)
      }
    }));
  }, [
    invoiceData.amountWithoutVat,
    invoiceData.vatAmount,
    invoiceData.ourPercentage,
    invoiceData.mainIntermediary?.percentage,
    invoiceData.mainIntermediary?.id,
    invoiceData.additionalIntermediaries.map(i => i.percentage).join(','),
  ]);

  const handleAmountChange = (value: number) => {
    setInvoiceData(prev => ({ ...prev, invoiceAmount: value }));
  };

  const handleVatRateChange = (value: number) => {
    setInvoiceData(prev => ({ ...prev, vatRate: value }));
  };

  const handleOurPercentageChange = (percentage: number) => {
    setInvoiceData(prev => ({ ...prev, ourPercentage: percentage }));
  };

  const handleMainIntermediaryChange = (intermediaryId: string, percentage: number) => {
    const intermediary = intermediaries?.find(i => i.id === intermediaryId);
    if (intermediary) {
      setInvoiceData(prev => ({
        ...prev,
        mainIntermediary: {
          id: intermediary.id,
          name: intermediary.name,
          percentage,
          type: intermediary.type,
          amount: 0, // سيتم حسابه تلقائياً
          profit: 0, // سيتم حسابه تلقائياً
        },
      }));
    }
  };

  const addAdditionalIntermediary = () => {
    const newItem: DistributionItem = {
      id: Date.now().toString(),
      intermediaryId: '',
      intermediaryName: '',
      percentage: 0,
      amount: 0,
    };
    
    setInvoiceData(prev => ({
      ...prev,
      additionalIntermediaries: [...prev.additionalIntermediaries, newItem],
    }));
  };

  const removeAdditionalIntermediary = (id: string) => {
    setInvoiceData(prev => ({
      ...prev,
      additionalIntermediaries: prev.additionalIntermediaries.filter(item => item.id !== id),
    }));
  };

  const updateAdditionalIntermediary = (id: string, field: keyof DistributionItem, value: any) => {
    setInvoiceData(prev => ({
      ...prev,
      additionalIntermediaries: prev.additionalIntermediaries.map(item => {
        if (item.id === id) {
          const updated = { ...item, [field]: value };
          
          // تحديث اسم الوسيط عند تغيير ID
          if (field === 'intermediaryId') {
            const intermediary = intermediaries?.find(i => i.id === value);
            updated.intermediaryName = intermediary?.name || '';
          }
          
          return updated;
        }
        return item;
      }),
    }));
  };

  const handleSave = () => {
    setIsSaving(true);
    saveDigitalInvoiceMutation.mutate(invoiceData);
    setIsSaving(false);
  };

  const getTotalPercentage = () => {
    const mainPercentage = invoiceData.mainIntermediary?.percentage || 0;
    const additionalPercentages = invoiceData.additionalIntermediaries.reduce(
      (sum, item) => sum + item.percentage, 0
    );
    return mainPercentage + additionalPercentages;
  };

  const isValid = () => {
    return (
      invoiceData.invoiceAmount > 0 &&
      invoiceData.ourPercentage >= 0 &&
      invoiceData.ourPercentage <= 100
    );
  };

  if (!hasPermission('create_invoices')) {
    return (
      <div className="text-center py-8 text-gray-500">
        <AlertCircle className="h-12 w-12 mx-auto mb-4 text-gray-300" />
        <p className="font-body-arabic">ليس لديك صلاحية لإنشاء الفواتير</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* العنوان الرئيسي */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 font-title-arabic">إنشاء فاتورة رقمية</h1>
          <p className="text-gray-600 mt-2 font-body-arabic">تسجيل توزيع الأموال والعمولات بين الوسطاء</p>
        </div>
        
        <Button
          onClick={handleSave}
          disabled={!isValid() || isSaving}
          className="flex items-center gap-2"
        >
          {isSaving ? (
            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
          ) : (
            <Save className="h-4 w-4" />
          )}
          <span className="font-body-arabic">حفظ الفاتورة الرقمية</span>
        </Button>
      </div>

      {/* شريط الحالة */}
      <Card className={`border-l-4 ${isValid() ? 'border-l-green-500' : 'border-l-orange-500'}`}>
        <CardContent className="p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                {invoiceData.invoiceAmount > 0 ? (
                  <CheckCircle className="h-5 w-5 text-green-500" />
                ) : (
                  <AlertCircle className="h-5 w-5 text-orange-500" />
                )}
                <span className="text-sm font-medium font-semibold-arabic">مبلغ الفاتورة</span>
              </div>
              
              <div className="flex items-center gap-2">
                {invoiceData.ourPercentage >= 0 && invoiceData.ourPercentage <= 100 ? (
                  <CheckCircle className="h-5 w-5 text-green-500" />
                ) : (
                  <AlertCircle className="h-5 w-5 text-red-500" />
                )}
                <span className="text-sm font-medium font-semibold-arabic">نسبتنا صحيحة ({invoiceData.ourPercentage}%)</span>
              </div>
              
              <div className="flex items-center gap-2">
                {invoiceData.invoiceAmount > 0 ? (
                  <CheckCircle className="h-5 w-5 text-green-500" />
                ) : (
                  <AlertCircle className="h-5 w-5 text-orange-500" />
                )}
                <span className="text-sm font-medium font-semibold-arabic">المبلغ مُدخل</span>
              </div>
            </div>
            
            <Badge variant={isValid() ? 'default' : 'destructive'}>
              {isValid() ? 'جاهز للحفظ' : 'يحتاج مراجعة'}
            </Badge>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* بيانات الفاتورة */}
        <div className="lg:col-span-2 space-y-6">
          {/* المبالغ الأساسية */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 font-title-arabic">
                <Calculator className="h-5 w-5" />
                المبالغ والضرائب
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label className="font-semibold-arabic">المبلغ الإجمالي (مع VAT) € *</Label>
                  <div className="relative">
                    <DollarSign className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                    <Input
                      type="number"
                      step="0.01"
                      value={invoiceData.invoiceAmount || ''}
                      onChange={(e) => handleAmountChange(parseFloat(e.target.value) || 0)}
                      placeholder="0.00"
                      className="pr-10"
                    />
                  </div>
                  <p className="text-xs text-gray-500 font-body-arabic">
                    أدخل المبلغ الإجمالي الذي سيدفعه العميل (يشمل ضريبة VAT)
                  </p>
                </div>

                <div className="space-y-2">
                  <Label className="font-semibold-arabic">معدل VAT</Label>
                  <Select
                    value={invoiceData.vatRate.toString()}
                    onValueChange={(value) => handleVatRateChange(parseFloat(value))}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="21">21% - معدل عادي</SelectItem>
                      <SelectItem value="9">9% - معدل مخفض</SelectItem>
                      <SelectItem value="0">0% - بدون ضريبة</SelectItem>
                      <SelectItem value="-1">VAT Verlicht - معدل خاص</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label className="font-semibold-arabic">نسبتنا من المبلغ الأساسي (%) *</Label>
                  <div className="relative">
                    <Percent className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                    <Input
                      type="number"
                      step="0.01"
                      max="100"
                      value={invoiceData.ourPercentage || ''}
                      onChange={(e) => handleOurPercentageChange(parseFloat(e.target.value) || 0)}
                      placeholder="0.00"
                      className="pr-10"
                    />
                  </div>
                  <p className="text-xs text-gray-500 font-body-arabic">
                    نسبة نصيبنا من المبلغ الأساسي (بدون VAT)
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4 p-4 bg-gray-50 rounded-lg">
                <div className="text-center">
                  <p className="text-sm text-gray-600">المبلغ الإجمالي (مع VAT)</p>
                  <p className="font-bold text-lg text-green-600 font-title-arabic">€{invoiceData.totalAmount.toFixed(2)}</p>
                </div>
                <div className="text-center">
                  <p className="text-sm text-gray-600">المبلغ الأساسي (بدون VAT)</p>
                  <p className="font-bold font-title-arabic">€{invoiceData.amountWithoutVat.toFixed(2)}</p>
                </div>
                <div className="text-center">
                  <p className="text-sm text-gray-600">قيمة VAT ({invoiceData.vatRate}%)</p>
                  <p className="font-bold text-blue-600 font-title-arabic">€{invoiceData.vatAmount.toFixed(2)}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* الوسيط الرئيسي */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 font-title-arabic">
                <UserCheck className="h-5 w-5" />
                الوسيط الرئيسي
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="font-semibold-arabic">اختيار الوسيط</Label>
                  <Select
                    value={invoiceData.mainIntermediary?.id || ''}
                    onValueChange={(value) => {
                      if (value) {
                        handleMainIntermediaryChange(value, invoiceData.mainIntermediary?.percentage || 0);
                      } else {
                        setInvoiceData(prev => ({ ...prev, mainIntermediary: null }));
                      }
                    }}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="اختر الوسيط الرئيسي" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none"><span className="font-body-arabic">بدون وسيط رئيسي</span></SelectItem>
                      {intermediaries?.map((intermediary) => (
                        <SelectItem key={intermediary.id} value={intermediary.id}>
                          <div className="flex items-center gap-2">
                            <span className="font-body-arabic">{intermediary.name}</span>
                            <Badge variant={intermediary.type === 'intermediary' ? 'default' : 'secondary'}>
                              <span className="font-body-arabic">{intermediary.type === 'intermediary' ? 'وسيط' : 'ممول'}</span>
                            </Badge>
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {invoiceData.mainIntermediary && (
                  <div className="space-y-2">
                    <Label className="font-semibold-arabic">نسبته (%)</Label>
                    <div className="relative">
                      <Percent className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                      <Input
                        type="number"
                        step="0.01"
                        max="100"
                        value={invoiceData.mainIntermediary.percentage || ''}
                        onChange={(e) => {
                          const percentage = parseFloat(e.target.value) || 0;
                          setInvoiceData(prev => ({
                            ...prev,
                            mainIntermediary: prev.mainIntermediary ? {
                              ...prev.mainIntermediary,
                              percentage,
                            } : null,
                          }));
                        }}
                        placeholder="0.00"
                        className="pr-10"
                      />
                    </div>
                  </div>
                )}
              </div>

              {invoiceData.mainIntermediary && (
                <div className="space-y-3">
                  <div className="p-3 bg-blue-50 rounded-lg">
                    <div className="flex justify-between items-center">
                      <span className="font-medium font-semibold-arabic">{invoiceData.mainIntermediary.name}</span>
                      <span className="font-bold text-blue-600 font-title-arabic">
                        €{invoiceData.mainIntermediary.amount.toFixed(2)}
                      </span>
                    </div>
                    {invoiceData.mainIntermediary.percentage > 0 && (
                      <p className="text-xs text-gray-600 mt-1 font-body-arabic">
                        (المبلغ الأساسي €{invoiceData.amountWithoutVat.toFixed(2)} + 
                        النسبة €{(invoiceData.mainIntermediary.amount - invoiceData.amountWithoutVat).toFixed(2)})
                      </p>
                    )}
                  </div>
                  
                  {invoiceData.mainIntermediary.type === 'intermediary' && (
                    <p className="text-xs text-blue-600 bg-blue-50 p-2 rounded font-body-arabic">
                      ⚡ الوسيط الرئيسي يأخذ: نسبته المحدد + المبلغ الأساسي كاملاً
                    </p>
                  )}
                  {invoiceData.mainIntermediary.type === 'funder' && (
                    <p className="text-xs text-orange-600 bg-orange-50 p-2 rounded font-body-arabic">
                      ⚡ الوسيط الإضافي يأخذ: نسبته المحدد فقط من المبلغ الأساسي
                    </p>
                  )}
                </div>
              )}
            </CardContent>
          </Card>

          {/* الوسطاء الإضافيين */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="flex items-center gap-2 font-title-arabic">
                <TrendingUp className="h-5 w-5" />
                وسطاء إضافيين
              </CardTitle>
              <Button onClick={addAdditionalIntermediary} size="sm" variant="outline">
                <Plus className="h-4 w-4 mr-2" />
                <span className="font-body-arabic">إضافة وسيط</span>
              </Button>
            </CardHeader>
            <CardContent className="space-y-4">
              {invoiceData.additionalIntermediaries.length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                  <UserCheck className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                  <p className="font-body-arabic">لا يوجد وسطاء إضافيين</p>
                  <Button onClick={addAdditionalIntermediary} variant="outline" className="mt-2">
                    <Plus className="h-4 w-4 mr-2" />
                    <span className="font-body-arabic">إضافة أول وسيط إضافي</span>
                  </Button>
                </div>
              ) : (
                invoiceData.additionalIntermediaries.map((item, index) => (
                  <Card key={item.id} className="border">
                    <CardContent className="p-4">
                      <div className="flex justify-between items-center mb-3">
                        <Badge variant="outline">وسيط إضافي {index + 1}</Badge>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => removeAdditionalIntermediary(item.id)}
                          className="text-red-600 hover:text-red-700"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                      
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <div className="space-y-2">
                          <Label className="font-semibold-arabic">الوسيط</Label>
                          <Select
                            value={item.intermediaryId}
                            onValueChange={(value) => updateAdditionalIntermediary(item.id, 'intermediaryId', value)}
                          >
                            <SelectTrigger>
                              <SelectValue placeholder="اختر الوسيط" />
                            </SelectTrigger>
                            <SelectContent>
                              {intermediaries?.map((intermediary) => (
                                <SelectItem key={intermediary.id} value={intermediary.id}>
                                  <span className="font-body-arabic">{intermediary.name}</span>
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                        
                        <div className="space-y-2">
                          <Label className="font-semibold-arabic">النسبة (%)</Label>
                          <div className="relative">
                            <Percent className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                            <Input
                              type="number"
                              step="0.01"
                              max="100"
                              value={item.percentage || ''}
                              onChange={(e) => updateAdditionalIntermediary(item.id, 'percentage', parseFloat(e.target.value) || 0)}
                              placeholder="0.00"
                              className="pr-10"
                            />
                          </div>
                        </div>
                      </div>
                      
                      {item.intermediaryName && item.amount > 0 && (
                        <div className="mt-3 p-2 bg-gray-50 rounded flex justify-between">
                          <span className="text-sm font-medium font-semibold-arabic">{item.intermediaryName}</span>
                          <span className="text-sm font-bold font-title-arabic">€{item.amount.toFixed(2)}</span>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                ))
              )}
            </CardContent>
          </Card>
        </div>

        {/* ملخص التوزيع */}
        <div>
          <Card className="sticky top-6">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 font-title-arabic">
                <Calculator className="h-5 w-5" />
                ملخص التوزيع
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-3">
                {/* المبلغ الإجمالي */}
                <div className="flex justify-between text-lg font-bold border-b-2 pb-2">
                  <span className="text-gray-900 font-title-arabic">المبلغ الإجمالي (مع VAT):</span>
                  <span className="text-green-600 font-title-arabic">€{invoiceData.totalAmount.toFixed(2)}</span>
                </div>
                
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600 font-body-arabic">المبلغ الأساسي (بدون VAT):</span>
                  <span className="font-medium font-semibold-arabic">€{invoiceData.amountWithoutVat.toFixed(2)}</span>
                </div>
                
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600 font-body-arabic">ضريبة VAT ({invoiceData.vatRate}%):</span>
                  <span className="font-medium">€{invoiceData.vatAmount.toFixed(2)}</span>
                </div>
                
                <div className="border-t my-4"></div>
                
                {/* معلومات VAT الإجمالية */}
                <div className="p-3 bg-blue-50 rounded-lg border border-blue-200 mb-3">
                  <div className="text-sm text-blue-800">
                    <div className="flex justify-between">
                      <span className="font-body-arabic">المبلغ الأساسي (بدون VAT):</span>
                      <span className="font-medium font-semibold-arabic">€{invoiceData.amountWithoutVat.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="font-body-arabic">قيمة VAT ({invoiceData.vatRate}%):</span>
                      <span className="font-medium">€{invoiceData.vatAmount.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="font-body-arabic">المجموع الإجمالي:</span>
                      <span className="font-medium">€{invoiceData.totalAmount.toFixed(2)}</span>
                    </div>
                  </div>
                </div>

                {/* أرباحنا من المبلغ الأساسي */}
                {invoiceData.ourShare.amount > 0 && (
                  <div className="flex justify-between text-sm">
                    <div className="flex flex-col">
                      <span className="text-gray-600 truncate font-body-arabic">أرباحنا ({invoiceData.ourShare.percentage.toFixed(1)}% من المبلغ الأساسي)</span>
                      {invoiceData.ourShare.isAdjusted && (
                        <span className="text-xs text-orange-600 font-body-arabic">
                          تم التعديل إلى {invoiceData.ourShare.percentage.toFixed(1)}%
                        </span>
                      )}
                    </div>
                    <div className="flex flex-col text-right">
                      <span className="font-medium text-green-600" style={{fontFamily: 'Cairo, sans-serif', fontWeight: '600'}}>€{invoiceData.ourShare.amount.toFixed(2)}</span>
                      {invoiceData.ourShare.originalAmount && invoiceData.ourShare.isAdjusted && (
                        <span className="text-xs text-gray-500 line-through font-body-arabic">
                          €{invoiceData.ourShare.originalAmount.toFixed(2)}
                        </span>
                      )}
                    </div>
                  </div>
                )}
                
                {/* الوسيط الرئيسي */}
                {invoiceData.mainIntermediary && (
                  <div className="flex justify-between text-sm">
                    <div className="flex flex-col">
                      <span className="text-gray-600 truncate font-body-arabic">{invoiceData.mainIntermediary.name} (رئيسي)</span>
                      <span className="text-xs text-blue-600 font-body-arabic">
                        {invoiceData.mainIntermediary.percentage.toFixed(1)}% من المبلغ الأساسي
                      </span>
                    </div>
                    <div className="flex flex-col text-right">
                      <span className="font-medium text-blue-600 font-semibold-arabic">€{invoiceData.mainIntermediary.amount.toFixed(2)}</span>
                      <span className="text-xs text-gray-500">
                        €{invoiceData.amountWithoutVat.toFixed(2)} + €{invoiceData.mainIntermediary.profit?.toFixed(2) || '0.00'}
                      </span>
                    </div>
                  </div>
                )}
                
                {/* الوسطاء الإضافيين */}
                {invoiceData.additionalIntermediaries.map((item) => (
                  item.intermediaryName && item.amount > 0 && (
                    <div key={item.id} className="flex justify-between text-sm">
                      <div className="flex flex-col">
                        <span className="text-gray-600 truncate font-body-arabic">{item.intermediaryName} (إضافي)</span>
                        <span className="text-xs text-gray-500">
                          {item.adjustedPercentage?.toFixed(1) || item.percentage.toFixed(1)}% من المبلغ الأساسي
                        </span>
                      </div>
                      <div className="flex flex-col text-right">
                        <span className="font-medium font-semibold-arabic">€{item.amount.toFixed(2)}</span>
                      </div>
                    </div>
                  )
                ))}
                
                <div className="border-t my-4"></div>
                
                {/* ملخص حساب التوزيع */}
                {invoiceData.calculationInfo && (
                  <div className="p-3 bg-gray-50 rounded-lg border border-gray-200">
                    <div className="text-sm text-gray-700 space-y-1">
                      <div className="font-medium mb-2 font-semibold-arabic">ملخص حساب الأرباح:</div>
                      <div className="flex justify-between">
                        <span className="font-body-arabic">المبلغ الأساسي:</span>
                        <span className="font-medium">€{invoiceData.calculationInfo.baseAmount.toFixed(2)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="font-body-arabic">قيمة VAT الإجمالية:</span>
                        <span className="font-medium">€{invoiceData.calculationInfo.totalVatAmount.toFixed(2)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="font-body-arabic">إجمالي الأرباح:</span>
                        <span className="font-medium">€{invoiceData.calculationInfo.totalProfits.toFixed(2)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="font-body-arabic">المتبقي من VAT:</span>
                        <span className="font-medium text-green-600">€{invoiceData.calculationInfo.remainingAmount.toFixed(2)}</span>
                      </div>
                      {invoiceData.calculationInfo.isAdjusted && (
                        <div className="text-xs text-orange-600 mt-2 font-body-arabic">
                          تم تعديل النسب بمعامل: {(invoiceData.calculationInfo.adjustmentRatio * 100).toFixed(1)}%
                        </div>
                      )}
                    </div>
                  </div>
                )}
                
                <div className="text-xs text-gray-500 space-y-1">
                  <div className="font-body-arabic">* الأرباح تحسب من المبلغ الأساسي (وليس من قيمة VAT)</div>
                  <div className="font-body-arabic">* الوسيط الرئيسي = المبلغ الأساسي + ربحه من المبلغ الأساسي</div>
                  <div className="font-body-arabic">* الوسطاء الإضافيون = أرباحهم من المبلغ الأساسي فقط</div>
                  <div className="font-body-arabic">* مجموع النسب يجب أن يساوي نسبة VAT</div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}