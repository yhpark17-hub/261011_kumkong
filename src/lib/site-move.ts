/**
 * 주소 이사 (2026-12-05): kumkong.vercel.app → www.kumkong.com
 * (Vercel 에서 kumkong.com 은 www.kumkong.com 으로 넘어가게 연결돼 있어요)
 *
 * - 옛 주소로 브라우저에서 들어오면 src/proxy.ts 가 짧은 중간 페이지를 보내요.
 *   그 페이지가 이 브라우저의 기록(관심 기관·읽은 글·점심 3문제 등)을 읽어 새 주소의 같은 화면으로 넘겨요.
 *   기록은 주소의 # 뒤에 실어 보내서 서버로는 가지 않아요.
 * - 새 주소에서는 MOVE_RECEIVE_SCRIPT 가 그 기록을 받아 넣고(이미 있는 값은 그대로), 안내 띠를 한 번 띄워요.
 * - 앱 웹뷰(KumkongApp)와 /api 는 옛 주소에서도 그대로 응답해요 — 넘기면 앱 화면이 바깥 브라우저로 튕기고,
 *   자동 루틴의 인증 헤더가 다른 주소로 넘어가며 떨어져요.
 *
 * proxy 에서도 읽으므로 다른 모듈을 import 하지 않아요.
 */

/**
 * 이사 스위치 — true 면 대표 주소가 www.kumkong.com 이고 옛 주소에서 새 주소로 넘겨요.
 * false 로 바꾸면 옛 주소가 대표 주소로 돌아가고 넘김도 멈춰요(앱 기본 주소 mobile/src/constants/site.ts 도 함께).
 * 2026-12-05: kumkong.com 이 새로 등록된 주소라(예전 주인 시절 기록도 있음) 맥아피·RAV 가 막아서 잠시 껐다가,
 * 2026-12-06 운영자가 막히지 않는 걸 확인해 다시 켰어요.
 */
export const MOVE_ACTIVE = true;

export const PRODUCTION_ORIGIN = "https://www.kumkong.com";
export const OLD_HOST = "kumkong.vercel.app";
export const OLD_ORIGIN = `https://${OLD_HOST}`;

/** 새 주소로 넘길 때 # 뒤에 붙는 표시 */
export const MOVE_HASH = "kk-move=";

/** 옮겨 갈 localStorage 키 앞머리 (운영자 글 임시 저장본은 크고 서버에도 있어서 빼요) */
export const MOVE_STORAGE_PREFIXES = ["kumkong:", "kk-drill:"];
export const MOVE_STORAGE_SKIP = ["kumkong:admin-draft:"];

/** 옮겨 갈 화면 설정 쿠키 — 운영자 로그인(kk_admin)은 옮기지 않아요 */
export const MOVE_COOKIES = ["kk_week_start", "kk_blog_view", "kk_news_view"];

/** 필기 후기 '내 응답 고치기'용 무작위 표시 (httpOnly 라 서버가 읽어 실어 주고, 새 주소의 /api/move 가 다시 심어요) */
export const VOTER_COOKIE = "kk_voter";
export const VOTER_TOKEN = /^[a-f0-9]{32}$/;

/** 옮겨 온 직후임을 알리는 sessionStorage 키 (안내 띠·방문 통계의 처음 유입 경로) */
export const MOVED_FLAG = "kk:moved";
export const MOVED_REFERRER = "kk:ref";

/**
 * 새 주소에서 그리기 전에 도는 스크립트 (layout 의 <body> 맨 앞).
 * 옛 주소의 중간 페이지에서 넘어온 경우에만(document.referrer 가 옛 주소) 기록을 받아 넣어요.
 * 다른 곳에서 꾸민 # 링크로 남의 기록·표시를 심지 못하게 하려는 확인이에요.
 */
export const MOVE_RECEIVE_SCRIPT = `(function(){try{var h=location.hash,k="#${MOVE_HASH}";if(h.indexOf(k)!==0)return;history.replaceState(history.state,"",location.pathname+location.search);if(document.referrer.indexOf("https://${OLD_HOST}/")!==0)return;var m=JSON.parse(decodeURIComponent(h.slice(k.length)));var s=m.s||{},ok=${JSON.stringify(MOVE_STORAGE_PREFIXES)},ck=${JSON.stringify(MOVE_COOKIES)};for(var x in s){if(typeof s[x]==="string"&&ok.some(function(p){return x.indexOf(p)===0})&&localStorage.getItem(x)===null)localStorage.setItem(x,s[x])}var c=m.c||{};for(var n in c){if(ck.indexOf(n)>=0&&/^[\\w.-]{1,40}$/.test(c[n])&&!new RegExp("(^|; )"+n+"=").test(document.cookie))document.cookie=n+"="+c[n]+"; path=/; max-age=31536000; samesite=lax"}sessionStorage.setItem("${MOVED_FLAG}","1");sessionStorage.setItem("${MOVED_REFERRER}",typeof m.r==="string"?m.r:"");if(typeof m.v==="string"&&${VOTER_TOKEN}.test(m.v))fetch("/api/move",{method:"POST",body:m.v,keepalive:true}).catch(function(){})}catch(e){}})();`;
