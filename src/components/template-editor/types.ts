export type ElementType = 
  | 'company-data' 
  | 'client-data' 
  | 'product-table' 
  | 'date-generator' 
  | 'static-text' 
  | 'line' 
  | 'box'
  | 'logo';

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

export interface TemplateData {
  canvasWidth: number;
  canvasHeight: number;
  elements: TemplateElement[];
}

export interface VisualTemplate {
  id: string;
  name: string;
  description?: string;
  templateData: TemplateData;
  userId?: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}
