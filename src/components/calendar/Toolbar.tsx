"use client";

import { useState } from "react";
import { CalendarDays, CalendarRange, ChevronLeft, ChevronRight, List, Plus, RotateCcw, Search, Star } from "lucide-react";
import { formatDayHeading, type WeekStart, type YearMonth } from "@/lib/date";
import { CATEGORY_META, CATEGORY_ORDER, EVENT_META, EVENT_VIEWS, MAJOR_META } from "@/lib/meta";
import type { Category, MajorType } from "@/lib/types";
import { PRIMARY_CATEGORIES } from "../CategoryChips";
import { cn } from "../ui";
import { ALL_TYPES, DEFAULT_FILTERS, activeView, isDefaultFilters, type Filters } from "./filters";

/** 달력(월간) · 일간(날짜 띠 + 그날 목록) · 목록 */
export type View = "month" | "day" | "list";

export function CalendarHeader({
  ym,
  view,
  onViewChange,
  onShift,
  onToday,
  listCount,
  day,
  onShiftDay,
  weekStart = 0,
  onWeekStartChange,
}: {
  ym: YearMonth | null;
  view: View;
  onViewChange: (v: View) => void;
  onShift: (delta: number) => void;
  onToday: () => void;
  listCount: number | null;
  /** 일간 보기에서 고른 날 */
  day?: string | null;
  onShiftDay?: (delta: number) => void;
  /** 한 주의 시작 (달력·일간 보기) */
  weekStart?: WeekStart;
  onWeekStartChange?: (ws: WeekStart) => void;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-center gap-3">
        {view === "month" ? (
          <>
            <h2 className="tabular min-w-[140px] type-display-md text-ink">
              {ym ? `${ym.y}년 ${ym.m}월` : <span className="inline-block h-7 w-32 rounded-md bg-canvas-soft" />}
            </h2>
            <div className="flex items-center gap-2">
              <button type="button" className="btn btn-icon btn-toggle" aria-label="이전 달" onClick={() => onShift(-1)}>
                <ChevronLeft className="h-4 w-4" strokeWidth={1.75} />
              </button>
              <button type="button" className="btn btn-icon btn-toggle" aria-label="다음 달" onClick={() => onShift(1)}>
                <ChevronRight className="h-4 w-4" strokeWidth={1.75} />
              </button>
              <button type="button" onClick={onToday} className="btn btn-sm btn-secondary">
                오늘
              </button>
            </div>
          </>
        ) : view === "day" ? (
          <>
            <h2 className="tabular type-heading-lg text-ink md:type-display-md">{day ? formatDayHeading(day) : <span className="inline-block h-7 w-32 rounded-md bg-canvas-soft" />}</h2>
            <div className="flex items-center gap-2">
              <button type="button" className="btn btn-icon btn-toggle" aria-label="전날" onClick={() => onShiftDay?.(-1)}>
                <ChevronLeft className="h-4 w-4" strokeWidth={1.75} />
              </button>
              <button type="button" className="btn btn-icon btn-toggle" aria-label="다음 날" onClick={() => onShiftDay?.(1)}>
                <ChevronRight className="h-4 w-4" strokeWidth={1.75} />
              </button>
              <button type="button" onClick={onToday} className="btn btn-sm btn-secondary">
                오늘
              </button>
            </div>
          </>
        ) : (
          <h2 className="type-display-md text-ink">
            다가오는 일정
            {listCount != null && <span className="tabular ml-2 type-heading-sm text-ink-mute">{listCount}건</span>}
          </h2>
        )}
      </div>

      <div className="flex items-center gap-2">
      {/* 한 주의 시작 — 일요일 / 월요일 (목록 보기에는 필요 없어요) */}
      {onWeekStartChange && view !== "list" && (
        <div className="inline-flex items-center rounded-full border border-hairline bg-canvas-soft p-1" role="group" aria-label="한 주의 시작 요일">
          <span className="pr-1 pl-2.5 type-caption text-ink-mute">주 시작</span>
          {(
            [
              [0, "일"],
              [1, "월"],
            ] as const
          ).map(([v, label]) => (
            <button
              key={v}
              type="button"
              aria-pressed={weekStart === v}
              aria-label={v ? "월요일부터 보기" : "일요일부터 보기"}
              onClick={() => onWeekStartChange(v)}
              className={cn(
                "inline-flex min-h-8 min-w-8 items-center justify-center rounded-full px-2.5 type-button-sm transition-colors",
                weekStart === v ? "bg-canvas text-ink shadow-level-1" : "text-ink-mute hover:text-ink",
              )}
            >
              {label}
            </button>
          ))}
        </div>
      )}

      {/* 보기 전환 — pill 세그먼트 */}
      <div className="inline-flex rounded-full border border-hairline bg-canvas-soft p-1" role="tablist">
        {(
          [
            ["month", "달력", CalendarDays],
            ["day", "일간", CalendarRange],
            ["list", "목록", List],
          ] as const
        ).map(([v, label, Icon]) => (
          <button
            key={v}
            type="button"
            role="tab"
            aria-selected={view === v}
            onClick={() => onViewChange(v)}
            className={cn(
              "inline-flex min-h-8 items-center gap-1.5 rounded-full px-3 py-2 type-button-sm transition-colors md:gap-2 md:px-4",
              view === v ? "bg-canvas text-ink shadow-level-1" : "text-ink-mute hover:text-ink",
            )}
          >
            {/* 휴대폰에서는 글자만 — '주 시작'과 한 줄에 들어가게 */}
            <Icon className="h-4 w-4 max-sm:hidden" strokeWidth={1.75} />
            {label}
          </button>
        ))}
      </div>
      </div>
    </div>
  );
}

