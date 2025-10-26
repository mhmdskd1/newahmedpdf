'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  Users, 
  TrendingUp, 
  TrendingDown, 
  DollarSign, 
  FileText,
  Calendar,
  Download,
  Plus,
  Minus,
  CreditCard,
  Trash2,
  RefreshCw,
  AlertCircle,
  CheckCircle
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

interface IntermediaryAccountsData {
  intermediaries: Array<{
    id: string;
    name: string;
    type: string;
    currentBalance: string;
    email?: string;
    phone?: string;
  }>;
  selectedIntermediary: {
    id: string;
    name: string;
    type: string;
    currentBalance: string;
    email?: string;
    phone?: string;
  };
  summary: {
    totalCredits: number;
    totalDebits: number;
    netBalance: number;
    owesUs: number;
    weOwe: number;
    totalOwedToUs: number;
    totalWeOwe: number;
  };
  movements: Array<{
    id: string;
    movementType: 'credit' | 'debit';
    amount: string;
    description: string;
    createdAt: string;
    relatedType: string;
    relatedId?: string;
  }>;
  invoiceHistory: Array<{
    invoiceId: string;
    invoiceNumber: string;
    totalAmount: string;
    paidAmount: string;
    paymentStatus: string;
    ourPercentage: string;
    theirPercentage: string;
    vatRate: string;
    createdAt: string;
    lastPaymentAmount?: string;
    lastPaymentType?: string;
    lastPaymentDate?: string;
  }>;
  allIntermediariesSummary: Array<{
    id: string;
    name: string;
    type: string;
    totalCredits: number;
    totalDebits: number;
    netBalance: number;
    owesUs: number;
    weOwe: number;
  }>;
}

interface ReportsData {
  reportType: string;
  summary?: any;
  intermediaries?: any[];
  balances?: any[];
  payments?: any[];
  generatedAt: string;
}

