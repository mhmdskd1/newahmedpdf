'use client';

import React, { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useToast } from '@/hooks/use-toast';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  UserPlus,
  Users,
  Shield,
  Settings,
  Edit,
  Trash2,
  Eye,
  EyeOff,
  AlertTriangle,
  CheckCircle,
  Mail,
  Phone,
  Calendar,
  Key,
  UserCheck,
  Building2,
  FileText,
  BarChart3,
  Calculator,
  Loader2
} from 'lucide-react';
import { useAuth } from '@/hooks/use-auth';
import { Textarea } from '@/components/ui/textarea';
import { Sidebar } from '@/components/sidebar';

interface EmailTemplate {
  id: string;
  name: string;
  subject: string;
  body: string;
  variables: string[];
}

// مكون إدارة صيغة الإيميلات
function EmailTemplateSettings() {
  const [templates, setTemplates] = useState<EmailTemplate[]>([]);
  const [editingTemplate, setEditingTemplate] = useState<EmailTemplate | null>(null);
  const [showVariables, setShowVariables] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    loadTemplates();
  }, []);

  const loadTemplates = async () => {
    try {
      const response = await fetch('/api/settings/email-templates');
      const data = await response.json();
      
      if (data.success) {
        setTemplates(data.templates);
      } else {
        setError(data.error);
      }
    } catch (err) {
      setError('خطأ في جلب قوالب الإيميل');
    }
  };

  const saveTemplate = async (template: EmailTemplate) => {
    setLoading(true);
    try {
      const response = await fetch('/api/settings/email-templates', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          templateId: template.id,
          subject: template.subject,
          body: template.body
        })
      });

      const result = await response.json();
      
      if (result.success) {
        await loadTemplates();
        setEditingTemplate(null);
        setError('');
      } else {
        setError(result.error);
      }
    } catch (err) {
      setError('خطأ في حفظ قالب الإيميل');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {error && (
        <Alert className="border-red-200 bg-red-50">
          <AlertTriangle className="h-4 w-4 text-red-600" />
          <AlertDescription className="text-red-700" style={{ fontFamily: 'Cairo' }}>{error}</AlertDescription>
        </Alert>
      )}

      {templates.map((template) => (
        <Card key={template.id}>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-lg" style={{ fontFamily: 'Cairo Bold' }}>{template.name}</CardTitle>
                <CardDescription style={{ fontFamily: 'Cairo' }}>
                  صيغة الإيميل التي ترسل مع الفواتير لجميع الشركات
                </CardDescription>
              </div>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setShowVariables(!showVariables)}
                  style={{ fontFamily: 'Cairo' }}
                >
                  عرض المتغيرات
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setEditingTemplate(editingTemplate?.id === template.id ? null : template)}
                  style={{ fontFamily: 'Cairo' }}
                >
                  <Edit className="h-4 w-4 mr-2" />
                  {editingTemplate?.id === template.id ? 'إلغاء التعديل' : 'تعديل'}
                </Button>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            {showVariables && (
              <Alert>
                <AlertTriangle className="h-4 w-4" />
                <AlertDescription>
                  <strong style={{ fontFamily: 'Cairo Bold' }}>المتغيرات المتاحة:</strong>
                  <div className="mt-2 grid grid-cols-2 md:grid-cols-4 gap-2">
                    {template.variables.map((variable) => (
                      <Badge key={variable} variant="outline" className="text-xs" style={{ fontFamily: 'Cairo' }}>
                        {`{${variable}}`}
                      </Badge>
                    ))}
                  </div>
                  <p className="text-sm mt-2 text-muted-foreground" style={{ fontFamily: 'Cairo' }}>
                    استخدم هذه المتغيرات في موضوع الإيميل ونص الرسالة لتخصيص المحتوى تلقائياً
                  </p>
                </AlertDescription>
              </Alert>
            )}

            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor={`subject-${template.id}`} style={{ fontFamily: 'Cairo' }}>موضوع الإيميل</Label>
                <Input
                  id={`subject-${template.id}`}
                  value={editingTemplate?.id === template.id ? editingTemplate.subject : template.subject}
                  onChange={(e) => {
                    if (editingTemplate?.id === template.id) {
                      setEditingTemplate({...editingTemplate, subject: e.target.value});
                    }
                  }}
                  disabled={editingTemplate?.id !== template.id}
                  placeholder="موضوع الإيميل..."
                  style={{ fontFamily: 'Cairo' }}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor={`body-${template.id}`} style={{ fontFamily: 'Cairo' }}>نص الرسالة</Label>
                <Textarea
                  id={`body-${template.id}`}
                  value={editingTemplate?.id === template.id ? editingTemplate.body : template.body}
                  onChange={(e) => {
                    if (editingTemplate?.id === template.id) {
                      setEditingTemplate({...editingTemplate, body: e.target.value});
                    }
                  }}
                  disabled={editingTemplate?.id !== template.id}
                  rows={12}
                  placeholder="نص الرسالة..."
                  className="font-mono text-sm"
                  style={{ fontFamily: 'Cairo' }}
                />
              </div>

              {editingTemplate?.id === template.id && (
                <div className="flex gap-2 pt-4">
                  <Button
                    onClick={() => saveTemplate(editingTemplate)}
                    size="sm"
                    disabled={loading}
                    style={{ fontFamily: 'Cairo' }}
                  >
                    <CheckCircle className="h-4 w-4 mr-2" />
                    {loading ? 'جاري الحفظ...' : 'حفظ التغييرات'}
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => setEditingTemplate(null)}
                    size="sm"
                    disabled={loading}
                    style={{ fontFamily: 'Cairo' }}
                  >
                    إلغاء
                  </Button>
                </div>
              )}
            </div>

            {/* معاينة الإيميل */}
            <div className="border-t pt-4">
              <h4 className="font-medium mb-3" style={{ fontFamily: 'Cairo Bold' }}>معاينة مع بيانات تجريبية:</h4>
              <div className="bg-gray-50 p-4 rounded-lg space-y-3">
                <div>
                  <strong style={{ fontFamily: 'Cairo Bold' }}>الموضوع:</strong>
                  <p className="text-sm mt-1" style={{ fontFamily: 'Cairo' }}>
                    {(editingTemplate?.id === template.id ? editingTemplate.subject : template.subject)
                      .replace('{company_name}', 'شركة النور للتجارة')
                      .replace('{invoice_number}', 'AL-NL-001')
                      .replace('{client_name}', 'أحمد محمد')
                      .replace('{invoice_date}', new Date().toLocaleDateString('ar-SA'))
                      .replace('{total_amount}', '1,250.00 ريال سعودي')
                    }
                  </p>
                </div>
                <div>
                  <strong style={{ fontFamily: 'Cairo Bold' }}>النص:</strong>
                  <pre className="text-sm mt-1 whitespace-pre-wrap" style={{ fontFamily: 'Cairo' }}>
                    {(editingTemplate?.id === template.id ? editingTemplate.body : template.body)
                      .replace(/{company_name}/g, 'شركة النور للتجارة')
                      .replace(/{invoice_number}/g, 'AL-NL-001')
                      .replace(/{client_name}/g, 'أحمد محمد')
                      .replace(/{invoice_date}/g, new Date().toLocaleDateString('ar-SA'))
                      .replace(/{total_amount}/g, '1,250.00 ريال سعودي')
                      .replace(/{company_address}/g, 'الرياض، المملكة العربية السعودية')
                      .replace(/{company_phone}/g, '+966 11 234 5678')
                      .replace(/{company_email}/g, 'info@alnoor.com.sa')
                    }
                  </pre>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

interface Employee {
  id: string;
  full_name: string;
  email: string;
  phone?: string;
  role: 'admin' | 'employee';
  status: 'active' | 'inactive';
  created_at: string;
  last_login?: string;
  permissions: string[];
}

interface Permission {
  id: string;
  name: string;
  description: string;
  category: string;
}

export default function SettingsPage() {
  const { user, hasPermission } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState<Employee | null>(null);
  
  const [newEmployee, setNewEmployee] = useState({
    full_name: '',
    email: '',
    phone: '',
    password: '',
    role: 'employee' as 'admin' | 'employee',
    permissions: [] as string[]
  });

  // التحقق من صلاحية الوصول
  if (!hasPermission('system_settings') || user?.role !== 'admin') {
    return (
      <div className="flex justify-center items-center h-64">
        <Alert className="max-w-md border-red-200 bg-red-50">
          <AlertTriangle className="h-4 w-4 text-red-600" />
          <AlertDescription className="text-red-700" style={{ fontFamily: 'Cairo' }}>
            ليس لديك صلاحية للوصول إلى صفحة الإعدادات. هذه الصفحة مخصصة للمدير العام فقط.
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  const availablePermissions: Permission[] = [
    {
      id: 'create_invoices',
      name: 'إنشاء فواتير',
      description: 'السماح بإنشاء الفواتير الحقيقية والرقمية',
      category: 'الفواتير'
    },
    {
      id: 'view_invoices',
      name: 'عرض الفواتير',
      description: 'عرض سجل الفواتير والاطلاع عليها',
      category: 'الفواتير'
    },
    {
      id: 'manage_clients',
      name: 'إدارة العملاء',
      description: 'إضافة وتعديل وحذف بيانات العملاء',
      category: 'إدارة البيانات'
    },
    {
      id: 'manage_companies',
      name: 'إدارة الشركات',
      description: 'إدارة بيانات شركاتنا والشركات الخارجية',
      category: 'إدارة البيانات'
    },
    {
      id: 'manage_intermediaries',
      name: 'إدارة الوسطاء والممولين',
      description: 'إدارة بيانات الوسطاء والممولين',
      category: 'إدارة البيانات'
    },
    {
      id: 'view_reports',
      name: 'عرض التقارير',
      description: 'الاطلاع على التقارير المالية والإدارية',
      category: 'التقارير'
    },
    {
      id: 'manage_finances',
      name: 'إدارة المالية',
      description: 'الوصول إلى النظام المالي وإدارة الحسابات',
      category: 'المالية'
    },
    {
      id: 'system_settings',
      name: 'إعدادات النظام',
      description: 'إدارة إعدادات النظام والموظفين (مدير فقط)',
      category: 'النظام'
    }
  ];

  // جلب المستخدمين من قاعدة البيانات
  const { data: employees, isLoading, error: fetchError, refetch: refetchEmployees } = useQuery<Employee[]>({
    queryKey: ['users'],
    queryFn: async () => {
      const response = await fetch('/api/employees', {
        headers: {
          Authorization: `Bearer ${localStorage.getItem('auth_token')}`,
        },
      });
      const result = await response.json();
      if (!result.success) {
        throw new Error(result.error || 'خطأ في جلب بيانات الموظفين');
      }
      return result.data;
    },
    retry: 2,
    refetchOnWindowFocus: false,
  });

  // إنشاء موظف جديد
  const createEmployeeMutation = useMutation({
    mutationFn: async (employeeData: typeof newEmployee) => {
      const response = await fetch('/api/employees', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('auth_token')}`,
        },
        body: JSON.stringify({
          full_name: employeeData.full_name,
          email: employeeData.email,
          phone: employeeData.phone,
          password: employeeData.password,
          role: employeeData.role,
          permissions: employeeData.permissions
        }),
      });
      const result = await response.json();
      if (!result.success) {
        throw new Error(result.error || 'خطأ في إنشاء حساب الموظف');
      }
      return result;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
      toast({
        title: 'تم إنشاء الحساب بنجاح',
        description: 'تم إنشاء حساب الموظف الجديد بنجاح',
      });
      // إعادة تعيين النموذج
      setNewEmployee({
        full_name: '',
        email: '',
        phone: '',
        password: '',
        role: 'employee',
        permissions: []
      });
      setIsCreateDialogOpen(false);
    },
    onError: (error: any) => {
      toast({
        title: 'خطأ في إنشاء الحساب',
        description: error.message || 'حدث خطأ أثناء إنشاء حساب الموظف',
        variant: 'destructive',
      });
    },
  });

  const createEmployee = () => {
    if (!newEmployee.full_name || !newEmployee.email || !newEmployee.password) {
      toast({
        title: 'بيانات غير مكتملة',
        description: 'يرجى تعبئة جميع الحقول المطلوبة',
        variant: 'destructive',
      });
      return;
    }
    createEmployeeMutation.mutate(newEmployee);
  };

  // تحديث حالة الموظف
  const updateEmployeeStatusMutation = useMutation({
    mutationFn: async ({ employeeId, status }: { employeeId: string; status: 'active' | 'inactive' }) => {
      const response = await fetch(`/api/employees/${employeeId}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('auth_token')}`,
        },
        body: JSON.stringify({ status }),
      });
      const result = await response.json();
      if (!result.success) {
        throw new Error(result.error || 'خطأ في تحديث حالة الموظف');
      }
      return result;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
      toast({
        title: 'تم تحديث الحالة بنجاح',
        description: 'تم تحديث حالة الموظف بنجاح',
      });
    },
    onError: (error: any) => {
      toast({
        title: 'خطأ في تحديث الحالة',
        description: error.message || 'حدث خطأ أثناء تحديث حالة الموظف',
        variant: 'destructive',
      });
    },
  });

  const updateEmployeeStatus = (employeeId: string, newStatus: 'active' | 'inactive') => {
    updateEmployeeStatusMutation.mutate({ employeeId, status: newStatus });
  };

  // حذف موظف
  const deleteEmployeeMutation = useMutation({
    mutationFn: async (employeeId: string) => {
      const response = await fetch(`/api/employees/${employeeId}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${localStorage.getItem('auth_token')}`,
        },
      });
      const result = await response.json();
      if (!result.success) {
        throw new Error(result.error || 'خطأ في حذف الموظف');
      }
      return result;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
      toast({
        title: 'تم الحذف بنجاح',
        description: 'تم حذف الموظف بنجاح',
      });
    },
    onError: (error: any) => {
      toast({
        title: 'خطأ في حذف الموظف',
        description: error.message || 'حدث خطأ أثناء حذف الموظف',
        variant: 'destructive',
      });
    },
  });

  const deleteEmployee = (employeeId: string) => {
    if (window.confirm('هل أنت متأكد من حذف هذا الموظف؟')) {
      deleteEmployeeMutation.mutate(employeeId);
    }
  };

  // تحديث صلاحيات الموظف
  const updateEmployeePermissionsMutation = useMutation({
    mutationFn: async ({ employeeId, permissions }: { employeeId: string; permissions: string[] }) => {
      const response = await fetch(`/api/employees/${employeeId}/permissions`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('auth_token')}`,
        },
        body: JSON.stringify({ permissions }),
      });
      const result = await response.json();
      if (!result.success) {
        throw new Error(result.error || 'خطأ في تحديث صلاحيات الموظف');
      }
      return result;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
      toast({
        title: 'تم تحديث الصلاحيات بنجاح',
        description: 'تم تحديث صلاحيات الموظف بنجاح',
      });
      setEditingEmployee(null);
    },
    onError: (error: any) => {
      toast({
        title: 'خطأ في تحديث الصلاحيات',
        description: error.message || 'حدث خطأ أثناء تحديث صلاحيات الموظف',
        variant: 'destructive',
      });
    },
  });

  const updateEmployeePermissions = (employeeId: string, newPermissions: string[]) => {
    updateEmployeePermissionsMutation.mutate({ employeeId, permissions: newPermissions });
  };

  const getRoleBadge = (role: string) => {
    return role === 'admin' ? (
      <Badge className="bg-red-500 text-white">مدير النظام</Badge>
    ) : (
      <Badge className="bg-blue-500 text-white">موظف</Badge>
    );
  };

  const getStatusBadge = (status: string) => {
    return status === 'active' ? (
      <Badge className="bg-green-500 text-white flex items-center gap-1">
        <CheckCircle className="h-3 w-3" />
        نشط
      </Badge>
    ) : (
      <Badge className="bg-gray-500 text-white flex items-center gap-1">
        <EyeOff className="h-3 w-3" />
        معطل
      </Badge>
    );
  };

  const getPermissionIcon = (permissionId: string) => {
    const icons = {
      'create_invoices': FileText,
      'view_invoices': Eye,
      'manage_clients': Users,
      'manage_companies': Building2,
      'manage_intermediaries': UserCheck,
      'view_reports': BarChart3,
      'manage_finances': Calculator,
      'system_settings': Settings
    };
    
    const Icon = icons[permissionId as keyof typeof icons] || Shield;
    return <Icon className="h-4 w-4" />;
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('ar-SA', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const groupedPermissions = availablePermissions.reduce((acc, permission) => {
    if (!acc[permission.category]) {
      acc[permission.category] = [];
    }
    acc[permission.category].push(permission);
    return acc;
  }, {} as Record<string, Permission[]>);

  return (
    <div className="min-h-screen bg-gray-50">
      <Sidebar />
      <div className="lg:ml-80 lg:mr-80">
        <div className="space-y-6 p-6">
          {/* Page Header */}
          <div className="flex justify-between items-center">
            <div>
              <h1 className="text-3xl font-bold" style={{ fontFamily: 'Cairo Bold' }}>إعدادات النظام</h1>
              <p className="text-muted-foreground" style={{ fontFamily: 'Cairo' }}>
                إدارة حسابات الموظفين وصلاحياتهم داخل النظام
              </p>
            </div>
            <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
              <DialogTrigger asChild>
                <Button className="flex items-center gap-2">
                  <UserPlus className="h-4 w-4" />
                  إنشاء حساب موظف جديد
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-2xl">
                <DialogHeader>
                  <DialogTitle style={{ fontFamily: 'Cairo Bold' }}>إنشاء حساب موظف جديد</DialogTitle>
                  <DialogDescription style={{ fontFamily: 'Cairo' }}>
                    أدخل بيانات الموظف الجديد وحدد صلاحياته في النظام
                  </DialogDescription>
                </DialogHeader>
                
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="full-name" style={{ fontFamily: 'Cairo' }}>الاسم الكامل</Label>
                      <Input
                        id="full-name"
                        value={newEmployee.full_name}
                        onChange={(e) => setNewEmployee(prev => ({ ...prev, full_name: e.target.value }))}
                        placeholder="أدخل الاسم الكامل"
                        style={{ fontFamily: 'Cairo' }}
                      />
                    </div>
                    
                    <div className="space-y-2">
                      <Label htmlFor="email" style={{ fontFamily: 'Cairo' }}>البريد الإلكتروني</Label>
                      <Input
                        id="email"
                        type="email"
                        value={newEmployee.email}
                        onChange={(e) => setNewEmployee(prev => ({ ...prev, email: e.target.value }))}
                        placeholder="example@company.nl"
                        style={{ fontFamily: 'Cairo' }}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="phone" style={{ fontFamily: 'Cairo' }}>رقم الهاتف (اختياري)</Label>
                      <Input
                        id="phone"
                        value={newEmployee.phone}
                        onChange={(e) => setNewEmployee(prev => ({ ...prev, phone: e.target.value }))}
                        placeholder="+31-20-1234567"
                        style={{ fontFamily: 'Cairo' }}
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="password" style={{ fontFamily: 'Cairo' }}>كلمة المرور المبدئية</Label>
                      <Input
                        id="password"
                        type="password"
                        value={newEmployee.password}
                        onChange={(e) => setNewEmployee(prev => ({ ...prev, password: e.target.value }))}
                        placeholder="كلمة مرور قوية"
                        style={{ fontFamily: 'Cairo' }}
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="role" style={{ fontFamily: 'Cairo' }}>الدور</Label>
                    <Select 
                      value={newEmployee.role} 
                      onValueChange={(value: 'admin' | 'employee') => setNewEmployee(prev => ({ ...prev, role: value }))}
                    >
                      <SelectTrigger style={{ fontFamily: 'Cairo' }}>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="employee" style={{ fontFamily: 'Cairo' }}>موظف</SelectItem>
                        <SelectItem value="admin" style={{ fontFamily: 'Cairo' }}>مدير النظام</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-4">
                    <Label style={{ fontFamily: 'Cairo Bold' }}>الصلاحيات الممنوحة</Label>
                    <div className="space-y-4">
                      {Object.entries(groupedPermissions).map(([category, permissions]) => (
                        <div key={category} className="space-y-2">
                          <h4 className="font-medium text-sm text-gray-700" style={{ fontFamily: 'Cairo Bold' }}>{category}</h4>
                          <div className="grid grid-cols-1 gap-2">
                            {permissions.map((permission) => (
                              <label key={permission.id} className="flex items-center space-x-2 space-x-reverse">
                                <input
                                  type="checkbox"
                                  checked={newEmployee.permissions.includes(permission.id)}
                                  onChange={(e) => {
                                    if (e.target.checked) {
                                      setNewEmployee(prev => ({
                                        ...prev,
                                        permissions: [...prev.permissions, permission.id]
                                      }));
                                    } else {
                                      setNewEmployee(prev => ({
                                        ...prev,
                                        permissions: prev.permissions.filter(p => p !== permission.id)
                                      }));
                                    }
                                  }}
                                  className="rounded border-gray-300"
                                />
                                <div className="flex items-center gap-2">
                                  {getPermissionIcon(permission.id)}
                                  <span className="text-sm" style={{ fontFamily: 'Cairo' }}>{permission.name}</span>
                                </div>
                                <span className="text-xs text-gray-500" style={{ fontFamily: 'Cairo' }}>- {permission.description}</span>
                              </label>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="flex justify-end gap-2">
                    <Button variant="outline" onClick={() => setIsCreateDialogOpen(false)} style={{ fontFamily: 'Cairo' }}>
                      إلغاء
                    </Button>
                    <Button 
                      onClick={createEmployee} 
                      disabled={createEmployeeMutation.isPending}
                      style={{ fontFamily: 'Cairo' }}
                    >
                      {createEmployeeMutation.isPending ? (
                        <>
                          <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                          جاري الإنشاء...
                        </>
                      ) : (
                        'إنشاء الحساب'
                      )}
                    </Button>
                  </div>
                </div>
              </DialogContent>
            </Dialog>
          </div>

          {fetchError && (
            <Alert className="border-red-200 bg-red-50">
              <AlertTriangle className="h-4 w-4 text-red-600" />
              <AlertDescription className="text-red-700" style={{ fontFamily: 'Cairo' }}>
                خطأ في جلب بيانات الموظفين: {fetchError.message}
                <Button 
                  variant="outline" 
                  size="sm" 
                  onClick={() => refetchEmployees()} 
                  className="mr-2"
                >
                  إعادة المحاولة
                </Button>
              </AlertDescription>
            </Alert>
          )}

          <Tabs defaultValue="employees" className="space-y-4">
            <TabsList>
              <TabsTrigger value="employees" className="flex items-center gap-2" style={{ fontFamily: 'Cairo' }}>
                <Users className="h-4 w-4" />
                إدارة الموظفين
              </TabsTrigger>
              <TabsTrigger value="permissions" className="flex items-center gap-2" style={{ fontFamily: 'Cairo' }}>
                <Shield className="h-4 w-4" />
                الصلاحيات المتاحة
              </TabsTrigger>
            </TabsList>

            <TabsContent value="employees" className="space-y-4">
              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle className="flex items-center gap-2" style={{ fontFamily: 'Cairo Bold' }}>
                      <Users className="h-5 w-5" />
                      قائمة الموظفين
                    </CardTitle>
                    <Button 
                      variant="outline" 
                      size="sm" 
                      onClick={() => refetchEmployees()}
                      disabled={isLoading}
                    >
                      {isLoading ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        'إعادة التحميل'
                      )}
                    </Button>
                  </div>
                  <CardDescription style={{ fontFamily: 'Cairo' }}>إدارة حسابات الموظفين وصلاحياتهم</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="rounded-md border">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead style={{ fontFamily: 'Cairo Bold' }}>الموظف</TableHead>
                          <TableHead style={{ fontFamily: 'Cairo Bold' }}>الدور</TableHead>
                          <TableHead style={{ fontFamily: 'Cairo Bold' }}>الحالة</TableHead>
                          <TableHead style={{ fontFamily: 'Cairo Bold' }}>آخر تسجيل دخول</TableHead>
                          <TableHead style={{ fontFamily: 'Cairo Bold' }}>الصلاحيات</TableHead>
                          <TableHead style={{ fontFamily: 'Cairo Bold' }}>الإجراءات</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {isLoading ? (
                          <TableRow>
                            <TableCell colSpan={6} className="text-center py-8">
                              <div className="flex items-center justify-center gap-2">
                                <Loader2 className="h-5 w-5 animate-spin" />
                                <span style={{ fontFamily: 'Cairo' }}>جاري تحميل بيانات الموظفين...</span>
                              </div>
                            </TableCell>
                          </TableRow>
                        ) : employees && employees.length > 0 ? (
                          employees.map((employee) => (
                            <TableRow key={employee.id}>
                              <TableCell>
                                <div className="space-y-1">
                                  <div className="font-medium" style={{ fontFamily: 'Cairo Bold' }}>{employee.full_name}</div>
                                  <div className="flex items-center gap-2 text-sm text-gray-500">
                                    <Mail className="h-3 w-3" />
                                    <span style={{ fontFamily: 'Cairo' }}>{employee.email}</span>
                                  </div>
                                  {employee.phone && (
                                    <div className="flex items-center gap-2 text-sm text-gray-500">
                                      <Phone className="h-3 w-3" />
                                      <span style={{ fontFamily: 'Cairo' }}>{employee.phone}</span>
                                    </div>
                                  )}
                                </div>
                              </TableCell>
                              <TableCell>
                                {getRoleBadge(employee.role)}
                              </TableCell>
                              <TableCell>
                                {getStatusBadge(employee.status)}
                              </TableCell>
                              <TableCell>
                                {employee.last_login ? (
                                  <div className="flex items-center gap-2 text-sm">
                                    <Calendar className="h-3 w-3" />
                                    {formatDate(employee.last_login)}
                                  </div>
                                ) : (
                                  <span className="text-gray-500 text-sm" style={{ fontFamily: 'Cairo' }}>لم يسجل دخول بعد</span>
                                )}
                              </TableCell>
                              <TableCell>
                                <div className="flex flex-wrap gap-1">
                                  {employee.permissions.slice(0, 3).map((permissionId) => {
                                    const permission = availablePermissions.find(p => p.id === permissionId);
                                    return permission ? (
                                      <Badge key={permissionId} variant="outline" className="text-xs" style={{ fontFamily: 'Cairo' }}>
                                        {permission.name}
                                      </Badge>
                                    ) : null;
                                  })}
                                  {employee.permissions.length > 3 && (
                                    <Badge variant="outline" className="text-xs" style={{ fontFamily: 'Cairo' }}>
                                      +{employee.permissions.length - 3} أخرى
                                    </Badge>
                                  )}
                                </div>
                              </TableCell>
                              <TableCell>
                                <div className="flex gap-2">
                                  {employee.role !== 'admin' && (
                                    <>
                                      <Button
                                        variant="ghost"
                                        size="sm"
                                        onClick={() => updateEmployeeStatus(
                                          employee.id, 
                                          employee.status === 'active' ? 'inactive' : 'active'
                                        )}
                                        disabled={updateEmployeeStatusMutation.isPending}
                                      >
                                        {updateEmployeeStatusMutation.isPending ? (
                                          <Loader2 className="h-4 w-4 animate-spin" />
                                        ) : employee.status === 'active' ? (
                                          <EyeOff className="h-4 w-4" />
                                        ) : (
                                          <Eye className="h-4 w-4" />
                                        )}
                                      </Button>
                                      <Button
                                        variant="ghost"
                                        size="sm"
                                        onClick={() => setEditingEmployee(employee)}
                                      >
                                        <Edit className="h-4 w-4" />
                                      </Button>
                                      <Button
                                        variant="ghost"
                                        size="sm"
                                        className="text-red-600 hover:text-red-700"
                                        onClick={() => deleteEmployee(employee.id)}
                                        disabled={deleteEmployeeMutation.isPending}
                                      >
                                        {deleteEmployeeMutation.isPending ? (
                                          <Loader2 className="h-4 w-4 animate-spin" />
                                        ) : (
                                          <Trash2 className="h-4 w-4" />
                                        )}
                                      </Button>
                                    </>
                                  )}
                                  {employee.role === 'admin' && (
                                    <Badge className="bg-yellow-500 text-white">
                                      <Key className="h-3 w-3 mr-1" />
                                      محمي
                                    </Badge>
                                  )}
                                </div>
                              </TableCell>
                            </TableRow>
                          ))
                        ) : (
                          <TableRow>
                            <TableCell colSpan={6} className="text-center py-8">
                              <div className="text-center text-gray-500" style={{ fontFamily: 'Cairo' }}>
                                <Users className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                                <p className="text-lg font-medium">لا يوجد موظفين</p>
                                <p className="text-sm">قم بإنشاء حساب موظف جديد للبدء</p>
                              </div>
                            </TableCell>
                          </TableRow>
                        )}
                      </TableBody>
                    </Table>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="permissions" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2" style={{ fontFamily: 'Cairo Bold' }}>
                    <Shield className="h-5 w-5" />
                    الصلاحيات المتاحة في النظام
                  </CardTitle>
                  <CardDescription style={{ fontFamily: 'Cairo' }}>قائمة بجميع الصلاحيات التي يمكن منحها للموظفين</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-6">
                    {Object.entries(groupedPermissions).map(([category, permissions]) => (
                      <div key={category} className="space-y-3">
                        <h3 className="text-lg font-semibold text-gray-800 border-b pb-2" style={{ fontFamily: 'Cairo Bold' }}>
                          {category}
                        </h3>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          {permissions.map((permission) => (
                            <Card key={permission.id} className="p-4">
                              <div className="flex items-start gap-3">
                                <div className="p-2 bg-blue-50 rounded-lg">
                                  {getPermissionIcon(permission.id)}
                                </div>
                                <div className="flex-1">
                                  <h4 className="font-medium text-gray-900" style={{ fontFamily: 'Cairo Bold' }}>{permission.name}</h4>
                                  <p className="text-sm text-gray-600 mt-1" style={{ fontFamily: 'Cairo' }}>{permission.description}</p>
                                  <Badge variant="outline" className="mt-2" style={{ fontFamily: 'Cairo' }}>
                                    {permission.id}
                                  </Badge>
                                </div>
                              </div>
                            </Card>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>

          {/* Email Template Settings */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2" style={{ fontFamily: 'Cairo Bold' }}>
                <Mail className="h-5 w-5" />
                إعدادات صيغة الإيميلات
              </CardTitle>
              <CardDescription style={{ fontFamily: 'Cairo' }}>
                إدارة الصيغة الثابتة للإيميلات التي ترسل مع الفواتير لجميع الشركات
              </CardDescription>
            </CardHeader>
            <CardContent>
              <EmailTemplateSettings />
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}