/**
 * 기관 누리집 채용 게시판 감시 — 공통 핵심 (서버 크론 src/lib/server/board-scan.ts 가 씀)
 *
 * 은행·공제회·금융 협회·지방공기업은 잡알리오에 나오지 않아서, 전에는 점검 루틴이 순번대로 볼 때까지 새 공고를 몰랐어요
 * (2026-12 엔지니어링공제조합: 10/20 뒤로 순번이 안 돌아와 12/24 공고를 놓침).
 * 그래서 각 기관이 직접 운영하는 채용 게시판의 '글 제목'만 매시간 읽고, 처음 보는 제목이 나오면 알려요.
 *
 * 새 게시판을 넣을 때: 기관 공식 누리집(또는 기관이 쓰는 채용 사이트)이고 robots.txt 가 막지 않는 곳만.
 * recruit.incruit.com·*.career.co.kr·클린아이는 자동 수집을 막아 두어서 넣지 않아요 — 이런 기관은 루틴이 매일 직접 봐요.
 */

const UA = "Mozilla/5.0 (compatible; KumkongJobCalendar; +https://www.kumkong.com)";
const Y = "https://";

/**
 * kind
 * - page: 화면에 있는 채용 글 제목을 모두 읽음 (게시판 목록·채용 사이트 첫 화면)
 * - recruiter: *.recruiter.co.kr — 사이트맵의 공고 번호
 * - egic / kscfc: 화면이 목록을 따로 불러오는 곳
 * weak: 채용이 없을 때 빈 화면만 보여 주는 곳 — 읽기는 하되, 새 공고를 놓칠 수 있어 루틴도 매일 함께 봐요
 * blocked: 클라우드 서버의 접속을 받지 않는 곳(2026-12-25 확인: 연결 시간 초과·끊김, kscfc 는 인증서 문제). 서버는 읽지 않고 루틴이 매일 직접 봐요 — 우회하지 않아요
 * @type {{ id: string, url: string, kind: "page" | "recruiter" | "egic" | "kscfc", weak?: boolean, blocked?: boolean }[]}
 */
