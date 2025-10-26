// تصحيح لمحرر القوالب - إصلاح مشكلة السحب والإفلات

// استبدال دالة handleCanvasDrop في /workspace/src/app/template-editor/page.tsx

const handleCanvasDropFixed = (e: React.DragEvent) => {
  e.preventDefault();
  if (!canvasRef.current) return;

  // قراءة نوع العنصر من dataTransfer
  const elementType = e.dataTransfer.getData('text/plain') as ElementType;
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
      fontFamily: 'Arial',
      fontWeight: 'normal',
      color: '#000000',
      backgroundColor: elementType === 'box' ? '#ffffff' : 'transparent',
      borderColor: elementType === 'box' || elementType === 'line' ? '#000000' : 'transparent',
      borderWidth: 1,
      textAlign: 'left',
      padding: 5,
    },
  };

  const newElements = [...elements, newElement];
  pushToHistory(newElements);
  setSelectedElement(newElement.id);
};

// تغييرات مطلوبة في الكود الأصلي:

/*
1. إزالة draggedElement من state:
   - const [draggedElement, setDraggedElement] = useState<TemplateElement | null>(null);
   
2. تبسيط handleToolDragStart:
   const handleToolDragStart = (e: React.DragEvent, type: ElementType) => {
     e.dataTransfer.effectAllowed = 'copy';
     e.dataTransfer.setData('text/plain', type);
   };
   
3. استبدال handleCanvasDrop بالنسخة المصححة أعلاه
*/

// فحص الإصلاحات:
// - [ ] إزالة draggedElement state
// - [ ] تبسيط handleToolDragStart  
// - [ ] تطبيق handleCanvasDrop الجديد
// - [ ] اختبار السحب والإفلات
// - [ ] التأكد من عمل لوحة الخصائص
// - [ ] اختبار أزرار Save/Load