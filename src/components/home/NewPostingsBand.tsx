"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { formatShort } from "@/lib/date";
import type { NewPosting } from "@/lib/postings";
import type { Company } from "@/lib/types";
import { DDayBadge } from "../client-ui";
import { Sheet } from "../Sheet";
import { CompanyAvatar, cn } from "../ui";

export type BandPosting = NewPosting & { company: Pick<Company, "id" | "shortName" | "avatar" | "logo"> };

const INTERVAL = 4500;

/** 바로 옆에 기관 이름이 있으니, 공고명이 기관 이름으로 시작하면 빼요 */
const titleOf = (p: NewPosting) => (p.title.startsWith(`${p.name} `) ? p.title.slice(p.name.length).trim() : p.title);
/** 띠에는 한 줄에 맞게 짧게 (괄호 속 설명 생략) — 온전한 이름은 '모두 보기' 목록에 */
const shortTitle = (p: NewPosting) => titleOf(p).replace(/\s*\([^)]*\)/g, "").replace(/\s+/g, " ").trim();

const New = () => <span className="shrink-0 rounded-full bg-ruby px-1.5 py-px text-[10px] leading-4 font-bold text-on-primary">NEW</span>;

/**
 * 새 공고 띠 — 한 번에 한 건씩 위로 넘어가요. 칸 전체가 그 기관 화면으로 가는 링크예요.
 * 마우스를 올리거나 키보드로 들어오면 멈추고, '움직임 줄이기'를 켠 기기에서는 화살표로만 넘어가요.
 */
export function NewPostingsBand({ items }: { items: BandPosting[] }) {
  const [at, setAt] = useState<{ index: number; from: number | null; dir: 1 | -1 }>({ index: 0, from: null, dir: 1 });
  const [hold, setHold] = useState(false);
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  const total = items.length;
  const running = total > 1 && !hold && !open;

  const go = useCallback(
    (dir: 1 | -1) => setAt((s) => ({ index: (s.index + dir + total) % total, from: s.index, dir })),
    [total],
  );

  useEffect(() => {
    if (!running) return;
    const t = window.setInterval(() => {
      if (document.hidden || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      go(1);
    }, INTERVAL);
    return () => window.clearInterval(t);
  }, [running, go, at.index]);

  const label = (
    <>
      새 공고 <span className="tabular">{total}</span>
    </>
  );

  return (
    <section
      aria-label="신규 채용 공고"
      className="mx-auto max-w-[1200px] px-4 pt-4 md:px-6 md:pt-6"
      onPointerEnter={(e) => e.pointerType === "mouse" && setHold(true)}
      onPointerLeave={() => setHold(false)}
      onFocus={(e) => e.target.matches(":focus-visible") && setHold(true)}
      onBlur={(e) => !e.currentTarget.contains(e.relatedTarget as Node | null) && setHold(false)}
    >
      <div className="card flex flex-wrap items-center gap-x-2 px-2 py-1.5 shadow-level-1 md:flex-nowrap md:rounded-full md:px-3">
        <button type="button" onClick={() => setOpen(true)} className="inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-full px-3 type-caption font-extrabold text-brand-text hover:bg-canvas-soft">
          <span className="h-1.5 w-1.5 rounded-full bg-primary" aria-hidden />
          <span>{label}</span>
        </button>

        {/* 공고는 한 칸에 겹쳐 두고 지금 것만 보여요 (높이는 가장 큰 것에 맞춤) */}
        <div className="order-last grid w-full min-w-0 overflow-hidden md:order-none md:w-auto md:flex-1">
          {items.map((p, i) => {
            const on = i === at.index;
            const leaving = !on && i === at.from;
            return (
              <div
                key={`${p.companyId}-${p.title}`}
                inert={!on}
                className={cn(
                  "col-start-1 row-start-1 min-w-0",
                  on && at.from != null && (at.dir === 1 ? "kk-roll-in-up" : "kk-roll-in-down"),
                  leaving && (at.dir === 1 ? "kk-roll-out-up" : "kk-roll-out-down"),
                  !on && "invisible",
                )}
              >
                <Row p={p} />
              </div>
            );
          })}
        </div>

        <div className="ml-auto flex shrink-0 items-center">
          {total > 1 && (
            <>
              <button type="button" onClick={() => go(-1)} aria-label="이전 공고" className="btn btn-icon text-ink-mute hover:bg-canvas-soft hover:text-ink">
                <ChevronLeft className="h-4 w-4" strokeWidth={2} />
              </button>
              <span className="tabular min-w-10 text-center type-caption text-ink-mute max-[359px]:hidden" aria-hidden>
                {at.index + 1}/{total}
              </span>
              <button type="button" onClick={() => go(1)} aria-label="다음 공고" className="btn btn-icon text-ink-mute hover:bg-canvas-soft hover:text-ink">
                <ChevronRight className="h-4 w-4" strokeWidth={2} />
              </button>
            </>
          )}
          <button type="button" onClick={() => setOpen(true)} className="btn btn-sm px-3 text-brand-text hover:bg-canvas-soft">
            모두 보기
          </button>
        </div>
      </div>

      <Sheet open={open} onClose={close} title={label}>
        <ul className="divide-y divide-hairline">
          {items.map((p) => (
            <li key={`${p.companyId}-${p.title}`}>
              <Link href={`/companies/${p.companyId}`} onClick={close} className="group flex items-start gap-3 py-3.5">
                <CompanyAvatar company={p.company} size="md" />
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-1.5">
                    <b className="truncate text-ink group-hover:underline">{p.name}</b>
                    {p.fresh && <New />}
                  </span>
                  <span className="mt-0.5 block type-caption text-ink-secondary">{titleOf(p)}</span>
                  <span className="mt-1 block type-caption text-ink-mute tabular">
                    {p.docDate ? `서류 마감 ${formatShort(p.docDate)}${p.docTime ? ` ${p.docTime}` : ""}` : "서류 마감일 확인 중"}
                  </span>
                </span>
                {p.docDate && <DDayBadge date={p.docDate} className="shrink-0" />}
              </Link>
            </li>
          ))}
        </ul>
      </Sheet>
    </section>
  );
}

function Row({ p }: { p: BandPosting }) {
  return (
    <Link href={`/companies/${p.companyId}`} className="group flex min-h-12 items-center gap-3 rounded-2xl px-3 py-1.5 hover:bg-canvas-soft lg:min-h-10 lg:rounded-full lg:py-1">
      <CompanyAvatar company={p.company} size="sm" />
      <span className="min-w-0 flex-1 lg:flex lg:items-center lg:gap-2.5">
        <span className="flex min-w-0 items-center gap-1.5 lg:shrink-0">
          <b className="truncate text-ink group-hover:underline">{p.name}</b>
          {p.fresh && <New />}
        </span>
        <span className="block truncate type-caption text-ink-secondary">{shortTitle(p)}</span>
      </span>
      {p.docDate && (
        <span className="flex shrink-0 flex-col items-end gap-0.5 lg:flex-row lg:items-center lg:gap-2.5">
          <DDayBadge date={p.docDate} size="sm" className="lg:order-last" />
          <span className="type-caption text-ink-mute tabular">
            <span className="max-lg:hidden">서류 마감 </span>
            {formatShort(p.docDate)}
            {p.docTime && <span className="max-lg:hidden"> {p.docTime}</span>}
          </span>
        </span>
      )}
    </Link>
  );
}
