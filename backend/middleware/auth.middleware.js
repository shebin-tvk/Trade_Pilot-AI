import jwt from "jsonwebtoken";
import mongoose from "mongoose";

import User from "../models/User.js";
import Session from "../models/Session.js";

import ApiError from "../utils/ApiError.js";
import asyncHandler from "../utils/asyncHandler.js";

import { ACCOUNT_STATUS } from "../constants/auth.constants.js";

export const protect = asyncHandler(async (req, res, next) => {
  const header = req.headers.authorization;

  const match = header?.match(/^Bearer\s+(\S+)$/i);

  if (!match) {
    throw new ApiError(401, "Not authorized, no token provided");
  }

  const token = match[1];

  let decoded;

  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET, {
      algorithms: ["HS256"],
      issuer: "tradepilot-ai",
      audience: "tradepilot-client",
    });
  } catch {
    throw new ApiError(401, "Invalid or expired access token");
  }

  if (
    typeof decoded !== "object" ||
    !mongoose.isValidObjectId(decoded.id) ||
    !mongoose.isValidObjectId(decoded.sid)
  ) {
    throw new ApiError(401, "Invalid token");
  }

  const user = await User.findById(decoded.id).select("+tokenVersion");

  if (!user) {
    throw new ApiError(401, "User no longer exists");
  }

  if (user.status !== ACCOUNT_STATUS.ACTIVE) {
    throw new ApiError(403, "Your account has been suspended");
  }

  if (decoded.version !== user.tokenVersion) {
    throw new ApiError(401, "Session expired. Please login again");
  }

  const session = await Session.exists({
    _id: decoded.sid,
    userId: user._id,
    revokedAt: null,
    expiresAt: { $gt: new Date() },
  });

  if (!session) {
    throw new ApiError(401, "Session is invalid or expired");
  }

  req.user = user;
  req.sessionId = decoded.sid;

  next();
});

// Role-based authorization
export const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return next(new ApiError(401, "Not authenticated"));
    }

    if (!roles.includes(req.user.role)) {
      return next(new ApiError(403, "You do not have permission"));
    }

    next();
  };
};
