import sql from "@/app/api/utils/sql";
import { auth } from "@/auth";

// Insight generation utilities
function generateInsights(trades) {
  const insights = [];

  if (trades.length === 0) {
    return insights;
  }

  // 1. Win Rate by Session Analysis
  const sessionStats = analyzeByDimension(trades, "market_session");
  const sessionInsight = findBestWorstPerformance(sessionStats, "session");
  if (sessionInsight) insights.push(sessionInsight);

  // 2. Win Rate by Setup Type
  const setupStats = analyzeByDimension(trades, "setup_type");
  const setupInsight = findBestWorstPerformance(setupStats, "setup");
  if (setupInsight) insights.push(setupInsight);

  // 3. Emotional State Impact
  const emotionalStats = analyzeByDimension(trades, "emotional_state");
  const emotionalInsight = analyzeEmotionalImpact(emotionalStats);
  if (emotionalInsight) insights.push(emotionalInsight);

  // 4. Consecutive Win/Loss Patterns
  const streakInsight = analyzeStreakBehavior(trades);
  if (streakInsight) insights.push(streakInsight);

  // 5. R:R Ratio Analysis
  const rrInsight = analyzeRiskReward(trades);
  if (rrInsight) insights.push(rrInsight);

  // 6. Time of Day Analysis
  const timeInsight = analyzeTimeOfDay(trades);
  if (timeInsight) insights.push(timeInsight);

  // 7. Position Sizing Patterns
  const positionSizeInsight = analyzePositionSizing(trades);
  if (positionSizeInsight) insights.push(positionSizeInsight);

  // 8. Overall Performance Summary
  const summaryInsight = generatePerformanceSummary(trades);
  if (summaryInsight) insights.push(summaryInsight);

  return insights;
}

// Analyze performance by any dimension (session, setup, emotion)
function analyzeByDimension(trades, field) {
  const stats = {};

  trades.forEach((trade) => {
    const key = trade[field] || "Unknown";
    if (!stats[key]) {
      stats[key] = { wins: 0, losses: 0, total: 0, pnl: 0 };
    }

    stats[key].total++;
    stats[key].pnl += parseFloat(trade.pnl || 0);

    if (trade.outcome === "Win") {
      stats[key].wins++;
    } else if (trade.outcome === "Loss") {
      stats[key].losses++;
    }
  });

  // Calculate win rates
  Object.keys(stats).forEach((key) => {
    const s = stats[key];
    s.winRate = s.total > 0 ? (s.wins / s.total) * 100 : 0;
    s.avgPnl = s.total > 0 ? s.pnl / s.total : 0;
  });

  return stats;
}

// Find best and worst performing categories
function findBestWorstPerformance(stats, dimension) {
  const keys = Object.keys(stats).filter(
    (k) => k !== "Unknown" && stats[k].total >= 3,
  );

  if (keys.length < 2) return null;

  let best = keys[0];
  let worst = keys[0];

  keys.forEach((key) => {
    if (stats[key].winRate > stats[best].winRate) best = key;
    if (stats[key].winRate < stats[worst].winRate) worst = key;
  });

  const diff = stats[best].winRate - stats[worst].winRate;

  if (diff < 15) return null; // Only show if significant difference

  return {
    type: diff > 30 ? "critical" : "important",
    category:
      dimension === "session" ? "Session Performance" : "Setup Performance",
    message: `Your win rate is ${stats[best].winRate.toFixed(0)}% during ${best} but only ${stats[worst].winRate.toFixed(0)}% during ${worst}.`,
    impact: diff > 30 ? "high" : "medium",
    sentiment: "neutral",
    metric: {
      best: { name: best, winRate: stats[best].winRate },
      worst: { name: worst, winRate: stats[worst].winRate },
    },
  };
}

