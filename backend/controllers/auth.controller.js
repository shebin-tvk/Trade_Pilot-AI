import * as authService from "../services/auth.service.js";

import {
  setRefreshTokenCookie,
  clearRefreshTokenCookie,
} from "../services/token.service.js";

import { AUTH_CONFIG } from "../constants/auth.constants.js";

import ApiResponse from "../utils/ApiResponse.js";
import asyncHandler from "../utils/asyncHandler.js";

// Register
export const register = asyncHandler(async (req, res) => {
  const { user, portfolio, accessToken, refreshToken } =
    await authService.registerUser(req.body);

  setRefreshTokenCookie(res, refreshToken);

  return res.status(201).json(
    new ApiResponse(
      201,
      {
        user,
        portfolio,
        accessToken,
      },
      "User registered successfully",
    ),
  );
});

// Login
export const login = asyncHandler(async (req, res) => {
  const { user, portfolio, accessToken, refreshToken } =
    await authService.loginUser(req.body);

  setRefreshTokenCookie(res, refreshToken);

  return res.status(200).json(
    new ApiResponse(
      200,
      {
        user,
        portfolio,
        accessToken,
      },
      "Login successful",
    ),
  );
});

// Refresh token
export const refreshToken = asyncHandler(async (req, res) => {
  const token = req.cookies[AUTH_CONFIG.REFRESH_COOKIE_NAME];

  const result = await authService.refreshSession(token);

  res.cookie(AUTH_CONFIG.REFRESH_COOKIE_NAME, result.refreshToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/api/v1/auth",
    expires: result.expiresAt,
  });

  return res.status(200).json(
    new ApiResponse(
      200,
      {
        accessToken: result.accessToken,
      },
      "Access token refreshed",
    ),
  );
});

// Get current user
export const getMe = asyncHandler(async (req, res) => {
  const data = await authService.getCurrentUser(req.user._id);

  return res
    .status(200)
    .json(new ApiResponse(200, data, "Profile fetched successfully"));
});

// Update profile
export const updateProfile = asyncHandler(async (req, res) => {
  const user = await authService.updateUserProfile(req.user._id, req.body);

  return res
    .status(200)
    .json(new ApiResponse(200, { user }, "Profile updated successfully"));
});

// Change password
export const changePassword = asyncHandler(async (req, res) => {
  await authService.changeUserPassword(req.user._id, req.body);

  clearRefreshTokenCookie(res);

  return res
    .status(200)
    .json(new ApiResponse(200, null, "Password changed. Please login again"));
});

// Logout
export const logout = asyncHandler(async (req, res) => {
  const token = req.cookies[AUTH_CONFIG.REFRESH_COOKIE_NAME];

  await authService.logoutUser(token);

  clearRefreshTokenCookie(res);

  return res
    .status(200)
    .json(new ApiResponse(200, null, "Logged out successfully"));
});

// Admin authorization test
export const adminCheck = asyncHandler(async (req, res) => {
  return res.status(200).json(
    new ApiResponse(
      200,
      {
        role: req.user.role,
      },
      "Admin access granted",
    ),
  );
});
