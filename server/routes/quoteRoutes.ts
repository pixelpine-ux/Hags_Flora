import { Router } from "express";
import { getQuotes, createQuote, updateQuote } from "../controllers/quoteController.js";

const router = Router();

router.get("/", getQuotes);
router.post("/", createQuote);
router.put("/:id", updateQuote);

export default router;
