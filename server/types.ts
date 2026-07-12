import { Product, Client, Supplier, Quote, StockLog } from "../src/types.js";

export interface ERPDatabase {
  products: Product[];
  clients: Client[];
  suppliers: Supplier[];
  quotes: Quote[];
  stockLogs: StockLog[];
}
