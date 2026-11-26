"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { loginWithNickname } from "@/app/login/actions";
import ErrorAlert from "@/components/ErrorAlert";

export default function LoginPage() {
  const router = useRouter();
  const [nickname, setNickname] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    startTransition(async () => {
      const result = await loginWithNickname(nickname);
      if (result?.error) {
        setError(result.error);
        return;
      }
      router.replace("/");
      router.refresh();
    });
  }

  return (
    <div className="flex flex-1 flex-col items-center justify-center bg-gradient-to-br from-navy to-navy-2 p-4">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-sm space-y-4 rounded-2xl border-t-4 border-accent bg-white p-8 shadow-xl"
      >
        <div className="flex flex-col items-center gap-2 text-center">
          <Image src="/brand-logo.jpg" alt="T-STAR Academy" width={96} height={96} priority className="rounded-2xl" />
          <h1 className="text-2xl font-semibold text-navy">T-Star Academy</h1>
          <p className="text-sm text-muted">ระบบจัดการตารางสอน — พิมพ์ชื่อเล่นของคุณ</p>
        </div>

        <div className="space-y-1">
          <label className="block text-sm font-medium" htmlFor="nickname">
            ชื่อเล่น
          </label>
          <input
            id="nickname"
            type="text"
            required
            autoFocus
            value={nickname}
            onChange={(e) => setNickname(e.target.value)}
            className="w-full rounded-lg border border-line px-3 py-2 text-sm focus:border-brand focus:outline-none"
          />
        </div>

        {error && <ErrorAlert message={error} />}

        <button
          type="submit"
          disabled={pending}
          className="active:scale-95 transition-transform duration-100 w-full rounded-lg bg-gradient-to-r from-brand to-brand-dark px-3 py-2 text-sm font-medium text-white disabled:opacity-50"
        >
          {pending ? "กำลังเข้าสู่ระบบ..." : "เข้าสู่ระบบ"}
        </button>
      </form>
    </div>
  );
}