/**
 * 일정 고르기 — 전체 · 서류 · 필기 · 면접 · 발표 · 접수 가운데 하나. 누르면 달력에 그 일정만 남아요.
 * 버튼 색이 달력의 일정 색이라 범례도 겸해요. 휴대폰에서는 두 글자로 줄여 여섯 개가 한눈에 들어와요.
 */
function TypeTabs({ filters, onChange }: { filters: Filters; onChange: (f: Filters) => void }) {
  const current = activeView(filters);
  const tab = "inline-flex min-h-10 items-center justify-center gap-1.5 rounded-full border type-button-sm whitespace-nowrap transition-colors max-md:px-0 md:px-4";
  const idle = "border-hairline-input bg-canvas text-ink-secondary hover:bg-canvas-soft";
  return (
    <div role="group" aria-label="일정 고르기">
      <p className="type-caption text-ink-mute" aria-live="polite">
        {current ? (
          <>
            <b className={cn("font-bold", EVENT_META[current.types[0]].text)}>{current.label}</b> 일정만 보고 있어요
          </>
        ) : (
          "보고 싶은 일정을 누르면 그 일정만 보여요"
        )}
      </p>
      <div className="mt-2 grid grid-cols-6 gap-1.5 md:flex md:flex-wrap md:gap-2">
        <button type="button" aria-pressed={!current} onClick={() => onChange({ ...filters, types: ALL_TYPES })} className={cn(tab, current ? idle : "border-primary bg-primary text-on-primary")}>
          전체
        </button>
        {EVENT_VIEWS.map((v) => {
          const on = current?.key === v.key;
          return (
            <button
              key={v.key}
              type="button"
              aria-pressed={on}
              aria-label={`${v.label}만 보기`}
              onClick={() => onChange({ ...filters, types: on ? ALL_TYPES : v.types })}
              className={cn(tab, on ? cn(EVENT_META[v.types[0]].border, EVENT_META[v.types[0]].dot, "text-canvas") : idle)}
            >
              {!on && (
                <span className="flex gap-0.5">
                  {v.types.map((t) => (
                    <span key={t} className={cn("h-2 w-2 rounded-full max-md:h-1.5 max-md:w-1.5", EVENT_META[t].dot)} />
                  ))}
                </span>
              )}
              <span className="md:hidden">{v.short}</span>
              <span className="max-md:hidden">{v.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function FilterBar({
  filters,
  onChange,
  favoriteCount,
}: {
  filters: Filters;
  onChange: (f: Filters) => void;
  favoriteCount: number;
}) {
  const set = (patch: Partial<Filters>) => onChange({ ...filters, ...patch });
  const [showAllCategories, setShowAllCategories] = useState(false);
  const visibleCategories = CATEGORY_ORDER.filter(
    (c) => showAllCategories || PRIMARY_CATEGORIES.includes(c) || filters.categories.includes(c),
  );
  const hiddenCategories = CATEGORY_ORDER.length - visibleCategories.length;

  const toggleCategory = (c: Category) =>
    set({
      categories: filters.categories.includes(c)
        ? filters.categories.filter((x) => x !== c)
        : [...filters.categories, c],
    });

  return (
    <div className="space-y-3">
      <TypeTabs filters={filters} onChange={onChange} />

      {/* 검색 + 조건 */}
      <div className="flex flex-col gap-2 md:flex-row md:flex-wrap md:items-center">
        <label className="relative min-w-[200px] flex-1 md:max-w-xs">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-ink-mute" strokeWidth={1.75} />
          <span className="sr-only">기관명 검색</span>
          <input
            type="search"
            value={filters.query}
            onChange={(e) => set({ query: e.target.value })}
            placeholder="기관명 검색 (예: 신보, 캠코)"
            className="input w-full !pl-9"
          />
        </label>
        <div className="no-scrollbar fade-x -mx-4 flex items-center gap-2 overflow-x-auto px-4 md:mx-0 md:overflow-visible md:px-0 md:fade-x-none">
        <button
          type="button"
          onClick={() => set({ favoritesOnly: !filters.favoritesOnly })}
          aria-pressed={filters.favoritesOnly}
          className={cn("btn btn-sm shrink-0", filters.favoritesOnly ? "btn-on-dark" : "btn-toggle")}
        >
          <Star className={cn("h-4 w-4", filters.favoritesOnly && "fill-lemon text-lemon")} strokeWidth={1.75} />
          관심기관만
          <span className="tabular opacity-70">{favoriteCount}</span>
        </button>
        <select
          value={filters.major}
          onChange={(e) => set({ major: e.target.value as MajorType | "all" })}
          className="input shrink-0"
          aria-label="전공 시험 유형"
        >
          <option value="all">전공 전체</option>
          {(["none", "integrated", "single"] as const).map((m) => (
            <option key={m} value={m}>
              {MAJOR_META[m].label}
            </option>
          ))}
        </select>
        <select
          value={filters.hire}
          onChange={(e) => set({ hire: e.target.value as Filters["hire"] })}
          className="input shrink-0"
          aria-label="채용 구분"
        >
          <option value="all">신입 + 체험형 인턴</option>
          <option value="new">신입 채용만</option>
          <option value="intern">체험형 인턴만</option>
        </select>
        <button
          type="button"
          onClick={() => set({ blindOnly: !filters.blindOnly })}
          aria-pressed={filters.blindOnly}
          className={cn("btn btn-sm shrink-0", filters.blindOnly ? "btn-on-dark" : "btn-toggle")}
        >
          블라인드만
        </button>
        {!isDefaultFilters(filters) && (
          <button
            type="button"
            onClick={() => onChange(DEFAULT_FILTERS)}
            className="btn btn-sm shrink-0 text-primary-text hover:bg-canvas-soft"
          >
            <RotateCcw className="h-4 w-4" strokeWidth={1.75} />
            초기화
          </button>
        )}
        </div>
      </div>

      {/* 기관 분류 — 대표 4개 + 더보기 */}
      <div className="no-scrollbar fade-x -mx-4 flex gap-2 overflow-x-auto px-4 md:mx-0 md:flex-wrap md:overflow-visible md:px-0 md:fade-x-none">
        <button
          type="button"
          onClick={() => set({ categories: [] })}
          aria-pressed={filters.categories.length === 0}
          className={cn("btn btn-sm shrink-0", filters.categories.length === 0 ? "btn-on-dark" : "btn-toggle")}
        >
          모든 기관
        </button>
        {visibleCategories.map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => toggleCategory(c)}
            aria-pressed={filters.categories.includes(c)}
            className={cn("btn btn-sm shrink-0", filters.categories.includes(c) ? "btn-on-dark" : "btn-toggle")}
          >
            {CATEGORY_META[c].label}
          </button>
        ))}
        {hiddenCategories > 0 && (
          <button
            type="button"
            onClick={() => setShowAllCategories(true)}
            className="btn btn-sm btn-toggle shrink-0 !border-dashed text-primary-text"
          >
            <Plus className="h-4 w-4" strokeWidth={1.75} />
            더보기 <span className="tabular opacity-60">{hiddenCategories}</span>
          </button>
        )}
        {showAllCategories && (
          <button
            type="button"
            onClick={() => setShowAllCategories(false)}
            className="btn btn-sm btn-toggle shrink-0 text-ink-mute"
          >
            접기
          </button>
        )}
      </div>

      {/* 달력 읽는 법 */}
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 type-micro text-ink-mute">
        {(["interview1", "interview2"] as const).map((t) => (
          <span key={t} className="inline-flex items-center gap-1.5">
            <span className={cn("h-2 w-2 rounded-full", EVENT_META[t].dot)} />
            {EVENT_META[t].label}
          </span>
        ))}
        <span className="inline-flex items-center gap-1.5">
          <span className="h-3 w-5 rounded-xs border border-dashed border-ink-mute" />
          예상 일정
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-3 w-5 rounded-xs border border-hairline bg-past" />
          지난 날
        </span>
      </div>
    </div>
  );
}