const ALL = [
  // 공제회·공제조합
  { id: "efc", kind: "egic", url: `${Y}www.egic.co.kr/web/wcp/WCPRE01M01.html` },
  { id: "kscfc", kind: "kscfc", blocked: true, url: `${Y}www.kfinco.co.kr/corp/recruit/list` },
  { id: "kmbc", kind: "page", weak: true, url: `${Y}seolbi.career.greetinghr.com` },
  { id: "poba", kind: "page", blocked: true, url: `${Y}poba.saramin.co.kr` },
  { id: "haewoon", kind: "page", blocked: true, url: `${Y}theksa.saramin.co.kr` },
  // 협동조합·협회·유관기관
  { id: "cu", kind: "page", url: `${Y}www.cu.co.kr/cu/na/ntt/selectNttList.do?mi=100072&bbsId=1012` },
  { id: "cu", kind: "page", url: `${Y}www.cu.co.kr/cu/na/ntt/selectNttList.do?mi=100074&bbsId=1070` },
  { id: "kfcc", kind: "page", url: `${Y}www.kfcc.co.kr/recruit/rec0095.do` },
  { id: "nfcf", kind: "page", blocked: true, url: `${Y}www.nfcf.or.kr/forest/user.tdf?a=user.board.BoardApp&c=2001&board_id=GPB_RECRUIT&mc=KOR_RCT_NTC` },
  { id: "crefia", kind: "page", blocked: true, url: `${Y}www.crefia.or.kr/portal/news/recruit/recruitGuide.xx` },
  { id: "fsb", kind: "page", blocked: true, url: `${Y}fsb.saramin.co.kr` },
  { id: "krx", kind: "page", blocked: true, url: `${Y}krx.saramin.co.kr` },
  { id: "ksd", kind: "page", blocked: true, url: `${Y}ksd.saramin.co.kr` },
  { id: "koscom", kind: "page", blocked: true, url: `${Y}koscom.applyin.co.kr` },
  // 중앙은행·감독기구
  { id: "bok", kind: "page", url: `${Y}apply.bok.or.kr` },
  { id: "fss", kind: "page", url: `${Y}www.fss.or.kr/emp/main/main.do?menuNo=800000` },
  // 은행·캐피탈·보험
  { id: "hana", kind: "recruiter", weak: true, url: `${Y}hanabank.recruiter.co.kr` },
  { id: "busanbank", kind: "recruiter", url: `${Y}busanbank.recruiter.co.kr` },
  { id: "knbank", kind: "recruiter", url: `${Y}knbank.recruiter.co.kr` },
  { id: "imbank", kind: "recruiter", url: `${Y}im.recruiter.co.kr` },
  { id: "jbbank", kind: "recruiter", url: `${Y}jbbank.recruiter.co.kr` },
  { id: "shcap", kind: "recruiter", url: `${Y}shcap.recruiter.co.kr` },
  { id: "sgi", kind: "recruiter", url: `${Y}sgic.recruiter.co.kr` },
  { id: "koreanre", kind: "recruiter", url: `${Y}koreanre.recruiter.co.kr` },
  { id: "kjbank", kind: "page", blocked: true, url: `${Y}kjbank.saramin.co.kr` },
  { id: "nhcap", kind: "page", blocked: true, url: `${Y}nhcapital.saramin.co.kr` },
  { id: "ksfc", kind: "page", blocked: true, url: `${Y}ksfc.saramin.co.kr` },
  { id: "kdbcap", kind: "page", blocked: true, url: `${Y}www.kdbc.co.kr/recruitPublic` },
  { id: "kbcap", kind: "page", url: `${Y}jrs.jobkorea.co.kr/kbcapital` },
  // 지방공기업·출연기관
  { id: "ish", kind: "page", url: `${Y}www.i-sh.co.kr/main/lay2/program/S1T542C544/www/brd/m_259/list.do?multi_itm_seq=128` },
  { id: "seoulenergy", kind: "page", url: `${Y}www.i-se.co.kr/intro82` },
  { id: "swr", kind: "page", url: `${Y}www.swr.or.kr/cpage/board/job.do?menu_cd=C0003&srch_input1=00002` },
  { id: "gijang", kind: "page", url: `${Y}www.gijangcmc.or.kr/cmc/06_notice/notice_03.asp?id=che` },
  { id: "sema", kind: "page", url: `${Y}www.sema.or.kr/sema/bbs/B0000022/list.do?menuNo=200032` },
  { id: "cepa", kind: "page", url: `${Y}www.cepa.or.kr/notice/notice.do?pm=6&ms=17` },
  { id: "klid", kind: "page", blocked: true, url: `${Y}www.klid.or.kr/open/bbs.do?PID=hreAnc` },
];

/** 서버가 매시간 읽는 게시판 */
export const BOARDS = ALL.filter((b) => !b.blocked);

const WATCHED = new Set(BOARDS.filter((b) => !b.weak).map((b) => b.id));
/** 게시판 감시만으로 새 공고를 알 수 있는 기관 */
export const isWatched = (id) => WATCHED.has(id);

/* ---------------- 가려내기 ---------------- */

/** 새 공고가 아니거나(합격 발표·안내) 금콩에 싣지 않는 채용(계약직·경력·전문직·체험형·제한경쟁) */
const SKIP = /발표|합격|결과|명단|FAQ|문의처|유의사항|반환|체험형|기간제|기간직|계약직|임시직|일용|촉탁|파견|아르바이트|전문직|전문계약|전문인력|전문위원|박사|연구인력|연구원|변호사|회계사|세무사|임원|이사|감사|본부장|원장|사장|개방형|강사|비상임|대체|위촉|보훈|장애인|고등학생|주니어|특성화고|매력일자리|돌보미|참여자|공무직|당직|비서|트레이딩|세일즈/;
/** 신입 정규직이 분명한 제목 */
const SURE = /신입|채용\s*(?:전환|연계)\s*형|공채|일반직|정규직/;

