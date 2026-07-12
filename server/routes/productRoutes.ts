import { Router } from "express";
import { getProducts, createProduct, updateProduct, deleteProduct, adjustStock } from "../controllers/productController.js";

const router = Router();

router.get("/", getProducts);
router.post("/", createProduct);
router.post("/stock-adjust", adjustStock);
router.put("/:id", updateProduct);
router.delete("/:id", deleteProduct);

export default router;
