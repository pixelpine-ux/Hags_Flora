import { Router } from "express";
import { getSuppliers, createSupplier } from "../controllers/supplierController.js";

const router = Router();

router.get("/", getSuppliers);
router.post("/", createSupplier);

export default router;