/** @returns {"skip" | "sure" | "maybe"} */
export function judgeTitle(title) {
  const t = title.replace(/계약직\s*[·,/]\s*정규직/g, "정규직");
  if (!t || SKIP.test(t)) return "skip";
  if (/경력/.test(t) && !/신입/.test(t)) return "skip";
  return SURE.test(t) ? "sure" : "maybe";
}

export const BOARD_NOTE = "기관 누리집에 올라온 공고예요. 필기·면접 날짜는 공고문을 확인하는 대로 채워요.";

async function load(url, init, ms) {
  const res = await fetch(url, { ...init, headers: { "user-agent": UA, "accept-language": "ko-KR,ko;q=0.9", ...init?.headers }, signal: AbortSignal.timeout(ms), cache: "no-store" });
  if (!res.ok) throw new Error(`응답 ${res.status}`);
  const buf = new Uint8Array(await res.arrayBuffer());
  const utf = new TextDecoder("utf-8").decode(buf);
  const kr = /charset=["']?\s*(?:euc-kr|ks_c|cp949)/i.test(`${res.headers.get("content-type") ?? ""} ${utf.slice(0, 3000)}`);
  return kr ? new TextDecoder("euc-kr").decode(buf) : utf;
}

const ENT = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", middot: "·", ndash: "–", lsquo: "‘", rsquo: "’", ldquo: "“", rdquo: "”" };
const clean = (s) =>
  s.replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (m, e) => (e[0] === "#" ? String.fromCodePoint(e[1].toLowerCase() === "x" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10)) : (ENT[e.toLowerCase()] ?? m)))
    .replace(/\s+/g, " ").trim();

/** 접수 기간 "2026-12-24 12:00 ~ 2027-01-13 16:00" (목록에 기간이 함께 적힌 게시판만) */
export function rangeIn(s) {
  const m = /(20\d{2})[.\-/]\s?(\d{1,2})[.\-/]\s?(\d{1,2})\.?(?:\s*\([^)]\))?\s*(\d{1,2}:\d{2})?(?::\d{2})?\s*~\s*(20\d{2})[.\-/]\s?(\d{1,2})[.\-/]\s?(\d{1,2})\.?(?:\s*\([^)]\))?\s*(\d{1,2}:\d{2})?/.exec(s);
  if (!m) return null;
  const d = (y, mo, da) => `${y}-${mo.padStart(2, "0")}-${da.padStart(2, "0")}`;
  return { start: d(m[1], m[2], m[3]), startTime: m[4]?.padStart(5, "0") ?? null, end: d(m[5], m[6], m[7]), endTime: m[8]?.padStart(5, "0") ?? null };
}

/** 채용 글 제목처럼 보이는 글자 조각 — 메뉴 이름('채용공고','채용 FAQ')은 연도·사람 낱말이 없어서 빠져요 */
const TITLE = /채용|모집|공채/;
const ABOUT = /20\d{2}|신입|직원|행원|사원|인턴|정규직|일반직|사무|신규|통합\s*채용/;

/** 화면 → 채용 글 제목들. 제목 바로 뒤에 접수 기간이 있으면 함께 */
export function titlesIn(html) {
  const parts = html.replace(/<(script|style|noscript)[\s\S]*?<\/\1>|<!--[\s\S]*?-->/gi, " ").split(/<[^>]+>/).map(clean).filter(Boolean);
  const out = new Map();
  parts.forEach((p, i) => {
    if (p.length < 8 || p.length > 140 || !TITLE.test(p) || !ABOUT.test(p)) return;
    if (out.has(p)) return;
    // 다음 제목이 나오기 전까지만 뒤져요 — 옆 공고의 기간을 가져오지 않게
    let after = "";
    for (let k = i + 1; k < Math.min(parts.length, i + 12); k++) {
      if (parts[k].length >= 8 && TITLE.test(parts[k]) && ABOUT.test(parts[k])) break;
      after += ` ${parts[k]}`;
    }
    out.set(p, { key: p, title: p, range: rangeIn(after), url: null });
  });
  return [...out.values()];
}

