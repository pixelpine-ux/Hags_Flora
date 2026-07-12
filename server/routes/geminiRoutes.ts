import { Router } from "express";
import { assist } from "../controllers/geminiController.js";

const router = Router();

router.post("/assist", assist);

export default router;
