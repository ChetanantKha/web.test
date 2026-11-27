import { NextRequest, NextResponse } from "next/server";
import { createServiceClient } from "@/lib/supabase/service";
import { POS_SESSION_SELECT, toPosSession } from "@/lib/posPush";

/**
 * Read-only export for the T-Star POS v2 sync job (polling, every few
 * minutes). Returns every *finished* session — `finished_at is not null`,
 * matching the "only count sessions that actually happened" decision — with
 * the instructor's name joined in, since `sessions` only stores
 * `instructor_id` (the sync destination has no use for Academy's internal
 * profile ids).
 *
 * Auth is a header secret (`X-Sync-Secret`), not the `?secret=` query-string
 * pattern the existing finish-reminders cron route uses — deliberately
 * different, since that query-string pattern is already flagged as a
 * low-risk-but-real issue (gets logged by Vercel/browser history) and this
 * endpoint will be hit far more often than the once-a-day cron.
 *
 * Prices/payouts are returned in Academy's native unit — whole THB (e.g.
 * `800`, not `80000`) — exactly as stored in `sessions.price`/
 * `instructor_payout`. The sync job converts to POS v2's satang convention;
 * this endpoint stays a faithful, unit-agnostic mirror of Academy's own data.
 */
export async function GET(request: NextRequest) {
  const secret = request.headers.get("X-Sync-Secret");
  if (!secret || secret !== process.env.SYNC_SERVICE_SECRET) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const supabase = createServiceClient();

  const { data, error } = await supabase
    .from("sessions")
    .select(POS_SESSION_SELECT)
    .not("finished_at", "is", null)
    .order("session_date", { ascending: true })
    .limit(2000);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  const sessions = (data ?? []).map(toPosSession);

  return NextResponse.json({ sessions });
}
