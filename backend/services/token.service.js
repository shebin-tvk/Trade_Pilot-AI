import jwt from "jsonwebtoken";
import crypto from "node:crypto";

import Session from "../models/Session.js";
import { AUTH_CONFIG } from "../constants/auth.constants.js";

export const getRefreshTokenDuration = () => {
  const days = Number(process.env.REFRESH_TOKEN_EXPIRES_DAYS || 7);

  if (!Number.isSafeInteger(days) || days <= 0) {
    throw new Error("Invalid refresh token duration");
  }

  return days * 24 * 60 * 60 * 1000;
};

export const generateAccessToken = (user, sessionId) => {
  return jwt.sign(
    {
      id: user._id.toString(),
      sid: sessionId.toString(),
      version: user.tokenVersion,
    },
    process.env.JWT_SECRET,
    {
      expiresIn: process.env.JWT_EXPIRES_IN || "15m",
      algorithm: "HS256",
      issuer: "tradepilot-ai",
      audience: "tradepilot-client",
    },
  );
};

export const generateRefreshToken = () => {
  return crypto.randomBytes(64).toString("hex");
};

export const hashToken = (token) => {
  return crypto.createHash("sha256").update(token).digest("hex");
};

export const createSession = async (user) => {
  const refreshToken = generateRefreshToken();

  const session = await Session.create({
    userId: user._id,
    tokenHash: hashToken(refreshToken),
    expiresAt: new Date(Date.now() + getRefreshTokenDuration()),
  });

  const accessToken = generateAccessToken(user, session._id);

  return {
    accessToken,
    refreshToken,
  };
};

const cookieOptions = () => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "strict",
  path: "/api/v1/auth",
});

export const setRefreshTokenCookie = (res, token) => {
  res.cookie(AUTH_CONFIG.REFRESH_COOKIE_NAME, token, {
    ...cookieOptions(),
    maxAge: getRefreshTokenDuration(),
  });
};

export const clearRefreshTokenCookie = (res) => {
  res.clearCookie(AUTH_CONFIG.REFRESH_COOKIE_NAME, cookieOptions());
};
