import { NextResponse, type NextRequest } from "next/server";
import {
  MOVE_ACTIVE,
  MOVE_COOKIES,
  MOVE_HASH,
  MOVE_STORAGE_PREFIXES,
  MOVE_STORAGE_SKIP,
  OLD_HOST,
  PRODUCTION_ORIGIN,
  VOTER_COOKIE,
  VOTER_TOKEN,
} from "@/lib/site-move";

/**
 * 옛 주소(kumkong.vercel.app) → 새 주소(www.kumkong.com) — 자세한 흐름은 lib/site-move.ts
 * - 사람이 브라우저로 화면을 열 때: 이 브라우저의 기록을 챙겨 넘기는 짧은 중간 페이지
 * - 검색 로봇·RSS·그 밖의 요청: 같은 경로로 영구 이동(308)
 * - 앱 웹뷰·/api: 그대로 (matcher 에서 /api 를 빼고, 앱은 아래에서 통과)
 */

/** 화면을 여는 사람인 척하는 수집기는 바로 넘김 (기록 옮기기가 필요 없어요) */
const BOT = /bot|crawl|spider|slurp|yeti|daum\/|scrap|facebookexternalhit|embedly|whatsapp|telegram|discord|curl|wget|python|node-fetch|go-http|headless/i;

/** 기록이 너무 많으면 주소가 길어지니 큰 것부터 덜어 내요 */
const MAX_PAYLOAD = 60_000;

const escapeHtml = (s: string) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
/** <script> 안에 넣는 JSON — '</script>' 로 끊기지 않게 */
const scriptJson = (v: unknown) => JSON.stringify(v).replace(/</g, "\\u003c");

function movingPage(target: string, voter: string | null): Response {
  const script = `(function(){var t=${scriptJson(target)},p=${scriptJson(MOVE_STORAGE_PREFIXES)},skip=${scriptJson(MOVE_STORAGE_SKIP)},ck=${scriptJson(MOVE_COOKIES)},s={},c={};
try{for(var i=0;i<localStorage.length;i++){var k=localStorage.key(i);if(k&&p.some(function(x){return k.indexOf(x)===0})&&!skip.some(function(x){return k.indexOf(x)===0}))s[k]=localStorage.getItem(k)}}catch(e){}
document.cookie.split("; ").forEach(function(x){var j=x.indexOf("=");if(j>0&&ck.indexOf(x.slice(0,j))>=0)c[x.slice(0,j)]=x.slice(j+1)});
var m={s:s,c:c,v:${scriptJson(voter)},r:document.referrer||""},q=encodeURIComponent(JSON.stringify(m));
var ks=Object.keys(s).sort(function(a,b){return s[b].length-s[a].length});while(q.length>${MAX_PAYLOAD}&&ks.length){delete s[ks.shift()];q=encodeURIComponent(JSON.stringify(m))}
location.replace(t+"#${MOVE_HASH}"+q)})();`;
  const href = escapeHtml(target);
  const html = `<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>금콩 · 새 주소로 이동</title><link rel="canonical" href="${href}"><noscript><meta http-equiv="refresh" content="0;url=${href}"></noscript><script>${script}</script></head><body style="margin:0;padding:40px 24px;font-family:system-ui,sans-serif;color:#1c1f3d;text-align:center"><p>금콩 주소가 <b>www.kumkong.com</b> 으로 바뀌었어요.</p><p><a href="${href}" style="color:#533afd">새 주소로 이동</a></p></body></html>`;
  return new Response(html, {
    headers: {
      "content-type": "text/html; charset=utf-8",
      // 이 브라우저의 후기 표시가 들어 있어 어디에도 저장되면 안 돼요
      "cache-control": "private, no-store",
      "x-robots-tag": "noindex",
      // 새 주소가 '옛 주소에서 넘어왔다'는 걸 알아야 기록을 받아요 (lib/site-move.ts)
      "referrer-policy": "origin",
    },
  });
}

export function proxy(request: NextRequest) {
  // 이사 스위치가 꺼져 있으면 옛 주소도 그대로 (lib/site-move.ts)
  if (!MOVE_ACTIVE) return NextResponse.next();
  const host = (request.headers.get("host") ?? "").split(":")[0].toLowerCase();
  if (host !== OLD_HOST) return NextResponse.next();

  const ua = request.headers.get("user-agent") ?? "";
  if (/KumkongApp\//.test(ua)) return NextResponse.next();

  const { pathname, search } = request.nextUrl;
  const target = `${PRODUCTION_ORIGIN}${pathname}${search}`;

  const opensPage =
    request.method === "GET" &&
    request.headers.get("sec-fetch-dest") === "document" &&
    request.headers.get("sec-fetch-mode") === "navigate" &&
    !BOT.test(ua);
  if (opensPage) {
    const voter = request.cookies.get(VOTER_COOKIE)?.value ?? null;
    return movingPage(target, voter && VOTER_TOKEN.test(voter) ? voter : null);
  }
  return NextResponse.redirect(target, 308);
}

export const config = {
  // 옛 주소에서만 돌아요. /api 는 앱·자동 루틴용이라 넘기지 않아요. (matcher 는 글자 그대로 써야 해요)
  matcher: [
    {
      source: "/((?!api/|_next/static|_next/image).*)",
      has: [{ type: "host", value: "kumkong\\.vercel\\.app" }],
    },
  ],
};
