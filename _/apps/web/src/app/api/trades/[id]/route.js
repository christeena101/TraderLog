import sql from "@/app/api/utils/sql";
import { auth } from "@/auth";

export async function GET(request, { params }) {
  try {
    const session = await auth();
    if (!session || !session.user?.id) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = params;
    const trades =
      await sql`SELECT * FROM trades WHERE id = ${id} AND user_id = ${session.user.id}`;

    if (trades.length === 0) {
      return Response.json({ error: "Trade not found" }, { status: 404 });
    }

    return Response.json(trades[0]);
  } catch (err) {
    console.error("GET /api/trades/[id] error", err);
    return Response.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

export async function PUT(request, { params }) {
  try {
    const session = await auth();
    if (!session || !session.user?.id) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = params;
    const body = await request.json();

    // Check ownership
    const existing =
      await sql`SELECT * FROM trades WHERE id = ${id} AND user_id = ${session.user.id}`;
    if (existing.length === 0) {
      return Response.json({ error: "Trade not found" }, { status: 404 });
    }

    const updates = { ...existing[0], ...body };

    // Recalculate if needed
    let { direction, entry_price, exit_price, position_size, stop_loss } =
      updates;

    let pnl = updates.pnl;
    let rr_ratio = updates.rr_ratio;
    let return_percentage = updates.return_percentage;
    let outcome = updates.outcome;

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
      UPDATE trades SET
        trade_date = ${updates.trade_date},
        market_session = ${updates.market_session},
        asset = ${updates.asset},
        direction = ${updates.direction},
        entry_price = ${updates.entry_price},
        exit_price = ${updates.exit_price},
        stop_loss = ${updates.stop_loss},
        take_profit = ${updates.take_profit},
        position_size = ${updates.position_size},
        risk_percentage = ${updates.risk_percentage},
        setup_type = ${updates.setup_type},
        rationale = ${updates.rationale},
        emotional_state = ${updates.emotional_state},
        screenshot_url = ${updates.screenshot_url},
        notes = ${updates.notes},
        pnl = ${pnl},
        rr_ratio = ${rr_ratio},
        return_percentage = ${return_percentage},
        outcome = ${outcome}
      WHERE id = ${id} AND user_id = ${session.user.id}
      RETURNING *
    `;

    return Response.json(result[0]);
  } catch (err) {
    console.error("PUT /api/trades/[id] error", err);
    return Response.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

export async function DELETE(request, { params }) {
  try {
    const session = await auth();
    if (!session || !session.user?.id) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = params;
    await sql`DELETE FROM trades WHERE id = ${id} AND user_id = ${session.user.id}`;

    return Response.json({ success: true });
  } catch (err) {
    console.error("DELETE /api/trades/[id] error", err);
    return Response.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
