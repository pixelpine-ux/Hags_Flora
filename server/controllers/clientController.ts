import { Request, Response } from "express";
import { getDB, saveDB, syncDocToFirestore } from "../services/databaseService.js";
import { Client } from "../../src/types.js";

export function getClients(req: Request, res: Response): void {
  const db = getDB();
  res.json(db.clients);
}

export function createClient(req: Request, res: Response): void {
  const db = getDB();
  const newClient: Client = {
    id: `cli-${Date.now()}`,
    ...req.body
  };
  db.clients.push(newClient);
  saveDB(db);
  syncDocToFirestore("clients", newClient.id, newClient);
  res.status(201).json(newClient);
}
