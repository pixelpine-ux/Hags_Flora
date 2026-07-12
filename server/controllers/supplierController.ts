import { Request, Response } from "express";
import { getDB, saveDB, syncDocToFirestore } from "../services/databaseService.js";
import { Supplier } from "../../src/types.js";

export function getSuppliers(req: Request, res: Response): void {
  const db = getDB();
  res.json(db.suppliers);
}

export function createSupplier(req: Request, res: Response): void {
  const db = getDB();
  const newSupplier: Supplier = {
    id: `sup-${Date.now()}`,
    ...req.body
  };
  db.suppliers.push(newSupplier);
  saveDB(db);
  syncDocToFirestore("suppliers", newSupplier.id, newSupplier);
  res.status(201).json(newSupplier);
}
