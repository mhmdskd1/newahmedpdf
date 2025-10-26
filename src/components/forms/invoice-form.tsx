'use client';

import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@/components/ui/tabs';
import { Switch } from '@/components/ui/switch';
import { 
  Building2, 
  Users,
  CreditCard,
  Calculator,
  Mail,
  Calendar,
  Percent,
  DollarSign,
  FileText,
  UserCheck
} from 'lucide-react';
import type { Company, Client, Intermediary } from '@/types';

const invoiceSchema = z.object({
  companyId: z.string().min(1, 'يجب اختيار الشركة'),
  clientId: z.string().min(1, 'يجب اختيار العميل'),
  intermediaryId: z.string().optional(),
  paymentMethodId: z.string().min(1, 'يجب اختيار طريقة الدفع'),
  templateId: z.number().min(1).max(8),
  
  // المبلغ الإجمالي مع VAT
  totalAmount: z.number().min(0.01, 'مبلغ الفاتورة مطلوب'),
  vatRate: z.number().min(-1).max(100),
  description: z.string().min(1, 'وصف الفاتورة مطلوب'),
  
  // العمولة
  ourPercentage: z.number().min(0).max(100).optional(),
  intermediaryPercentage: z.number().min(0).max(100).optional(),
  
  notes: z.string().optional(),
  dueDate: z.string().optional(),
  sendEmail: z.boolean().default(false),
  emailMessage: z.string().optional(),
});

interface InvoiceFormProps {
  invoiceData: any;
  onChange: (data: any) => void;
  companies: Company[];
  clients: Client[];
  intermediaries: Intermediary[];
}

