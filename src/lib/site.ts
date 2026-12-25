import type { Metadata } from "next";
import { MOVE_ACTIVE, OLD_ORIGIN, PRODUCTION_ORIGIN } from "./site-move";

/**
 * 사이트 기본 주소 (sitemap·OG 이미지·canonical 에 사용)
 * 1) NEXT_PUBLIC_SITE_URL (따로 정했을 때)
 * 2) Vercel 에서는 대표 주소 — 이사 스위치(lib/site-move.ts 의 MOVE_ACTIVE)가 켜지면 www.kumkong.com, 꺼져 있으면 kumkong.vercel.app
 * 3) 로컬
 * Vercel 이 넣어 주는 운영 주소(VERCEL_PROJECT_PRODUCTION_URL)는 '가장 짧은 주소'를 골라서, www 로 넘어가는 kumkong.com 이 잡힐 수 있어 쓰지 않아요.
 */
function siteUrl(): string {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (explicit) return explicit.replace(/\/$/, "");
  const onVercel = process.env.NEXT_PUBLIC_VERCEL_PROJECT_PRODUCTION_URL || process.env.VERCEL_PROJECT_PRODUCTION_URL;
  if (onVercel) return MOVE_ACTIVE ? PRODUCTION_ORIGIN : OLD_ORIGIN;
  return "http://localhost:3000";
}

export const SITE = {
  name: "금콩",
  title: "금콩 · 금융공기업 채용 캘린더",
  tagline: "금융공기업·공공기관 채용 일정을 한 달력에",
  description:
    "한국은행·금감원·산업은행·신용보증기금 등 금융공기업과 공공기관, 공제회, 중앙회, 시중은행 채용 일정(서류 마감·필기·면접)을 달력으로 한눈에. 필기 과목, 전공 유무, 블라인드 여부, 알리오 경쟁률, 자소서 항목까지 정리했습니다.",
  url: siteUrl(),
  contactEmail: "kumkong1013@gmail.com",
} as const;

/**
 * 카카오톡·SNS 공유 썸네일 (public/og/kumkong.png, 1200×630)
 * 페이지별로 openGraph 를 덮어쓰면 상위 이미지가 사라지므로 각 페이지에서도 함께 넣습니다.
 */
export const OG_IMAGE = { url: "/og/kumkong.png", width: 1200, height: 630, alt: "금콩 · 금융공기업·공공기관 채용 캘린더" } as const;

type OpenGraph = NonNullable<Metadata["openGraph"]>;

/**
 * 페이지별 공유 정보(og:*) — 페이지에서 openGraph 를 쓰면 상위 값이 통째로 바뀌므로
 * 사이트 공통 값(종류·언어·사이트 이름·주소·기본 이미지)을 깔고 페이지 값으로 덮어써요.
 * fileImage: 그 경로에 opengraph-image 파일(그때그때 그리는 썸네일)이 있으면 기본 이미지를 빼야 그 그림이 쓰여요.
 */
export function pageOpenGraph(path: string, og: OpenGraph, { fileImage = false }: { fileImage?: boolean } = {}): OpenGraph {
  const base = { type: "website", locale: "ko_KR", siteName: SITE.name, url: path };
  return (fileImage ? { ...base, ...og } : { ...base, images: [OG_IMAGE], ...og }) as OpenGraph;
}

/** 목록·안내 페이지 메타데이터 — 제목·설명·대표 주소에 더해, 카톡 공유·검색에도 이 페이지의 제목·설명이 나가게 */
export function pageMetadata({ title, description, path, alternates }: { title: string; description: string; path: string; alternates?: Metadata["alternates"] }): Metadata {
  return {
    title,
    description,
    alternates: { ...alternates, canonical: path },
    openGraph: pageOpenGraph(path, { title: `${title} | ${SITE.name}`, description }),
  };
}

/** Google AdSense 퍼블리셔 ID (예: ca-pub-1234567890123456). 비어 있으면 광고 대신 자리표시만 보입니다. */
export const ADSENSE_CLIENT = process.env.NEXT_PUBLIC_ADSENSE_CLIENT ?? "";

/** 이 광고 자리가 실제로 켜져 있는지 (꺼져 있으면 자리를 비워 두지 않으려고) */
export const adEnabled = (slot: string) => Boolean(ADSENSE_CLIENT && slot);

/** 광고 단위 슬롯 ID — AdSense 콘솔에서 만든 광고 단위 ID로 교체하세요. */
export const AD_SLOTS = {
  homeTop: process.env.NEXT_PUBLIC_AD_SLOT_HOME_TOP ?? "",
  sidebar: process.env.NEXT_PUBLIC_AD_SLOT_SIDEBAR ?? "",
  sidebarSticky: process.env.NEXT_PUBLIC_AD_SLOT_SIDEBAR_STICKY ?? "",
  inFeed: process.env.NEXT_PUBLIC_AD_SLOT_INFEED ?? "",
  inArticle: process.env.NEXT_PUBLIC_AD_SLOT_INARTICLE ?? "",
} as const;
