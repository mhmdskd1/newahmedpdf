"use client";

import { useState, useRef, useEffect, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { 
  Save, 
  Download, 
  Upload, 
  Undo, 
  Redo, 
  ZoomIn, 
  ZoomOut,
  Trash2,
  Copy,
  Plus,
  FileText,
  Building2,
  User,
  Table,
  Calendar,
  Type,
  Minus,
  Square
} from 'lucide-react';
import { useToast } from "@/hooks/use-toast";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";

// أنواع العناصر المتاحة
export type ElementType = 
  | 'company-data' 
  | 'client-data' 
  | 'product-table' 
  | 'date-generator' 
  | 'static-text' 
  | 'line' 
  | 'box'
  | 'logo';

// تعريف عنصر القالب
export interface TemplateElement {
  id: string;
  type: ElementType;
  x: number;
  y: number;
  width: number;
  height: number;
  content?: string;
  style?: {
    fontSize?: number;
    fontFamily?: string;
    fontWeight?: string;
    fontStyle?: string;
    color?: string;
    backgroundColor?: string;
    borderColor?: string;
    borderWidth?: number;
    textAlign?: 'left' | 'center' | 'right';
    padding?: number;
  };
  config?: any;
}

// مكونات الأدوات المتاحة
const AVAILABLE_TOOLS = [
  { type: 'company-data' as ElementType, label: 'بيانات الشركة', icon: Building2, color: 'bg-blue-100' },
  { type: 'client-data' as ElementType, label: 'بيانات العميل', icon: User, color: 'bg-green-100' },
  { type: 'product-table' as ElementType, label: 'جدول المنتجات', icon: Table, color: 'bg-purple-100' },
  { type: 'date-generator' as ElementType, label: 'مولد التاريخ والرقم', icon: Calendar, color: 'bg-orange-100' },
  { type: 'static-text' as ElementType, label: 'نص ثابت', icon: Type, color: 'bg-yellow-100' },
  { type: 'line' as ElementType, label: 'خط', icon: Minus, color: 'bg-gray-100' },
  { type: 'box' as ElementType, label: 'مربع', icon: Square, color: 'bg-pink-100' },
];

export default function TemplateEditor() {
  const { toast } = useToast();
  const canvasRef = useRef<HTMLDivElement>(null);
  
  const [elements, setElements] = useState<TemplateElement[]>([]);
  const [history, setHistory] = useState<TemplateElement[][]>([[]]); 
  const [historyIndex, setHistoryIndex] = useState(0);
  const [selectedElement, setSelectedElement] = useState<string | null>(null);
  const [zoom, setZoom] = useState(1);
  const [saveDialogOpen, setSaveDialogOpen] = useState(false);
  const [loadDialogOpen, setLoadDialogOpen] = useState(false);
  const [templateName, setTemplateName] = useState('');
  const [templateDescription, setTemplateDescription] = useState('');
  const [savedTemplates, setSavedTemplates] = useState<any[]>([]);
  const [resizing, setResizing] = useState<{ id: string; corner: string } | null>(null);
  
  // Canvas settings
  const CANVAS_WIDTH = 800;
  const CANVAS_HEIGHT = 1100; // حجم A4
  const GRID_SIZE = 20;

  // إضافة state للعناصر إلى history
  const pushToHistory = useCallback((newElements: TemplateElement[]) => {
    setHistory(prev => {
      const newHistory = prev.slice(0, historyIndex + 1);
      newHistory.push(newElements);
      
      if (newHistory.length > 50) {
        newHistory.shift();
        return newHistory;
      }
      return newHistory;
    });
    
    setHistoryIndex(prev => {
      if (history.length >= 50) return prev;
      return prev + 1;
    });
    
    setElements(newElements);
  }, [historyIndex, history.length]);

  // Undo
  const undo = useCallback(() => {
    if (historyIndex > 0) {
      setHistoryIndex(historyIndex - 1);
      setElements(history[historyIndex - 1]);
    }
  }, [historyIndex, history]);

  // Redo
  const redo = useCallback(() => {
    if (historyIndex < history.length - 1) {
      setHistoryIndex(historyIndex + 1);
      setElements(history[historyIndex + 1]);
    }
  }, [historyIndex, history]);

  const canUndo = historyIndex > 0;
  const canRedo = historyIndex < history.length - 1;

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'z') {
        e.preventDefault();
        if (e.shiftKey) {
          redo();
        } else {
          undo();
        }
      }
      if ((e.ctrlKey || e.metaKey) && e.key === 'y') {
        e.preventDefault();
        redo();
      }
      if (e.key === 'Delete' && selectedElement) {
        deleteElement(selectedElement);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [undo, redo, selectedElement]);

  // جلب القوالب المحفوظة
  useEffect(() => {
    fetch('/api/visual-templates')
      .then(res => res.json())
      .then(data => setSavedTemplates(data))
      .catch(err => console.error('Error loading templates:', err));
  }, []);

  // إنشاء ID فريد
  const generateId = () => `element-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

  // بدء سحب عنصر جديد من الـ toolbar
  const handleToolDragStart = (e: React.DragEvent, type: ElementType) => {
    console.log('Drag start:', type); // Debug log
    e.dataTransfer.effectAllowed = 'copy';
    e.dataTransfer.setData('text/plain', type); // Required for Firefox
  };

  // إضافة عنصر إلى الـ canvas
  const handleCanvasDrop = (e: React.DragEvent) => {
    e.preventDefault();
    console.log('Drop event triggered'); // Debug log
    if (!canvasRef.current) return;

    // قراءة نوع العنصر من dataTransfer
    const elementType = e.dataTransfer.getData('text/plain') as ElementType;
    console.log('Element type from dataTransfer:', elementType); // Debug log
    if (!elementType) return;

    // حساب الموقع في canvas
    const rect = canvasRef.current.getBoundingClientRect();
    const x = (e.clientX - rect.left) / zoom;
    const y = (e.clientY - rect.top) / zoom;

    // Snap to grid
    const snappedX = Math.round(x / GRID_SIZE) * GRID_SIZE;
    const snappedY = Math.round(y / GRID_SIZE) * GRID_SIZE;

    // إنشاء العنصر الجديد
    const newElement: TemplateElement = {
      id: generateId(),
      type: elementType,
      x: snappedX,
      y: snappedY,
      width: elementType === 'line' ? 200 : 150,
      height: elementType === 'line' ? 2 : elementType === 'box' ? 100 : 40,
      content: elementType === 'static-text' ? 'نص جديد' : undefined,
      style: {
        fontSize: 14,
        fontFamily: 'Cairo, sans-serif',
        fontWeight: 'normal',
        color: '#000000',
        backgroundColor: elementType === 'box' ? '#ffffff' : 'transparent',
        borderColor: elementType === 'box' || elementType === 'line' ? '#000000' : 'transparent',
        borderWidth: 1,
        textAlign: 'left',
        padding: 5,
      },
    };

    console.log('Created new element:', newElement); // Debug log
    const newElements = [...elements, newElement];
    pushToHistory(newElements);
    setSelectedElement(newElement.id);
  };

  // حذف عنصر
  const deleteElement = (id: string) => {
    const newElements = elements.filter(el => el.id !== id);
    pushToHistory(newElements);
    if (selectedElement === id) {
      setSelectedElement(null);
    }
  };

  // نسخ عنصر
  const duplicateElement = (id: string) => {
    const element = elements.find(el => el.id === id);
    if (!element) return;

    const newElement = {
      ...element,
      id: generateId(),
      x: element.x + 20,
      y: element.y + 20,
    };

    const newElements = [...elements, newElement];
    pushToHistory(newElements);
    setSelectedElement(newElement.id);
  };

  // تحديث خصائص العنصر
  const updateElementStyle = (id: string, styleKey: string, value: any) => {
    const newElements = elements.map(el => {
      if (el.id === id) {
        return {
          ...el,
          style: {
            ...el.style,
            [styleKey]: value,
          },
        };
      }
      return el;
    });
    pushToHistory(newElements);
  };

  // تحميل قالب
  const loadTemplate = (template: any) => {
    pushToHistory(template.templateData.elements);
    setLoadDialogOpen(false);
    toast({
      title: "تم التحميل بنجاح",
      description: `تم تحميل القالب "${template.name}"`,
    });
  };

  // حفظ القالب
  const saveTemplate = async () => {
    if (!templateName) {
      toast({
        title: "خطأ",
        description: "يرجى إدخال اسم القالب",
        variant: "destructive",
      });
      return;
    }

    try {
      const response = await fetch('/api/visual-templates', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: templateName,
          description: templateDescription,
          templateData: {
            canvasWidth: CANVAS_WIDTH,
            canvasHeight: CANVAS_HEIGHT,
            elements,
          },
        }),
      });

      if (!response.ok) {
        throw new Error('فشل في حفظ القالب');
      }

      toast({
        title: "تم الحفظ بنجاح",
        description: `تم حفظ القالب "${templateName}"`,
      });

      setSaveDialogOpen(false);
      setTemplateName('');
      setTemplateDescription('');
    } catch (error) {
      toast({
        title: "خطأ",
        description: "حدث خطأ أثناء حفظ القالب",
        variant: "destructive",
      });
    }
  };

  const selectedElementData = elements.find(el => el.id === selectedElement);

  return (
    <div className="flex h-screen bg-gray-50">
      {/* Toolbar - يسار */}
      <div className="w-64 bg-white border-r border-gray-200 p-4 overflow-y-auto">
        <h2 className="text-lg font-bold mb-4" style={{ fontFamily: 'Cairo, sans-serif', fontWeight: 'bold' }}>صندوق الأدوات</h2>
        <div className="space-y-2">
          {AVAILABLE_TOOLS.map((tool) => {
            const Icon = tool.icon;
            return (
              <div
                key={tool.type}
                draggable
                onDragStart={(e) => handleToolDragStart(e, tool.type)}
                onClick={() => {
                  // إضافة مؤقتة للاختبار
                  const newElement: TemplateElement = {
                    id: generateId(),
                    type: tool.type,
                    x: 100,
                    y: 100,
                    width: tool.type === 'line' ? 200 : 150,
                    height: tool.type === 'line' ? 2 : tool.type === 'box' ? 100 : 40,
                    content: tool.type === 'static-text' ? 'نص جديد' : undefined,
                    style: {
                      fontSize: 14,
                      fontFamily: 'Cairo, sans-serif',
                      fontWeight: 'normal',
                      color: '#000000',
                      backgroundColor: tool.type === 'box' ? '#ffffff' : 'transparent',
                      borderColor: tool.type === 'box' || tool.type === 'line' ? '#000000' : 'transparent',
                      borderWidth: 1,
                      textAlign: 'left',
                      padding: 5,
                    },
                  };
                  const newElements = [...elements, newElement];
                  pushToHistory(newElements);
                  setSelectedElement(newElement.id);
                }}
                className={`${tool.color} p-3 rounded-lg cursor-move hover:shadow-md transition-shadow border-2 border-gray-300`}
              >
                <div className="flex items-center gap-2">
                  <Icon className="w-5 h-5" />
                  <span className="text-sm font-medium" style={{ fontFamily: 'Cairo, sans-serif' }}>{tool.label}</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Main Canvas Area */}
      <div className="flex-1 flex flex-col">
        {/* Top Toolbar */}
        <div className="bg-white border-b border-gray-200 p-3 flex items-center gap-2 justify-between">
          <div className="flex items-center gap-2">
            <Button size="sm" variant="outline" onClick={() => setSaveDialogOpen(true)} style={{ fontFamily: 'Cairo, sans-serif', fontWeight: 'bold' }}>
              <Save className="w-4 h-4 ml-2" />
              حفظ
            </Button>
            <Button size="sm" variant="outline" onClick={() => setLoadDialogOpen(true)} style={{ fontFamily: 'Cairo, sans-serif', fontWeight: 'bold' }}>
              <Upload className="w-4 h-4 ml-2" />
              تحميل
            </Button>
            <Button size="sm" variant="outline" style={{ fontFamily: 'Cairo, sans-serif', fontWeight: 'bold' }}>
              <Download className="w-4 h-4 ml-2" />
              تصدير
            </Button>
          </div>

          <div className="flex items-center gap-2">
            <Button size="sm" variant="outline" onClick={undo} disabled={!canUndo}>
              <Undo className="w-4 h-4" />
            </Button>
            <Button size="sm" variant="outline" onClick={redo} disabled={!canRedo}>
              <Redo className="w-4 h-4" />
            </Button>
          </div>

          <div className="flex items-center gap-2">
            <Button size="sm" variant="outline" onClick={() => setZoom(Math.max(0.5, zoom - 0.1))}>
              <ZoomOut className="w-4 h-4" />
            </Button>
            <span className="text-sm font-medium w-16 text-center" style={{ fontFamily: 'Cairo, sans-serif', fontWeight: 'bold' }}>{Math.round(zoom * 100)}%</span>
            <Button size="sm" variant="outline" onClick={() => setZoom(Math.min(2, zoom + 0.1))}>
              <ZoomIn className="w-4 h-4" />
            </Button>
          </div>
        </div>

        {/* Canvas */}
        <div className="flex-1 overflow-auto p-8 bg-gray-100">
          <div
            ref={canvasRef}
            className="bg-white shadow-lg mx-auto relative"
            style={{
              width: CANVAS_WIDTH * zoom,
              height: CANVAS_HEIGHT * zoom,
              backgroundImage: `
                linear-gradient(to right, #e5e7eb 1px, transparent 1px),
                linear-gradient(to bottom, #e5e7eb 1px, transparent 1px)
              `,
              backgroundSize: `${GRID_SIZE * zoom}px ${GRID_SIZE * zoom}px`,
            }}
            onDragOver={(e) => e.preventDefault()}
            onDrop={handleCanvasDrop}
          >
            {elements.map((element) => (
              <div
                key={element.id}
                className={`absolute cursor-move border-2 ${
                  selectedElement === element.id ? 'border-blue-500' : 'border-transparent'
                } hover:border-blue-300`}
                style={{
                  left: element.x * zoom,
                  top: element.y * zoom,
                  width: element.width * zoom,
                  height: element.height * zoom,
                  fontSize: (element.style?.fontSize || 14) * zoom,
                  fontFamily: element.style?.fontFamily || 'Cairo, sans-serif',
                  fontWeight: element.style?.fontWeight || 'normal',
                  color: element.style?.color || '#000000',
                  backgroundColor: element.style?.backgroundColor || 'transparent',
                  borderColor: element.style?.borderColor || 'transparent',
                  borderWidth: (element.style?.borderWidth || 0) * zoom,
                  textAlign: element.style?.textAlign || 'left',
                  padding: (element.style?.padding || 0) * zoom,
                }}
                onClick={() => setSelectedElement(element.id)}
              >
                {element.type === 'static-text' && (
                  <div style={{ fontFamily: 'Cairo, sans-serif' }}>{element.content || 'نص'}</div>
                )}
                {element.type === 'company-data' && (
                  <div className="text-xs" style={{ fontFamily: 'Cairo, sans-serif' }}>
                    <div className="font-bold" style={{ fontFamily: 'Cairo, sans-serif', fontWeight: 'bold' }}>اسم الشركة</div>
                    <div>العنوان</div>
                    <div>BTW: NL123456789B01</div>
                  </div>
                )}
                {element.type === 'client-data' && (
                  <div className="text-xs" style={{ fontFamily: 'Cairo, sans-serif' }}>
                    <div className="font-bold" style={{ fontFamily: 'Cairo, sans-serif', fontWeight: 'bold' }}>اسم العميل</div>
                    <div>العنوان</div>
                  </div>
                )}
                {element.type === 'date-generator' && (
                  <div className="text-xs" style={{ fontFamily: 'Cairo, sans-serif' }}>
                    <div>رقم الفاتورة: 2025001</div>
                    <div>التاريخ: 2025-10-25</div>
                  </div>
                )}
                {element.type === 'product-table' && (
                  <table className="w-full text-xs border-collapse" style={{ fontFamily: 'Cairo, sans-serif' }}>
                    <thead>
                      <tr className="bg-gray-100">
                        <th className="border p-1" style={{ fontFamily: 'Cairo, sans-serif', fontWeight: 'bold' }}>الوصف</th>
                        <th className="border p-1" style={{ fontFamily: 'Cairo, sans-serif', fontWeight: 'bold' }}>الكمية</th>
                        <th className="border p-1" style={{ fontFamily: 'Cairo, sans-serif', fontWeight: 'bold' }}>السعر</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr>
                        <td className="border p-1">منتج 1</td>
                        <td className="border p-1">1</td>
                        <td className="border p-1">€100</td>
                      </tr>
                    </tbody>
                  </table>
                )}
                {element.type === 'line' && (
                  <div className="w-full h-full" style={{
                    borderBottom: `${element.style?.borderWidth || 1}px solid ${element.style?.borderColor || '#000'}`
                  }} />
                )}
                {element.type === 'box' && (
                  <div className="w-full h-full"></div>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Properties Panel - يمين */}
      <div className="w-80 bg-white border-l border-gray-200 p-4 overflow-y-auto">
        <h2 className="text-lg font-bold mb-4" style={{ fontFamily: 'Cairo, sans-serif', fontWeight: 'bold' }}>الخصائص</h2>
        
        {selectedElementData ? (
          <div className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-sm" style={{ fontFamily: 'Cairo, sans-serif', fontWeight: 'bold' }}>عنصر محدد</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex gap-2">
                  <Button 
                    size="sm" 
                    variant="outline" 
                    className="flex-1"
                    onClick={() => duplicateElement(selectedElementData.id)}
                    style={{ fontFamily: 'Cairo, sans-serif', fontWeight: 'bold' }}
                  >
                    <Copy className="w-4 h-4 ml-1" />
                    نسخ
                  </Button>
                  <Button 
                    size="sm" 
                    variant="destructive"
                    className="flex-1"
                    onClick={() => deleteElement(selectedElementData.id)}
                    style={{ fontFamily: 'Cairo, sans-serif', fontWeight: 'bold' }}
                  >
                    <Trash2 className="w-4 h-4 ml-1" />
                    حذف
                  </Button>
                </div>

                {selectedElementData.type === 'static-text' && (
                  <div className="space-y-2">
                    <Label style={{ fontFamily: 'Cairo, sans-serif', fontWeight: 'bold' }}>النص</Label>
                    <Textarea
                      value={selectedElementData.content || ''}
                      onChange={(e) => {
                        setElements(elements.map(el => 
                          el.id === selectedElementData.id 
                            ? { ...el, content: e.target.value }
                            : el
                        ));
                      }}
                      rows={3}
                    />
                  </div>
                )}

                <div className="space-y-2">
                  <Label style={{ fontFamily: 'Cairo, sans-serif', fontWeight: 'bold' }}>حجم الخط</Label>
                  <Input
                    type="number"
                    value={selectedElementData.style?.fontSize || 14}
                    onChange={(e) => updateElementStyle(
                      selectedElementData.id, 
                      'fontSize', 
                      parseInt(e.target.value)
                    )}
                  />
                </div>

                <div className="space-y-2">
                  <Label style={{ fontFamily: 'Cairo, sans-serif', fontWeight: 'bold' }}>اللون</Label>
                  <Input
                    type="color"
                    value={selectedElementData.style?.color || '#000000'}
                    onChange={(e) => updateElementStyle(
                      selectedElementData.id, 
                      'color', 
                      e.target.value
                    )}
                  />
                </div>

                <div className="space-y-2">
                  <Label style={{ fontFamily: 'Cairo, sans-serif', fontWeight: 'bold' }}>لون الخلفية</Label>
                  <Input
                    type="color"
                    value={selectedElementData.style?.backgroundColor || '#ffffff'}
                    onChange={(e) => updateElementStyle(
                      selectedElementData.id, 
                      'backgroundColor', 
                      e.target.value
                    )}
                  />
                </div>
              </CardContent>
            </Card>
          </div>
        ) : (
          <p className="text-sm text-gray-500" style={{ fontFamily: 'Cairo, sans-serif' }}>اختر عنصراً لتحرير خصائصه</p>
        )}
      </div>

      {/* Save Dialog */}
      <Dialog open={saveDialogOpen} onOpenChange={setSaveDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle style={{ fontFamily: 'Cairo, sans-serif', fontWeight: 'bold' }}>حفظ القالب</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="template-name" style={{ fontFamily: 'Cairo, sans-serif', fontWeight: 'bold' }}>اسم القالب</Label>
              <Input
                id="template-name"
                value={templateName}
                onChange={(e) => setTemplateName(e.target.value)}
                placeholder="قالبي المخصص"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="template-description" style={{ fontFamily: 'Cairo, sans-serif', fontWeight: 'bold' }}>الوصف (اختياري)</Label>
              <Textarea
                id="template-description"
                value={templateDescription}
                onChange={(e) => setTemplateDescription(e.target.value)}
                placeholder="وصف القالب"
                rows={3}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setSaveDialogOpen(false)} style={{ fontFamily: 'Cairo, sans-serif', fontWeight: 'bold' }}>
              إلغاء
            </Button>
            <Button onClick={saveTemplate} style={{ fontFamily: 'Cairo, sans-serif', fontWeight: 'bold' }}>
              حفظ القالب
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Load Dialog */}
      <Dialog open={loadDialogOpen} onOpenChange={setLoadDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle style={{ fontFamily: 'Cairo, sans-serif', fontWeight: 'bold' }}>تحميل قالب محفوظ</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 max-h-96 overflow-y-auto">
            {savedTemplates.length === 0 ? (
              <p className="text-sm text-gray-500 text-center py-8" style={{ fontFamily: 'Cairo, sans-serif' }}>لا توجد قوالب محفوظة</p>
            ) : (
              savedTemplates.map((template) => (
                <div
                  key={template.id}
                  className="p-4 border rounded-lg hover:bg-gray-50 cursor-pointer"
                  onClick={() => loadTemplate(template)}
                >
                  <h4 className="font-semibold" style={{ fontFamily: 'Cairo, sans-serif', fontWeight: 'bold' }}>{template.name}</h4>
                  {template.description && (
                    <p className="text-sm text-gray-500 mt-1" style={{ fontFamily: 'Cairo, sans-serif' }}>{template.description}</p>
                  )}
                  <p className="text-xs text-gray-400 mt-2">
                    {new Date(template.createdAt).toLocaleDateString('ar-SA')}
                  </p>
                </div>
              ))
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setLoadDialogOpen(false)} style={{ fontFamily: 'Cairo, sans-serif', fontWeight: 'bold' }}>
              إلغاء
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
