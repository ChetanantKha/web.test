import { after } from "next/server";
import { createServiceClient } from "@/lib/supabase/service";

/** Columns POS v2 needs for a finished class — shared by the export route and the instant push
 *  so the two can never disagree about what a synced class looks like. */
export const POS_SESSION_SELECT =
  "id, student_name, session_date, start_time, end_time, course_type, price, instructor_payout, profiles!instructor_id(full_name)";

type PosSessionRow = {
  id: string;
  student_name: string | null;
  session_date: string;
  start_time: string;
  end_time: string;
  course_type: string;
  price: number;
  instructor_payout: number;
  profiles: unknown;
};

/** Prices stay in whole THB; POS converts to satang on its side. */
export function toPosSession(s: PosSessionRow) {
  const instructor = s.profiles as { full_name: string } | null;
  return {
    id: s.id,
    instructor_name: instructor?.full_name ?? "(ไม่พบชื่อผู้สอน)",
    student_name: s.student_name ?? "(ไม่ระบุชื่อ)",
    course_type: s.course_type,
    price: s.price,
    instructor_payout: s.instructor_payout,
    day: s.session_date,
    start_time: s.start_time,
    end_time: s.end_time,
  };
}

const POS_PUSH_URL = process.env.POS_PUSH_URL ?? "https://tstock-pos.hifha-chettanant.workers.dev/api/academy/sessions";

/** Sends a just-confirmed class to POS v2 after the response is sent, so the click never waits on
 *  POS. Best effort: if POS is unreachable the class still arrives with POS's next cron run. */
export function pushFinishedToPos(sessionId: string) {
  after(async () => {
    const secret = process.env.SYNC_SERVICE_SECRET;
    if (!secret) return;
    try {
      const supabase = createServiceClient();
      const { data } = await supabase
        .from("sessions")
        .select(`${POS_SESSION_SELECT}, finished_at`)
        .eq("id", sessionId)
        .single();
      if (!data?.finished_at) return;
      const res = await fetch(POS_PUSH_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Sync-Secret": secret },
        body: JSON.stringify({ sessions: [toPosSession(data as unknown as PosSessionRow)] }),
        signal: AbortSignal.timeout(8000),
      });
      if (!res.ok) console.error(`POS push for ${sessionId} failed: ${res.status}`);
    } catch (e) {
      console.error(`POS push for ${sessionId} failed`, e);
    }
  });
}