// Analyze emotional state impact
function analyzeEmotionalImpact(emotionalStats) {
  const emotions = Object.keys(emotionalStats).filter(
    (e) => e !== "Unknown" && emotionalStats[e].total >= 3,
  );

  if (emotions.length === 0) return null;

  // Find worst performing emotional state
  let worstEmotion = emotions[0];
  emotions.forEach((emotion) => {
    if (
      emotionalStats[emotion].winRate < emotionalStats[worstEmotion].winRate
    ) {
      worstEmotion = emotion;
    }
  });

  // Check if it's significantly underperforming
  const avgWinRate =
    emotions.reduce((sum, e) => sum + emotionalStats[e].winRate, 0) /
    emotions.length;
  const underperformance = avgWinRate - emotionalStats[worstEmotion].winRate;

  if (underperformance < 10) return null;

  const isBadEmotion = ["FOMO", "Revenge", "Hesitant", "Anxious"].includes(
    worstEmotion,
  );

  return {
    type: underperformance > 25 ? "critical" : "warning",
    category: "Emotional State",
    message: `Trades tagged "${worstEmotion}" have a ${underperformance.toFixed(0)}% lower win rate than your average.`,
    impact: "high",
    sentiment: "negative",
    metric: {
      emotion: worstEmotion,
      winRate: emotionalStats[worstEmotion].winRate,
      avgWinRate: avgWinRate,
      count: emotionalStats[worstEmotion].total,
    },
  };
}

// Analyze behavior after consecutive wins/losses
function analyzeStreakBehavior(trades) {
  if (trades.length < 10) return null;

  // Sort by date
  const sorted = [...trades].sort(
    (a, b) => new Date(a.trade_date) - new Date(b.trade_date),
  );

  let afterWinStreak = { count: 0, wins: 0, avgSize: 0 };
  let afterLossStreak = { count: 0, wins: 0, avgSize: 0 };
  let normalTrades = { count: 0, avgSize: 0 };

  for (let i = 2; i < sorted.length; i++) {
    const prev1 = sorted[i - 1];
    const prev2 = sorted[i - 2];
    const current = sorted[i];

    // Check for 2 consecutive wins
    if (prev1.outcome === "Win" && prev2.outcome === "Win") {
      afterWinStreak.count++;
      afterWinStreak.avgSize += parseFloat(current.position_size || 0);
      if (current.outcome === "Win") afterWinStreak.wins++;
    }
    // Check for 2 consecutive losses
    else if (prev1.outcome === "Loss" && prev2.outcome === "Loss") {
      afterLossStreak.count++;
      afterLossStreak.avgSize += parseFloat(current.position_size || 0);
      if (current.outcome === "Win") afterLossStreak.wins++;
    } else {
      normalTrades.count++;
      normalTrades.avgSize += parseFloat(current.position_size || 0);
    }
  }

  if (afterLossStreak.count < 3) return null;

  afterLossStreak.avgSize /= afterLossStreak.count;
  normalTrades.avgSize /= normalTrades.count;

  // Check if position size increases after losses (revenge trading)
  const sizeIncrease =
    ((afterLossStreak.avgSize - normalTrades.avgSize) / normalTrades.avgSize) *
    100;

  if (sizeIncrease > 15) {
    return {
      type: "critical",
      category: "Risk Management",
      message: `You tend to increase position size by ${sizeIncrease.toFixed(0)}% after 2 consecutive losses.`,
      impact: "high",
      sentiment: "negative",
      metric: {
        avgSizeAfterLoss: afterLossStreak.avgSize,
        normalSize: normalTrades.avgSize,
        increase: sizeIncrease,
        occurrences: afterLossStreak.count,
      },
    };
  }

  return null;
}

// Analyze R:R ratio on wins vs losses
function analyzeRiskReward(trades) {
  const wins = trades.filter((t) => t.outcome === "Win" && t.rr_ratio);
  const losses = trades.filter((t) => t.outcome === "Loss" && t.rr_ratio);

  if (wins.length < 5 || losses.length < 3) return null;

  const avgRRWins =
    wins.reduce((sum, t) => sum + parseFloat(t.rr_ratio), 0) / wins.length;
  const avgRRLosses =
    losses.reduce((sum, t) => sum + Math.abs(parseFloat(t.rr_ratio)), 0) /
    losses.length;

  if (avgRRWins < 2) {
    return {
      type: "warning",
      category: "Risk/Reward",
      message: `Your average R:R on winning trades is only ${avgRRWins.toFixed(1)}. Aim for 2:1 or higher.`,
      impact: "medium",
      sentiment: "negative",
      metric: {
        avgRRWins: avgRRWins,
        target: 2.0,
      },
    };
  }

  if (avgRRWins >= 2.5) {
    return {
      type: "success",
      category: "Risk/Reward",
      message: `Excellent! Your average R:R on winning trades is ${avgRRWins.toFixed(1)}.`,
      impact: "medium",
      sentiment: "positive",
      metric: {
        avgRRWins: avgRRWins,
      },
    };
  }

  return null;
}

