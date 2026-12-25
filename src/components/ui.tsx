import MARK from "@/lib/logo-mark.json";
import { BLIND_META, CATEGORY_META, EVENT_META, avatarTone } from "@/lib/meta";
import type { Blind, Category, Company, EventType } from "@/lib/types";

export function cn(...parts: (string | false | null | undefined)[]) {
  return parts.filter(Boolean).join(" ");
}

/**
 * 금콩 로고 '어긋난 콩' — 선으로 그린 콩과, 왼쪽 아래로 비켜난 노란 면. 바탕 없이 콩만 써요.
 * 좌표는 lib/logo-mark.json (앱 아이콘도 같은 값으로 만들어요). 선 색은 globals.css 의 --logo-line — 어두운 화면에서는 크림색.
 */
export function Logo({ className = "h-8 w-8" }: { className?: string }) {
  return (
    <svg viewBox={`0 0 ${MARK.box} ${MARK.box}`} className={className} aria-hidden>
      <path d={MARK.fill} fill={MARK.yellow} />
      <path d={MARK.line} fill="none" strokeWidth={MARK.lineWidth} strokeLinejoin="round" style={{ stroke: "var(--logo-line)" }} />
    </svg>
  );
}

/** 일정 유형 태그 — pill-tag 형태 */
export function EventTag({
  type,
  label,
  size = "md",
  className,
}: {
  type: EventType;
  /** 회차 라벨 (예: "1차 면접 ① 토론") */
  label?: string;
  size?: "sm" | "md";
  className?: string;
}) {
  const m = EVENT_META[type];
  return (
    <span
      className={cn(
        size === "sm" ? "tag" : "tag type-caption !px-3",
        m.soft,
        m.text,
        className,
      )}
    >
      <span className={cn("h-1.5 w-1.5 rounded-full", m.dot)} />
      {label ?? m.label}
    </span>
  );
}

const AVATAR_PX = { xs: 24, sm: 32, md: 40, lg: 64 } as const;

/**
 * 기관 아바타 — 로고가 있으면 흰 타일 위에 로고, 없으면 약칭 글자.
 * 로고는 각 기관의 상표이며 기관 식별 목적으로만 표시합니다.
 */
export function CompanyAvatar({
  company,
  size = "md",
}: {
  company: Pick<Company, "id" | "shortName" | "avatar" | "logo">;
  size?: "xs" | "sm" | "md" | "lg";
}) {
  const dims =
    size === "xs"
      ? "h-6 w-6 text-[9px] leading-none font-bold rounded"
      : size === "sm"
        ? "h-8 w-8 type-micro-cap rounded-md"
        : size === "lg"
          ? "h-16 w-16 type-body-lg !font-normal rounded-lg"
          : "h-10 w-10 type-caption rounded-md";
  if (company.logo) {
    const px = AVATAR_PX[size];
    return (
      <span
        className={cn(
          "inline-flex shrink-0 items-center justify-center overflow-hidden border border-hairline/70 bg-[#ffffff]",
          dims,
          size === "lg" ? "p-2" : size === "xs" ? "p-0.5" : "p-1",
        )}
        aria-hidden
      >
        {/* 작은 파일을 고정된 주소로 그대로 써요. next/image 는 배포할 때마다 주소(?dpl=)를 바꿔서, 브라우저에 담아 둔 로고를 매번 새로 받느라 빈 칸이 보였어요 */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={company.logo} alt="" width={px} height={px} loading={size === "lg" ? "eager" : "lazy"} decoding="async" className="h-full w-full object-contain" />
      </span>
    );
  }
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center justify-center text-on-primary",
        avatarTone(company.id),
        dims,
      )}
      aria-hidden
    >
      {company.avatar ?? company.shortName.slice(0, 3)}
    </span>
  );
}

export function CategoryBadge({ category }: { category: Category }) {
  return <span className="tag bg-canvas-soft text-ink-secondary">{CATEGORY_META[category].label}</span>;
}

export function BlindBadge({ blind }: { blind: Blind }) {
  const m = BLIND_META[blind];
  return (
    <span className={cn("tag", m.tone)} title={m.desc}>
      {m.label}
    </span>
  );
}

/** 정보 칩 (과목·직렬 등) — hairline 테두리 pill */
export function Chip({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full bg-canvas-soft px-3 py-1 type-caption font-medium text-ink-secondary",
        className,
      )}
    >
      {children}
    </span>
  );
}

/** card-feature-light: canvas + hairline + rounded lg(12px), 선택적으로 Level 1 그림자 */
export function Card({
  children,
  className,
  id,
  as: Tag = "section",
}: {
  children: React.ReactNode;
  className?: string;
  id?: string;
  as?: "section" | "div" | "article" | "aside";
}) {
  return (
    <Tag id={id} className={cn("card shadow-level-1", className)}>
      {children}
    </Tag>
  );
}

/** 섹션 위 작은 라벨 — 주황 갈색 굵은 글씨 */
export function Eyebrow({ children, className }: { children: React.ReactNode; className?: string }) {
  return <p className={cn("text-[13px] leading-5 font-extrabold text-accent-text", className)}>{children}</p>;
}
