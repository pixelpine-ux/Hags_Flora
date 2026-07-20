import { Response } from "express";
import { getUserDB, saveUserDB } from "../services/databaseService.js";
import { Supplier } from "../../src/types.js";
import { AuthenticatedRequest } from "../middleware/authMiddleware.js";

export async function getSuppliers(req: AuthenticatedRequest, res: Response): Promise<void> {
  const db = await getUserDB(req.userEmail!);
  res.json(db.suppliers);
}

export async function createSupplier(req: AuthenticatedRequest, res: Response): Promise<void> {
  const db = await getUserDB(req.userEmail!);
  const newSupplier: Supplier = {
    id: `sup-${Date.now()}`,
    ...req.body
  };
  db.suppliers.push(newSupplier);
  await saveUserDB(req.userEmail!, db);
  res.status(201).json(newSupplier);
}
