import { Router } from "express";
import { getDashboardStats } from "../controllers/dashboardController.js";
import { authenticateUser } from "../middleware/authMiddleware.js";

const router = Router();

router.get("/dashboard-stats", authenticateUser, getDashboardStats);

export default router;
