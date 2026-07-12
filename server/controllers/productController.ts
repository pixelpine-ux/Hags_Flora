import { Request, Response } from "express";
import { getDB, saveDB, syncDocToFirestore, syncDocDeleteFromFirestore } from "../services/databaseService.js";
import { Product, StockLog } from "../../src/types.js";

export function getProducts(req: Request, res: Response): void {
  const db = getDB();
  res.json(db.products);
}

export function createProduct(req: Request, res: Response): void {
  const db = getDB();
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
  
  saveDB(db);
  syncDocToFirestore("products", newProduct.id, newProduct);
  syncDocToFirestore("stockLogs", log.id, log);
  res.status(201).json(newProduct);
}

export function updateProduct(req: Request, res: Response): void {
  const db = getDB();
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
  saveDB(db);
  syncDocToFirestore("products", updated.id, updated);
  if (log) {
    syncDocToFirestore("stockLogs", log.id, log);
  }
  res.json(updated);
}

export function deleteProduct(req: Request, res: Response): void {
  const db = getDB();
  const initialLen = db.products.length;
  db.products = db.products.filter(p => p.id !== req.params.id);
  if (db.products.length === initialLen) {
    res.status(404).json({ error: "Product not found" });
    return;
  }
  saveDB(db);
  syncDocDeleteFromFirestore("products", req.params.id);
  res.json({ success: true, message: "Product deleted" });
}

export function adjustStock(req: Request, res: Response): void {
  const { productId, change, reason, type } = req.body;
  const db = getDB();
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
  saveDB(db);
  syncDocToFirestore("products", product.id, product);
  syncDocToFirestore("stockLogs", log.id, log);
  res.json({ product, log });
}
