import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import LogoutButton from "@/components/LogoutButton";
import FinishPrompt from "@/components/FinishPrompt";
import AvailabilityConflictPrompt from "@/components/AvailabilityConflictPrompt";
import PageTransition from "@/components/PageTransition";
import HomeButton from "@/components/HomeButton";
import BrandMark from "@/components/BrandMark";

export default async function StaffLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();
  const {
    data: { session },
  } = await supabase.auth.getSession();
  const user = session?.user ?? null;
  if (!user) redirect("/login");

  return (
    <div className="mx-auto w-full max-w-2xl space-y-4 p-4">
      <div className="flex items-center justify-between gap-3 rounded-xl border-l-4 border-accent bg-gradient-to-r from-navy to-navy-2 p-3 shadow-md">
        <BrandMark subtitle="สำหรับผู้สอน" />
        <LogoutButton variant="dark" />
      </div>
      <PageTransition>{children}</PageTransition>
      <FinishPrompt instructorId={user.id} />
      <AvailabilityConflictPrompt instructorId={user.id} />
      <HomeButton href="/staff" />
    </div>
  );
}
