import { Response } from "express";
import { getUserDB, saveUserDB } from "../services/databaseService.js";
import { Client } from "../../src/types.js";
import { AuthenticatedRequest } from "../middleware/authMiddleware.js";

export async function getClients(req: AuthenticatedRequest, res: Response): Promise<void> {
  const db = await getUserDB(req.userEmail!);
  res.json(db.clients);
}

export async function createClient(req: AuthenticatedRequest, res: Response): Promise<void> {
  const db = await getUserDB(req.userEmail!);
  const newClient: Client = {
    id: `cli-${Date.now()}`,
    ...req.body
  };
  db.clients.push(newClient);
  await saveUserDB(req.userEmail!, db);
  res.status(201).json(newClient);
}