export function InvoiceForm({ invoiceData, onChange, companies, clients, intermediaries }: InvoiceFormProps) {
  const [selectedCompany, setSelectedCompany] = useState<Company | null>(null);
  const [selectedClient, setSelectedClient] = useState<Client | null>(null);
  const [selectedIntermediary, setSelectedIntermediary] = useState<Intermediary | null>(null);
  const [calculations, setCalculations] = useState({
    baseAmount: 0, // المبلغ الأساسي (بدون VAT)
    vatAmount: 0,  // مقدار VAT
    totalAmount: 0, // المبلغ الإجمالي (مع VAT)
    ourShare: 0,    // نصيبنا
    intermediaryMainShare: 0, // نصيب الوسيط الرئيسي (نسبته + المبلغ الأساسي)
    intermediaryExtraShare: 0, // نصيب الوسيط الإضافي (نسبته فقط)
    intermediaryPercentage: 0, // نسبة الوسيط
  });

  const form = useForm<z.infer<typeof invoiceSchema>>({
    resolver: zodResolver(invoiceSchema),
    defaultValues: {
      templateId: 1,
      vatRate: 21,
      sendEmail: false,
      ...invoiceData,
    },
  });

  const watchedValues = form.watch();

  // حساب المبلغ الأساسي والمبالغ الأخرى
  useEffect(() => {
    const totalAmount = watchedValues.totalAmount || 0;
    const vatRate = watchedValues.vatRate || 0;
    
    let vatAmount = 0;
    let baseAmount = totalAmount;
    
    if (vatRate === -1) {
      // VAT Verlicht (معدل مخفض)
      vatAmount = totalAmount * 0.09;
      baseAmount = totalAmount - vatAmount;
    } else if (vatRate > 0) {
      // حساب VAT عادي
      // baseAmount = totalAmount / (1 + vatRate/100)
      baseAmount = totalAmount / (1 + vatRate / 100);
      vatAmount = totalAmount - baseAmount;
    } else {
      // بدون VAT
      vatAmount = 0;
      baseAmount = totalAmount;
    }
    
    // حساب نصيب كل طرف
    const ourPercentage = watchedValues.ourPercentage || 0;
    const intermediaryPercentage = watchedValues.intermediaryPercentage || 0;
    
    const ourShare = baseAmount * (ourPercentage / 100);
    const intermediaryMainShare = baseAmount * (intermediaryPercentage / 100) + baseAmount;
    const intermediaryExtraShare = baseAmount * (intermediaryPercentage / 100);
    
    const newCalculations = {
      baseAmount,
      vatAmount,
      totalAmount,
      ourShare,
      intermediaryMainShare,
      intermediaryExtraShare,
      intermediaryPercentage,
    };
    
    setCalculations(newCalculations);
    
    // تحديث البيانات الخارجية
    onChange({
      ...watchedValues,
      ...newCalculations,
      baseAmount: baseAmount, // المبلغ الأساسي
      vatAmount: vatAmount,   // مقدار VAT
      invoiceAmount: baseAmount, // للمتوافقة مع API
    });
  }, [
    watchedValues.totalAmount,
    watchedValues.vatRate,
    watchedValues.ourPercentage,
    watchedValues.intermediaryPercentage,
  ]);

  // تحديث الشركة المختارة
  useEffect(() => {
    if (watchedValues.companyId) {
      const company = companies.find(c => c.id === watchedValues.companyId);
      setSelectedCompany(company || null);
    }
  }, [watchedValues.companyId, companies]);

  // تحديث العميل المختار
  useEffect(() => {
    if (watchedValues.clientId) {
      const client = clients.find(c => c.id === watchedValues.clientId);
      setSelectedClient(client || null);
    }
  }, [watchedValues.clientId, clients]);

  // تحديث الوسيط المختار
  useEffect(() => {
    if (watchedValues.intermediaryId) {
      const intermediary = intermediaries.find(i => i.id === watchedValues.intermediaryId);
      setSelectedIntermediary(intermediary || null);
    }
  }, [watchedValues.intermediaryId, intermediaries]);

  // تحديد طريقة الدفع تلقائياً عند اختيار الشركة والعميل
  useEffect(() => {
    if (watchedValues.companyId && watchedValues.clientId && selectedCompany) {
      const companyWithMethods = selectedCompany as any;
      if (companyWithMethods.paymentMethods) {
        // البحث عن طريقة الدفع المرتبطة بالعميل المختار
        const matchingPaymentMethod = companyWithMethods.paymentMethods.find(
          (method: any) => method.clientId === watchedValues.clientId
        );
        
        if (matchingPaymentMethod) {
          // تحديد طريقة الدفع تلقائياً
          form.setValue('paymentMethodId', matchingPaymentMethod.id);
        } else {
          // إذا لم توجد طريقة دفع مرتبطة، مسح الاختيار الحالي
          form.setValue('paymentMethodId', '');
        }
      }
    }
  }, [watchedValues.companyId, watchedValues.clientId, selectedCompany, form]);

  const vatOptions = [
    { value: 21, label: '21% - معدل عادي' },
    { value: 9, label: '9% - معدل مخفض' },
    { value: 0, label: '0% - بدون ضريبة' },
    { value: -1, label: 'VAT Verlicht - معدل خاص' },
  ];

  const templateOptions = [
    { value: 1, label: 'القالب الأول - كلاسيكي' },
    { value: 2, label: 'القالب الثاني - مودرن' },
    { value: 3, label: 'القالب الثالث - بسيط' },
    { value: 4, label: 'القالب الرابع - احترافي' },
    { value: 5, label: 'القالب الخامس - ملون' },
    { value: 6, label: 'القالب السادس - مفصل' },
    { value: 7, label: 'القالب السابع - مختصر' },
    { value: 8, label: 'القالب الثامن - مخصص' },
  ];

  return (
    <form className="space-y-6">
      <Tabs defaultValue="basic" className="space-y-4">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="basic">البيانات الأساسية</TabsTrigger>
          <TabsTrigger value="amounts">المبالغ والحسابات</TabsTrigger>
          <TabsTrigger value="commission">العمولة</TabsTrigger>
          <TabsTrigger value="settings">الإعدادات</TabsTrigger>
        </TabsList>

        <TabsContent value="basic" className="space-y-4">
          {/* اختيار الشركة */}
          <div className="space-y-2">
            <Label>الشركة المُصدرة *</Label>
            <Select
              value={watchedValues.companyId || ''}
              onValueChange={(value) => form.setValue('companyId', value)}
            >
              <SelectTrigger>
                <SelectValue placeholder="اختر الشركة" />
              </SelectTrigger>
              <SelectContent>
                {companies.map((company) => (
                  <SelectItem key={company.id} value={company.id}>
                    <div className="flex items-center gap-2">
                      <Building2 className="h-4 w-4" />
                      <span>{company.name}</span>
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {form.formState.errors.companyId && (
              <p className="text-sm text-red-600">{form.formState.errors.companyId.message}</p>
            )}
          </div>

          {/* اختيار العميل */}
          <div className="space-y-2">
            <Label>العميل *</Label>
            <Select
              value={watchedValues.clientId || ''}
              onValueChange={(value) => form.setValue('clientId', value)}
            >
              <SelectTrigger>
                <SelectValue placeholder="اختر العميل" />
              </SelectTrigger>
              <SelectContent>
                {clients.map((client) => (
                  <SelectItem key={client.id} value={client.id}>
                    <div className="flex items-center gap-2">
                      <Users className="h-4 w-4" />
                      <span>{client.name}</span>
                      {client.isEuClient && (
                        <Badge variant="secondary" className="text-xs">EU</Badge>
                      )}
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {form.formState.errors.clientId && (
              <p className="text-sm text-red-600">{form.formState.errors.clientId.message}</p>
            )}
          </div>

          {/* اختيار الوسيط (اختياري) */}
          <div className="space-y-2">
            <Label>الوسيط (اختياري)</Label>
            <Select
              value={watchedValues.intermediaryId || ''}
              onValueChange={(value) => form.setValue('intermediaryId', value)}
            >
              <SelectTrigger>
                <SelectValue placeholder="اختر الوسيط" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">بدون وسيط</SelectItem>
                {intermediaries.map((intermediary) => (
                  <SelectItem key={intermediary.id} value={intermediary.id}>
                    <div className="flex items-center gap-2">
                      <UserCheck className="h-4 w-4" />
                      <span>{intermediary.name}</span>
                      <Badge variant={intermediary.type === 'intermediary' ? 'default' : 'secondary'}>
                        {intermediary.type === 'intermediary' ? 'وسيط' : 'ممول'}
                      </Badge>
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* اختيار طريقة الدفع */}
          <div className="space-y-2">
            <Label>طريقة الدفع *</Label>
            {selectedCompany && (selectedCompany as any).paymentMethods ? (
              <>
                <Select
                  value={watchedValues.paymentMethodId || ''}
                  onValueChange={(value) => form.setValue('paymentMethodId', value)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="اختر طريقة الدفع" />
                  </SelectTrigger>
                  <SelectContent>
                    {(selectedCompany as any).paymentMethods
                      .filter((method: any) => method.clientId === watchedValues.clientId)
                      .map((method: any) => (
                        <SelectItem key={method.id} value={method.id}>
                          <div className="flex items-center gap-2">
                            <CreditCard className="h-4 w-4" />
                            <span>{method.bankName}</span>
                            <Badge variant="outline">{method.invoicePrefix}</Badge>
                            <Badge variant="secondary" className="text-xs">
                              {clients.find(c => c.id === method.clientId)?.name}
                            </Badge>
                          </div>
                        </SelectItem>
                      ))}
                  </SelectContent>
                </Select>
                
                {/* رسائل تنبيهية */}
                {watchedValues.clientId && (selectedCompany as any).paymentMethods
                  .filter((method: any) => method.clientId === watchedValues.clientId).length === 0 && (
                  <div className="p-3 bg-orange-50 border border-orange-200 rounded-md">
                    <div className="flex items-center gap-2 text-orange-800">
                      <CreditCard className="h-4 w-4" />
                      <span className="text-sm font-medium">لا توجد طريقة دفع مرتبطة بهذا العميل</span>
                    </div>
                    <p className="text-xs text-orange-600 mt-1">
                      يجب إضافة طريقة دفع للعميل "{selectedClient?.name}" في إعدادات الشركة أولاً
                    </p>
                  </div>
                )}
                
                {watchedValues.paymentMethodId && (
                  <div className="p-3 bg-green-50 border border-green-200 rounded-md">
                    <div className="flex items-center gap-2 text-green-800">
                      <CreditCard className="h-4 w-4" />
                      <span className="text-sm font-medium">تم تحديد طريقة الدفع تلقائياً</span>
                    </div>
                    <p className="text-xs text-green-600 mt-1">
                      طريقة الدفع الخاصة بالعميل "{selectedClient?.name}" تم اختيارها تلقائياً
                    </p>
                  </div>
                )}
              </>
            ) : (
              <div className="p-3 bg-gray-50 border border-gray-200 rounded-md">
                <div className="flex items-center gap-2 text-gray-600">
                  <CreditCard className="h-4 w-4" />
                  <span className="text-sm">اختر الشركة أولاً لعرض طرق الدفع</span>
                </div>
              </div>
            )}
            {form.formState.errors.paymentMethodId && (
              <p className="text-sm text-red-600">{form.formState.errors.paymentMethodId.message}</p>
            )}
          </div>

          {/* وصف الفاتورة */}
          <div className="space-y-2">
            <Label>وصف الفاتورة *</Label>
            <Textarea
              {...form.register('description')}
              placeholder="أدخل وصف الخدمة أو المنتج"
              rows={3}
            />
            {form.formState.errors.description && (
              <p className="text-sm text-red-600">{form.formState.errors.description.message}</p>
            )}
          </div>
        </TabsContent>

        <TabsContent value="amounts" className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* المبلغ الإجمالي (مع VAT) */}
            <div className="space-y-2">
              <Label>مبلغ الفاتورة الإجمالي (€) *</Label>
              <p className="text-xs text-gray-600 mb-1">المبلغ شامل VAT</p>
              <div className="relative">
                <DollarSign className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                <Input
                  type="number"
                  step="0.01"
                  {...form.register('totalAmount', { valueAsNumber: true })}
                  placeholder="0.00"
                  className="pr-10"
                />
              </div>
              {form.formState.errors.totalAmount && (
                <p className="text-sm text-red-600">{form.formState.errors.totalAmount.message}</p>
              )}
            </div>

            {/* معدل VAT */}
            <div className="space-y-2">
              <Label>معدل VAT</Label>
              <Select
                value={watchedValues.vatRate?.toString() || '21'}
                onValueChange={(value) => form.setValue('vatRate', parseFloat(value))}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {vatOptions.map((option) => (
                    <SelectItem key={option.value} value={option.value.toString()}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* ملخص الحسابات */}
          <Card className="bg-gray-50">
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <Calculator className="h-5 w-5" />
                ملخص الحسابات
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="grid grid-cols-2 gap-4">
                <div className="flex justify-between">
                  <span className="text-gray-600">المبلغ الأساسي:</span>
                  <span className="font-medium">€{calculations.baseAmount.toFixed(2)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">ضريبة VAT:</span>
                  <span className="font-medium">€{calculations.vatAmount.toFixed(2)}</span>
                </div>
                <div className="flex justify-between font-bold text-lg border-t pt-2 col-span-2">
                  <span>المبلغ الإجمالي:</span>
                  <span className="text-green-600">€{calculations.totalAmount.toFixed(2)}</span>
                </div>
              </div>
              
              {/* صيغة الحساب */}
              <div className="text-xs text-gray-500 bg-white p-2 rounded border">
                <span className="font-mono">
                  المبلغ الأساسي = الإجمالي ÷ (1 + VAT%) = {watchedValues.totalAmount || 0} ÷ (1 + {(watchedValues.vatRate || 0) === -1 ? '9%' : (watchedValues.vatRate || 0) + '%'}) = €{calculations.baseAmount.toFixed(2)}
                </span>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="commission" className="space-y-4">
          {/* نصيبنا */}
          <div className="space-y-2">
            <Label>نسبتنا من المبلغ الأساسي (%)</Label>
            <p className="text-xs text-gray-600 mb-1">نأخذ نسبتنا من المبلغ الأساسي فقط (بدون VAT)</p>
            <div className="relative">
              <Percent className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
              <Input
                type="number"
                step="0.01"
                max="100"
                {...form.register('ourPercentage', { valueAsNumber: true })}
                placeholder="0.00"
                className="pr-10"
              />
            </div>
          </div>

          {/* نصيب الوسيط */}
          {selectedIntermediary && (
            <div className="space-y-2">
              <Label>نسبة الوسيط ({selectedIntermediary.name}) %</Label>
              <p className="text-xs text-gray-600 mb-1">
                {selectedIntermediary.type === 'intermediary' 
                  ? 'الوسيط الرئيسي: يأخذ نسبته + المبلغ الأساسي' 
                  : 'الوسيط الإضافي: يأخذ نسبته فقط'
                }
              </p>
              <div className="relative">
                <Percent className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                <Input
                  type="number"
                  step="0.01"
                  max="100"
                  {...form.register('intermediaryPercentage', { valueAsNumber: true })}
                  placeholder="0.00"
                  className="pr-10"
                />
              </div>
            </div>
          )}

          {/* ملخص العمولة */}
          {(calculations.ourShare > 0 || calculations.intermediaryMainShare > 0 || calculations.intermediaryExtraShare > 0) && (
            <Card className="bg-blue-50">
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <UserCheck className="h-5 w-5" />
                  توزيع الأرباح
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <span className="text-gray-600">نصيبنا ({watchedValues.ourPercentage || 0}%):</span>
                    <span className="font-medium text-green-600">€{calculations.ourShare.toFixed(2)}</span>
                  </div>
                  
                  {selectedIntermediary && calculations.intermediaryPercentage > 0 && (
                    <>
                      <div className="flex justify-between">
                        <span className="text-gray-600">
                          {selectedIntermediary.type === 'intermediary' 
                            ? `الوسيط الرئيسي (${selectedIntermediary.name}):` 
                            : `الوسيط الإضافي (${selectedIntermediary.name}):`
                          }
                        </span>
                        <span className="font-medium text-blue-600">
                          €{
                            selectedIntermediary.type === 'intermediary' 
                              ? calculations.intermediaryMainShare.toFixed(2)
                              : calculations.intermediaryExtraShare.toFixed(2)
                          }
                        </span>
                      </div>
                      
                      {/* تفاصيل حساب الوسيط الرئيسي */}
                      {selectedIntermediary.type === 'intermediary' && (
                        <div className="text-xs text-gray-500 bg-white p-2 rounded border">
                          <div>الوسيط الرئيسي = النسبة + المبلغ الأساسي</div>
                          <div className="font-mono">
                            €{calculations.baseAmount.toFixed(2)} × {(watchedValues.intermediaryPercentage || 0)}% + €{calculations.baseAmount.toFixed(2)} = €{calculations.intermediaryMainShare.toFixed(2)}
                          </div>
                        </div>
                      )}
                      
                      {/* تفاصيل حساب الوسيط الإضافي */}
                      {selectedIntermediary.type !== 'intermediary' && (
                        <div className="text-xs text-gray-500 bg-white p-2 rounded border">
                          <div>الوسيط الإضافي = النسبة فقط</div>
                          <div className="font-mono">
                            €{calculations.baseAmount.toFixed(2)} × {(watchedValues.intermediaryPercentage || 0)}% = €{calculations.intermediaryExtraShare.toFixed(2)}
                          </div>
                        </div>
                      )}
                    </>
                  )}
                  
                  <Separator />
                  
                  <div className="flex justify-between font-bold">
                    <span>المجموع:</span>
                    <span>€{calculations.ourShare.toFixed(2)} + €{
                      selectedIntermediary?.type === 'intermediary' 
                        ? calculations.intermediaryMainShare.toFixed(2)
                        : calculations.intermediaryExtraShare.toFixed(2)
                    } = €{
                      (calculations.ourShare + 
                       (selectedIntermediary?.type === 'intermediary' 
                         ? calculations.intermediaryMainShare 
                         : calculations.intermediaryExtraShare)
                      ).toFixed(2)
                    }</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="settings" className="space-y-4">
          {/* اختيار القالب */}
          <div className="space-y-2">
            <Label>قالب الفاتورة</Label>
            <Select
              value={watchedValues.templateId?.toString() || '1'}
              onValueChange={(value) => form.setValue('templateId', parseInt(value))}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {templateOptions.map((template) => (
                  <SelectItem key={template.value} value={template.value.toString()}>
                    {template.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* تاريخ الاستحقاق */}
          <div className="space-y-2">
            <Label>تاريخ الاستحقاق (اختياري)</Label>
            <div className="relative">
              <Calendar className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
              <Input
                type="date"
                {...form.register('dueDate')}
                className="pr-10"
              />
            </div>
          </div>

          {/* ملاحظات */}
          <div className="space-y-2">
            <Label>ملاحظات إضافية</Label>
            <Textarea
              {...form.register('notes')}
              placeholder="ملاحظات أو تعليمات خاصة"
              rows={3}
            />
          </div>

          {/* إعدادات البريد الإلكتروني */}
          <Separator />
          
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <Label className="text-base font-medium">إرسال الفاتورة بالبريد الإلكتروني</Label>
                <p className="text-sm text-gray-600">إرسال نسخة من الفاتورة للعميل تلقائياً</p>
              </div>
              <Switch
                checked={watchedValues.sendEmail || false}
                onCheckedChange={(checked) => form.setValue('sendEmail', checked)}
              />
            </div>

            {watchedValues.sendEmail && (
              <div className="space-y-2">
                <Label>رسالة البريد الإلكتروني</Label>
                <Textarea
                  {...form.register('emailMessage')}
                  placeholder="رسالة مخصصة لإرفاقها مع الفاتورة"
                  rows={4}
                />
              </div>
            )}
          </div>
        </TabsContent>
      </Tabs>
    </form>
  );
}