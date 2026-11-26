import Image from "next/image";

export default function BrandMark({ subtitle }: { subtitle: string }) {
  return (
    <div className="flex items-center gap-3">
      <Image src="/brand-logo.jpg" alt="T-STAR Academy" width={36} height={36} className="rounded-lg" />
      <div className="leading-tight">
        <span className="block text-sm font-semibold tracking-wide text-white">T-STAR ACADEMY</span>
        <span className="block text-xs text-[#b5c5e4]">{subtitle}</span>
      </div>
    </div>
  );
}
