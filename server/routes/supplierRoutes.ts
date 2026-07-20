import { Router } from "express";
import { getSuppliers, createSupplier } from "../controllers/supplierController.js";
import { authenticateUser } from "../middleware/authMiddleware.js";

const router = Router();

router.get("/", authenticateUser, getSuppliers);
router.post("/", authenticateUser, createSupplier);

export default router;
