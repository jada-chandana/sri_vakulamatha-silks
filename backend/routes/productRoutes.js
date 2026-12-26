
import express from "express";

import {
  getProducts,
  getProductById,
  addProduct,
  updateProduct,
  deleteProduct
} from "../controllers/productsController.js";

import upload from "../middleware/upload.js";
import authMiddleware, {
  adminOnly
} from "../middleware/authMiddleware.js";

const router = express.Router();

// Public APIs
router.get("/", getProducts);
router.get("/:id", getProductById);

// Protected Admin APIs
router.post(
  "/",
  authMiddleware,
  adminOnly,
  upload.array("images", 10),
  addProduct
);

router.put(
  "/:id",
  authMiddleware,
  adminOnly,
  upload.array("images", 10),
  updateProduct
);

router.delete(
  "/:id",
  authMiddleware,
  adminOnly,
  deleteProduct
);

export default router;
