"use client";

import { useQuery } from "@tanstack/react-query";
import {
  TrendingUp,
  TrendingDown,
  Target,
  Zap,
  Activity,
  Calendar,
  ChevronRight,
  Plus,
  AlertTriangle,
  CheckCircle2,
  Info,
  Sparkles,
  Brain,
  Bell,
  Mail,
  BarChart3,
  X,
} from "lucide-react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import useUser from "@/utils/useUser";

export default function DashboardPage() {
  const { data: user, loading: userLoading } = useUser();

  const { data: stats, isLoading: statsLoading } = useQuery({
    queryKey: ["stats"],
    queryFn: async () => {
      const res = await fetch("/api/stats");
      if (!res.ok) throw new Error("Failed to fetch stats");
      return res.json();
    },
    enabled: !!user,
  });

  // Add insights query
  const { data: insightsData, isLoading: insightsLoading } = useQuery({
    queryKey: ["insights"],
    queryFn: async () => {
      const res = await fetch("/api/insights");
      if (!res.ok) throw new Error("Failed to fetch insights");
      return res.json();
    },
    enabled: !!user,
  });

  // Add alerts query
  const {
    data: alertsData,
    isLoading: alertsLoading,
    refetch: refetchAlerts,
  } = useQuery({
    queryKey: ["alerts"],
    queryFn: async () => {
      const res = await fetch("/api/alerts");
      if (!res.ok) throw new Error("Failed to fetch alerts");
      return res.json();
    },
    enabled: !!user,
  });

  // Add weekly summary query
  const { data: weeklySummary, isLoading: summaryLoading } = useQuery({
    queryKey: ["weekly-summary"],
    queryFn: async () => {
      const res = await fetch("/api/weekly-summary");
      if (!res.ok) throw new Error("Failed to fetch weekly summary");
      return res.json();
    },
    enabled: !!user,
  });

  // Function to dismiss alert
  const dismissAlert = async (alertId) => {
    try {
      await fetch(`/api/alerts?id=${alertId}`, {
        method: "DELETE",
      });
      refetchAlerts();
    } catch (error) {
      console.error("Error dismissing alert:", error);
    }
  };

  if (
    userLoading ||
    statsLoading ||
    insightsLoading ||
    alertsLoading ||
    summaryLoading
  ) {
    return (
      <div className="p-8 space-y-8 animate-pulse">
        <div className="h-8 w-48 bg-slate-800 rounded-md"></div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="h-32 bg-slate-800 rounded-2xl border border-slate-700"
            ></div>
          ))}
        </div>
        <div className="h-[400px] bg-slate-800 rounded-2xl border border-slate-700"></div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[80vh] text-center p-6">
        <TrendingUp className="w-16 h-16 text-violet-500 mb-6" />
        <h1 className="text-3xl font-bold text-white mb-4 tracking-tight">
          Level Up Your Trading
        </h1>
        <p className="text-slate-400 max-w-md mb-8">
          Join thousands of traders who use data to improve their performance
          and master their emotions.
        </p>
        <a
          href="/account/signin"
          className="bg-violet-600 text-white px-8 py-3 rounded-xl font-semibold shadow-lg shadow-violet-600/20 hover:bg-violet-700 transition-all"
        >
          Get Started
        </a>
      </div>
    );
  }

  const { summary, equityCurve } = stats || { summary: {}, equityCurve: [] };
  const { insights = [] } = insightsData || {};
  const { alerts = [], unreadCount = 0 } = alertsData || {};
  const activeAlerts = alerts.filter((a) => !a.is_read);

  // Helper function to get insight styling based on type and sentiment
  const getInsightStyle = (insight) => {
    if (insight.sentiment === "positive" || insight.type === "success") {
      return {
        borderColor: "border-emerald-700/50",
        bgColor: "bg-emerald-900/20",
        iconColor: "text-emerald-500",
        icon: CheckCircle2,
        accentBg: "bg-emerald-500/10",
      };
    } else if (
      insight.sentiment === "negative" ||
      insight.type === "critical" ||
      insight.type === "warning"
    ) {
      return {
        borderColor: "border-rose-700/50",
        bgColor: "bg-rose-900/20",
        iconColor: "text-rose-500",
        icon: AlertTriangle,
        accentBg: "bg-rose-500/10",
      };
    } else {
      return {
        borderColor: "border-blue-700/50",
        bgColor: "bg-blue-900/20",
        iconColor: "text-blue-500",
        icon: Info,
        accentBg: "bg-blue-500/10",
      };
    }
  };

  const cards = [
    {
      title: "Total P&L",
      value: `$${summary.totalPnl?.toLocaleString() || "0.00"}`,
      icon: Activity,
      trend: summary.totalPnl >= 0 ? "positive" : "negative",
      color: "violet",
    },
    {
      title: "Win Rate",
      value: `${summary.winRate || 0}%`,
      icon: Target,
      trend: "neutral",
      color: "emerald",
    },
    {
      title: "Profit Factor",
      value: summary.profitFactor || "0.00",
      icon: Zap,
      trend: "neutral",
      color: "orange",
    },
    {
      title: "Avg R:R",
      value: summary.avgRr?.toFixed(2) || "0.00",
      icon: Activity,
      trend: "neutral",
      color: "blue",
    },
  ];

  return (
    <div className="p-6 md:p-8 space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-white tracking-tight">
            Performance Overview
          </h1>
          <p className="text-slate-400 mt-1">
            Track your progress and analyze your edge.
          </p>
        </div>
        <div className="flex gap-3">
          <a
            href="/settings"
            className="flex items-center justify-center gap-2 bg-slate-700 text-white px-4 py-3 rounded-xl font-semibold hover:bg-slate-600 transition-all relative"
          >
            <Bell className="w-5 h-5" />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs font-bold rounded-full w-5 h-5 flex items-center justify-center">
                {unreadCount}
              </span>
            )}
          </a>
          <a
            href="/entry"
            className="flex items-center justify-center gap-2 bg-violet-600 text-white px-6 py-3 rounded-xl font-semibold hover:bg-violet-700 transition-all shadow-lg shadow-violet-600/20"
          >
            <Plus className="w-5 h-5" />
            Log New Trade
          </a>
        </div>
      </div>

      {/* Active Alerts Section */}
      {activeAlerts.length > 0 && (
        <div className="bg-[#1E293B] p-6 rounded-2xl border border-amber-700/50">
          <div className="flex items-center gap-3 mb-4">
            <div className="p-2 rounded-lg bg-amber-500/10">
              <AlertTriangle className="w-6 h-6 text-amber-500" />
            </div>
            <div>
              <h3 className="text-xl font-bold text-white">Active Alerts</h3>
              <p className="text-slate-400 text-sm">
                {activeAlerts.length} pattern
                {activeAlerts.length !== 1 ? "s" : ""} detected
              </p>
            </div>
          </div>

          <div className="space-y-3">
            {activeAlerts.slice(0, 3).map((alert) => (
              <div
                key={alert.id}
                className={`p-4 rounded-xl border flex items-start justify-between ${
                  alert.severity === "critical"
                    ? "bg-red-900/20 border-red-700/50"
                    : "bg-amber-900/20 border-amber-700/50"
                }`}
              >
                <div className="flex-1">
                  <p className="text-white font-medium">{alert.message}</p>
                  {alert.details?.recommendation && (
                    <p className="text-sm text-slate-400 mt-2">
                      💡 {alert.details.recommendation}
                    </p>
                  )}
                </div>
                <button
                  onClick={() => dismissAlert(alert.id)}
                  className="ml-4 text-slate-400 hover:text-white transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            ))}
          </div>

          {activeAlerts.length > 3 && (
            <a
              href="/settings"
              className="mt-4 flex items-center justify-center gap-2 text-amber-400 font-medium hover:text-amber-300 transition-colors py-2"
            >
              View all {activeAlerts.length} alerts
              <ChevronRight className="w-4 h-4" />
            </a>
          )}
        </div>
      )}

      {/* Weekly Summary Section */}
      {weeklySummary?.summary && (
        <div className="bg-gradient-to-br from-indigo-900/40 to-purple-900/40 p-6 md:p-8 rounded-2xl border border-indigo-700/50">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-indigo-500/10">
                <BarChart3 className="w-6 h-6 text-indigo-400" />
              </div>
              <div>
                <h3 className="text-xl font-bold text-white">
                  This Week's Performance
                </h3>
                <p className="text-slate-400 text-sm">
                  {new Date(weeklySummary.weekStart).toLocaleDateString(
                    "en-US",
                    { month: "short", day: "numeric" },
                  )}{" "}
                  -{" "}
                  {new Date(weeklySummary.weekEnd).toLocaleDateString("en-US", {
                    month: "short",
                    day: "numeric",
                  })}
                </p>
              </div>
            </div>
            <button
              onClick={() => {
                // Open email preview in new window
                const win = window.open("", "_blank");
                win.document.write(weeklySummary.emailHTML);
                win.document.close();
              }}
              className="flex items-center gap-2 text-indigo-300 hover:text-indigo-200 transition-colors text-sm"
            >
              <Mail className="w-4 h-4" />
              Preview Email
            </button>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
            <div className="bg-black/20 p-4 rounded-lg border border-indigo-700/30">
              <p className="text-slate-400 text-xs uppercase tracking-wide mb-1">
                Trades
              </p>
              <p className="text-2xl font-bold text-white">
                {weeklySummary.summary.totalTrades}
              </p>
            </div>
            <div className="bg-black/20 p-4 rounded-lg border border-indigo-700/30">
              <p className="text-slate-400 text-xs uppercase tracking-wide mb-1">
                Win Rate
              </p>
              <p
                className={`text-2xl font-bold ${weeklySummary.summary.winRate >= 50 ? "text-green-400" : "text-red-400"}`}
              >
                {weeklySummary.summary.winRate.toFixed(0)}%
              </p>
            </div>
            <div className="bg-black/20 p-4 rounded-lg border border-indigo-700/30">
              <p className="text-slate-400 text-xs uppercase tracking-wide mb-1">
                Profit Factor
              </p>
              <p className="text-2xl font-bold text-white">
                {weeklySummary.summary.profitFactor.toFixed(2)}
              </p>
            </div>
            <div className="bg-black/20 p-4 rounded-lg border border-indigo-700/30">
              <p className="text-slate-400 text-xs uppercase tracking-wide mb-1">
                P&L
              </p>
              <p
                className={`text-2xl font-bold ${weeklySummary.summary.totalPnl >= 0 ? "text-green-400" : "text-red-400"}`}
              >
                {weeklySummary.summary.totalPnl >= 0 ? "+" : ""}
                {weeklySummary.summary.totalPnl.toFixed(2)}
              </p>
            </div>
          </div>

          <div className="bg-emerald-900/20 border border-emerald-700/30 rounded-lg p-4">
            <p className="text-emerald-300 text-sm font-medium mb-1">
              💡 Key Improvement
            </p>
            <p className="text-white">{weeklySummary.summary.recommendation}</p>
          </div>
        </div>
      )}

      {/* Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {cards.map((card, i) => (
          <div
            key={i}
            className="bg-[#1E293B] p-6 rounded-2xl border border-slate-800 hover:border-slate-700 transition-all group"
          >
            <div className="flex justify-between items-start mb-4">
              <div
                className={`p-3 rounded-xl bg-${card.color}-500/10 text-${card.color}-500 group-hover:scale-110 transition-transform`}
              >
                <card.icon className="w-6 h-6" />
              </div>
              {card.trend !== "neutral" && (
                <div
                  className={`flex items-center text-sm font-medium ${card.trend === "positive" ? "text-emerald-500" : "text-rose-500"}`}
                >
                  {card.trend === "positive" ? (
                    <TrendingUp className="w-4 h-4 mr-1" />
                  ) : (
                    <TrendingDown className="w-4 h-4 mr-1" />
                  )}
                </div>
              )}
            </div>
            <h3 className="text-sm font-medium text-slate-400 mb-1">
              {card.title}
            </h3>
            <p className="text-2xl font-bold text-white">{card.value}</p>
          </div>
        ))}
      </div>

      {/* AI Insights Section */}
      {insights.length > 0 && (
        <div className="bg-[#1E293B] p-6 md:p-8 rounded-2xl border border-slate-800">
          <div className="flex items-center gap-3 mb-6">
            <div className="p-2 rounded-lg bg-violet-500/10">
              <Brain className="w-6 h-6 text-violet-500" />
            </div>
            <div>
              <h3 className="text-xl font-bold text-white">AI Insights</h3>
              <p className="text-slate-400 text-sm">
                Automated pattern detection from your trading data
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {insights.map((insight, idx) => {
              const style = getInsightStyle(insight);
              const Icon = style.icon;

              return (
                <div
                  key={idx}
                  className={`p-5 rounded-xl border ${style.borderColor} ${style.bgColor} hover:scale-[1.02] transition-transform`}
                >
                  <div className="flex items-start gap-4">
                    <div
                      className={`p-3 rounded-lg ${style.accentBg} flex-shrink-0`}
                    >
                      <Icon className={`w-5 h-5 ${style.iconColor}`} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                          {insight.category}
                        </span>
                        {insight.impact === "high" && (
                          <span className="text-xs font-semibold text-violet-400 bg-violet-500/10 px-2 py-1 rounded-full">
                            High Impact
                          </span>
                        )}
                      </div>
                      <p className="text-white font-medium leading-relaxed">
                        {insight.message}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Equity Curve Chart */}
      <div className="bg-[#1E293B] p-6 md:p-8 rounded-2xl border border-slate-800">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h3 className="text-xl font-bold text-white">Equity Curve</h3>
            <p className="text-slate-400 text-sm mt-1">
              Cumulative growth over time
            </p>
          </div>
          <div className="flex items-center gap-2 text-sm font-medium text-slate-400 bg-slate-800/50 px-4 py-2 rounded-lg">
            <Calendar className="w-4 h-4" />
            All Time
          </div>
        </div>

        <div className="h-[400px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={equityCurve}>
              <defs>
                <linearGradient id="colorPnl" x1="0" y1="0" x2="0" y2="100%">
                  <stop offset="5%" stopColor="#8B5CF6" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#8B5CF6" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid
                strokeDasharray="3 3"
                stroke="#334155"
                vertical={false}
              />
              <XAxis
                dataKey="trade_date"
                stroke="#64748b"
                fontSize={12}
                tickFormatter={(date) =>
                  new Date(date).toLocaleDateString(undefined, {
                    month: "short",
                    day: "numeric",
                  })
                }
              />
              <YAxis
                stroke="#64748b"
                fontSize={12}
                tickFormatter={(value) => `$${value}`}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: "#1e293b",
                  border: "1px solid #334155",
                  borderRadius: "12px",
                }}
                itemStyle={{ color: "#fff" }}
                labelStyle={{ color: "#94a3b8" }}
                labelFormatter={(date) =>
                  new Date(date).toLocaleDateString(undefined, {
                    dateStyle: "long",
                  })
                }
              />
              <Area
                type="monotone"
                dataKey="cumulative_pnl"
                stroke="#8B5CF6"
                strokeWidth={3}
                fillOpacity={1}
                fill="url(#colorPnl)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Bottom Sections */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Quick Actions / Recent activity */}
        <div className="bg-[#1E293B] p-6 rounded-2xl border border-slate-800">
          <h3 className="text-xl font-bold text-white mb-6">Recent Insights</h3>
          <div className="space-y-4">
            {stats.setupStats?.length > 0 ? (
              stats.setupStats.slice(0, 3).map((setup, i) => (
                <div
                  key={i}
                  className="flex items-center justify-between p-4 bg-slate-800/30 rounded-xl border border-slate-700/50"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-violet-500/10 flex items-center justify-center text-violet-500">
                      <Zap className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="font-semibold text-white">
                        {setup.setup_type}
                      </p>
                      <p className="text-xs text-slate-400">
                        {setup.trades} trades logged
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p
                      className={`font-bold ${setup.win_rate >= 50 ? "text-emerald-500" : "text-rose-500"}`}
                    >
                      {parseFloat(setup.win_rate).toFixed(1)}% WR
                    </p>
                  </div>
                </div>
              ))
            ) : (
              <p className="text-slate-400 text-center py-8 italic">
                No setup data yet. Log more trades to see insights.
              </p>
            )}
          </div>
          <a
            href="/analytics"
            className="mt-6 flex items-center justify-center gap-2 text-violet-400 font-medium hover:text-violet-300 transition-colors py-2"
          >
            View full breakdown
            <ChevronRight className="w-4 h-4" />
          </a>
        </div>

        {/* Next Step */}
        <div className="bg-gradient-to-br from-violet-600 to-indigo-700 p-8 rounded-2xl flex flex-col justify-between text-white overflow-hidden relative">
          <div className="relative z-10">
            <h3 className="text-2xl font-bold mb-2">Master Your Emotions</h3>
            <p className="text-violet-100 max-w-xs">
              Tracking your mental state is the key to psychological edge. Are
              you revenge trading?
            </p>
          </div>
          <button className="relative z-10 self-start mt-8 bg-white text-violet-600 px-6 py-2 rounded-xl font-bold hover:bg-violet-50 transition-all shadow-xl">
            Explore Psychology
          </button>
          <Activity className="absolute -bottom-10 -right-10 w-48 h-48 text-white/10 rotate-12" />
        </div>
      </div>
    </div>
  );
}
