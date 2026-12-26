
import express from "express";
import {
  getCategories,
  addCategory,
  updateCategory,
  deleteCategory
} from "../controllers/CategoryControllers.js";

import authMiddleware, {
  adminOnly
} from "../middleware/authMiddleware.js";

const router = express.Router();

// Public: Get all categories
router.get("/", getCategories);

// Admin only: Add category
router.post("/", authMiddleware, adminOnly, addCategory);

// Admin only: Update category
router.put("/:id", authMiddleware, adminOnly, updateCategory);

// Admin only: Delete category
router.delete("/:id", authMiddleware, adminOnly, deleteCategory);

export default router;