// Analyze time of day patterns
function analyzeTimeOfDay(trades) {
  const tradesWithTime = trades.filter((t) => t.trade_date);

  if (tradesWithTime.length < 10) return null;

  const hourStats = {};

  tradesWithTime.forEach((trade) => {
    const hour = new Date(trade.trade_date).getUTCHours();
    if (!hourStats[hour]) {
      hourStats[hour] = { wins: 0, total: 0, pnl: 0 };
    }
    hourStats[hour].total++;
    hourStats[hour].pnl += parseFloat(trade.pnl || 0);
    if (trade.outcome === "Win") hourStats[hour].wins++;
  });

  // Find most profitable hour with at least 3 trades
  let bestHour = null;
  let bestPnl = -Infinity;

  Object.keys(hourStats).forEach((hour) => {
    if (hourStats[hour].total >= 3 && hourStats[hour].pnl > bestPnl) {
      bestPnl = hourStats[hour].pnl;
      bestHour = hour;
    }
  });

  if (!bestHour) return null;

  const winRate = (hourStats[bestHour].wins / hourStats[bestHour].total) * 100;

  return {
    type: "insight",
    category: "Timing",
    message: `Your most profitable trading occurs around ${bestHour}:00 UTC with ${winRate.toFixed(0)}% win rate.`,
    impact: "medium",
    sentiment: "positive",
    metric: {
      hour: bestHour,
      winRate: winRate,
      totalPnl: bestPnl,
      tradeCount: hourStats[bestHour].total,
    },
  };
}

// Analyze position sizing consistency
function analyzePositionSizing(trades) {
  const tradesWithSize = trades.filter(
    (t) => t.position_size && t.position_size > 0,
  );

  if (tradesWithSize.length < 5) return null;

  const sizes = tradesWithSize.map((t) => parseFloat(t.position_size));
  const avgSize = sizes.reduce((a, b) => a + b, 0) / sizes.length;
  const variance =
    sizes.reduce((sum, size) => sum + Math.pow(size - avgSize, 2), 0) /
    sizes.length;
  const stdDev = Math.sqrt(variance);
  const coefficientOfVariation = (stdDev / avgSize) * 100;

  if (coefficientOfVariation > 50) {
    return {
      type: "warning",
      category: "Position Sizing",
      message: `Your position sizes vary significantly (${coefficientOfVariation.toFixed(0)}% deviation). Consider more consistency.`,
      impact: "medium",
      sentiment: "negative",
      metric: {
        avgSize: avgSize,
        variation: coefficientOfVariation,
      },
    };
  }

  return null;
}

// Generate overall performance summary
function generatePerformanceSummary(trades) {
  const wins = trades.filter((t) => t.outcome === "Win").length;
  const losses = trades.filter((t) => t.outcome === "Loss").length;
  const winRate = trades.length > 0 ? (wins / trades.length) * 100 : 0;
  const totalPnl = trades.reduce((sum, t) => sum + parseFloat(t.pnl || 0), 0);

  if (trades.length < 10) {
    return {
      type: "info",
      category: "Getting Started",
      message: `You've logged ${trades.length} trades. Keep building your dataset for better insights.`,
      impact: "low",
      sentiment: "neutral",
      metric: {
        tradeCount: trades.length,
      },
    };
  }

  if (winRate >= 60 && totalPnl > 0) {
    return {
      type: "success",
      category: "Performance",
      message: `Strong performance! ${winRate.toFixed(0)}% win rate across ${trades.length} trades.`,
      impact: "high",
      sentiment: "positive",
      metric: {
        winRate: winRate,
        totalPnl: totalPnl,
        tradeCount: trades.length,
      },
    };
  }

  if (winRate < 45 || totalPnl < 0) {
    return {
      type: "critical",
      category: "Performance",
      message: `Current win rate is ${winRate.toFixed(0)}%. Review your strategy and risk management.`,
      impact: "high",
      sentiment: "negative",
      metric: {
        winRate: winRate,
        totalPnl: totalPnl,
        tradeCount: trades.length,
      },
    };
  }

  return null;
}

export async function GET(request) {
  try {
    const session = await auth();

    if (!session?.user?.id) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Fetch all trades for the user
    const trades = await sql`
      SELECT *
      FROM trades
      WHERE user_id = ${session.user.id}
      ORDER BY trade_date DESC
    `;

    // Generate insights
    const insights = generateInsights(trades);

    return Response.json({ insights, tradeCount: trades.length });
  } catch (error) {
    console.error("Error generating insights:", error);
    return Response.json(
      { error: "Failed to generate insights" },
      { status: 500 },
    );
  }
}
