import { redirect } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import DayView from "@/components/DayView";
import CancelAllSessionsButton from "@/components/CancelAllSessionsButton";
import { buildSlotTimes } from "@/lib/slots";
import { formatThaiDate } from "@/lib/date";
import type { CoursePackage, Session } from "@/lib/types";

export default async function CalendarDayPage({
  params,
  searchParams,
}: {
  params: Promise<{ date: string }>;
  searchParams: Promise<{ start?: string; instructor?: string }>;
}) {
  const supabase = await createClient();
  const {
    data: { session },
  } = await supabase.auth.getSession();
  const user = session?.user ?? null;
  if (!user) redirect("/login");

  const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).single();
  if (profile?.role !== "admin") redirect("/staff");

  const { date } = await params;
  const { start, instructor } = await searchParams;

  const [{ data: settings }, { data: instructors }, { data: sessions }, { data: allStudentNames }, { data: packages }] =
    await Promise.all([
      supabase.from("settings").select("*").eq("id", 1).single(),
      supabase
        .from("profiles")
        .select("id, full_name")
        .eq("role", "instructor")
        .eq("is_active", true)
        .order("full_name"),
      supabase
        .from("sessions")
        .select("*, profiles!instructor_id(full_name)")
        .eq("session_date", date)
        .order("start_time"),
      supabase.from("sessions").select("student_name").not("student_name", "is", null),
      supabase.from("course_packages").select("*").eq("status", "active"),
    ]);

  // Prefill from a link (e.g. the T-STAR Office front desk): ?start=14:00&instructor=<profile id>
  const initialStart = start && /^\d{2}:\d{2}$/.test(start) ? start : null;
  const initialInstructorId = instructor && (instructors ?? []).some((i) => i.id === instructor) ? instructor : null;

  const studentNames = [...new Set((allStudentNames ?? []).map((s) => s.student_name).filter(Boolean))] as string[];

  const slotTimes = buildSlotTimes(
    settings?.business_start?.slice(0, 5) ?? "06:00",
    settings?.business_end?.slice(0, 5) ?? "21:00",
    settings?.slot_minutes ?? 60,
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-lg font-semibold">ตารางวันที่ {formatThaiDate(date)}</h1>
        <div className="flex items-center gap-3 text-sm">
          <Link href={`/admin/calendar/${date}/print`} className="underline">
            พิมพ์ตารางติดลานสเก็ต
          </Link>
          <Link href="/admin/calendar" className="underline">
            กลับปฏิทิน
          </Link>
        </div>
      </div>

      <CancelAllSessionsButton date={date} sessionCount={(sessions ?? []).length} />

      <DayView
        date={date}
        slotTimes={slotTimes}
        sessions={(sessions ?? []) as Session[]}
        instructors={instructors ?? []}
        studentNames={studentNames}
        packages={(packages ?? []) as CoursePackage[]}
        initialStart={initialStart}
        initialInstructorId={initialInstructorId}
      />
    </div>
  );
}
