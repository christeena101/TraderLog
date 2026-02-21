import sql from "@/app/api/utils/sql";
import { auth } from "@/auth";

// Evaluate trading data and create alerts based on user preferences
async function evaluateAlerts(userId, preferences) {
  const alerts = [];

  // Fetch recent trades (last 7 days)
  const recentTrades = await sql`
    SELECT *
    FROM trades
    WHERE user_id = ${userId}
      AND trade_date >= NOW() - INTERVAL '7 days'
    ORDER BY trade_date DESC
  `;

  if (recentTrades.length === 0) {
    return alerts;
  }

  // 1. Check for position size increase after losses
  if (preferences.alert_position_size_increase) {
    const sorted = [...recentTrades].sort(
      (a, b) => new Date(a.trade_date) - new Date(b.trade_date),
    );
    let occurrences = 0;
    let totalIncrease = 0;

    for (let i = 2; i < sorted.length; i++) {
      const prev1 = sorted[i - 1];
      const prev2 = sorted[i - 2];
      const current = sorted[i];

      if (prev1.outcome === "Loss" && prev2.outcome === "Loss") {
        const prevSize = parseFloat(prev1.position_size || 0);
        const currSize = parseFloat(current.position_size || 0);

        if (prevSize > 0 && currSize > prevSize) {
          const increase = ((currSize - prevSize) / prevSize) * 100;
          occurrences++;
          totalIncrease += increase;
        }
      }
    }

    if (occurrences >= 2) {
      const avgIncrease = totalIncrease / occurrences;
      alerts.push({
        type: "position_size_increase",
        severity: "critical",
        message: `⚠️ Revenge trading detected: Position size increased by ${avgIncrease.toFixed(0)}% after consecutive losses (${occurrences} times this week).`,
        details: {
          occurrences,
          avgIncrease,
          recommendation:
            "Maintain consistent position sizing regardless of previous outcomes.",
        },
      });
    }
  }

  // 2. Check for FOMO underperformance
  if (preferences.alert_fomo_underperformance) {
    const fomoTrades = recentTrades.filter((t) => t.emotional_state === "FOMO");
    const allWinRate =
      recentTrades.length > 0
        ? (recentTrades.filter((t) => t.outcome === "Win").length /
            recentTrades.length) *
          100
        : 0;

    if (fomoTrades.length >= 3) {
      const fomoWinRate =
        (fomoTrades.filter((t) => t.outcome === "Win").length /
          fomoTrades.length) *
        100;
      const underperformance = allWinRate - fomoWinRate;

      if (underperformance > 20) {
        alerts.push({
          type: "fomo_underperformance",
          severity: "warning",
          message: `🚨 FOMO trades are ${underperformance.toFixed(0)}% below your baseline win rate (${fomoTrades.length} trades).`,
          details: {
            fomoWinRate,
            baselineWinRate: allWinRate,
            fomoCount: fomoTrades.length,
            recommendation:
              "Avoid impulsive entries. Wait for confirmed setups.",
          },
        });
      }
    }
  }

  // 3. Check for low weekly win rate
  if (preferences.alert_low_win_rate) {
    const wins = recentTrades.filter((t) => t.outcome === "Win").length;
    const winRate =
      recentTrades.length > 0 ? (wins / recentTrades.length) * 100 : 0;

    if (recentTrades.length >= 5 && winRate < 40) {
      alerts.push({
        type: "low_win_rate",
        severity: "critical",
        message: `📉 Weekly win rate has dropped to ${winRate.toFixed(0)}% (${wins}/${recentTrades.length} trades).`,
        details: {
          winRate,
          tradeCount: recentTrades.length,
          recommendation:
            "Pause trading and review your recent entries. Focus on quality over quantity.",
        },
      });
    }
  }

  // 4. Check for low R:R ratio
  if (preferences.alert_low_rr_ratio) {
    const tradesWithRR = recentTrades.filter(
      (t) => t.rr_ratio && Math.abs(parseFloat(t.rr_ratio)) > 0,
    );

    if (tradesWithRR.length >= 5) {
      const avgRR =
        tradesWithRR.reduce((sum, t) => sum + parseFloat(t.rr_ratio || 0), 0) /
        tradesWithRR.length;

      if (avgRR < 1.5) {
        alerts.push({
          type: "low_rr_ratio",
          severity: "warning",
          message: `⚖️ Average R:R ratio has dropped to ${avgRR.toFixed(2)} (target: 2.0+).`,
          details: {
            avgRR,
            target: 2.0,
            recommendation:
              "Aim for at least 2:1 reward-to-risk on every trade. Let winners run longer.",
          },
        });
      }
    }
  }

  return alerts;
}

export async function POST(request) {
  try {
    const session = await auth();

    if (!session?.user?.id) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Get user preferences
    let preferences = await sql`
      SELECT *
      FROM user_alert_preferences
      WHERE user_id = ${session.user.id}
    `;

    // Create default preferences if none exist
    if (preferences.length === 0) {
      await sql`
        INSERT INTO user_alert_preferences (user_id)
        VALUES (${session.user.id})
      `;

      preferences = await sql`
        SELECT *
        FROM user_alert_preferences
        WHERE user_id = ${session.user.id}
      `;
    }

    const prefs = preferences[0];

    // Evaluate and generate alerts
    const newAlerts = await evaluateAlerts(session.user.id, prefs);

    // Check which alerts are already active (created within last 24 hours)
    const existingAlerts = await sql`
      SELECT alert_type
      FROM active_alerts
      WHERE user_id = ${session.user.id}
        AND created_at >= NOW() - INTERVAL '24 hours'
    `;

    const existingTypes = new Set(existingAlerts.map((a) => a.alert_type));

    // Insert only new alerts
    const alertsToInsert = newAlerts.filter(
      (alert) => !existingTypes.has(alert.type),
    );

    for (const alert of alertsToInsert) {
      await sql`
        INSERT INTO active_alerts (user_id, alert_type, severity, message, details)
        VALUES (${session.user.id}, ${alert.type}, ${alert.severity}, ${alert.message}, ${JSON.stringify(alert.details)})
      `;
    }

    return Response.json({
      alertsCreated: alertsToInsert.length,
      alerts: alertsToInsert,
    });
  } catch (error) {
    console.error("Error evaluating alerts:", error);
    return Response.json(
      { error: "Failed to evaluate alerts" },
      { status: 500 },
    );
  }
}
