import { Response } from "express";
import { getUserDB, saveUserDB } from "../services/databaseService.js";
import { Product, StockLog } from "../../src/types.js";
import { AuthenticatedRequest } from "../middleware/authMiddleware.js";

export async function getProducts(req: AuthenticatedRequest, res: Response): Promise<void> {
  const db = await getUserDB(req.userEmail!);
  res.json(db.products);
}

export async function createProduct(req: AuthenticatedRequest, res: Response): Promise<void> {
  const db = await getUserDB(req.userEmail!);
  const newProduct: Product = {
    id: `prod-${Date.now()}`,
    createdAt: new Date().toISOString(),
    ...req.body
  };
  
  db.products.push(newProduct);
  
  const log: StockLog = {
    id: `log-${Date.now()}`,
    productId: newProduct.id,
    productName: newProduct.name,
    change: newProduct.quantity,
    type: "IN",
    reason: "New product created",
    timestamp: new Date().toISOString()
  };
  db.stockLogs.unshift(log);
  
  await saveUserDB(req.userEmail!, db);
  res.status(201).json(newProduct);
}

export async function updateProduct(req: AuthenticatedRequest, res: Response): Promise<void> {
  const db = await getUserDB(req.userEmail!);
  const index = db.products.findIndex(p => p.id === req.params.id);
  if (index === -1) {
    res.status(404).json({ error: "Product not found" });
    return;
  }
  
  const original = db.products[index];
  const updated: Product = {
    ...original,
    ...req.body,
    id: original.id,
    createdAt: original.createdAt
  };

  let log: StockLog | null = null;
  if (req.body.quantity !== undefined && req.body.quantity !== original.quantity) {
    const diff = req.body.quantity - original.quantity;
    log = {
      id: `log-${Date.now()}`,
      productId: original.id,
      productName: original.name,
      change: diff,
      type: diff > 0 ? "IN" : "OUT",
      reason: req.body.reason || "Manual stock adjustment",
      timestamp: new Date().toISOString()
    };
    db.stockLogs.unshift(log);
  }

  db.products[index] = updated;
  await saveUserDB(req.userEmail!, db);
  res.json(updated);
}

export async function deleteProduct(req: AuthenticatedRequest, res: Response): Promise<void> {
  const db = await getUserDB(req.userEmail!);
  const initialLen = db.products.length;
  db.products = db.products.filter(p => p.id !== req.params.id);
  if (db.products.length === initialLen) {
    res.status(404).json({ error: "Product not found" });
    return;
  }
  await saveUserDB(req.userEmail!, db);
  res.json({ success: true, message: "Product deleted" });
}

export async function adjustStock(req: AuthenticatedRequest, res: Response): Promise<void> {
  const { productId, change, reason, type } = req.body;
  const db = await getUserDB(req.userEmail!);
  const product = db.products.find(p => p.id === productId);
  if (!product) {
    res.status(404).json({ error: "Product not found" });
    return;
  }
  
  if (product.quantity + change < 0) {
    res.status(400).json({ error: "Operation blocked: Adjusted stock cannot be negative. Insufficient inventory available." });
    return;
  }
  
  product.quantity += change;

  const log: StockLog = {
    id: `log-${Date.now()}`,
    productId,
    productName: product.name,
    change,
    type: type || (change > 0 ? "IN" : "OUT"),
    reason: reason || "Manual adjustment",
    timestamp: new Date().toISOString()
  };
  
  db.stockLogs.unshift(log);
  await saveUserDB(req.userEmail!, db);
  res.json({ product, log });
}
