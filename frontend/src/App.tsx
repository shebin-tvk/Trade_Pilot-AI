import { useQuery } from "@tanstack/react-query";
import { TrendingUp, Database, Activity, ShieldCheck } from "lucide-react";

import api from "./services/api";

interface HealthData {
  application: string;
  version: string;
  database: string;
  exchanges: string[];
  tradingMode: string;
  currency: string;
  timestamp: string;
}

const App = () => {
  const { data, isPending, isError } = useQuery({
    queryKey: ["health"],
    queryFn: async (): Promise<HealthData> => {
      const response = await api.get("/health");
      return response.data.data;
    },
  });

  console.log(data)

  return (
    <main className="min-h-screen bg-background flex items-center justify-center p-6">
      <div className="w-full max-w-2xl">
        <div className="flex items-center gap-3 mb-3">
          <TrendingUp size={40} className="text-primary" />

          <h1 className="text-4xl font-bold">{data?.application}</h1>
        </div>

        <p className="text-muted mb-8">
          AI-powered Indian stock market analysis and paper trading.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="bg-surface border border-border rounded-xl p-5">
            <Activity className="text-primary mb-3" />

            <p className="text-muted text-sm">Backend Status</p>

            <h2 className="text-xl font-semibold mt-1">
              {isPending
                ? "Connecting..."
                : isError
                  ? "Unavailable"
                  : "Connected"}
            </h2>
          </div>

          <div className="bg-surface border border-border rounded-xl p-5">
            <Database className="text-primary mb-3" />

            <p className="text-muted text-sm">Database</p>

            <h2 className="text-xl font-semibold mt-1">
              {data?.database || "Unavailable"}
            </h2>
          </div>

          <div className="bg-surface border border-border rounded-xl p-5">
            <TrendingUp className="text-primary mb-3" />

            <p className="text-muted text-sm">Supported Exchanges</p>

            <h2 className="text-xl font-semibold mt-1">
              {data?.exchanges.join(" & ") || "NSE & BSE"}
            </h2>
          </div>

          <div className="bg-surface border border-border rounded-xl p-5">
            <ShieldCheck className="text-primary mb-3" />

            <p className="text-muted text-sm">Trading Mode</p>

            <h2 className="text-xl font-semibold mt-1">Paper Trading</h2>
          </div>
        </div>

        <p className="text-muted text-sm mt-8">
          TradePilot AI v{data?.version || "1.0.0"}
        </p>
      </div>
    </main>
  );
};

export default App;
