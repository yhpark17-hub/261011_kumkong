import type { Metadata, Viewport } from "next";
import "pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css";
import "./globals.css";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { MobileTabBar } from "@/components/layout/MobileTabBar";
import { FeedbackFab, FeedbackHost } from "@/components/feedback/Feedback";
import { Tracker } from "@/components/analytics/Tracker";
import { AdsenseScript } from "@/components/app-view";
import { MovedNotice } from "@/components/layout/MovedNotice";
import { APP_MODE_SCRIPT } from "@/lib/app-view";
import { MOVE_RECEIVE_SCRIPT } from "@/lib/site-move";
import { ADSENSE_CLIENT, OG_IMAGE, SITE } from "@/lib/site";

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: {
    default: SITE.title,
    template: `%s | ${SITE.name}`,
  },
  description: SITE.description,
  keywords: [
    "금융공기업",
    "금공",
    "공기업 채용",
    "채용 달력",
    "A매치",
    "NCS",
    "한국은행 채용",
    "금감원 채용",
    "산업은행 채용",
    "신용보증기금 채용",
    "알리오 경쟁률",
    "자소서 항목",
  ],
  openGraph: {
    type: "website",
    locale: "ko_KR",
    siteName: SITE.name,
    title: SITE.title,
    description: SITE.description,
    images: [OG_IMAGE],
  },
  // 제목·설명·이미지는 페이지마다의 og:* 를 그대로 써요 (여기 적으면 모든 페이지가 사이트 기본값으로 공유됨)
  twitter: { card: "summary_large_image" },
  // 대표 주소(canonical)는 페이지마다 — 여기 두면 따로 안 정한 페이지가 '홈과 같은 페이지'로 알려져요
  // 검색 등록 소유 확인 (네이버 서치어드바이저) — 모든 페이지 <head> 에 들어가요
  // 앞: 옛 주소 kumkong.vercel.app · 뒤: 새 주소 www.kumkong.com (2026-12-06). 확인이 풀리지 않게 둘 다 둬요
  verification: {
    other: {
      "naver-site-verification": [
        "47e31a4fc989d1ce09c99baf2d0166d94731c709",
        "9c86853950c8b9674921d6a520036d0e01822b49",
      ],
    },
  },
  ...(ADSENSE_CLIENT ? { other: { "google-adsense-account": ADSENSE_CLIENT } } : {}),
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#12172e" },
  ],
};

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  // 구글 검색 결과 로고 옆 '사이트 이름'. name 을 못 쓰면 alternateName 을 앞에서부터 봐요(한글로 남게 도메인은 넣지 않음)
  name: SITE.name,
  alternateName: ["금콩 채용 캘린더"],
  url: SITE.url,
  description: SITE.description,
  inLanguage: "ko-KR",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // suppressHydrationWarning: 금콩 앱 웹뷰에서만 아래 스크립트가 data-app 을 붙여요
    <html lang="ko" className="h-full antialiased" suppressHydrationWarning>
      <body className="relative isolate flex min-h-full flex-col">
        {/* 앱 웹뷰 표시 — 그리기 전에 붙여야 머리·탭이 깜빡이지 않아요 */}
        <script dangerouslySetInnerHTML={{ __html: APP_MODE_SCRIPT }} />
        {/* 옛 주소(kumkong.vercel.app)에서 넘어오며 실어 온 브라우저 기록 받기 — 화면이 기록을 읽기 전에 (lib/site-move.ts) */}
        <script dangerouslySetInnerHTML={{ __html: MOVE_RECEIVE_SCRIPT }} />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
        <SiteHeader />
        <main className="flex-1">{children}</main>
        <SiteFooter />
        <MobileTabBar />
        <FeedbackFab />
        <FeedbackHost />
        <MovedNotice />
        <Tracker />
        {ADSENSE_CLIENT && <AdsenseScript client={ADSENSE_CLIENT} />}
      </body>
    </html>
  );
}
