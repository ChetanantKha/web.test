"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { confirmFinished } from "@/app/staff/actions";
import { formatThaiDate } from "@/lib/date";
import ErrorAlert from "@/components/ErrorAlert";

type DueSession = {
  id: string;
  session_date: string;
  start_time: string;
  end_time: string;
  student_name: string | null;
};

export default function FinishPrompt({ instructorId }: { instructorId: string }) {
  const router = useRouter();
  const [due, setDue] = useState<DueSession[]>([]);
  const [snoozed, setSnoozed] = useState<Set<string>>(new Set());
  const [confirming, setConfirming] = useState<Set<string>>(new Set());
  const [error, setError] = useState<string | null>(null);

  const check = useCallback(async () => {
    const supabase = createClient();
    const nowIso = new Date().toISOString();
    const { data } = await supabase
      .from("sessions")
      .select("id, session_date, start_time, end_time, student_name")
      .eq("instructor_id", instructorId)
      .is("finished_at", null)
      .order("session_date", { ascending: true })
      .order("end_time", { ascending: true })
      .limit(50);

    const overdue = ((data ?? []) as unknown as DueSession[]).filter((s) => {
      const end = new Date(`${s.session_date}T${s.end_time}+07:00`);
      return end.toISOString() <= nowIso;
    });

    setDue(overdue);
  }, [instructorId]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- initial check before the polling interval takes over
    check();
    const interval = setInterval(check, 30_000);
    return () => clearInterval(interval);
  }, [check]);

  const confirmOne = async (id: string) => {
    setConfirming((prev) => new Set(prev).add(id));
    const result = await confirmFinished(id);
    setConfirming((prev) => {
      const next = new Set(prev);
      next.delete(id);
      return next;
    });
    if (result?.error) {
      setError(result.error);
      return false;
    }
    setDue((prev) => prev.filter((s) => s.id !== id));
    return true;
  };

  const confirmAll = async () => {
    setError(null);
    for (const s of due) {
      if (!(await confirmOne(s.id))) break;
    }
    router.refresh();
  };

  if (due.length === 0) return null;

  const hasUnsnoozed = due.some((s) => !snoozed.has(s.id));

  if (!hasUnsnoozed) {
    return (
      <button
        onClick={() => setSnoozed(new Set())}
        title="มีคลาสรอยืนยันว่าสอนเสร็จแล้ว กดเพื่อยืนยัน"
        className="active:scale-95 transition-transform duration-100 fixed right-4 top-4 z-50 flex h-11 w-11 items-center justify-center rounded-full bg-accent text-white shadow-lg hover:bg-accent/90"
      >
        {due.length > 1 ? due.length : "!"}
      </button>
    );
  }

  const busy = confirming.size > 0;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="flex max-h-[85vh] w-full max-w-sm flex-col gap-3 rounded-xl bg-white p-5 shadow-xl">
        <div>
          <h2 className="font-semibold">ยืนยันการสอน</h2>
          <p className="text-sm text-gray-600">
            มี {due.length} คลาสที่เลยเวลาแล้ว กด &quot;เสร็จแล้ว&quot; ทีละรายการได้เลย
          </p>
        </div>
        {error && <ErrorAlert message={error} />}
        <ul className="-mx-1 flex-1 space-y-2 overflow-y-auto px-1">
          {due.map((s) => {
            const isConfirming = confirming.has(s.id);
            return (
              <li
                key={s.id}
                className="flex items-center justify-between gap-3 rounded-lg border border-line p-3"
              >
                <div className="min-w-0 text-sm">
                  <div className="font-medium">
                    {formatThaiDate(s.session_date)} · {s.start_time.slice(0, 5)}-{s.end_time.slice(0, 5)}
                  </div>
                  {s.student_name && <div className="truncate text-gray-600">{s.student_name}</div>}
                </div>
                <button
                  disabled={isConfirming}
                  onClick={async () => {
                    setError(null);
                    await confirmOne(s.id);
                    router.refresh();
                  }}
                  className="active:scale-95 transition-transform duration-100 shrink-0 rounded-lg bg-gradient-to-r from-brand to-brand-dark px-3 py-2 text-sm font-medium text-white disabled:opacity-50"
                >
                  {isConfirming ? "กำลังบันทึก…" : "เสร็จแล้ว"}
                </button>
              </li>
            );
          })}
        </ul>
        <div className="flex flex-wrap gap-2">
          {due.length > 1 && (
            <button
              disabled={busy}
              onClick={confirmAll}
              className="active:scale-95 transition-transform duration-100 rounded-lg bg-navy px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
            >
              ยืนยันทั้งหมด ({due.length})
            </button>
          )}
          <button
            onClick={() => setSnoozed(new Set(due.map((s) => s.id)))}
            className="active:scale-95 transition-transform duration-100 rounded-lg border border-gray-300 px-4 py-2 text-sm"
          >
            ยังไม่เสร็จ / เตือนภายหลัง
          </button>
        </div>
      </div>
    </div>
  );
}
