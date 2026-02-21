import sql from "@/app/api/utils/sql";
import { auth } from "@/auth";

export async function GET(request) {
  try {
    const session = await auth();
    if (!session || !session.user?.id) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const asset = searchParams.get("asset");
    const session_filter = searchParams.get("session");
    const setup_type = searchParams.get("setup_type");
    const outcome = searchParams.get("outcome");

    let query = `SELECT * FROM trades WHERE user_id = $1`;
    const params = [session.user.id];

    if (asset) {
      params.push(asset);
      query += ` AND asset = $${params.length}`;
    }
    if (session_filter) {
      params.push(session_filter);
      query += ` AND market_session = $${params.length}`;
    }
    if (setup_type) {
      params.push(setup_type);
      query += ` AND setup_type = $${params.length}`;
    }
    if (outcome) {
      params.push(outcome);
      query += ` AND outcome = $${params.length}`;
    }

    query += ` ORDER BY trade_date DESC`;

    const trades = await sql(query, params);
    return Response.json(trades);
  } catch (err) {
    console.error("GET /api/trades error", err);
    return Response.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

export async function POST(request) {
  try {
    const session = await auth();
    if (!session || !session.user?.id) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const {
      trade_date,
      market_session,
      asset,
      direction,
      entry_price,
      exit_price,
      stop_loss,
      take_profit,
      position_size,
      risk_percentage,
      setup_type,
      rationale,
      emotional_state,
      screenshot_url,
      notes,
    } = body;

    // Calculations
    let pnl = null;
    let rr_ratio = null;
    let return_percentage = null;
    let outcome = "Open";

    if (entry_price && exit_price && position_size) {
      const entry = parseFloat(entry_price);
      const exit = parseFloat(exit_price);
      const size = parseFloat(position_size);
      const sl = parseFloat(stop_loss);

      if (direction === "Long") {
        pnl = (exit - entry) * size;
        if (sl && entry !== sl) {
          rr_ratio = (exit - entry) / (entry - sl);
        }
      } else {
        pnl = (entry - exit) * size;
        if (sl && entry !== sl) {
          rr_ratio = (entry - exit) / (sl - entry);
        }
      }

      return_percentage = (pnl / (entry * size)) * 100;

      if (pnl > 0) outcome = "Win";
      else if (pnl < 0) outcome = "Loss";
      else outcome = "Breakeven";
    }

    const result = await sql`
      INSERT INTO trades (
        user_id, trade_date, market_session, asset, direction,
        entry_price, exit_price, stop_loss, take_profit,
        position_size, risk_percentage, setup_type, rationale,
        emotional_state, screenshot_url, notes, pnl, rr_ratio,
        return_percentage, outcome
      ) VALUES (
        ${session.user.id}, ${trade_date}, ${market_session}, ${asset}, ${direction},
        ${entry_price}, ${exit_price}, ${stop_loss}, ${take_profit},
        ${position_size}, ${risk_percentage}, ${setup_type}, ${rationale},
        ${emotional_state}, ${screenshot_url}, ${notes}, ${pnl}, ${rr_ratio},
        ${return_percentage}, ${outcome}
      ) RETURNING *
    `;

    // Trigger alert evaluation after trade is created (async, non-blocking)
    try {
      // We need to call the evaluate endpoint
      // This is done asynchronously so it doesn't block the response
      const baseUrl = process.env.APP_URL || "http://localhost:3000";
      fetch(`${baseUrl}/api/alerts/evaluate`, {
        method: "POST",
      }).catch((err) => {
        console.error("Background alert evaluation failed:", err);
      });
    } catch (error) {
      // Don't fail the trade creation if alert evaluation fails
      console.error("Error triggering alert evaluation:", error);
    }

    return Response.json(result[0]);
  } catch (err) {
    console.error("POST /api/trades error", err);
    return Response.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
