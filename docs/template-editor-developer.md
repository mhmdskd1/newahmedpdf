# محرر قوالب الفواتير - دليل المطور

## البنية التقنية

### Stack
- **Frontend**: React 18.2 + TypeScript
- **UI Framework**: Next.js 14.0.3
- **Database**: PostgreSQL مع Drizzle ORM
- **Styling**: Tailwind CSS
- **UI Components**: Radix UI + shadcn/ui

### الملفات الرئيسية

```
/workspace
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   └── visual-templates/
│   │   │       ├── route.ts              # GET, POST للقوالب
│   │   │       └── [id]/
│   │   │           └── route.ts          # GET, PUT, DELETE لقالب محدد
│   │   └── template-editor/
│   │       └── page.tsx                  # صفحة المحرر الرئيسية
│   └── lib/
│       └── db/
│           └── schema.ts                 # Schema مع visualInvoiceTemplates
├── drizzle/
│   └── add_visual_templates.sql          # Migration SQL
├── scripts/
│   └── migrate-visual-templates.ts       # Migration script
└── docs/
    ├── template-editor-guide.md          # دليل المستخدم
    └── template-editor-developer.md      # هذا الملف

```

## Database Schema

### جدول `visual_invoice_templates`

```sql
CREATE TABLE visual_invoice_templates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(255) NOT NULL,
  description TEXT,
  template_data JSONB NOT NULL,
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMP DEFAULT NOW() NOT NULL
);
```

### Template Data Structure (JSONB)

```typescript
interface TemplateData {
  canvasWidth: number;        // 800
  canvasHeight: number;       // 1100
  elements: TemplateElement[];
}

interface TemplateElement {
  id: string;
  type: ElementType;
  x: number;
  y: number;
  width: number;
  height: number;
  content?: string;
  style?: ElementStyle;
  config?: any;
}

type ElementType = 
  | 'company-data' 
  | 'client-data' 
  | 'product-table' 
  | 'date-generator' 
  | 'static-text' 
  | 'line' 
  | 'box'
  | 'logo';

interface ElementStyle {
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
}
```

## Components Architecture

### TemplateEditor (page.tsx)

الـ component الرئيسي الذي يحتوي على:

#### State Management
```typescript
const [elements, setElements] = useState<TemplateElement[]>([]);
const [selectedElement, setSelectedElement] = useState<string | null>(null);
const [draggedElement, setDraggedElement] = useState<TemplateElement | null>(null);
const [zoom, setZoom] = useState(1);
```

#### Main Sections
1. **Toolbar (يسار)**: قائمة العناصر المتاحة
2. **Canvas (منتصف)**: منطقة العمل الرئيسية
3. **Properties Panel (يمين)**: خصائص العنصر المحدد
4. **Top Toolbar**: أزرار الحفظ، التحميل، Zoom

### Drag & Drop Implementation

يستخدم HTML5 Drag and Drop API:

```typescript
// بدء السحب من Toolbar
const handleToolDragStart = (type: ElementType) => {
  const newElement: TemplateElement = { /* ... */ };
  setDraggedElement(newElement);
};

// الإفلات على Canvas
const handleCanvasDrop = (e: React.DragEvent) => {
  e.preventDefault();
  const rect = canvasRef.current.getBoundingClientRect();
  const x = (e.clientX - rect.left) / zoom;
  const y = (e.clientY - rect.top) / zoom;
  
  // Snap to grid
  const snappedX = Math.round(x / GRID_SIZE) * GRID_SIZE;
  const snappedY = Math.round(y / GRID_SIZE) * GRID_SIZE;
  
  const newElement = {
    ...draggedElement,
    x: snappedX,
    y: snappedY,
  };
  
  setElements([...elements, newElement]);
};
```

### Grid System

