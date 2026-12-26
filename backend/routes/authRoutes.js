
import express from "express";

import {
  signup,
  login,
  getProfile,
  sendResetOTP,
  verifyResetOTP,
  resetPassword
} from "../controllers/authController.js";

import authMiddleware from "../middleware/authMiddleware.js";

const router = express.Router();

// Signup and Login
router.post("/signup", signup);
router.post("/login", login);

// User Profile
router.get("/profile", authMiddleware, getProfile);

// Forgot Password
router.post("/forgot-password", sendResetOTP);
router.post("/verify-reset-otp", verifyResetOTP);
router.post("/reset-password", resetPassword);

export default router;
