import "dotenv/config";
import app from "./app.js";
import connectDB from "./config/db.js";
import User from "./models/User.js";
import Portfolio from "./models/Portfolio.js";
import Session from "./models/Session.js";

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  try {
    if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
      throw new Error("A secure JWT_SECRET is required");
    }

    await connectDB();

    await Promise.all([User.init(), Portfolio.init(), Session.init()]);

    app.listen(PORT, () => {
      console.log(`✅ TradePilot AI running on port: ${PORT}`);

      console.log(`Environment: ${process.env.NODE_ENV}`);

      console.log("Trading mode: PAPER");
      console.log("Market: NSE & BSE");
    });
  } catch (error) {
    console.error("❌ Failed to start server:", error.message);

    process.exit(1);
  }
};

startServer();
