import { Coffee } from "lucide-react";
import { formatDayHeading } from "@/lib/date";
import { cn } from "../ui";

/**
 * 브리핑 휴간 안내 — 진한 보라 판에 오늘 날짜와 문구 (쉬는 날은 data/briefing-rest).
 * 어두운 화면에서는 흰 글자가 잘 읽히게 더 진한 보라. 첫 문장은 크게, 나머지는 아래 줄에 조금 작게. compact = 홈에서 쓰는 한 단계 작은 크기
 */
export function RestNotice({ date, text, compact = false, className }: { date: string; text: string; compact?: boolean; className?: string }) {
  const [, lead, rest] = /^(.+?\.)\s+(.+)$/.exec(text) ?? [null, text, ""];
  return (
    <div
      role="note"
      className={cn(
        "flex items-center rounded-[20px] bg-primary text-on-primary shadow-level-1 dark:bg-primary-press [word-break:keep-all]",
        compact ? "gap-3.5 px-5 py-5 md:gap-5 md:px-7 md:py-6" : "gap-4 px-5 py-7 md:gap-7 md:px-10 md:py-10",
        className,
      )}
    >
      <Coffee aria-hidden className={cn("shrink-0", compact ? "h-9 w-9 md:h-11 md:w-11" : "h-11 w-11 md:h-[72px] md:w-[72px]")} strokeWidth={1.8} />
      <div className="min-w-0">
        <p className={cn("font-extrabold", compact ? "text-[13px] leading-5 md:text-[14px]" : "text-[14px] leading-5 md:text-[18px] md:leading-6")}>{formatDayHeading(date)}</p>
        <p className={cn("mt-1 font-display text-balance leading-tight font-extrabold tracking-[-0.03em]", compact ? "text-[21px] md:text-[28px]" : "text-[27px] md:text-[40px]")}>{lead}</p>
        {rest && <p className={cn("leading-snug font-bold", compact ? "mt-1 text-[15px] md:text-[17px]" : "mt-1.5 text-[17px] md:mt-2 md:text-[22px]")}>{rest}</p>}
      </div>
    </div>
  );
}
