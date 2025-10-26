'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { TrendingUp, DollarSign, BarChart3, RefreshCw, Loader2 } from 'lucide-react';
import { formatCurrency } from '@/lib/currency';

interface CompanyProfitsData {
  totalRevenue: number;
  netProfit: number;
  totalExpenses: number;
  totalInvoices: number;
  monthlyProfits: Array<{
    month: string;
    revenue: number;
    profit: number;
    margin: number;
  }>;
  topClients: Array<{
    client: string;
    profit: number;
    deals: number;
    rating: string;
  }>;
  profitDistribution: {
    digital: { amount: number; percentage: number };
    real: { amount: number; percentage: number };
    pdf: { amount: number; percentage: number };
  };
}

export default function CompanyProfitsReport() {
  const [data, setData] = useState<CompanyProfitsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  // جلب البيانات من API
  const fetchData = async (from?: string, to?: string) => {
    try {
      setLoading(true);
      setError(null);

      const params = new URLSearchParams();
      if (from) params.append('from', from);
      if (to) params.append('to', to);

      const response = await fetch(`/api/reports/company-profits?${params}`);
      
      if (!response.ok) {
        throw new Error(`خطأ في الشبكة: ${response.status}`);
      }

      const result = await response.json();
      setData(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'خطأ غير متوقع');
      console.error('خطأ في جلب البيانات:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  // تحديث البيانات
  const refreshData = () => {
    setRefreshing(true);
    fetchData(dateFrom || undefined, dateTo || undefined);
  };

  // تطبيق مرشحات التاريخ
  const applyFilters = () => {
    fetchData(dateFrom || undefined, dateTo || undefined);
  };

  // إعادة تعيين المرشحات
  const resetFilters = () => {
    setDateFrom('');
    setDateTo('');
    fetchData();
  };

  useEffect(() => {
    fetchData();
  }, []);
  // حساب النسب المئوية للنمو
  const calculateGrowthPercentage = (current: number, previous: number): number => {
    if (!previous) return 0;
    return ((current - previous) / previous) * 100;
  };

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold cairo-bold">كشف الأرباح الخاصة بشركة</h1>
          <p className="text-gray-600 mt-2 cairo-regular">تحليل مفصل لأرباح وإيرادات الشركة</p>
        </div>
        <Button 
          onClick={refreshData} 
          disabled={refreshing || loading}
          className="flex items-center gap-2"
        >
          {refreshing || loading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <RefreshCw className="h-4 w-4" />
          )}
          {refreshing ? <span className="cairo-regular">جاري التحديث...</span> : <span className="cairo-regular">تحديث التقرير</span>}
        </Button>
      </div>

      {/* مرشحات التاريخ */}
      <Card>
        <CardHeader>
          <CardTitle className="cairo-bold">مرشحات التاريخ</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-end gap-4 flex-wrap">
            <div className="flex flex-col gap-2">
              <label className="text-sm font-medium cairo-bold">من تاريخ</label>
              <Input
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                className="w-48"
              />
            </div>
            <div className="flex flex-col gap-2">
              <label className="text-sm font-medium cairo-bold">إلى تاريخ</label>
              <Input
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                className="w-48"
              />
            </div>
            <div className="flex gap-2">
              <Button onClick={applyFilters} className="mt-6">
                <span className="cairo-regular">تطبيق المرشحات</span>
              </Button>
              <Button variant="outline" onClick={resetFilters} className="mt-6">
                <span className="cairo-regular">إعادة تعيين</span>
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* عرض حالة التحميل */}
      {loading && !data && (
        <div className="flex items-center justify-center py-12">
          <div className="text-center">
            <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4" />
            <p className="text-gray-600 cairo-regular">جاري جلب البيانات...</p>
          </div>
        </div>
      )}

      {/* عرض رسالة الأخطاء */}
      {error && (
        <Card className="border-red-200 bg-red-50">
          <CardContent className="pt-6">
            <div className="text-center">
              <p className="text-red-600 mb-4 cairo-regular">{error}</p>
              <Button onClick={refreshData} variant="outline">
                <span className="cairo-regular">إعادة المحاولة</span>
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* رسالة البيانات غير المتوفرة */}
      {(!data || Object.keys(data).length === 0) && !loading && !error && (
        <Card>
          <CardContent className="pt-6">
            <p className="text-center text-gray-500 py-8 cairo-regular">غير متوفر حتى الان</p>
          </CardContent>
        </Card>
      )}

      {/* البيانات الرئيسية */}
      {data && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium cairo-bold">الإيرادات الإجمالية</CardTitle>
              <DollarSign className="h-4 w-4 text-green-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-green-600">
                {formatCurrency(data.totalRevenue)}
              </div>
              <p className="text-xs text-muted-foreground cairo-regular">
                {data.monthlyProfits?.length > 1 
                  ? `${calculateGrowthPercentage(
                      data.monthlyProfits[data.monthlyProfits.length - 1].revenue,
                      data.monthlyProfits[data.monthlyProfits.length - 2].revenue
                    ).toFixed(1)}% من الشهر الماضي`
                  : 'هذا الشهر'
                }
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium cairo-bold">صافي الربح</CardTitle>
              <TrendingUp className="h-4 w-4 text-blue-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-blue-600">
                {formatCurrency(data.netProfit)}
              </div>
              <p className="text-xs text-muted-foreground cairo-regular">
                هامش ربح {data.totalRevenue > 0 ? ((data.netProfit / data.totalRevenue) * 100).toFixed(1) : 0}%
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium cairo-bold">المصاريف</CardTitle>
              <BarChart3 className="h-4 w-4 text-red-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-red-600">
                {formatCurrency(data.totalExpenses)}
              </div>
              <p className="text-xs text-muted-foreground cairo-regular">
                {data.totalRevenue > 0 ? ((data.totalExpenses / data.totalRevenue) * 100).toFixed(1) : 0}% من الإيرادات
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium cairo-bold">عدد الفواتير</CardTitle>
              <BarChart3 className="h-4 w-4 text-purple-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-purple-600">
                {data.totalInvoices}
              </div>
              <p className="text-xs text-muted-foreground cairo-regular">هذا الشهر</p>
            </CardContent>
          </Card>
        </div>
      )}

      {/* الأرباح الشهرية */}
      {data?.monthlyProfits && data.monthlyProfits.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="cairo-bold">الأرباح الشهرية</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {data.monthlyProfits
                .sort((a, b) => new Date(b.month).getTime() - new Date(a.month).getTime())
                .map((monthData) => {
                  const previousMonth = data.monthlyProfits.find(
                    m => new Date(m.month) < new Date(monthData.month)
                  );
                  const growth = previousMonth 
                    ? calculateGrowthPercentage(monthData.profit, previousMonth.profit)
                    : 0;

                  return (
                    <div key={monthData.month} className="flex items-center justify-between p-3 border rounded">
                      <div>
                        <p className="font-medium cairo-bold">{monthData.month}</p>
                        <p className="text-sm text-gray-600 cairo-regular">هامش: {monthData.margin}%</p>
                        {growth !== 0 && (
                          <p className={`text-xs cairo-regular ${growth > 0 ? 'text-green-600' : 'text-red-600'}`}>
                            {growth > 0 ? '↗' : '↘'} {Math.abs(growth).toFixed(1)}%
                          </p>
                        )}
                      </div>
                      <div className="text-right">
                        <p className="font-medium text-green-600 cairo-bold">
                          {formatCurrency(monthData.profit)}
                        </p>
                        <p className="text-sm text-gray-600 cairo-regular">
                          من {formatCurrency(monthData.revenue)}
                        </p>
                      </div>
                    </div>
                  );
                })}
            </div>
          </CardContent>
        </Card>
      )}

      {/* أفضل العملاء ربحية */}
      {data?.topClients && data.topClients.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="cairo-bold">أفضل العملاء ربحية</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {data.topClients
                .sort((a, b) => b.profit - a.profit)
                .map((client, index) => (
                  <div key={client.client} className="flex items-center justify-between p-3 border rounded">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center text-sm font-bold cairo-bold">
                        {index + 1}
                      </div>
                      <div>
                        <p className="font-medium cairo-bold">{client.client}</p>
                        <p className="text-sm text-gray-600 cairo-regular">{client.deals} صفقة</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="font-medium text-green-600 cairo-bold">
                        {formatCurrency(client.profit)}
                      </p>
                      <Badge variant="outline" className="cairo-regular">
                        {client.rating}
                      </Badge>
                    </div>
                  </div>
                ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* توزيع الأرباح حسب نوع الفاتورة */}
      {data?.profitDistribution && (
        <Card>
          <CardHeader>
            <CardTitle className="cairo-bold">توزيع الأرباح حسب نوع الفاتورة</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="text-center p-4 border rounded">
                <h3 className="font-medium text-blue-600 cairo-bold">فواتير رقمية</h3>
                <p className="text-2xl font-bold mt-2">
                  {formatCurrency(data.profitDistribution.digital.amount)}
                </p>
                <p className="text-sm text-gray-600 cairo-regular">
                  {data.profitDistribution.digital.percentage.toFixed(1)}% من الأرباح
                </p>
              </div>
              <div className="text-center p-4 border rounded">
                <h3 className="font-medium text-green-600 cairo-bold">فواتير حقيقية</h3>
                <p className="text-2xl font-bold mt-2">
                  {formatCurrency(data.profitDistribution.real.amount)}
                </p>
                <p className="text-sm text-gray-600 cairo-regular">
                  {data.profitDistribution.real.percentage.toFixed(1)}% من الأرباح
                </p>
              </div>
              <div className="text-center p-4 border rounded">
                <h3 className="font-medium text-purple-600 cairo-bold">فواتير PDF</h3>
                <p className="text-2xl font-bold mt-2">
                  {formatCurrency(data.profitDistribution.pdf.amount)}
                </p>
                <p className="text-sm text-gray-600 cairo-regular">
                  {data.profitDistribution.pdf.percentage.toFixed(1)}% من الأرباح
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}