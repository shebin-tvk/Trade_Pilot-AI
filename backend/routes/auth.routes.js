import express from "express";
import rateLimit from "express-rate-limit";

import {
  register,
  login,
  refreshToken,
  getMe,
  updateProfile,
  changePassword,
  logout,
  adminCheck,
} from "../controllers/auth.controller.js";

import { protect, authorize } from "../middleware/auth.middleware.js";

import { validate } from "../middleware/validate.middleware.js";

import {
  registerSchema,
  loginSchema,
  updateProfileSchema,
  changePasswordSchema,
} from "../validators/auth.validator.js";

import { USER_ROLES } from "../constants/auth.constants.js";

const router = express.Router();

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    statusCode: 429,
    message: "Too many attempts. Try again later.",
  },
});

// Public routes
router.post("/register", authLimiter, validate(registerSchema), register);

router.post("/login", authLimiter, validate(loginSchema), login);

// Session routes
router.post("/refresh-token", refreshToken);

router.post("/logout", logout);

// Protected routes
router.get("/me", protect, getMe);

router.patch("/profile", protect, validate(updateProfileSchema), updateProfile);

router.patch(
  "/change-password",
  protect,
  authLimiter,
  validate(changePasswordSchema),
  changePassword,
);

// Admin-only route
router.get("/admin/check", protect, authorize(USER_ROLES.ADMIN), adminCheck);

export default router;