export default function IntermediaryAccountsPage() {
  const [data, setData] = useState<IntermediaryAccountsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedIntermediaryId, setSelectedIntermediaryId] = useState<string>('');
  const [startDate, setStartDate] = useState<string>('');
  const [endDate, setEndDate] = useState<string>('');
  
  // Payment form
  const [showPaymentDialog, setShowPaymentDialog] = useState(false);
  const [paymentForm, setPaymentForm] = useState({
    amount: '',
    description: '',
    paymentDate: '',
  });
  const [savingPayment, setSavingPayment] = useState(false);

  // Clear balance form
  const [showClearDialog, setShowClearDialog] = useState(false);
  const [clearForm, setClearForm] = useState({
    intermediaryId: '',
    description: '',
  });
  const [clearingBalance, setClearingBalance] = useState(false);

  // Manual movement form
  const [showMovementDialog, setShowMovementDialog] = useState(false);
  const [movementForm, setMovementForm] = useState({
    movementType: 'credit' as 'credit' | 'debit',
    amount: '',
    description: '',
  });
  const [savingMovement, setSavingMovement] = useState(false);

  // Reports
  const [showReportsDialog, setShowReportsDialog] = useState(false);
  const [reportType, setReportType] = useState('comprehensive');
  const [reportsData, setReportsData] = useState<ReportsData | null>(null);
  const [loadingReport, setLoadingReport] = useState(false);
  
  const { toast } = useToast();

  const fetchData = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      
      if (selectedIntermediaryId) params.append('intermediaryId', selectedIntermediaryId);
      if (startDate) params.append('startDate', startDate);
      if (endDate) params.append('endDate', endDate);

      const response = await fetch(`/api/finance/intermediary-accounts?${params}`);
      const result = await response.json();

      if (result.success) {
        setData(result.data);
        if (!selectedIntermediaryId && result.data.selectedIntermediary && result.data.selectedIntermediary.id) {
          setSelectedIntermediaryId(result.data.selectedIntermediary.id);
        }
      } else {
        toast({
          title: 'خطأ',
          description: result.message || 'حدث خطأ في جلب البيانات',
          variant: 'destructive',
        });
      }
    } catch (error) {
      console.error('Error fetching intermediary accounts data:', error);
      toast({
        title: 'خطأ',
        description: 'حدث خطأ في الاتصال بالخادم',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const addPayment = async () => {
    if (!selectedIntermediaryId || !paymentForm.amount) {
      toast({
        title: 'خطأ',
        description: 'معرف الوسيط والمبلغ مطلوبان',
        variant: 'destructive',
      });
      return;
    }

    try {
      setSavingPayment(true);
      const response = await fetch('/api/finance/intermediary-accounts', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          action: 'add-payment',
          intermediaryId: selectedIntermediaryId,
          amount: parseFloat(paymentForm.amount),
          description: paymentForm.description,
          paymentDate: paymentForm.paymentDate,
        }),
      });

      const result = await response.json();

      if (result.success) {
        toast({
          title: 'نجح',
          description: 'تم تسجيل الدفعة بنجاح',
        });
        setShowPaymentDialog(false);
        setPaymentForm({
          amount: '',
          description: '',
          paymentDate: '',
        });
        fetchData(); // Refresh data
      } else {
        toast({
          title: 'خطأ',
          description: result.message || 'حدث خطأ في تسجيل الدفعة',
          variant: 'destructive',
        });
      }
    } catch (error) {
      console.error('Error adding payment:', error);
      toast({
        title: 'خطأ',
        description: 'حدث خطأ في الاتصال بالخادم',
        variant: 'destructive',
      });
    } finally {
      setSavingPayment(false);
    }
  };

  const clearBalance = async () => {
    if (!clearForm.intermediaryId) {
      toast({
        title: 'خطأ',
        description: 'يجب اختيار الوسيط',
        variant: 'destructive',
      });
      return;
    }

    try {
      setClearingBalance(true);
      const response = await fetch('/api/finance/intermediary-accounts', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          action: 'clear-balance',
          intermediaryId: clearForm.intermediaryId,
          description: clearForm.description,
        }),
      });

      const result = await response.json();

      if (result.success) {
        toast({
          title: 'نجح',
          description: `تم تصفير الرصيد بنجاح. المبلغ المصفى: ${formatCurrency(result.clearedAmount || 0)}`,
        });
        setShowClearDialog(false);
        setClearForm({
          intermediaryId: '',
          description: '',
        });
        fetchData(); // Refresh data
      } else {
        toast({
          title: 'خطأ',
          description: result.message || 'حدث خطأ في تصفير الرصيد',
          variant: 'destructive',
        });
      }
    } catch (error) {
      console.error('Error clearing balance:', error);
      toast({
        title: 'خطأ',
        description: 'حدث خطأ في الاتصال بالخادم',
        variant: 'destructive',
      });
    } finally {
      setClearingBalance(false);
    }
  };

  const addManualMovement = async () => {
    if (!selectedIntermediaryId || !movementForm.amount || !movementForm.description) {
      toast({
        title: 'خطأ',
        description: 'جميع البيانات مطلوبة',
        variant: 'destructive',
      });
      return;
    }

    try {
      setSavingMovement(true);
      const response = await fetch('/api/finance/intermediary-accounts', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          action: 'manual-movement',
          intermediaryId: selectedIntermediaryId,
          movementType: movementForm.movementType,
          amount: parseFloat(movementForm.amount),
          description: movementForm.description,
        }),
      });

      const result = await response.json();

      if (result.success) {
        toast({
          title: 'نجح',
          description: 'تم إضافة الحركة بنجاح',
        });
        setShowMovementDialog(false);
        setMovementForm({
          movementType: 'credit',
          amount: '',
          description: '',
        });
        fetchData(); // Refresh data
      } else {
        toast({
          title: 'خطأ',
          description: result.message || 'حدث خطأ في إضافة الحركة',
          variant: 'destructive',
        });
      }
    } catch (error) {
      console.error('Error adding manual movement:', error);
      toast({
        title: 'خطأ',
        description: 'حدث خطأ في الاتصال بالخادم',
        variant: 'destructive',
      });
    } finally {
      setSavingMovement(false);
    }
  };

  const generateReport = async () => {
    try {
      setLoadingReport(true);
      const params = new URLSearchParams();
      params.append('type', reportType);
      
      if (reportType === 'individual' && selectedIntermediaryId) {
        params.append('intermediaryId', selectedIntermediaryId);
      }
      if (startDate) params.append('startDate', startDate);
      if (endDate) params.append('endDate', endDate);

      const response = await fetch(`/api/finance/intermediary-reports?${params}`);
      const result = await response.json();

      if (result.success) {
        setReportsData(result.data);
      } else {
        toast({
          title: 'خطأ',
          description: result.message || 'حدث خطأ في إنشاء التقرير',
          variant: 'destructive',
        });
      }
    } catch (error) {
      console.error('Error generating report:', error);
      toast({
        title: 'خطأ',
        description: 'حدث خطأ في الاتصال بالخادم',
        variant: 'destructive',
      });
    } finally {
      setLoadingReport(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [selectedIntermediaryId, startDate, endDate]);

  const formatCurrency = (amount: number | string) => {
    const num = typeof amount === 'string' ? parseFloat(amount) : amount;
    return new Intl.NumberFormat('ar-EG', {
      style: 'currency',
      currency: 'EUR',
      minimumFractionDigits: 2,
    }).format(num);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('ar-EG', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const downloadReport = (reportData: ReportsData) => {
    const blob = new Blob([JSON.stringify(reportData, null, 2)], {
      type: 'application/json',
    });
    
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `تقرير_الوسطاء_${reportData.reportType}_${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    toast({
      title: 'تم التصدير',
      description: 'تم تحميل التقرير بنجاح',
    });
  };

  if (loading) {
    return (
      <div className="container mx-auto p-6">
        <div className="flex items-center justify-center h-64">
          <div className="text-lg font-cairo">جاري تحميل البيانات...</div>
        </div>
      </div>
    );
  }

  // إنشاء بيانات افتراضية فارغة إذا لم تكن هناك بيانات
  const defaultData: IntermediaryAccountsData = {
    intermediaries: [],
    selectedIntermediary: { id: '', name: '', type: '', currentBalance: '0' },
    summary: {
      totalCredits: 0,
      totalDebits: 0,
      netBalance: 0,
      owesUs: 0,
      weOwe: 0,
      totalOwedToUs: 0,
      totalWeOwe: 0,
    },
    movements: [],
    invoiceHistory: [],
    allIntermediariesSummary: [],
  };

  const displayData = data || defaultData;

  return (
    <div className="container mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold font-cairo-bold flex items-center gap-2">
            <Users className="h-8 w-8" />
            حسابات الوسطاء والممولين
          </h1>
          <p className="text-gray-600 mt-1 font-cairo">
            إدارة ومتابعة الحسابات المالية مع الوسطاء والممولين
          </p>
        </div>
        
        <div className="flex flex-col sm:flex-row gap-3">
          <Dialog open={showReportsDialog} onOpenChange={setShowReportsDialog}>
            <DialogTrigger asChild>
              <Button variant="outline" className="flex items-center gap-2 font-cairo">
                <FileText className="h-4 w-4" />
                التقارير
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle className="font-cairo-bold">تقارير الوسطاء</DialogTitle>
                <DialogDescription className="font-cairo">
                  إنشاء تقارير مفصلة عن الوسطاء والأرصدة
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="reportType" className="font-cairo">نوع التقرير</Label>
                    <Select value={reportType} onValueChange={setReportType}>
                      <SelectTrigger className="font-cairo">
                        <SelectValue placeholder="اختر نوع التقرير" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="comprehensive" className="font-cairo">تقرير شامل لجميع الوسطاء</SelectItem>
                        <SelectItem value="individual" className="font-cairo">تقرير فردي لوسيط معين</SelectItem>
                        <SelectItem value="balances" className="font-cairo">تقرير الأرصدة السريع</SelectItem>
                        <SelectItem value="payments" className="font-cairo">تقرير الدفعات</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  {reportType === 'individual' && (
                    <div>
                      <Label htmlFor="reportIntermediary" className="font-cairo">الوسيط</Label>
                      <Select value={selectedIntermediaryId} onValueChange={setSelectedIntermediaryId}>
                        <SelectTrigger className="font-cairo">
                          <SelectValue placeholder="اختر الوسيط" />
                        </SelectTrigger>
                        <SelectContent>
                          {displayData.intermediaries.map((inter) => (
                            <SelectItem key={inter.id} value={inter.id} className="font-cairo">
                              {inter.name} ({inter.type})
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  )}
                </div>

                <Button 
                  onClick={generateReport} 
                  disabled={loadingReport}
                  className="w-full font-cairo"
                >
                  {loadingReport ? (
                    <RefreshCw className="h-4 w-4 animate-spin mr-2" />
                  ) : (
                    <FileText className="h-4 w-4 mr-2" />
                  )}
                  إنشاء التقرير
                </Button>

                {reportsData && (
                  <div className="mt-6 space-y-4">
                    <div className="flex justify-between items-center">
                      <h3 className="text-lg font-semibold font-cairo-bold">نتائج التقرير</h3>
                      <Button 
                        variant="outline" 
                        size="sm"
                        onClick={() => downloadReport(reportsData)}
                        className="font-cairo"
                      >
                        <Download className="h-4 w-4 mr-2" />
                        تحميل
                      </Button>
                    </div>

                    {reportsData.reportType === 'comprehensive' && reportsData.summary && (
                      <Card>
                        <CardHeader>
                          <CardTitle className="font-cairo-bold">ملخص شامل</CardTitle>
                        </CardHeader>
                        <CardContent>
                          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                            <div>
                              <div className="text-gray-600 font-cairo">إجمالي الوسطاء</div>
                              <div className="font-semibold font-cairo-bold">{reportsData.summary.totalIntermediaries}</div>
                            </div>
                            <div>
                              <div className="text-gray-600 font-cairo">مدين لنا</div>
                              <div className="font-semibold font-cairo-bold text-green-600">
                                {formatCurrency(reportsData.summary.totalOwedToUs)}
                              </div>
                            </div>
                            <div>
                              <div className="text-gray-600 font-cairo">دائن لهم</div>
                              <div className="font-semibold font-cairo-bold text-red-600">
                                {formatCurrency(reportsData.summary.totalWeOwe)}
                              </div>
                            </div>
                            <div>
                              <div className="text-gray-600 font-cairo">صافي الموقف</div>
                              <div className={`font-semibold font-cairo-bold ${reportsData.summary.netPosition >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                                {formatCurrency(reportsData.summary.netPosition)}
                              </div>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    )}

                    {reportsData.balances && reportsData.balances.length > 0 && (
                      <Card>
                        <CardHeader>
                          <CardTitle className="font-cairo-bold">الأرصدة غير الصفرية</CardTitle>
                        </CardHeader>
                        <CardContent>
                          <Table>
                            <TableHeader>
                              <TableRow>
                                <TableHead className="font-cairo-bold">الاسم</TableHead>
                                <TableHead className="font-cairo-bold">النوع</TableHead>
                                <TableHead className="font-cairo-bold">الرصيد</TableHead>
                                <TableHead className="font-cairo-bold">الحالة</TableHead>
                              </TableRow>
                            </TableHeader>
                            <TableBody>
                              {reportsData.balances.map((balance: any) => (
                                <TableRow key={balance.id}>
                                  <TableCell className="font-cairo">{balance.name}</TableCell>
                                  <TableCell className="font-cairo">{balance.type}</TableCell>
                                  <TableCell className={`font-cairo-bold ${balance.balance >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                                    {formatCurrency(balance.balance)}
                                  </TableCell>
                                  <TableCell>
                                    <Badge variant={balance.balance > 0 ? 'default' : 'destructive'} className="font-cairo">
                                      {balance.status}
                                    </Badge>
                                  </TableCell>
                                </TableRow>
                              ))}
                            </TableBody>
                          </Table>
                        </CardContent>
                      </Card>
                    )}

                    {reportsData.payments && reportsData.payments.length > 0 && (
                      <Card>
                        <CardHeader>
                          <CardTitle className="font-cairo-bold">سجل الدفعات</CardTitle>
                        </CardHeader>
                        <CardContent>
                          <Table>
                            <TableHeader>
                              <TableRow>
                                <TableHead className="font-cairo-bold">الوسيط</TableHead>
                                <TableHead className="font-cairo-bold">المبلغ</TableHead>
                                <TableHead className="font-cairo-bold">الوصف</TableHead>
                                <TableHead className="font-cairo-bold">التاريخ</TableHead>
                              </TableRow>
                            </TableHeader>
                            <TableBody>
                              {reportsData.payments.slice(0, 10).map((payment: any) => (
                                <TableRow key={payment.id}>
                                  <TableCell className="font-cairo">{payment.intermediaryName}</TableCell>
                                  <TableCell className="font-cairo-bold text-green-600">
                                    {formatCurrency(parseFloat(payment.amount))}
                                  </TableCell>
                                  <TableCell className="font-cairo">{payment.description}</TableCell>
                                  <TableCell className="font-cairo">{formatDate(payment.createdAt)}</TableCell>
                                </TableRow>
                              ))}
                            </TableBody>
                          </Table>
                        </CardContent>
                      </Card>
                    )}
                  </div>
                )}
              </div>
            </DialogContent>
          </Dialog>

          <Button 
            onClick={fetchData} 
            variant="outline" 
            className="flex items-center gap-2 font-cairo"
          >
            <RefreshCw className="h-4 w-4" />
            تحديث
          </Button>
        </div>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="pt-6">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <Label htmlFor="intermediary" className="font-cairo">الوسيط</Label>
              <Select value={selectedIntermediaryId} onValueChange={setSelectedIntermediaryId}>
                <SelectTrigger className="font-cairo">
                  <SelectValue placeholder="اختر الوسيط" />
                </SelectTrigger>
                <SelectContent>
                  {displayData.intermediaries.map((inter) => (
                    <SelectItem key={inter.id} value={inter.id} className="font-cairo">
                      {inter.name} ({inter.type})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            
            <div>
              <Label htmlFor="startDate" className="font-cairo">من تاريخ</Label>
              <Input
                id="startDate"
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
              />
            </div>
            
            <div>
              <Label htmlFor="endDate" className="font-cairo">إلى تاريخ</Label>
              <Input
                id="endDate"
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
              />
            </div>

            <div className="flex items-end gap-2">
              <Button 
                variant="outline" 
                onClick={() => {
                  setStartDate('');
                  setEndDate('');
                }}
                className="flex-1 font-cairo"
              >
                مسح التصفية
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Add Payment Dialog */}
        <Dialog open={showPaymentDialog} onOpenChange={setShowPaymentDialog}>
          <DialogTrigger asChild>
            <Card className="cursor-pointer hover:shadow-md transition-shadow">
              <CardContent className="pt-6">
                <div className="flex items-center space-x-2 rtl:space-x-reverse">
                  <CreditCard className="h-8 w-8 text-green-600" />
                  <div>
                    <h3 className="font-semibold font-cairo-bold">إضافة دفعة</h3>
                    <p className="text-sm text-gray-600 font-cairo">تسجيل دفعة جديدة من الوسيط</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle className="font-cairo-bold">إضافة دفعة جديدة</DialogTitle>
              <DialogDescription className="font-cairo">
                تسجيل دفعة من الوسيط {displayData.selectedIntermediary?.name || 'المختار'}
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4">
              <div>
                <Label htmlFor="paymentAmount" className="font-cairo">المبلغ (€)</Label>
                <Input
                  id="paymentAmount"
                  type="number"
                  step="0.01"
                  placeholder="0.00"
                  value={paymentForm.amount}
                  onChange={(e) => setPaymentForm({...paymentForm, amount: e.target.value})}
                />
              </div>

              <div>
                <Label htmlFor="paymentDescription" className="font-cairo">الوصف (اختياري)</Label>
                <Textarea
                  id="paymentDescription"
                  placeholder="وصف الدفعة..."
                  value={paymentForm.description}
                  onChange={(e) => setPaymentForm({...paymentForm, description: e.target.value})}
                />
              </div>

              <div>
                <Label htmlFor="paymentDate" className="font-cairo">تاريخ الدفع (اختياري)</Label>
                <Input
                  id="paymentDate"
                  type="datetime-local"
                  value={paymentForm.paymentDate}
                  onChange={(e) => setPaymentForm({...paymentForm, paymentDate: e.target.value})}
                />
              </div>
            </div>

            <DialogFooter>
              <Button variant="outline" onClick={() => setShowPaymentDialog(false)} className="font-cairo">
                إلغاء
              </Button>
              <Button onClick={addPayment} disabled={savingPayment} className="font-cairo">
                {savingPayment ? (
                  <RefreshCw className="h-4 w-4 animate-spin mr-2" />
                ) : (
                  <Plus className="h-4 w-4 mr-2" />
                )}
                إضافة الدفعة
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Clear Balance Dialog */}
        <Dialog open={showClearDialog} onOpenChange={setShowClearDialog}>
          <DialogTrigger asChild>
            <Card className="cursor-pointer hover:shadow-md transition-shadow">
              <CardContent className="pt-6">
                <div className="flex items-center space-x-2 rtl:space-x-reverse">
                  <Trash2 className="h-8 w-8 text-red-600" />
                  <div>
                    <h3 className="font-semibold font-cairo-bold">تصفير الرصيد</h3>
                    <p className="text-sm text-gray-600 font-cairo">إعادة رصيد الوسيط إلى صفر</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle className="font-cairo-bold">تصفير رصيد الوسيط</DialogTitle>
              <DialogDescription className="font-cairo">
                سيتم إعادة رصيد الوسيط إلى صفر. هذه العملية لا يمكن التراجع عنها.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4">
              <div>
                <Label htmlFor="clearIntermediary" className="font-cairo">الوسيط</Label>
                <Select value={clearForm.intermediaryId} onValueChange={(value) => setClearForm({...clearForm, intermediaryId: value})}>
                  <SelectTrigger className="font-cairo">
                    <SelectValue placeholder="اختر الوسيط" />
                  </SelectTrigger>
                  <SelectContent>
                    {displayData.intermediaries.map((inter) => (
                      <SelectItem key={inter.id} value={inter.id} className="font-cairo">
                        {inter.name} ({inter.type})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="clearDescription" className="font-cairo">سبب التصفير</Label>
                <Textarea
                  id="clearDescription"
                  placeholder="سبب تصفير الرصيد..."
                  value={clearForm.description}
                  onChange={(e) => setClearForm({...clearForm, description: e.target.value})}
                />
              </div>
            </div>

            <DialogFooter>
              <Button variant="outline" onClick={() => setShowClearDialog(false)} className="font-cairo">
                إلغاء
              </Button>
              <Button variant="destructive" onClick={clearBalance} disabled={clearingBalance} className="font-cairo">
                {clearingBalance ? (
                  <RefreshCw className="h-4 w-4 animate-spin mr-2" />
                ) : (
                  <Trash2 className="h-4 w-4 mr-2" />
                )}
                تصفير الرصيد
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Manual Movement Dialog */}
        <Dialog open={showMovementDialog} onOpenChange={setShowMovementDialog}>
          <DialogTrigger asChild>
            <Card className="cursor-pointer hover:shadow-md transition-shadow">
              <CardContent className="pt-6">
                <div className="flex items-center space-x-2 rtl:space-x-reverse">
                  <Plus className="h-8 w-8 text-blue-600" />
                  <div>
                    <h3 className="font-semibold font-cairo-bold">حركة يدوية</h3>
                    <p className="text-sm text-gray-600 font-cairo">إضافة حركة مالية يدوية</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle className="font-cairo-bold">إضافة حركة مالية يدوية</DialogTitle>
              <DialogDescription className="font-cairo">
                إضافة حركة مالية يدوية للوسيط {displayData.selectedIntermediary?.name || 'المختار'}
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4">
              <div>
                <Label htmlFor="movementType" className="font-cairo">نوع الحركة</Label>
                <Select value={movementForm.movementType} onValueChange={(value: 'credit' | 'debit') => setMovementForm({...movementForm, movementType: value})}>
                  <SelectTrigger className="font-cairo">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="credit" className="font-cairo">دائن (دفع منهم لنا)</SelectItem>
                    <SelectItem value="debit" className="font-cairo">مدين (طلب منا لهم)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="movementAmount" className="font-cairo">المبلغ (€)</Label>
                <Input
                  id="movementAmount"
                  type="number"
                  step="0.01"
                  placeholder="0.00"
                  value={movementForm.amount}
                  onChange={(e) => setMovementForm({...movementForm, amount: e.target.value})}
                />
              </div>

              <div>
                <Label htmlFor="movementDescription" className="font-cairo">الوصف</Label>
                <Textarea
                  id="movementDescription"
                  placeholder="وصف الحركة..."
                  value={movementForm.description}
                  onChange={(e) => setMovementForm({...movementForm, description: e.target.value})}
                />
              </div>
            </div>

            <DialogFooter>
              <Button variant="outline" onClick={() => setShowMovementDialog(false)} className="font-cairo">
                إلغاء
              </Button>
              <Button onClick={addManualMovement} disabled={savingMovement} className="font-cairo">
                {savingMovement ? (
                  <RefreshCw className="h-4 w-4 animate-spin mr-2" />
                ) : (
                  <Plus className="h-4 w-4 mr-2" />
                )}
                إضافة الحركة
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      {/* Main Content Tabs */}
      <Tabs defaultValue="overview" className="space-y-6">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="overview" className="font-cairo">نظرة عامة</TabsTrigger>
          <TabsTrigger value="movements" className="font-cairo">الحركات</TabsTrigger>
          <TabsTrigger value="balances" className="font-cairo">الأرصدة</TabsTrigger>
          <TabsTrigger value="invoices" className="font-cairo">الفواتير</TabsTrigger>
        </TabsList>

        {/* Overview Tab */}
        <TabsContent value="overview" className="space-y-6">
          {displayData.selectedIntermediary && (
            <>
              {/* Selected Intermediary Summary */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 font-cairo-bold">
                    <Users className="h-5 w-5" />
                    {displayData.selectedIntermediary.name}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div className="text-center p-4 bg-gray-50 rounded-lg">
                      <div className="text-2xl font-bold font-cairo-bold text-green-600">
                        {formatCurrency(displayData.summary.totalCredits)}
                      </div>
                      <div className="text-sm text-gray-600 font-cairo">إجمالي الائتمان</div>
                    </div>
                    
                    <div className="text-center p-4 bg-gray-50 rounded-lg">
                      <div className="text-2xl font-bold font-cairo-bold text-red-600">
                        {formatCurrency(displayData.summary.totalDebits)}
                      </div>
                      <div className="text-sm text-gray-600 font-cairo">إجمالي المدين</div>
                    </div>
                    
                    <div className="text-center p-4 bg-gray-50 rounded-lg">
                      <div className={`text-2xl font-bold font-cairo-bold ${displayData.summary.netBalance >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                        {formatCurrency(displayData.summary.netBalance)}
                      </div>
                      <div className="text-sm text-gray-600 font-cairo">صافي الرصيد</div>
                    </div>
                    
                    <div className="text-center p-4 bg-gray-50 rounded-lg">
                      <div className="text-sm text-gray-600 font-cairo">الحالة</div>
                      <Badge variant={displayData.summary.netBalance > 0 ? 'default' : displayData.summary.netBalance < 0 ? 'destructive' : 'secondary'} className="font-cairo">
                        {displayData.summary.netBalance > 0 ? 'مدين لنا' : displayData.summary.netBalance < 0 ? 'دائن له' : 'رصيد صفر'}
                      </Badge>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Overall Summary */}
              <Card>
                <CardHeader>
                  <CardTitle className="font-cairo-bold">ملخص عام لجميع الوسطاء</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="text-center p-4 bg-green-50 rounded-lg">
                      <div className="text-2xl font-bold font-cairo-bold text-green-600">
                        {formatCurrency(displayData.summary.totalOwedToUs)}
                      </div>
                      <div className="text-sm text-green-700 font-cairo">إجمالي المدين لنا</div>
                    </div>
                    
                    <div className="text-center p-4 bg-red-50 rounded-lg">
                      <div className="text-2xl font-bold font-cairo-bold text-red-600">
                        {formatCurrency(displayData.summary.totalWeOwe)}
                      </div>
                      <div className="text-sm text-red-700 font-cairo">إجمالي الدائن لهم</div>
                    </div>
                    
                    <div className="text-center p-4 bg-blue-50 rounded-lg">
                      <div className={`text-2xl font-bold font-cairo-bold ${(displayData.summary.totalOwedToUs - displayData.summary.totalWeOwe) >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                        {formatCurrency(displayData.summary.totalOwedToUs - displayData.summary.totalWeOwe)}
                      </div>
                      <div className="text-sm text-blue-700 font-cairo">صافي الموقف المالي</div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </>
          )}
        </TabsContent>

        {/* Movements Tab */}
        <TabsContent value="movements" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="font-cairo-bold">حركات الحساب</CardTitle>
            </CardHeader>
            <CardContent>
              {displayData.movements.length > 0 ? (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="font-cairo-bold">النوع</TableHead>
                      <TableHead className="font-cairo-bold">المبلغ</TableHead>
                      <TableHead className="font-cairo-bold">الوصف</TableHead>
                      <TableHead className="font-cairo-bold">النوع</TableHead>
                      <TableHead className="font-cairo-bold">التاريخ</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {displayData.movements.map((movement) => (
                      <TableRow key={movement.id}>
                        <TableCell>
                          <Badge variant={movement.movementType === 'credit' ? 'default' : 'destructive'} className="font-cairo">
                            {movement.movementType === 'credit' ? 'دائن' : 'مدين'}
                          </Badge>
                        </TableCell>
                        <TableCell className={`font-cairo-bold ${movement.movementType === 'credit' ? 'text-green-600' : 'text-red-600'}`}>
                          {formatCurrency(parseFloat(movement.amount))}
                        </TableCell>
                        <TableCell className="font-cairo">{movement.description}</TableCell>
                        <TableCell className="font-cairo">{movement.relatedType}</TableCell>
                        <TableCell className="font-cairo">{formatDate(movement.createdAt)}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              ) : (
                <div className="text-center py-8 text-gray-500 font-cairo">
                  لا توجد حركات مالية
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Balances Tab */}
        <TabsContent value="balances" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="font-cairo-bold">أرصدة جميع الوسطاء</CardTitle>
            </CardHeader>
            <CardContent>
              {displayData.allIntermediariesSummary.length > 0 ? (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="font-cairo-bold">اسم الوسيط</TableHead>
                      <TableHead className="font-cairo-bold">النوع</TableHead>
                      <TableHead className="font-cairo-bold">إجمالي الائتمان</TableHead>
                      <TableHead className="font-cairo-bold">إجمالي المدين</TableHead>
                      <TableHead className="font-cairo-bold">صافي الرصيد</TableHead>
                      <TableHead className="font-cairo-bold">الحالة</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {displayData.allIntermediariesSummary.map((inter) => (
                      <TableRow key={inter.id}>
                        <TableCell className="font-medium font-cairo-bold">{inter.name}</TableCell>
                        <TableCell className="font-cairo">{inter.type}</TableCell>
                        <TableCell className="font-cairo-bold text-green-600">
                          {formatCurrency(inter.totalCredits)}
                        </TableCell>
                        <TableCell className="font-cairo-bold text-red-600">
                          {formatCurrency(inter.totalDebits)}
                        </TableCell>
                        <TableCell className={`font-cairo-bold ${inter.netBalance >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                          {formatCurrency(inter.netBalance)}
                        </TableCell>
                        <TableCell>
                          <Badge variant={inter.netBalance > 0 ? 'default' : inter.netBalance < 0 ? 'destructive' : 'secondary'} className="font-cairo">
                            {inter.netBalance > 0 ? 'مدين لنا' : inter.netBalance < 0 ? 'دائن له' : 'رصيد صفر'}
                          </Badge>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              ) : (
                <div className="text-center py-8 text-gray-500 font-cairo">
                  لا توجد بيانات أرصدة
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Invoices Tab */}
        <TabsContent value="invoices" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="font-cairo-bold">تاريخ الفواتير</CardTitle>
            </CardHeader>
            <CardContent>
              {displayData.invoiceHistory.length > 0 ? (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="font-cairo-bold">رقم الفاتورة</TableHead>
                      <TableHead className="font-cairo-bold">المبلغ الإجمالي</TableHead>
                      <TableHead className="font-cairo-bold">المبلغ المدفوع</TableHead>
                      <TableHead className="font-cairo-bold">حالة الدفع</TableHead>
                      <TableHead className="font-cairo-bold">نسبتنا</TableHead>
                      <TableHead className="font-cairo-bold">نسبتهم</TableHead>
                      <TableHead className="font-cairo-bold">التاريخ</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {displayData.invoiceHistory.map((invoice) => (
                      <TableRow key={invoice.invoiceId}>
                        <TableCell className="font-medium font-cairo-bold">{invoice.invoiceNumber}</TableCell>
                        <TableCell className="font-cairo-bold">{formatCurrency(parseFloat(invoice.totalAmount))}</TableCell>
                        <TableCell className="font-cairo-bold">{formatCurrency(parseFloat(invoice.paidAmount))}</TableCell>
                        <TableCell>
                          <Badge variant={
                            invoice.paymentStatus === 'paid' ? 'default' :
                            invoice.paymentStatus === 'partial' ? 'secondary' : 'destructive'
                          } className="font-cairo">
                            {invoice.paymentStatus === 'paid' ? 'مدفوع' :
                             invoice.paymentStatus === 'partial' ? 'جزئي' : 'غير مدفوع'}
                          </Badge>
                        </TableCell>
                        <TableCell className="font-cairo">{invoice.ourPercentage}%</TableCell>
                        <TableCell className="font-cairo">{invoice.theirPercentage}%</TableCell>
                        <TableCell className="font-cairo">{formatDate(invoice.createdAt)}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              ) : (
                <div className="text-center py-8 text-gray-500 font-cairo">
                  لا توجد فواتير للوسيط المختار
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}