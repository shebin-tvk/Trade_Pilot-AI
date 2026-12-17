import User from "../models/User.js";
import Portfolio from "../models/Portfolio.js";
import Session from "../models/Session.js";

import ApiError from "../utils/ApiError.js";

import { USER_ROLES, ACCOUNT_STATUS } from "../constants/auth.constants.js";

import {
  createSession,
  generateAccessToken,
  generateRefreshToken,
  hashToken,
} from "./token.service.js";

// Ensure the user has a paper trading portfolio
const ensurePortfolio = async (userId) => {
  const balance = Number(process.env.DEFAULT_PAPER_BALANCE || 100000);

  const balanceInPaise = Math.round(balance * 100);

  if (!Number.isSafeInteger(balanceInPaise) || balanceInPaise <= 0) {
    throw new Error("Invalid default paper balance");
  }

  return Portfolio.findOneAndUpdate(
    { userId },
    {
      $setOnInsert: {
        userId,
        initialBalance: balanceInPaise,
        availableBalance: balanceInPaise,
        investedAmount: 0,
        realizedPnL: 0,
        currency: "INR",
        tradingMode: "PAPER",
      },
    },
    {
      upsert: true,
      new: true,
      runValidators: true,
    },
  );
};

// Register
export const registerUser = async (data) => {
  const { name, email, password } = data;

  const existingUser = await User.findOne({
    email,
  });

  if (existingUser) {
    throw new ApiError(409, "Email is already registered");
  }

  const user = await User.create({
    name,
    email,
    password,
    role: USER_ROLES.USER,
  });

  const portfolio = await ensurePortfolio(user._id);

  const tokens = await createSession(user);

  return {
    user,
    portfolio,
    ...tokens,
  };
};

// Login
export const loginUser = async (data) => {
  const { email, password } = data;

  const user = await User.findOne({
    email,
  }).select("+password +tokenVersion");

  if (!user || !(await user.comparePassword(password))) {
    throw new ApiError(401, "Invalid email or password");
  }

  if (user.status !== ACCOUNT_STATUS.ACTIVE) {
    throw new ApiError(403, "Your account has been suspended");
  }

  user.lastLogin = new Date();

  await user.save();

  const portfolio = await ensurePortfolio(user._id);

  const tokens = await createSession(user);

  return {
    user,
    portfolio,
    ...tokens,
  };
};

// Refresh access token
export const refreshSession = async (token) => {
  if (!token || typeof token !== "string") {
    throw new ApiError(401, "Refresh token is required");
  }

  const tokenHash = hashToken(token);

  const session = await Session.findOne({
    tokenHash,
    revokedAt: null,
    expiresAt: { $gt: new Date() },
  });

  if (!session) {
    throw new ApiError(401, "Invalid or expired refresh token");
  }

  const user = await User.findById(session.userId).select("+tokenVersion");

  if (!user || user.status !== ACCOUNT_STATUS.ACTIVE) {
    throw new ApiError(401, "User account is unavailable");
  }

  const newRefreshToken = generateRefreshToken();

  // Rotate token atomically
  const updatedSession = await Session.findOneAndUpdate(
    {
      _id: session._id,
      tokenHash,
      revokedAt: null,
      expiresAt: { $gt: new Date() },
    },
    {
      $set: {
        tokenHash: hashToken(newRefreshToken),
      },
    },
    {
      new: true,
    },
  );

  if (!updatedSession) {
    throw new ApiError(401, "Refresh token has already been used");
  }

  return {
    accessToken: generateAccessToken(user, updatedSession._id),
    refreshToken: newRefreshToken,
    expiresAt: updatedSession.expiresAt,
  };
};

// Logout
export const logoutUser = async (token) => {
  if (!token) return;

  await Session.updateOne(
    {
      tokenHash: hashToken(token),
      revokedAt: null,
    },
    {
      $set: {
        revokedAt: new Date(),
      },
    },
  );
};

// Get current user
export const getCurrentUser = async (userId) => {
  const user = await User.findById(userId);

  if (!user) {
    throw new ApiError(404, "User not found");
  }

  const portfolio = await ensurePortfolio(userId);

  return {
    user,
    portfolio,
  };
};

// Update profile
export const updateUserProfile = async (userId, data) => {
  const user = await User.findByIdAndUpdate(
    userId,
    {
      $set: {
        name: data.name,
      },
    },
    {
      new: true,
      runValidators: true,
    },
  );

  if (!user) {
    throw new ApiError(404, "User not found");
  }

  return user;
};

// Change password
export const changeUserPassword = async (userId, data) => {
  const user = await User.findById(userId).select("+password +tokenVersion");

  if (!user) {
    throw new ApiError(404, "User not found");
  }

  const isCorrect = await user.comparePassword(data.currentPassword);

  if (!isCorrect) {
    throw new ApiError(400, "Current password is incorrect");
  }

  user.password = data.newPassword;

  // Invalidate previously issued access tokens
  user.tokenVersion += 1;

  await user.save();

  // Revoke all refresh sessions
  await Session.updateMany(
    {
      userId,
      revokedAt: null,
    },
    {
      $set: {
        revokedAt: new Date(),
      },
    },
  );
};
