"use client";

import { useQuery } from "@tanstack/react-query";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
} from "recharts";
import {
  TrendingUp,
  TrendingDown,
  Brain,
  Clock,
  Zap,
  BarChart2,
} from "lucide-react";
import useUser from "@/utils/useUser";

const COLORS = [
  "#8B5CF6",
  "#10B981",
  "#F59E0B",
  "#3B82F6",
  "#EF4444",
  "#EC4899",
];

export default function AnalyticsPage() {
  const { data: user } = useUser();

  const { data: stats, isLoading } = useQuery({
    queryKey: ["stats"],
    queryFn: async () => {
      const res = await fetch("/api/stats");
      if (!res.ok) throw new Error("Failed to fetch stats");
      return res.json();
    },
    enabled: !!user,
  });

  if (isLoading) {
    return (
      <div className="p-8 space-y-8 animate-pulse">
        <div className="h-8 w-48 bg-slate-800 rounded-md"></div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <div className="h-[400px] bg-slate-800 rounded-2xl border border-slate-700"></div>
          <div className="h-[400px] bg-slate-800 rounded-2xl border border-slate-700"></div>
        </div>
      </div>
    );
  }

  const { setupStats, sessionStats, emotionalStats } = stats || {};

  return (
    <div className="p-6 md:p-8 space-y-12">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-white tracking-tight">
            Deep Analytics
          </h1>
          <p className="text-slate-400 mt-1">
            Break down your performance by variables.
          </p>
        </div>
        <div className="p-3 bg-violet-600/10 border border-violet-500/20 rounded-xl flex items-center gap-3">
          <BarChart2 className="w-5 h-5 text-violet-500" />
          <span className="text-sm font-semibold text-violet-400">
            Master Trader Mode Active
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-8">
        {/* Setup Performance */}
        <div className="bg-[#1E293B] p-8 rounded-2xl border border-slate-800 shadow-xl">
          <div className="flex items-center gap-3 mb-8">
            <div className="p-2 bg-emerald-500/10 rounded-lg text-emerald-500">
              <Zap className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-xl font-bold text-white">
                Win Rate by Setup
              </h3>
              <p className="text-slate-400 text-sm">
                Identifying your highest probability plays
              </p>
            </div>
          </div>
          <div className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={setupStats} layout="vertical">
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="#334155"
                  horizontal={false}
                />
                <XAxis
                  type="number"
                  stroke="#64748b"
                  fontSize={12}
                  domain={[0, 100]}
                  unit="%"
                />
                <YAxis
                  dataKey="setup_type"
                  type="category"
                  stroke="#64748b"
                  fontSize={12}
                  width={100}
                />
                <Tooltip
                  cursor={{ fill: "#ffffff10" }}
                  contentStyle={{
                    backgroundColor: "#1e293b",
                    border: "1px solid #334155",
                    borderRadius: "12px",
                  }}
                />
                <Bar dataKey="win_rate" radius={[0, 4, 4, 0]}>
                  {setupStats?.map((entry, index) => (
                    <Cell
                      key={`cell-${index}`}
                      fill={entry.win_rate >= 50 ? "#10B981" : "#8B5CF6"}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Session Performance */}
        <div className="bg-[#1E293B] p-8 rounded-2xl border border-slate-800 shadow-xl">
          <div className="flex items-center gap-3 mb-8">
            <div className="p-2 bg-blue-500/10 rounded-lg text-blue-500">
              <Clock className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-xl font-bold text-white">P&L by Session</h3>
              <p className="text-slate-400 text-sm">
                When are you most profitable?
              </p>
            </div>
          </div>
          <div className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={sessionStats}>
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="#334155"
                  vertical={false}
                />
                <XAxis
                  dataKey="market_session"
                  stroke="#64748b"
                  fontSize={12}
                />
                <YAxis stroke="#64748b" fontSize={12} />
                <Tooltip
                  cursor={{ fill: "#ffffff10" }}
                  contentStyle={{
                    backgroundColor: "#1e293b",
                    border: "1px solid #334155",
                    borderRadius: "12px",
                  }}
                />
                <Bar dataKey="pnl">
                  {sessionStats?.map((entry, index) => (
                    <Cell
                      key={`cell-${index}`}
                      fill={parseFloat(entry.pnl) >= 0 ? "#10B981" : "#EF4444"}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Emotional Performance */}
        <div className="bg-[#1E293B] p-8 rounded-2xl border border-slate-800 shadow-xl">
          <div className="flex items-center gap-3 mb-8">
            <div className="p-2 bg-rose-500/10 rounded-lg text-rose-500">
              <Brain className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-xl font-bold text-white">Emotional Impact</h3>
              <p className="text-slate-400 text-sm">
                P&L distribution by mental state
              </p>
            </div>
          </div>
          <div className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={emotionalStats}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={100}
                  paddingAngle={5}
                  dataKey="pnl"
                  nameKey="emotional_state"
                >
                  {emotionalStats?.map((entry, index) => (
                    <Cell
                      key={`cell-${index}`}
                      fill={COLORS[index % COLORS.length]}
                    />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#1e293b",
                    border: "1px solid #334155",
                    borderRadius: "12px",
                  }}
                />
                <Legend verticalAlign="bottom" height={36} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Mastery Insights */}
        <div className="bg-slate-800/50 p-8 rounded-2xl border border-slate-700/50 flex flex-col justify-center text-center">
          <div className="w-16 h-16 bg-violet-600 rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-xl shadow-violet-600/20">
            <TrendingUp className="w-8 h-8 text-white" />
          </div>
          <h3 className="text-2xl font-bold text-white mb-4">
            You're doing great!
          </h3>
          <p className="text-slate-400 max-w-sm mx-auto">
            Your data shows that you are most profitable during the{" "}
            <strong>New York</strong> session using <strong>Breakout</strong>{" "}
            setups. Focus on your strengths.
          </p>
        </div>
      </div>
    </div>
  );
}
