import React from 'react';

interface VisualTemplateRendererProps {
  templateData: {
    canvasWidth: number;
    canvasHeight: number;
    elements: any[];
  };
  invoiceData: any;
}

export function VisualTemplateRenderer({ templateData, invoiceData }: VisualTemplateRendererProps) {
  const renderElement = (element: any) => {
    const style: React.CSSProperties = {
      position: 'absolute',
      left: element.x,
      top: element.y,
      width: element.width,
      height: element.height,
      fontSize: element.style?.fontSize || 14,
      fontFamily: element.style?.fontFamily || 'Arial',
      fontWeight: element.style?.fontWeight || 'normal',
      color: element.style?.color || '#000000',
      backgroundColor: element.style?.backgroundColor || 'transparent',
      borderColor: element.style?.borderColor || 'transparent',
      borderWidth: element.style?.borderWidth || 0,
      borderStyle: 'solid',
      textAlign: element.style?.textAlign || 'left',
      padding: element.style?.padding || 0,
    };

    // عرض بيانات الشركة
    if (element.type === 'company-data') {
      return (
        <div key={element.id} style={style}>
          <div style={{ fontWeight: 'bold', marginBottom: 4 }}>
            {invoiceData.seller.name}
          </div>
          <div style={{ fontSize: 12 }}>{invoiceData.seller.address}</div>
          {invoiceData.seller.vatNumber && (
            <div style={{ fontSize: 11, marginTop: 2 }}>BTW: {invoiceData.seller.vatNumber}</div>
          )}
          {invoiceData.seller.kvk && (
            <div style={{ fontSize: 11 }}>KVK: {invoiceData.seller.kvk}</div>
          )}
        </div>
      );
    }

    // عرض بيانات العميل
    if (element.type === 'client-data') {
      return (
        <div key={element.id} style={style}>
          <div style={{ fontWeight: 'bold', marginBottom: 4 }}>
            {invoiceData.buyer.name}
          </div>
          <div style={{ fontSize: 12 }}>{invoiceData.buyer.address}</div>
          {invoiceData.buyer.vatNumber && (
            <div style={{ fontSize: 11, marginTop: 2 }}>BTW: {invoiceData.buyer.vatNumber}</div>
          )}
        </div>
      );
    }

    // عرض مولد التاريخ والرقم
    if (element.type === 'date-generator') {
      return (
        <div key={element.id} style={style}>
          <div style={{ fontSize: 12, marginBottom: 2 }}>
            <strong>رقم الفاتورة:</strong> {invoiceData.invoiceNumber}
          </div>
          <div style={{ fontSize: 12, marginBottom: 2 }}>
            <strong>التاريخ:</strong> {invoiceData.issueDate}
          </div>
          <div style={{ fontSize: 12 }}>
            <strong>تاريخ الاستحقاق:</strong> {invoiceData.dueDate}
          </div>
        </div>
      );
    }

    // عرض جدول المنتجات
    if (element.type === 'product-table') {
      const { subtotal, tax, total } = invoiceData.items.reduce(
        (acc: any, item: any) => {
          const itemSubtotal = item.quantity * item.unitPrice;
          const itemTax = itemSubtotal * (item.taxRate / 100);
          return {
            subtotal: acc.subtotal + itemSubtotal,
            tax: acc.tax + itemTax,
            total: acc.total + itemSubtotal + itemTax
          };
        },
        { subtotal: 0, tax: 0, total: 0 }
      );

      return (
        <div key={element.id} style={{...style, overflow: 'visible', height: 'auto'}}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 11 }}>
            <thead>
              <tr style={{ backgroundColor: '#f3f4f6' }}>
                <th style={{ border: '1px solid #d1d5db', padding: 8, textAlign: 'left' }}>الوصف</th>
                <th style={{ border: '1px solid #d1d5db', padding: 8, textAlign: 'center' }}>الكمية</th>
                <th style={{ border: '1px solid #d1d5db', padding: 8, textAlign: 'right' }}>السعر</th>
                <th style={{ border: '1px solid #d1d5db', padding: 8, textAlign: 'center' }}>الضريبة</th>
                <th style={{ border: '1px solid #d1d5db', padding: 8, textAlign: 'right' }}>المجموع</th>
              </tr>
            </thead>
            <tbody>
              {invoiceData.items.map((item: any, index: number) => {
                const itemSubtotal = item.quantity * item.unitPrice;
                const itemTax = itemSubtotal * (item.taxRate / 100);
                const itemTotal = itemSubtotal + itemTax;
                
                return (
                  <tr key={index}>
                    <td style={{ border: '1px solid #d1d5db', padding: 8 }}>{item.description}</td>
                    <td style={{ border: '1px solid #d1d5db', padding: 8, textAlign: 'center' }}>{item.quantity}</td>
                    <td style={{ border: '1px solid #d1d5db', padding: 8, textAlign: 'right' }}>€{itemSubtotal.toFixed(2)}</td>
                    <td style={{ border: '1px solid #d1d5db', padding: 8, textAlign: 'center' }}>{item.taxRate}%</td>
                    <td style={{ border: '1px solid #d1d5db', padding: 8, textAlign: 'right' }}>€{itemTotal.toFixed(2)}</td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot>
              <tr>
                <td colSpan={4} style={{ border: '1px solid #d1d5db', padding: 8, textAlign: 'right', fontWeight: 'bold' }}>المجموع الفرعي:</td>
                <td style={{ border: '1px solid #d1d5db', padding: 8, textAlign: 'right', fontWeight: 'bold' }}>€{subtotal.toFixed(2)}</td>
              </tr>
              <tr>
                <td colSpan={4} style={{ border: '1px solid #d1d5db', padding: 8, textAlign: 'right', fontWeight: 'bold' }}>الضريبة:</td>
                <td style={{ border: '1px solid #d1d5db', padding: 8, textAlign: 'right', fontWeight: 'bold' }}>€{tax.toFixed(2)}</td>
              </tr>
              <tr>
                <td colSpan={4} style={{ border: '1px solid #d1d5db', padding: 8, textAlign: 'right', fontWeight: 'bold', fontSize: 13 }}>الإجمالي:</td>
                <td style={{ border: '1px solid #d1d5db', padding: 8, textAlign: 'right', fontWeight: 'bold', fontSize: 13 }}>€{total.toFixed(2)}</td>
              </tr>
            </tfoot>
          </table>
        </div>
      );
    }

    // عرض نص ثابت
    if (element.type === 'static-text') {
      return (
        <div key={element.id} style={style}>
          {element.content || 'نص'}
        </div>
      );
    }

    // عرض خط
    if (element.type === 'line') {
      return (
        <div
          key={element.id}
          style={{
            ...style,
            borderBottom: `${element.style?.borderWidth || 1}px solid ${element.style?.borderColor || '#000'}`
          }}
        />
      );
    }

    // عرض مربع
    if (element.type === 'box') {
      return <div key={element.id} style={style} />;
    }

    return null;
  };

  return (
    <div
      style={{
        position: 'relative',
        width: templateData.canvasWidth,
        height: templateData.canvasHeight,
        backgroundColor: 'white',
        fontFamily: 'Arial, sans-serif',
      }}
    >
      {templateData.elements.map(renderElement)}
    </div>
  );
}
