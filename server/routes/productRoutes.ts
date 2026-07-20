import { Router } from "express";
import { getProducts, createProduct, updateProduct, deleteProduct, adjustStock } from "../controllers/productController.js";
import { authenticateUser } from "../middleware/authMiddleware.js";

const router = Router();

router.get("/", authenticateUser, getProducts);
router.post("/", authenticateUser, createProduct);
router.post("/stock-adjust", authenticateUser, adjustStock);
router.put("/:id", authenticateUser, updateProduct);
router.delete("/:id", authenticateUser, deleteProduct);

export default router;
