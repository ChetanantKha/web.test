"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import LogoutButton from "@/components/LogoutButton";
import BrandMark from "@/components/BrandMark";

const links = [
  { href: "/admin", label: "สถานะวันนี้" },
  { href: "/admin/calendar", label: "ปฏิทิน" },
  { href: "/admin/list", label: "รายการทั้งหมด" },
  { href: "/admin/packages", label: "คอร์สนักเรียน" },
  { href: "/admin/students", label: "บันทึกการสอน" },
  { href: "/admin/instructors", label: "จัดการผู้สอน" },
  { href: "/admin/settings", label: "ตั้งค่า" },
];

export default function AdminNav() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <div
      ref={menuRef}
      className="relative flex items-center gap-3 rounded-xl border-l-4 border-accent bg-gradient-to-r from-navy to-navy-2 p-3 shadow-md"
    >
      <button
        onClick={() => setOpen((o) => !o)}
        aria-label="เมนู"
        className="rounded-lg p-2 text-white hover:bg-white/10"
      >
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M4 6h16M4 12h16M4 18h16" strokeLinecap="round" />
        </svg>
      </button>

      <BrandMark subtitle="ระบบจัดการตารางสอน" />

      {open && (
        <div className="absolute left-0 top-full z-10 mt-2 w-52 space-y-1 rounded-xl border border-gray-200 bg-white p-2 text-sm shadow-lg">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              onClick={() => setOpen(false)}
              className={`block rounded-lg px-3 py-2 hover:bg-brand-soft ${
                pathname === link.href ? "bg-brand-soft font-medium text-brand-dark" : ""
              }`}
            >
              {link.label}
            </Link>
          ))}
          <div className="pt-1">
            <LogoutButton />
          </div>
        </div>
      )}
    </div>
  );
}
