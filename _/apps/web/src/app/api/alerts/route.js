import sql from "@/app/api/utils/sql";
import { auth } from "@/auth";

// Get all active alerts for the user
export async function GET(request) {
  try {
    const session = await auth();

    if (!session?.user?.id) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    const alerts = await sql`
      SELECT *
      FROM active_alerts
      WHERE user_id = ${session.user.id}
      ORDER BY created_at DESC
      LIMIT 50
    `;

    const unreadCount = alerts.filter((a) => !a.is_read).length;

    return Response.json({ alerts, unreadCount });
  } catch (error) {
    console.error("Error fetching alerts:", error);
    return Response.json({ error: "Failed to fetch alerts" }, { status: 500 });
  }
}

// Mark alert as read
export async function PATCH(request) {
  try {
    const session = await auth();

    if (!session?.user?.id) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { alertId, isRead } = body;

    await sql`
      UPDATE active_alerts
      SET is_read = ${isRead}
      WHERE id = ${alertId} AND user_id = ${session.user.id}
    `;

    return Response.json({ success: true });
  } catch (error) {
    console.error("Error updating alert:", error);
    return Response.json({ error: "Failed to update alert" }, { status: 500 });
  }
}

// Delete alert
export async function DELETE(request) {
  try {
    const session = await auth();

    if (!session?.user?.id) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const alertId = searchParams.get("id");

    await sql`
      DELETE FROM active_alerts
      WHERE id = ${alertId} AND user_id = ${session.user.id}
    `;

    return Response.json({ success: true });
  } catch (error) {
    console.error("Error deleting alert:", error);
    return Response.json({ error: "Failed to delete alert" }, { status: 500 });
  }
}
