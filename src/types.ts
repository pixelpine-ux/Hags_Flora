export type ProductUnit = 'pcs' | 'boxes' | 'sets' | 'kg' | 'liters' | 'rolls' | 'packs';

export interface Product {
  id: string;
  sku: string;
  name: string;
  category: string;
  description: string;
  price: number; // base unit selling price (ETB / USD etc.)
  cost: number;  // unit cost
  quantity: number;
  minStock: number; // trigger threshold
  unit: ProductUnit;
  supplierId: string;
  location: string; // warehouse location
  createdAt: string;
}

export interface Client {
  id: string;
  companyName: string;
  contactPerson: string;
  email: string;
  phone: string;
  address: string;
  tin: string;
}

export interface Supplier {
  id: string;
  name: string;
  contactPerson: string;
  email: string;
  phone: string;
}

export interface QuoteItem {
  productId: string;
  productName: string;
  sku: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
}

export type QuoteStatus = 'Draft' | 'Sent' | 'Accepted' | 'Declined';

export interface Quote {
  id: string;
  quoteNumber: string;
  clientId: string;
  clientName: string;
  status: QuoteStatus;
  date: string;
  validUntil: string;
  items: QuoteItem[];
  subtotal: number;
  discount: number; // flat amount discount
  taxRate: number;  // VAT rate (e.g. 15 for 15%)
  taxAmount: number;
  total: number;
  notes: string;
  createdBy: string;
}

export interface StockLog {
  id: string;
  productId: string;
  productName: string;
  change: number; // e.g. +50 or -20
  type: 'IN' | 'OUT' | 'ADJUST';
  reason: string;
  timestamp: string;
}

export interface DashboardStats {
  totalProducts: number;
  lowStockItems: number;
  totalQuotes: number;
  quoteValueAccepted: number;
  quoteValuePending: number;
}
