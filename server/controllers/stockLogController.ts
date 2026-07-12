import { Request, Response } from "express";
import { getDB } from "../services/databaseService.js";

export function getStockLogs(req: Request, res: Response): void {
  const db = getDB();
  res.json(db.stockLogs);
}
