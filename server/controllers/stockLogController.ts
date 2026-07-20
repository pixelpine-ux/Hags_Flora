import { Response } from "express";
import { getUserDB } from "../services/databaseService.js";
import { AuthenticatedRequest } from "../middleware/authMiddleware.js";

export async function getStockLogs(req: AuthenticatedRequest, res: Response): Promise<void> {
  const db = await getUserDB(req.userEmail!);
  res.json(db.stockLogs);
}
