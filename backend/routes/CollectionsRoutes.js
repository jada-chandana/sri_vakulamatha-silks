
import express from "express";

import {
  getCollections,
  addCollection,
  updateCollection,
  deleteCollection
} from "../controllers/collectionsController.js";

import authMiddleware, {
  adminOnly
} from "../middleware/authMiddleware.js";

const router = express.Router();

// Public: Get all collections
router.get("/", getCollections);

// Admin only: Add collection
router.post("/", authMiddleware, adminOnly, addCollection);

// Admin only: Update collection
router.put("/:id", authMiddleware, adminOnly, updateCollection);

// Admin only: Delete collection
router.delete("/:id", authMiddleware, adminOnly, deleteCollection);

export default router;
