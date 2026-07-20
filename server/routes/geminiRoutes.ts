import { Router } from "express";
import { assist } from "../controllers/geminiController.js";
import { authenticateUser } from "../middleware/authMiddleware.js";

const router = Router();

router.post("/assist", authenticateUser, assist);

export default router;
