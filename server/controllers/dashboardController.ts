import { Response } from "express";
import { getUserDB } from "../services/databaseService.js";
import { AuthenticatedRequest } from "../middleware/authMiddleware.js";

export async function getDashboardStats(req: AuthenticatedRequest, res: Response): Promise<void> {
  const db = await getUserDB(req.userEmail!);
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