/**
 * 게시판 하나를 읽어 글 목록으로
 * @param {{ id: string, url: string, kind: string }} b
 * @param {(key: string) => boolean} known 이미 본 글이면 상세를 다시 읽지 않아요 (recruiter)
 * @returns {Promise<{ key: string, title: string, range: { start: string, startTime: string | null, end: string, endTime: string | null } | null, url: string | null }[]>}
 */
export async function readBoard(b, known = () => false, ms = 15_000) {
  if (b.kind === "egic") {
    const j = JSON.parse(await load(`${Y}www.egic.co.kr/was/wcp/emplrect/selectEmplRectList`, { method: "POST", headers: { "content-type": "application/json", "x-screen-id": "WCPRE01M01" }, body: JSON.stringify({ startIdx: 0, endIdx: 10 }) }, ms));
    const list = j?.body?.SelectEmplRectListOutVO;
    if (!Array.isArray(list)) throw new Error("목록 모양이 바뀜");
    return list.map((r) => ({ key: String(r.blobNo), title: clean(String(r.blobTlNm ?? "")), range: rangeIn(`${r.rcptStrtDttm} ~ ${r.rcptEndDttm}`), url: `${Y}www.egic.co.kr/web/wcp/WCPRE01M05.html?blobNo=${r.blobNo}` }));
  }
  if (b.kind === "recruiter") {
    const maps = await Promise.all(["/sitemap.xml", "/app/seo/sitemap.xml"].map((p) => load(b.url + p, {}, ms).catch(() => "")));
    const ids = [...new Set([...maps.join("").matchAll(/career\/jobs\/(\d+)/g)].map((m) => m[1]))].sort((x, y) => Number(y) - Number(x));
    if (!maps.some((m) => m.includes("<loc>"))) throw new Error("사이트맵 없음");
    const out = [];
    for (const [i, id] of ids.entries()) {
      const url = `${b.url}/career/jobs/${id}`;
      if (known(id) || i >= 6) {
        out.push({ key: id, title: "", range: null, url });
        continue;
      }
      const html = await load(url, {}, ms).catch(() => "");
      // 사이트맵에는 남아 있지만 내려간 공고(404)는 제목 없이 '본 것'으로만
      out.push({ key: id, title: clean(/<title>([^<]*)/.exec(html)?.[1] ?? "").replace(/^.{1,20}채용 \| /, ""), range: null, url });
    }
    return out;
  }
  if (b.kind === "kscfc") {
    const j = JSON.parse(await load(`${Y}www.kfinco.co.kr/api/recruit/list?page=1&size=10`, {}, ms));
    if (!Array.isArray(j?.list)) throw new Error("목록 모양이 바뀜");
    return j.list.map((r) => ({ key: String(r.ntId ?? r.nttId ?? r.listNo ?? r.ntTitle), title: clean(String(r.ntTitle ?? "")), range: null, url: null }));
  }
  const html = await load(b.url, {}, ms);
  const list = titlesIn(html);
  if (list.length || !b.weak) return list;
  // 채용이 없을 때 빈 화면인 곳은 화면 글자가 달라졌는지라도 알려요
  const text = clean(html.replace(/<(script|style)[\s\S]*?<\/\1>|<!--[\s\S]*?-->/gi, " ").replace(/<[^>]+>/g, " "));
  return [{ key: `화면:${text.slice(0, 120)}`, title: `채용 사이트 첫 화면이 바뀜 — ${text.slice(0, 60)}`, range: null, url: b.url }];
}
