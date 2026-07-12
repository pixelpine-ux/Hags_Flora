import { Request, Response } from "express";
import { getDB } from "../services/databaseService.js";

export function getDashboardStats(req: Request, res: Response): void {
  const db = getDB();
  const totalProducts = db.products.length;
  const lowStockItems = db.products.filter(p => p.quantity <= p.minStock).length;
  const totalQuotes = db.quotes.length;
  
  const quoteValueAccepted = db.quotes
    .filter(q => q.status === "Accepted")
    .reduce((sum, q) => sum + q.total, 0);
    
  const quoteValuePending = db.quotes
    .filter(q => q.status === "Draft" || q.status === "Sent")
    .reduce((sum, q) => sum + q.total, 0);

  res.json({
    totalProducts,
    lowStockItems,
    totalQuotes,
    quoteValueAccepted,
    quoteValuePending
  });
}
