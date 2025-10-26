'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { AlertTriangle, RefreshCw, Loader2 } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

interface InvoiceData {
  id: string;
  client: string;
  amount: number;
  days: number;
  status: string;
  dueDate: string;
  invoiceNumber: string;
}

interface UnpaidInvoicesData {
  totalUnpaid: number;
  unpaidCount: number;
  overdue30: number;
  overdue60: number;
  invoices: InvoiceData[];
}

export default function UnpaidInvoicesReport() {
  const [data, setData] = useState<UnpaidInvoicesData | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  const fetchData = async (refresh = false) => {
    try {
      if (refresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      setError(null);

      const params = new URLSearchParams();
      if (dateFrom) params.append('dateFrom', dateFrom);
      if (dateTo) params.append('dateTo', dateTo);

      const response = await fetch(`/api/reports/unpaid-invoices?${params.toString()}`);
      
      if (!response.ok) {
        throw new Error(`خطأ في الشبكة: ${response.status}`);
      }

      const result = await response.json();
      setData(result);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'حدث خطأ أثناء جلب البيانات';
      setError(errorMessage);
      console.error('خطأ في جلب بيانات الفواتير غير المدفوعة:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const refreshData = () => {
    fetchData(true);
  };

  const handleDateFilter = () => {
    fetchData();
  };

  const clearFilters = () => {
    setDateFrom('');
    setDateTo('');
    fetchData();
  };

  useEffect(() => {
    fetchData();
  }, []);

  if (loading) {
    return (
      <div className="container mx-auto p-6">
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="text-center">
            <Loader2 className="mx-auto h-8 w-8 animate-spin text-blue-600 mb-4" />
            <p className="text-gray-600 font-cairo">جاري تحميل البيانات...</p>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="container mx-auto p-6">
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="text-center">
            <AlertTriangle className="mx-auto h-8 w-8 text-red-500 mb-4" />
            <p className="text-red-600 mb-4 font-cairo">{error}</p>
            <Button onClick={refreshData} variant="outline" className="font-cairo-bold">
              <RefreshCw className="ml-2 h-4 w-4" />
              إعادة المحاولة
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold font-cairo-bold">كشف الفواتير غير المدفوعة</h1>
          <p className="text-gray-600 mt-2 font-cairo">عرض جميع الفواتير المستحقة والمتأخرة</p>
        </div>
        <Button onClick={refreshData} disabled={refreshing} className="font-cairo-bold">
          {refreshing ? (
            <Loader2 className="ml-2 h-4 w-4 animate-spin" />
          ) : (
            <RefreshCw className="ml-2 h-4 w-4" />
          )}
          {refreshing ? 'جاري التحديث...' : 'تحديث القائمة'}
        </Button>
      </div>

      {/* مرشحات التاريخ */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg font-cairo-bold">فلترة بالتاريخ</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-end gap-4">
            <div className="flex-1">
              <Label htmlFor="dateFrom" className="font-cairo">من تاريخ</Label>
              <Input
                id="dateFrom"
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                className="mt-1"
              />
            </div>
            <div className="flex-1">
              <Label htmlFor="dateTo" className="font-cairo">إلى تاريخ</Label>
              <Input
                id="dateTo"
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                className="mt-1"
              />
            </div>
            <Button onClick={handleDateFilter} variant="outline" className="font-cairo-bold">
              تطبيق الفلتر
            </Button>
            <Button onClick={clearFilters} variant="ghost" className="font-cairo">
              مسح الفلتر
            </Button>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium font-cairo-bold">إجمالي المستحق</CardTitle>
            <AlertTriangle className="h-4 w-4 text-red-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">
              {(data?.totalUnpaid || 0).toLocaleString()} ر.س
            </div>
            <p className="text-xs text-muted-foreground font-cairo">
              {data?.unpaidCount || 0} فاتورة مستحقة
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium font-cairo-bold">متأخر +30 يوم</CardTitle>
            <AlertTriangle className="h-4 w-4 text-orange-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-orange-600">
              {(data?.overdue30 || 0).toLocaleString()} ر.س
            </div>
            <p className="text-xs text-muted-foreground font-cairo">
              {data?.invoices?.filter(inv => inv.days > 30).length || 0} فواتير متأخرة
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium font-cairo-bold">متأخر +60 يوم</CardTitle>
            <AlertTriangle className="h-4 w-4 text-red-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-700">
              {(data?.overdue60 || 0).toLocaleString()} ر.س
            </div>
            <p className="text-xs text-muted-foreground font-cairo">
              {data?.invoices?.filter(inv => inv.days > 60).length || 0} فواتير حرجة
            </p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="font-cairo-bold">قائمة الفواتير غير المدفوعة</CardTitle>
        </CardHeader>
        <CardContent>
          {data?.invoices?.length === 0 ? (
            <p className="text-center text-gray-500 py-8 font-cairo">غير متوفر حتى الان</p>
          ) : (
            <div className="space-y-4">
              {data?.invoices?.map((invoice) => (
                <div key={invoice.id} className="flex items-center justify-between p-4 border rounded-lg">
                  <div className="flex items-center space-x-4">
                    <div>
                      <p className="font-medium font-cairo-bold">{invoice.invoiceNumber || invoice.id}</p>
                      <p className="text-sm text-gray-600 font-cairo">{invoice.client}</p>
                      <p className="text-xs text-gray-500 font-cairo">
                        تاريخ الاستحقاق: {new Date(invoice.dueDate).toLocaleDateString('ar-SA')}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center space-x-4">
                    <div className="text-right">
                      <p className="font-medium font-cairo-bold">{invoice.amount.toLocaleString()} ر.س</p>
                      <p className="text-sm text-gray-600 font-cairo">{invoice.days} يوم</p>
                    </div>
                    <Badge variant={
                      invoice.days > 60 ? 'destructive' : 
                      invoice.days > 30 ? 'default' : 'secondary'
                    }>
                      {invoice.status}
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}