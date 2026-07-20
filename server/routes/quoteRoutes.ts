import { Router } from "express";
import { getQuotes, createQuote, updateQuote } from "../controllers/quoteController.js";
import { authenticateUser } from "../middleware/authMiddleware.js";

const router = Router();

router.get("/", authenticateUser, getQuotes);
router.post("/", authenticateUser, createQuote);
router.put("/:id", authenticateUser, updateQuote);

export default router;
