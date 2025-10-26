'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { UserCheck, Building2, Users, RefreshCw, Loader2 } from 'lucide-react';
import { useState, useEffect } from 'react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

interface EntityReportData {
  intermediaries: {
    total: number;
    active: number;
    inactive: number;
  };
  companies: {
    total: number;
    active: number;
  };
  clients: {
    total: number;
    active: number;
    inactive: number;
  };
  intermediaryPerformance: Array<{
    name: string;
    deals: number;
    revenue: number;
    status: string;
  }>;
  companyPerformance: Array<{
    name: string;
    invoices: number;
    revenue: number;
    growth: string;
  }>;
}

export default function EntityReport() {
  const [data, setData] = useState<EntityReportData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  const fetchData = async () => {
    try {
      setLoading(true);
      setError(null);

      const params = new URLSearchParams();
      if (fromDate) params.append('from', fromDate);
      if (toDate) params.append('to', toDate);

      const response = await fetch(`/api/reports/entity-report?${params.toString()}`);
      
      if (!response.ok) {
        throw new Error(`خطأ في جلب البيانات: ${response.status}`);
      }

      const result = await response.json();
      setData(result.data);
    } catch (err) {
      console.error('خطأ في جلب البيانات:', err);
      setError(err instanceof Error ? err.message : 'حدث خطأ في جلب البيانات');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const refreshData = async () => {
    setRefreshing(true);
    await fetchData();
  };

  useEffect(() => {
    fetchData();
  }, [fromDate, toDate]);

  if (loading) {
    return (
      <div className="container mx-auto p-6 space-y-6">
        <div className="flex items-center justify-center h-64">
          <Loader2 className="h-8 w-8 animate-spin" />
          <span className="mr-2 font-cairo">جاري جلب البيانات...</span>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="container mx-auto p-6 space-y-6">
        <div className="text-center py-8">
          <p className="text-red-600 mb-4 font-cairo">{error}</p>
          <Button onClick={fetchData} className="font-cairo-bold">
            <RefreshCw className="ml-2 h-4 w-4" />
            إعادة المحاولة
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-cairo-bold">كشف وسيط / ممول / شركة</h1>
          <p className="text-gray-600 mt-2 font-cairo">تقرير شامل عن أداء جميع الكيانات</p>
        </div>
        <Button onClick={refreshData} disabled={refreshing} className="font-cairo-bold">
          {refreshing ? (
            <Loader2 className="ml-2 h-4 w-4 animate-spin" />
          ) : (
            <RefreshCw className="ml-2 h-4 w-4" />
          )}
          تحديث التقرير
        </Button>
      </div>

      {/* مرشحات التاريخ */}
      <Card>
        <CardHeader>
          <CardTitle className="font-cairo-bold">مرشحات التاريخ</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="from-date" className="font-cairo">من تاريخ</Label>
              <Input
                id="from-date"
                type="date"
                value={fromDate}
                onChange={(e) => setFromDate(e.target.value)}
              />
            </div>
            <div>
              <Label htmlFor="to-date" className="font-cairo">إلى تاريخ</Label>
              <Input
                id="to-date"
                type="date"
                value={toDate}
                onChange={(e) => setToDate(e.target.value)}
              />
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium font-cairo-bold">إجمالي الوسطاء</CardTitle>
            <UserCheck className="h-4 w-4 text-blue-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-cairo-bold text-blue-600">{data?.intermediaries?.total || 0}</div>
            <p className="text-xs text-muted-foreground font-cairo">
              نشط: {data?.intermediaries?.active || 0}، غير نشط: {data?.intermediaries?.inactive || 0}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium font-cairo-bold">إجمالي الشركات</CardTitle>
            <Building2 className="h-4 w-4 text-green-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-cairo-bold text-green-600">{data?.companies?.total || 0}</div>
            <p className="text-xs text-muted-foreground font-cairo">جميعها نشطة: {data?.companies?.active || 0}</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium font-cairo-bold">إجمالي العملاء</CardTitle>
            <Users className="h-4 w-4 text-purple-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-cairo-bold text-purple-600">{data?.clients?.total || 0}</div>
            <p className="text-xs text-muted-foreground font-cairo">
              نشط: {data?.clients?.active || 0}، غير نشط: {data?.clients?.inactive || 0}
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="font-cairo-bold">أداء الوسطاء</CardTitle>
          </CardHeader>
          <CardContent>
            {data?.intermediaryPerformance && data.intermediaryPerformance.length > 0 ? (
              <div className="space-y-4">
                {data.intermediaryPerformance
                  .sort((a, b) => b.revenue - a.revenue)
                  .map((broker, index) => (
                    <div key={`${broker.name}-${index}`} className="flex items-center justify-between p-3 border rounded">
                      <div>
                        <p className="font-medium font-cairo-bold">{broker.name}</p>
                        <p className="text-sm text-gray-600 font-cairo">{broker.deals} صفقة</p>
                      </div>
                      <div className="text-right">
                        <p className="font-medium font-cairo-bold">{broker.revenue.toLocaleString()} ر.س</p>
                        <Badge variant={broker.status === 'ممتاز' ? 'default' : 'secondary'} className="font-cairo">
                          {broker.status}
                        </Badge>
                      </div>
                    </div>
                  ))}
              </div>
            ) : (
              <p className="text-center text-gray-500 py-8 font-cairo">غير متوفر حتى الان</p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="font-cairo-bold">أداء الشركات</CardTitle>
          </CardHeader>
          <CardContent>
            {data?.companyPerformance && data.companyPerformance.length > 0 ? (
              <div className="space-y-4">
                {data.companyPerformance
                  .sort((a, b) => b.revenue - a.revenue)
                  .map((company, index) => (
                    <div key={`${company.name}-${index}`} className="flex items-center justify-between p-3 border rounded">
                      <div>
                        <p className="font-medium font-cairo-bold">{company.name}</p>
                        <p className="text-sm text-gray-600 font-cairo">{company.invoices} فاتورة</p>
                      </div>
                      <div className="text-right">
                        <p className="font-medium font-cairo-bold">{company.revenue.toLocaleString()} ر.س</p>
                        <Badge variant="outline" className="text-green-600 font-cairo">
                          {company.growth}
                        </Badge>
                      </div>
                    </div>
                  ))}
              </div>
            ) : (
              <p className="text-center text-gray-500 py-8 font-cairo">غير متوفر حتى الان</p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* رسالة عندما لا توجد أي بيانات */}
      {(data?.intermediaryPerformance?.length === 0 && data?.companyPerformance?.length === 0) && (
        <Card>
          <CardContent className="text-center py-8">
            <p className="text-gray-500 font-cairo">غير متوفر حتى الان</p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}