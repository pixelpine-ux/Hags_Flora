import { Router } from "express";
import { getStockLogs } from "../controllers/stockLogController.js";

const router = Router();

router.get("/", getStockLogs);

export default router;
