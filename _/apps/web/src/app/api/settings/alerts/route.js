import sql from "@/app/api/utils/sql";
import { auth } from "@/auth";

// Get user alert preferences
export async function GET(request) {
  try {
    const session = await auth();

    if (!session?.user?.id) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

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

    return Response.json({ preferences: preferences[0] });
  } catch (error) {
    console.error("Error fetching alert preferences:", error);
    return Response.json(
      { error: "Failed to fetch preferences" },
      { status: 500 },
    );
  }
}

// Update user alert preferences
export async function PATCH(request) {
  try {
    const session = await auth();

    if (!session?.user?.id) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const {
      email_weekly_summary,
      email_alerts,
      alert_position_size_increase,
      alert_fomo_underperformance,
      alert_low_win_rate,
      alert_low_rr_ratio,
    } = body;

    // Ensure preferences exist first
    await sql`
      INSERT INTO user_alert_preferences (user_id)
      VALUES (${session.user.id})
      ON CONFLICT (user_id) DO NOTHING
    `;

    // Update preferences
    const updated = await sql`
      UPDATE user_alert_preferences
      SET 
        email_weekly_summary = COALESCE(${email_weekly_summary}, email_weekly_summary),
        email_alerts = COALESCE(${email_alerts}, email_alerts),
        alert_position_size_increase = COALESCE(${alert_position_size_increase}, alert_position_size_increase),
        alert_fomo_underperformance = COALESCE(${alert_fomo_underperformance}, alert_fomo_underperformance),
        alert_low_win_rate = COALESCE(${alert_low_win_rate}, alert_low_win_rate),
        alert_low_rr_ratio = COALESCE(${alert_low_rr_ratio}, alert_low_rr_ratio),
        updated_at = NOW()
      WHERE user_id = ${session.user.id}
      RETURNING *
    `;

    return Response.json({ preferences: updated[0] });
  } catch (error) {
    console.error("Error updating alert preferences:", error);
    return Response.json(
      { error: "Failed to update preferences" },
      { status: 500 },
    );
  }
}
