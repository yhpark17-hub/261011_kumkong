/**
 * 금콩 웹사이트 — 앱 API·웹뷰·공유 링크의 기준 주소
 * 새 주소 www.kumkong.com 으로의 이사는 잠시 멈춤 (사이트 src/lib/site-move.ts 의 MOVE_ACTIVE) — 다시 켤 때 여기도 새 주소로
 */
export const SITE_URL = (process.env.EXPO_PUBLIC_SITE_URL ?? 'https://kumkong.vercel.app').replace(/\/$/, '');

export const siteUrl = (path: string) => `${SITE_URL}${path.startsWith('/') ? path : `/${path}`}`;

/**
 * 앱 안에서 그대로 여는 금콩 주소들 — 예전 주소와 www 없는 주소도 금콩이에요.
 * (사이트는 앱 웹뷰가 옛 주소로 들어와도 넘기지 않고 그대로 보여 줘요: 사이트 src/proxy.ts)
 */
export const SITE_ORIGINS = [...new Set([new URL(SITE_URL).origin, 'https://www.kumkong.com', 'https://kumkong.com', 'https://kumkong.vercel.app'])];
