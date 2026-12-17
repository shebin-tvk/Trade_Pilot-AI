export const EXCHANGES = Object.freeze({
  NSE: "NSE",
  BSE: "BSE",
});

export const MARKET_CONFIG = Object.freeze({
  currency: "INR",
  timezone: "Asia/Kolkata",
  openTime: "09:15",
  closeTime: "15:30",
  tradingDays: [1, 2, 3, 4, 5],
});

export const ORDER_TYPES = Object.freeze({
  MARKET: "MARKET",
  LIMIT: "LIMIT",
  STOP_LOSS: "STOP_LOSS",
});

export const ORDER_SIDE = Object.freeze({
  BUY: "BUY",
  SELL: "SELL",
});

export const ORDER_STATUS = Object.freeze({
  PENDING: "PENDING",
  FILLED: "FILLED",
  CANCELLED: "CANCELLED",
  REJECTED: "REJECTED",
});

export const TRADING_MODE = "PAPER";
