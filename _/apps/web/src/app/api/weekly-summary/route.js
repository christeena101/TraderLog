import sql from "@/app/api/utils/sql";
import { auth } from "@/auth";

// Generate weekly summary for a specific week
function generateWeeklySummary(trades, weekStart, weekEnd) {
  if (trades.length === 0) {
    return null;
  }

  // Basic metrics
  const totalTrades = trades.length;
  const wins = trades.filter((t) => t.outcome === "Win").length;
  const losses = trades.filter((t) => t.outcome === "Loss").length;
  const winRate = totalTrades > 0 ? (wins / totalTrades) * 100 : 0;

  // P&L calculations
  const totalPnl = trades.reduce((sum, t) => sum + parseFloat(t.pnl || 0), 0);
  const grossProfit = trades
    .filter((t) => t.outcome === "Win")
    .reduce((sum, t) => sum + parseFloat(t.pnl || 0), 0);
  const grossLoss = Math.abs(
    trades
      .filter((t) => t.outcome === "Loss")
      .reduce((sum, t) => sum + parseFloat(t.pnl || 0), 0),
  );

  const profitFactor =
    grossLoss > 0 ? grossProfit / grossLoss : grossProfit > 0 ? 999 : 0;

  // Setup analysis
  const setupStats = {};
  trades.forEach((trade) => {
    const setup = trade.setup_type || "Unknown";
    if (!setupStats[setup]) {
      setupStats[setup] = { wins: 0, total: 0, pnl: 0 };
    }
    setupStats[setup].total++;
    setupStats[setup].pnl += parseFloat(trade.pnl || 0);
    if (trade.outcome === "Win") setupStats[setup].wins++;
  });

  // Find best and worst setups
  let bestSetup = null;
  let worstSetup = null;
  let bestPnl = -Infinity;
  let worstPnl = Infinity;

  Object.keys(setupStats).forEach((setup) => {
    if (setup !== "Unknown" && setupStats[setup].total >= 2) {
      if (setupStats[setup].pnl > bestPnl) {
        bestPnl = setupStats[setup].pnl;
        bestSetup = setup;
      }
      if (setupStats[setup].pnl < worstPnl) {
        worstPnl = setupStats[setup].pnl;
        worstSetup = setup;
      }
    }
  });

  // Emotional analysis
  const emotionalStats = {};
  trades.forEach((trade) => {
    const emotion = trade.emotional_state || "Unknown";
    if (!emotionalStats[emotion]) {
      emotionalStats[emotion] = { wins: 0, total: 0, pnl: 0 };
    }
    emotionalStats[emotion].total++;
    emotionalStats[emotion].pnl += parseFloat(trade.pnl || 0);
    if (trade.outcome === "Win") emotionalStats[emotion].wins++;
  });

  // Find most problematic emotion
  let worstEmotion = null;
  let worstEmotionWinRate = 100;
  Object.keys(emotionalStats).forEach((emotion) => {
    if (emotion !== "Unknown" && emotionalStats[emotion].total >= 2) {
      const wr =
        (emotionalStats[emotion].wins / emotionalStats[emotion].total) * 100;
      if (wr < worstEmotionWinRate) {
        worstEmotionWinRate = wr;
        worstEmotion = emotion;
      }
    }
  });

  // Biggest mistake pattern
  let biggestMistake = null;

  // Check for FOMO trades
  if (emotionalStats["FOMO"] && emotionalStats["FOMO"].total >= 2) {
    const fomoWinRate =
      (emotionalStats["FOMO"].wins / emotionalStats["FOMO"].total) * 100;
    if (fomoWinRate < winRate - 15) {
      biggestMistake = `FOMO trades (${emotionalStats["FOMO"].total} trades) underperformed by ${(winRate - fomoWinRate).toFixed(0)}%`;
    }
  }

  // Check for revenge trading (position size increase after losses)
  const sorted = [...trades].sort(
    (a, b) => new Date(a.trade_date) - new Date(b.trade_date),
  );
  let afterLossCount = 0;
  let afterLossSizeIncrease = 0;

  for (let i = 2; i < sorted.length; i++) {
    if (sorted[i - 1].outcome === "Loss" && sorted[i - 2].outcome === "Loss") {
      const prevSize = parseFloat(sorted[i - 1].position_size || 0);
      const currSize = parseFloat(sorted[i].position_size || 0);
      if (prevSize > 0 && currSize > prevSize) {
        afterLossCount++;
        afterLossSizeIncrease += ((currSize - prevSize) / prevSize) * 100;
      }
    }
  }

  if (afterLossCount >= 2 && !biggestMistake) {
    const avgIncrease = afterLossSizeIncrease / afterLossCount;
    biggestMistake = `Position size increased by ${avgIncrease.toFixed(0)}% after consecutive losses (${afterLossCount} occurrences)`;
  }

  // Check for poor R:R
  const tradesWithRR = trades.filter((t) => t.rr_ratio);
  if (tradesWithRR.length >= 3 && !biggestMistake) {
    const avgRR =
      tradesWithRR.reduce((sum, t) => sum + parseFloat(t.rr_ratio || 0), 0) /
      tradesWithRR.length;
    if (avgRR < 1.5) {
      biggestMistake = `Average R:R ratio of ${avgRR.toFixed(1)} is below the recommended 2:1`;
    }
  }

  if (!biggestMistake && worstSetup && setupStats[worstSetup].total >= 3) {
    const wsWinRate =
      (setupStats[worstSetup].wins / setupStats[worstSetup].total) * 100;
    if (wsWinRate < 40) {
      biggestMistake = `${worstSetup} setup has only ${wsWinRate.toFixed(0)}% win rate (${setupStats[worstSetup].total} trades)`;
    }
  }

  // Key improvement recommendation
  let recommendation = null;

  if (winRate < 45) {
    recommendation =
      "Focus on quality over quantity. Review your entry criteria and only take A+ setups.";
  } else if (profitFactor < 1.5) {
    recommendation =
      "Your win rate is decent, but losses are too large. Tighten stop losses and let winners run.";
  } else if (bestSetup && setupStats[bestSetup].total >= 3) {
    const bestWinRate =
      (setupStats[bestSetup].wins / setupStats[bestSetup].total) * 100;
    if (bestWinRate > 65) {
      recommendation = `Double down on ${bestSetup} setups - they show ${bestWinRate.toFixed(0)}% win rate. Look for more opportunities.`;
    }
  } else if (worstEmotion && emotionalStats[worstEmotion].total >= 3) {
    recommendation = `Avoid trading when feeling ${worstEmotion}. These trades have a ${worstEmotionWinRate.toFixed(0)}% win rate.`;
  } else if (totalTrades > 25) {
    recommendation =
      "You're overtrading. Reduce trade frequency and focus on the best 2-3 setups per week.";
  } else if (totalTrades < 5) {
    recommendation =
      "More data needed. Aim for 5-10 quality trades per week to build a reliable track record.";
  } else {
    recommendation =
      "Maintain consistent position sizing and stick to your proven setups.";
  }

  return {
    weekStart,
    weekEnd,
    totalTrades,
    winRate,
    profitFactor,
    totalPnl,
    bestSetup: bestSetup || "N/A",
    worstSetup: worstSetup || "N/A",
    biggestMistake: biggestMistake || "No major patterns detected",
    recommendation,
    detailedStats: {
      wins,
      losses,
      grossProfit,
      grossLoss,
      setupStats,
      emotionalStats,
      worstEmotion,
    },
  };
}

