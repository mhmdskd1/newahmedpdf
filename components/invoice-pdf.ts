// Invoice PDF Types
export interface InvoiceData {
  invoiceNumber: string;
  issueDate: string;
  dueDate: string;
  seller: {
    name: string;
    address: string;
    vatNumber: string;
    kvk: string;
    iban?: string;
    bic?: string;
    paymentMethods?: PaymentMethod[];
  };
  buyer: {
    name: string;
    address: string;
    vatNumber: string;
  };
  items: {
    description: string;
    quantity: number;
    unitPrice: number;
    taxRate: number;
  }[];
  layoutSettings: LayoutSettings;
}

export interface LayoutSettings {
  logoPosition: "left" | "center" | "right";
  companyInfoPosition: "left" | "center" | "right" | "beside-logo-right" | "beside-logo-left" | "beside-logo-exact";
  customerInfoPosition: "left" | "center" | "right";
  invoiceInfoPosition: "left" | "center" | "right";
  logo?: string;
  logoSize: number;
  templateStyle: "selamawit-transport" | "selamawit-no-client" | "georgie-bv" | "velox-noxid" | "anis-ton-bv" | "selamawit-variant-1" | "georgie-variant-1" | "velox-variant-1" | "anis-variant-1";
}

export interface PaymentMethod {
  id: string;
  type: "IBAN" | "SWIFT" | "BIC";
  value: string;
}