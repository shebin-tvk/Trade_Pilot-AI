import express from "express";
import mongoose from "mongoose";
import ApiResponse from "../utils/ApiResponse.js";

const router = express.Router();

router.get("/", (req, res) => {
  const connected = mongoose.connection.readyState === 1;

  const statusCode = connected ? 200 : 503;

  return res.status(statusCode).json(
    new ApiResponse(
      statusCode,
      {
        application: "TradePilot AI",
        version: "1.0.0",
        database: connected ? "Connected" : "Disconnected",
        exchanges: ["NSE", "BSE"],
        tradingMode: "PAPER",
        currency: "INR",
        timestamp: new Date().toISOString(),
      },
      connected ? "Server is healthy" : "Database unavailable",
    ),
  );
});

export default router;