// Generate HTML email template
function generateEmailHTML(summary) {
  const weekStartStr = new Date(summary.weekStart).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });
  const weekEndStr = new Date(summary.weekEnd).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });

  const pnlColor = summary.totalPnl >= 0 ? "#10b981" : "#ef4444";
  const winRateColor =
    summary.winRate >= 50
      ? "#10b981"
      : summary.winRate >= 40
        ? "#f59e0b"
        : "#ef4444";

  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Weekly Trading Summary</title>
</head>
<body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; background-color: #0a0a0a;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #0a0a0a;">
    <tr>
      <td align="center" style="padding: 40px 20px;">
        <table width="600" cellpadding="0" cellspacing="0" style="background-color: #1a1a1a; border-radius: 12px; overflow: hidden;">
          
          <!-- Header -->
          <tr>
            <td style="background: linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%); padding: 32px; text-align: center;">
              <h1 style="margin: 0; color: white; font-size: 28px; font-weight: 700;">📊 Weekly Trading Summary</h1>
              <p style="margin: 8px 0 0 0; color: rgba(255,255,255,0.9); font-size: 16px;">${weekStartStr} - ${weekEndStr}</p>
            </td>
          </tr>

          <!-- Key Metrics -->
          <tr>
            <td style="padding: 32px;">
              <table width="100%" cellpadding="0" cellspacing="0">
                <tr>
                  <td width="50%" style="padding: 16px; background-color: #262626; border-radius: 8px;">
                    <p style="margin: 0; color: #9ca3af; font-size: 12px; text-transform: uppercase; letter-spacing: 0.5px;">Total Trades</p>
                    <p style="margin: 8px 0 0 0; color: white; font-size: 32px; font-weight: 700;">${summary.totalTrades}</p>
                  </td>
                  <td width="16"></td>
                  <td width="50%" style="padding: 16px; background-color: #262626; border-radius: 8px;">
                    <p style="margin: 0; color: #9ca3af; font-size: 12px; text-transform: uppercase; letter-spacing: 0.5px;">Win Rate</p>
                    <p style="margin: 8px 0 0 0; color: ${winRateColor}; font-size: 32px; font-weight: 700;">${summary.winRate.toFixed(1)}%</p>
                  </td>
                </tr>
              </table>

              <table width="100%" cellpadding="0" cellspacing="0" style="margin-top: 16px;">
                <tr>
                  <td width="50%" style="padding: 16px; background-color: #262626; border-radius: 8px;">
                    <p style="margin: 0; color: #9ca3af; font-size: 12px; text-transform: uppercase; letter-spacing: 0.5px;">Profit Factor</p>
                    <p style="margin: 8px 0 0 0; color: white; font-size: 32px; font-weight: 700;">${summary.profitFactor.toFixed(2)}</p>
                  </td>
                  <td width="16"></td>
                  <td width="50%" style="padding: 16px; background-color: #262626; border-radius: 8px;">
                    <p style="margin: 0; color: #9ca3af; font-size: 12px; text-transform: uppercase; letter-spacing: 0.5px;">Total P&L</p>
                    <p style="margin: 8px 0 0 0; color: ${pnlColor}; font-size: 32px; font-weight: 700;">${summary.totalPnl >= 0 ? "+" : ""}${summary.totalPnl.toFixed(2)}</p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Setup Performance -->
          <tr>
            <td style="padding: 0 32px 32px 32px;">
              <div style="background-color: #262626; border-radius: 8px; padding: 20px;">
                <h3 style="margin: 0 0 16px 0; color: white; font-size: 18px; font-weight: 600;">Setup Performance</h3>
                <table width="100%" cellpadding="0" cellspacing="0">
                  <tr>
                    <td style="padding: 8px 0; border-bottom: 1px solid #3a3a3a;">
                      <p style="margin: 0; color: #9ca3af; font-size: 13px;">Best Performing</p>
                      <p style="margin: 4px 0 0 0; color: #10b981; font-size: 16px; font-weight: 600;">${summary.bestSetup}</p>
                    </td>
                  </tr>
                  <tr>
                    <td style="padding: 8px 0;">
                      <p style="margin: 0; color: #9ca3af; font-size: 13px;">Worst Performing</p>
                      <p style="margin: 4px 0 0 0; color: #ef4444; font-size: 16px; font-weight: 600;">${summary.worstSetup}</p>
                    </td>
                  </tr>
                </table>
              </div>
            </td>
          </tr>

          <!-- Biggest Mistake -->
          <tr>
            <td style="padding: 0 32px 32px 32px;">
              <div style="background-color: #7c2d12; border-left: 4px solid #ef4444; border-radius: 8px; padding: 20px;">
                <h3 style="margin: 0 0 8px 0; color: #fca5a5; font-size: 14px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.5px;">⚠️ Pattern Detected</h3>
                <p style="margin: 0; color: white; font-size: 15px; line-height: 1.6;">${summary.biggestMistake}</p>
              </div>
            </td>
          </tr>

          <!-- Recommendation -->
          <tr>
            <td style="padding: 0 32px 32px 32px;">
              <div style="background-color: #064e3b; border-left: 4px solid #10b981; border-radius: 8px; padding: 20px;">
                <h3 style="margin: 0 0 8px 0; color: #6ee7b7; font-size: 14px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.5px;">💡 Key Improvement</h3>
                <p style="margin: 0; color: white; font-size: 15px; line-height: 1.6;">${summary.recommendation}</p>
              </div>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="padding: 24px 32px; background-color: #262626; text-align: center;">
              <p style="margin: 0; color: #9ca3af; font-size: 13px;">TradeLog - Your Trading Journal</p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>
  `.trim();
}

export async function GET(request) {
  try {
    const session = await auth();

    if (!session?.user?.id) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const weekOffset = parseInt(searchParams.get("weekOffset") || "0");

    // Calculate week start and end
    const now = new Date();
    const dayOfWeek = now.getUTCDay();
    const daysToMonday = (dayOfWeek === 0 ? -6 : 1) - dayOfWeek;

    const weekStart = new Date(now);
    weekStart.setUTCDate(now.getUTCDate() + daysToMonday - weekOffset * 7);
    weekStart.setUTCHours(0, 0, 0, 0);

    const weekEnd = new Date(weekStart);
    weekEnd.setUTCDate(weekStart.getUTCDate() + 6);
    weekEnd.setUTCHours(23, 59, 59, 999);

    // Fetch trades for the week
    const trades = await sql`
      SELECT *
      FROM trades
      WHERE user_id = ${session.user.id}
        AND trade_date >= ${weekStart.toISOString()}
        AND trade_date <= ${weekEnd.toISOString()}
      ORDER BY trade_date ASC
    `;

    if (trades.length === 0) {
      return Response.json({
        summary: null,
        message: "No trades found for this week",
      });
    }

    // Generate summary
    const summary = generateWeeklySummary(trades, weekStart, weekEnd);

    // Store in database
    await sql`
      INSERT INTO weekly_summaries 
        (user_id, week_start, week_end, total_trades, win_rate, profit_factor, total_pnl, best_setup, worst_setup, summary_data)
      VALUES 
        (${session.user.id}, ${weekStart.toISOString().split("T")[0]}, ${weekEnd.toISOString().split("T")[0]}, 
         ${summary.totalTrades}, ${summary.winRate}, ${summary.profitFactor}, ${summary.totalPnl},
         ${summary.bestSetup}, ${summary.worstSetup}, ${JSON.stringify(summary)})
      ON CONFLICT (user_id, week_start) 
      DO UPDATE SET
        total_trades = ${summary.totalTrades},
        win_rate = ${summary.winRate},
        profit_factor = ${summary.profitFactor},
        total_pnl = ${summary.totalPnl},
        best_setup = ${summary.bestSetup},
        worst_setup = ${summary.worstSetup},
        summary_data = ${JSON.stringify(summary)},
        generated_at = NOW()
    `;

    // Generate email HTML
    const emailHTML = generateEmailHTML(summary);

    return Response.json({
      summary,
      emailHTML,
      weekStart: weekStart.toISOString(),
      weekEnd: weekEnd.toISOString(),
    });
  } catch (error) {
    console.error("Error generating weekly summary:", error);
    return Response.json(
      { error: "Failed to generate summary" },
      { status: 500 },
    );
  }
}
