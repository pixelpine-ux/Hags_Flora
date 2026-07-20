import { Router } from "express";
import { getClients, createClient } from "../controllers/clientController.js";
import { authenticateUser } from "../middleware/authMiddleware.js";

const router = Router();

router.get("/", authenticateUser, getClients);
router.post("/", authenticateUser, createClient);

export default router;
