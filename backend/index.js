import "dotenv/config";
import app from "./app.js";
import connectDB from "./config/db.js";

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  try {
    await connectDB();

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