```typescript
const GRID_SIZE = 20; // pixels

// Grid CSS
backgroundImage: `
  linear-gradient(to right, #e5e7eb 1px, transparent 1px),
  linear-gradient(to bottom, #e5e7eb 1px, transparent 1px)
`,
backgroundSize: `${GRID_SIZE * zoom}px ${GRID_SIZE * zoom}px`,
```

## API Implementation

### GET /api/visual-templates

```typescript
export async function GET(request: NextRequest) {
  const templates = await db.select()
    .from(visualInvoiceTemplates)
    .where(eq(visualInvoiceTemplates.isActive, true))
    .orderBy(visualInvoiceTemplates.createdAt);

  return NextResponse.json(templates);
}
```

### POST /api/visual-templates

```typescript
export async function POST(request: NextRequest) {
  const { name, description, templateData, userId } = await request.json();
  
  const newTemplate = await db.insert(visualInvoiceTemplates)
    .values({
      name,
      description,
      templateData,
      userId: userId || null,
      isActive: true,
    })
    .returning();

  return NextResponse.json(newTemplate[0], { status: 201 });
}
```

### PUT /api/visual-templates/[id]

```typescript
export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const { name, description, templateData } = await request.json();
  
  const updatedTemplate = await db.update(visualInvoiceTemplates)
    .set({
      name,
      description,
      templateData,
      updatedAt: new Date(),
    })
    .where(eq(visualInvoiceTemplates.id, params.id))
    .returning();

  return NextResponse.json(updatedTemplate[0]);
}
```

### DELETE /api/visual-templates/[id]

Soft delete:

```typescript
export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  await db.update(visualInvoiceTemplates)
    .set({
      isActive: false,
      updatedAt: new Date(),
    })
    .where(eq(visualInvoiceTemplates.id, params.id));

  return NextResponse.json({ message: 'تم حذف القالب بنجاح' });
}
```

## Element Rendering

كل عنصر له طريقة عرض خاصة:

```typescript
{element.type === 'static-text' && (
  <div>{element.content || 'نص'}</div>
)}

{element.type === 'company-data' && (
  <div className="text-xs">
    <div className="font-bold">اسم الشركة</div>
    <div>العنوان</div>
    <div>BTW: NL123456789B01</div>
  </div>
)}

{element.type === 'product-table' && (
  <table className="w-full text-xs border-collapse">
    {/* ... */}
  </table>
)}
```

## Zoom Implementation

```typescript
const [zoom, setZoom] = useState(1);

// Canvas style
style={{
  width: CANVAS_WIDTH * zoom,
  height: CANVAS_HEIGHT * zoom,
}}

// Element style
style={{
  left: element.x * zoom,
  top: element.y * zoom,
  width: element.width * zoom,
  height: element.height * zoom,
  fontSize: (element.style?.fontSize || 14) * zoom,
}}
```

## Properties Panel

يعرض خصائص العنصر المحدد ويسمح بتحريرها:

```typescript
const updateElementStyle = (id: string, styleKey: string, value: any) => {
  setElements(elements.map(el => {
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
  }));
};

// استخدام
<Input
  type="number"
  value={selectedElementData.style?.fontSize || 14}
  onChange={(e) => updateElementStyle(
    selectedElementData.id, 
    'fontSize', 
    parseInt(e.target.value)
  )}
/>
```

## Integration مع النظام الموجود

### في create-invoice.tsx

```typescript
import Link from "next/link";

<Link href="/template-editor" target="_blank">
  <Button variant="outline">
    <Palette className="h-4 w-4 ml-2" />
    محرر القوالب
  </Button>
</Link>
```

### استخدام القوالب المحفوظة

```typescript
// جلب القوالب المحفوظة
const { data: visualTemplates } = useQuery({
  queryKey: ['/api/visual-templates'],
});

// عرض القوالب في قائمة منسدلة
<Select>
  {visualTemplates?.map(template => (
    <SelectItem key={template.id} value={template.id}>
      {template.name}
    </SelectItem>
  ))}
</Select>
```

## Testing

### Manual Testing Checklist

- [ ] سحب عنصر من Toolbar إلى Canvas
- [ ] تحديد عنصر والتحقق من ظهور الخصائص
- [ ] تحديث خصائص العنصر (fontSize, color, etc.)
- [ ] نسخ عنصر
- [ ] حذف عنصر
- [ ] Zoom in/out
- [ ] حفظ قالب
- [ ] تحميل قالب محفوظ
- [ ] حذف قالب

### Unit Tests (TODO)

```typescript
describe('TemplateEditor', () => {
  it('should add element to canvas on drop', () => {
    // Test implementation
  });
  
  it('should update element style', () => {
    // Test implementation
  });
  
  it('should save template to database', () => {
    // Test implementation
  });
});
```

## Performance Optimizations

### 1. Memoization
```typescript
const selectedElementData = useMemo(
  () => elements.find(el => el.id === selectedElement),
  [elements, selectedElement]
);
```

### 2. Debouncing للتحديثات
```typescript
import { useDebouncedCallback } from 'use-debounce';

const debouncedUpdate = useDebouncedCallback(
  (id, key, value) => updateElementStyle(id, key, value),
  300
);
```

### 3. Virtual Scrolling للقوالب الكبيرة
```typescript
import { FixedSizeList } from 'react-window';
```

## Security Considerations

### 1. Input Validation
```typescript
if (!name || !templateData) {
  return NextResponse.json(
    { error: 'الاسم وبيانات القالب مطلوبة' },
    { status: 400 }
  );
}
```

### 2. User Authentication
```typescript
// TODO: Add authentication check
const userId = await getUserIdFromSession(request);
if (!userId) {
  return NextResponse.json(
    { error: 'غير مصرح' },
    { status: 401 }
  );
}
```

### 3. SQL Injection Prevention
استخدام Drizzle ORM يحمي تلقائياً من SQL injection.

## Future Enhancements

### 1. Undo/Redo
```typescript
const [history, setHistory] = useState<TemplateElement[][]>([]);
const [historyIndex, setHistoryIndex] = useState(-1);

const undo = () => {
  if (historyIndex > 0) {
    setHistoryIndex(historyIndex - 1);
    setElements(history[historyIndex - 1]);
  }
};

const redo = () => {
  if (historyIndex < history.length - 1) {
    setHistoryIndex(historyIndex + 1);
    setElements(history[historyIndex + 1]);
  }
};
```

### 2. Multi-Select
```typescript
const [selectedElements, setSelectedElements] = useState<string[]>([]);

// Ctrl + Click للتحديد المتعدد
const handleElementClick = (id: string, e: React.MouseEvent) => {
  if (e.ctrlKey) {
    setSelectedElements([...selectedElements, id]);
  } else {
    setSelectedElements([id]);
  }
};
```

### 3. Keyboard Shortcuts
```typescript
useEffect(() => {
  const handleKeyDown = (e: KeyboardEvent) => {
    if (e.ctrlKey && e.key === 's') {
      e.preventDefault();
      saveTemplate();
    }
    if (e.key === 'Delete' && selectedElement) {
      deleteElement(selectedElement);
    }
  };
  
  window.addEventListener('keydown', handleKeyDown);
  return () => window.removeEventListener('keydown', handleKeyDown);
}, [selectedElement]);
```

### 4. Copy/Paste Between Templates
```typescript
const [clipboard, setClipboard] = useState<TemplateElement | null>(null);

const copyElement = (id: string) => {
  const element = elements.find(el => el.id === id);
  if (element) {
    setClipboard(element);
  }
};

const pasteElement = () => {
  if (clipboard) {
    const newElement = {
      ...clipboard,
      id: generateId(),
      x: clipboard.x + 20,
      y: clipboard.y + 20,
    };
    setElements([...elements, newElement]);
  }
};
```

## Troubleshooting

### المشكلة: العناصر لا تظهر على Canvas
**الحل**: 
1. تحقق من console للأخطاء
2. تحقق من أن elements state غير فارغ
3. تحقق من أن الموقع (x, y) داخل حدود Canvas

### المشكلة: لا يمكن تحديد العنصر
**الحل**:
1. تحقق من z-index للعناصر
2. تحقق من event handlers
3. تحقق من أن الـ div قابل للنقر (pointer-events)

### المشكلة: Drag & Drop لا يعمل
**الحل**:
1. تحقق من draggable attribute
2. تحقق من onDragStart و onDrop handlers
3. تحقق من preventDefault في onDragOver

## Contributing

عند إضافة ميزات جديدة:
1. اتبع naming conventions الموجودة
2. أضف TypeScript types
3. اختبر على جميع المتصفحات الرئيسية
4. حدّث documentation

## Resources

- [React DnD Documentation](https://react-dnd.github.io/react-dnd/)
- [Drizzle ORM](https://orm.drizzle.team/)
- [Radix UI](https://www.radix-ui.com/)
- [Tailwind CSS](https://tailwindcss.com/)

---

**آخر تحديث**: 2025-10-25
**المطور**: MiniMax Agent
