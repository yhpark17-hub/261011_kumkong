import { Coffee } from "lucide-react";
import { formatDayHeading } from "@/lib/date";
import { cn } from "../ui";

/** 브리핑 휴간 안내 — 옅은 보라 띠에 오늘 날짜와 한 문장 (쉬는 날은 data/briefing-rest) */
export function RestNotice({ date, text, className }: { date: string; text: string; className?: string }) {
  return (
    <div role="note" className={cn("flex items-center gap-3.5 rounded-[20px] bg-tag-soft-bg px-[18px] py-4 md:px-6", className)}>
      <Coffee aria-hidden className="h-6 w-6 shrink-0 text-brand-text" strokeWidth={2} />
      <div className="min-w-0">
        <p className="text-[13px] leading-5 font-extrabold text-brand-text">{formatDayHeading(date)}</p>
        <p className="mt-0.5 text-[15px] leading-snug font-bold text-ink [word-break:keep-all] md:text-[17px]">{text}</p>
      </div>
    </div>
  );
}
