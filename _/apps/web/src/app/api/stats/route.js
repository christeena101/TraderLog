import sql from "@/app/api/utils/sql";
import { auth } from "@/auth";

export async function GET() {
  try {
    const session = await auth();
    if (!session || !session.user?.id) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    const userId = session.user.id;

    // Basic stats
    const basicStats = await sql`
      SELECT 
        COUNT(*) as total_trades,
        COUNT(CASE WHEN outcome = 'Win' THEN 1 END) as wins,
        SUM(pnl) as total_pnl,
        AVG(rr_ratio) as avg_rr,
        SUM(CASE WHEN pnl > 0 THEN pnl ELSE 0 END) as gross_profit,
        ABS(SUM(CASE WHEN pnl < 0 THEN pnl ELSE 0 END)) as gross_loss
      FROM trades 
      WHERE user_id = ${userId} AND outcome != 'Open'
    `;

    // Equity Curve (Cumulative PnL)
    const equityCurve = await sql`
      SELECT 
        trade_date,
        SUM(pnl) OVER (ORDER BY trade_date) as cumulative_pnl
      FROM trades
      WHERE user_id = ${userId} AND outcome != 'Open'
      ORDER BY trade_date ASC
    `;

    // Setup Performance
    const setupStats = await sql`
      SELECT 
        setup_type,
        COUNT(*) as trades,
        COUNT(CASE WHEN outcome = 'Win' THEN 1 END) * 100.0 / COUNT(*) as win_rate
      FROM trades
      WHERE user_id = ${userId} AND outcome != 'Open'
      GROUP BY setup_type
    `;

    // Session Performance
    const sessionStats = await sql`
      SELECT 
        market_session,
        SUM(pnl) as pnl
      FROM trades
      WHERE user_id = ${userId} AND outcome != 'Open'
      GROUP BY market_session
    `;

    // Emotional Performance
    const emotionalStats = await sql`
      SELECT 
        emotional_state,
        SUM(pnl) as pnl
      FROM trades
      WHERE user_id = ${userId} AND outcome != 'Open'
      GROUP BY emotional_state
    `;

    const stats = basicStats[0];
    const profitFactor =
      stats.gross_loss > 0
        ? stats.gross_profit / stats.gross_loss
        : stats.gross_profit;
    const winRate =
      stats.total_trades > 0 ? (stats.wins / stats.total_trades) * 100 : 0;

    return Response.json({
      summary: {
        totalTrades: parseInt(stats.total_trades),
        winRate: parseFloat(winRate.toFixed(2)),
        totalPnl: parseFloat(stats.total_pnl || 0),
        avgRr: parseFloat(stats.avg_rr || 0),
        profitFactor: parseFloat(profitFactor.toFixed(2)),
      },
      equityCurve,
      setupStats,
      sessionStats,
      emotionalStats,
    });
  } catch (err) {
    console.error("GET /api/stats error", err);
    return Response.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
