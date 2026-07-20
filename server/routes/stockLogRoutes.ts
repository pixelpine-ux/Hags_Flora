import { Router } from "express";
import { getStockLogs } from "../controllers/stockLogController.js";
import { authenticateUser } from "../middleware/authMiddleware.js";

const router = Router();

router.get("/", authenticateUser, getStockLogs);

export default router;
