import { Request, Response } from "express";
import { getDB, saveDB, syncDocToFirestore } from "../services/databaseService.js";
import { Quote, StockLog } from "../../src/types.js";

export function getQuotes(req: Request, res: Response): void {
  const db = getDB();
  res.json(db.quotes);
}

export function createQuote(req: Request, res: Response): void {
  const db = getDB();
  
  const year = new Date().getFullYear();
  const nextNum = String(db.quotes.length + 1).padStart(4, "0");
  const quoteNumber = `HF-${year}-${nextNum}`;

  const newQuote: Quote = {
    id: `q-${Date.now()}`,
    status: req.body.status || "Draft",
    date: req.body.date || new Date().toISOString(),
    validUntil: req.body.validUntil || new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
    createdBy: req.body.createdBy || "ERP System",
    ...req.body,
    quoteNumber
  };

  if (newQuote.status === "Accepted") {
    for (const item of newQuote.items) {
      const product = db.products.find(p => p.id === item.productId || p.sku === item.sku);
      if (!product) {
        res.status(400).json({ error: `Product "${item.productName}" was not found in the catalog.` });
        return;
      }
      if (item.quantity > product.quantity) {
        res.status(400).json({ 
          error: `Insufficient stock for "${product.name}". Requested: ${item.quantity} ${product.unit}, In stock: ${product.quantity} ${product.unit}.` 
        });
        return;
      }
    }

    newQuote.items.forEach(item => {
      const product = db.products.find(p => p.id === item.productId || p.sku === item.sku);
      if (product) {
        product.quantity -= item.quantity;
        if (product.quantity < 0) product.quantity = 0;
        
        db.stockLogs.unshift({
          id: `log-${Date.now()}-${item.productId}`,
          productId: product.id,
          productName: product.name,
          change: -item.quantity,
          type: "OUT",
          reason: `Quotation ${quoteNumber} accepted`,
          timestamp: new Date().toISOString()
        });
      }
    });
  }

  db.quotes.unshift(newQuote);
  saveDB(db);
  syncDocToFirestore("quotes", newQuote.id, newQuote);
  
  if (newQuote.status === "Accepted") {
    newQuote.items.forEach(item => {
      const product = db.products.find(p => p.id === item.productId || p.sku === item.sku);
      if (product) {
        syncDocToFirestore("products", product.id, product);
        const logId = `log-${Date.now()}-${item.productId}`;
        const log = db.stockLogs.find(l => l.id === logId);
        if (log) syncDocToFirestore("stockLogs", log.id, log);
      }
    });
  }
  res.status(201).json(newQuote);
}

export function updateQuote(req: Request, res: Response): void {
  const db = getDB();
  const index = db.quotes.findIndex(q => q.id === req.params.id);
  if (index === -1) {
    res.status(404).json({ error: "Quotation not found" });
    return;
  }
  
  const original = db.quotes[index];
  const updated: Quote = {
    ...original,
    ...req.body,
    id: original.id,
    quoteNumber: original.quoteNumber
  };

  if (updated.status === "Accepted" && original.status !== "Accepted") {
    for (const item of updated.items) {
      const product = db.products.find(p => p.id === item.productId || p.sku === item.sku);
      if (!product) {
        res.status(400).json({ error: `Product "${item.productName}" was not found in the catalog.` });
        return;
      }
      if (item.quantity > product.quantity) {
        res.status(400).json({ 
          error: `Insufficient stock for "${product.name}". Requested: ${item.quantity} ${product.unit}, In stock: ${product.quantity} ${product.unit}.` 
        });
        return;
      }
    }

    updated.items.forEach(item => {
      const product = db.products.find(p => p.id === item.productId || p.sku === item.sku);
      if (product) {
        product.quantity -= item.quantity;
        if (product.quantity < 0) product.quantity = 0;
        
        db.stockLogs.unshift({
          id: `log-${Date.now()}-${item.productId}`,
          productId: product.id,
          productName: product.name,
          change: -item.quantity,
          type: "OUT",
          reason: `Quotation ${original.quoteNumber} accepted & stock dispatched`,
          timestamp: new Date().toISOString()
        });
      }
    });
  } else if (original.status === "Accepted" && updated.status !== "Accepted") {
    updated.items.forEach(item => {
      const product = db.products.find(p => p.id === item.productId || p.sku === item.sku);
      if (product) {
        product.quantity += item.quantity;
        
        db.stockLogs.unshift({
          id: `log-${Date.now()}-${item.productId}`,
          productId: product.id,
          productName: product.name,
          change: item.quantity,
          type: "IN",
          reason: `Quotation ${original.quoteNumber} status changed back from Accepted`,
          timestamp: new Date().toISOString()
        });
      }
    });
  }

  db.quotes[index] = updated;
  saveDB(db);
  syncDocToFirestore("quotes", updated.id, updated);
  
  if (updated.status === "Accepted" && original.status !== "Accepted") {
    updated.items.forEach(item => {
      const product = db.products.find(p => p.id === item.productId || p.sku === item.sku);
      if (product) {
        syncDocToFirestore("products", product.id, product);
        const logId = `log-${Date.now()}-${item.productId}`;
        const log = db.stockLogs.find(l => l.id === logId);
        if (log) syncDocToFirestore("stockLogs", log.id, log);
      }
    });
  } else if (original.status === "Accepted" && updated.status !== "Accepted") {
    updated.items.forEach(item => {
      const product = db.products.find(p => p.id === item.productId || p.sku === item.sku);
      if (product) {
        syncDocToFirestore("products", product.id, product);
        const logId = `log-${Date.now()}-${item.productId}`;
        const log = db.stockLogs.find(l => l.id === logId);
        if (log) syncDocToFirestore("stockLogs", log.id, log);
      }
    });
  }
  res.json(updated);
}
