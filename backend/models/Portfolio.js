import mongoose from "mongoose";

const moneyField = {
  type: Number,
  required: true,
  validate: {
    validator: Number.isSafeInteger,
    message: "Amount must be an integer in paise",
  },
};

const portfolioSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
    },

    initialBalance: {
      ...moneyField,
      min: 0,
    },

    availableBalance: {
      ...moneyField,
      min: 0,
    },

    investedAmount: {
      ...moneyField,
      default: 0,
      min: 0,
    },

    realizedPnL: {
      ...moneyField,
      default: 0,
    },

    currency: {
      type: String,
      enum: ["INR"],
      default: "INR",
    },

    tradingMode: {
      type: String,
      enum: ["PAPER"],
      default: "PAPER",
      immutable: true,
    },
  },
  {
    timestamps: true,
  },
);

const Portfolio = mongoose.model("Portfolio", portfolioSchema);

export default Portfolio;
