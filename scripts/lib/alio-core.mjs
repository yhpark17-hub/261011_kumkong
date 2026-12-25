/**
 * 잡알리오(job.alio.go.kr) 채용 공고 읽기·가려내기 — 공통 핵심
 * (서버의 새 공고 자동 감지 src/lib/server/alio-scan.ts 와 밀린 공고 채우기 scripts/alio-backfill.mjs 가 함께 씀)
 *
 * 잡알리오는 공공기관이 법에 따라 직접 올리는 공시라, 여기 적힌 기관명·제목·접수 기간·인원·고용형태는 원문으로 봐요.
 * 필기·면접 날짜는 대부분 첨부 공고문(PDF·HWP)에만 있어서 여기서는 채우지 않아요 — 짐작하지 않고 비워 둬요.
 */

export const ALIO = "https://job.alio.go.kr";
const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36";

const ENT = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", middot: "·", ndash: "–", lsquo: "‘", rsquo: "’", ldquo: "“", rdquo: "”" };
const decode = (s) =>
  s.replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (m, e) => {
    if (e[0] === "#") return String.fromCodePoint(e[1].toLowerCase() === "x" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10));
    return ENT[e.toLowerCase()] ?? m;
  });
const text = (h) => decode(h.replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim();
/** 2026.12.22 · 26.12.22 → 2026-12-22 */
export const isoDate = (s) => {
  const m = /(\d{2}|\d{4})\.(\d{2})\.(\d{2})/.exec(s ?? "");
  return m ? `${m[1].length === 2 ? `20${m[1]}` : m[1]}-${m[2]}-${m[3]}` : null;
};

/** 비교용 기관 이름 — 괄호·띄어쓰기·주식회사·재단법인을 떼요 */
export const plainOrg = (s) => s.replace(/\([^)]*\)|（[^）]*）|㈜/g, "").replace(/[\s·ㆍ.]|주식회사|재단법인|학교법인|사단법인/g, "");

async function request(url, init, ms) {
  const res = await fetch(url, { ...init, headers: { "user-agent": UA, "accept-language": "ko-KR,ko;q=0.9", ...init?.headers }, signal: AbortSignal.timeout(ms), cache: "no-store" });
  if (!res.ok) throw new Error(`잡알리오 응답 ${res.status}`);
  return res.text();
}

/**
 * 공고 목록 한 쪽(50건, 최근 등록순) — 정규직·무기계약직·채용형 인턴 가운데 신입을 뽑는 공고
 * @param {{ from: string, to: string, page?: number, openOnly?: boolean, timeoutMs?: number }} o from·to 는 등록일 YYYY-MM-DD
 * @returns {Promise<{ idx: number, title: string, org: string, type: string, registered: string | null, deadline: string | null, open: boolean }[]>}
 */
export async function listPostings({ from, to, page = 1, timeoutMs = 20_000 }) {
  const body = new URLSearchParams();
  const dot = (d) => d.replace(/-/g, ".");
  for (const [k, v] of [
    ["pageNo", String(page)], ["s_date", dot(from)], ["e_date", dot(to)],
    ["work_type", "R1010"], ["work_type", "R1030"], ["work_type", "R1070"], // 정규직 · 무기계약직 · 청년인턴(채용형)
    ["career", "R2010"], ["career", "R2030"], // 신입 · 신입+경력
    ["pageSet", "50"], ["order", "REG_DATE"], ["sort", "DESC"], ["search_type", ""], ["keyword", ""], ["org_type", ""], ["org_name", ""],
  ]) body.append(k, v);
  const html = await request(`${ALIO}/recruit.do`, { method: "POST", body: body.toString(), headers: { "content-type": "application/x-www-form-urlencoded" } }, timeoutMs);
  const table = html.slice(html.lastIndexOf("<table"));
  const out = [];
  for (const [, tr] of table.matchAll(/<tr>([\s\S]*?)<\/tr>/g)) {
    const idx = /recruitview\.do\?idx=(\d+)/.exec(tr)?.[1];
    if (!idx) continue;
    const td = [...tr.matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g)].map((m) => text(m[1]));
    if (td.length < 9) continue;
    out.push({ idx: Number(idx), title: td[2], org: td[3], type: td[5], registered: isoDate(td[6]), deadline: isoDate(td[7]), open: !td[8].includes("마감") });
  }
  return out;
}

export const postingUrl = (idx) => `${ALIO}/recruitview.do?idx=${idx}`;

/** 공고 한 건의 상세 — 정형 항목과 첨부 파일 */
export async function readPosting(idx, timeoutMs = 20_000) {
  const html = (await request(postingUrl(idx), {}, timeoutMs)).replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<!--[\s\S]*?-->/gi, "");
  const files = [...html.matchAll(/href="(https:\/\/www\.alio\.go\.kr\/download\/download\.json\?fileNo=\d+)"[^>]*>([\s\S]*?)<\/a>/g)].map((m) => ({ url: m[1], name: text(m[2]) }));
  const lines = decode(html.replace(/<\/(tr|p|div|li|h\d|dt|dd|th|td|span|strong)>|<br\s*\/?>/gi, "\n").replace(/<[^>]+>/g, " "))
    .split("\n").map((l) => l.replace(/\s+/g, " ").trim()).filter(Boolean);
  /** 이름표 다음 줄 값 */
  const field = (label) => {
    const i = lines.indexOf(label);
    return i >= 0 ? (lines[i + 1] ?? "") : "";
  };
  const urlAt = lines.findIndex((l) => l.startsWith("공고 URL"));
  const url = /https?:\/\/\S+/.exec(lines.slice(Math.max(0, urlAt), urlAt + 3).join(" "))?.[0] ?? null;
  const period = /(\d{2,4}\.\d{2}\.\d{2})\s*~\s*(\d{2,4}\.\d{2}\.\d{2})/.exec(lines.slice(lines.indexOf("채용기간")).join(" "));
  // 응시자격 칸(긴 글) — 신입이 지원할 수 있는 자리인지 볼 때만 써요
  const from = lines.indexOf("응시자격");
  const to = lines.indexOf("결격사유", from);
  const eligibility = from < 0 ? "" : lines.slice(from + 1, to > from ? to : from + 60).join("\n").slice(0, 6000);
  const headcount = Number(/([\d,]+)\s*명/.exec(field("채용인원"))?.[1]?.replace(/,/g, "") ?? 0);
  return {
    idx: Number(idx), url,
    title: urlAt > 0 ? lines[urlAt - 1] : "", org: urlAt > 1 ? lines[urlAt - 2] : "",
    fields: field("표준직무(NCS)"), jobs: field("근무분야"), edu: field("학력정보"), eligibility, career: field("채용구분"), type: field("고용형태"), substitute: field("대체인력여부") === "예",
    headcount: headcount > 0 ? headcount : null,
    start: isoDate(period?.[1]), end: isoDate(period?.[2]), files,
  };
}

/* ---------------- 가려내기: 사무·행정 신입 정규직만 ---------------- */

/** 이 말이 제목에 있으면 금콩 공고가 아니에요 (의료·교원·제한경쟁·대체인력) */
const NEVER = /제한\s*경쟁|보훈\s*특별|보훈특별|보훈.{0,4}제한|장애인|의사|간호|전공의|레지던트|전임의|전문의|교수|교원|초빙|약사|약무|한의|수의|선수|스포츠단|대체인력|휴직\s*대체|임원|개방형|별정|고문|감사실장|변호사|노무사|회계사\s*채용|시간선택제|위촉|취사|재난심리|사회복지사|촉탁|파견/;
/** 이 말이 있으면, 사무·일반직·신입이 함께 적혀 있을 때만 */
const MAYBE = /공무직|업무직|실무직|지원직|운영직|무기계약|무기직|시설|미화|경비|보안|조리|운전|요양|상담|콜센터|기록물|기술직|연구직|전문직|기능직|현장직|보건직|간병|인턴\s*모집/;
const GENERAL = /채용형|일반직|사무|행정|신입|직원\s*(?:등\s*)?(?:공개\s*)?(?:채용|모집)|정규직\s*(?:공개\s*)?(?:채용|모집)|공개\s*채용|공개\s*모집|통합\s*채용|정기\s*채용|신규\s*직원/;

/**
 * 금콩에 바로 올릴 공고인지 — 아니면 이유를 돌려줘요
 * unsure: 규칙만으로는 모르겠으니 사람(루틴)이 공고문을 읽어 볼 만한 것
 * @returns {{ ok: true } | { ok: false, why: string, unsure?: boolean }}
 */
export function judgePosting(d) {
  const t = d.title;
  if (!d.start || !d.end) return { ok: false, why: "접수 기간 없음" };
  if (!/정규직|채용형/.test(d.type.replace(/비정규직/g, ""))) return { ok: false, why: `고용형태 ${d.type}` };
  if (!/신입/.test(d.career)) return { ok: false, why: `채용구분 ${d.career}` };
  if (NEVER.test(t)) return { ok: false, why: "의료·교원·제한경쟁·대체" };
  if (MAYBE.test(t) && !/일반직|사무|행정|신입\s*(?:사원|직원)|신규\s*직원/.test(t)) return { ok: false, why: "공무직·기술·연구 위주" };
  if (!GENERAL.test(t)) return { ok: false, why: "제목으로 일반 채용인지 알 수 없음", unsure: true };
  // 잡알리오 '대체인력' 표시는 정규직과 기간제를 한 공고로 낸 경우에도 붙어요 — 제목이 일반 채용이면 그대로 봐요
  if (d.substitute && MAYBE.test(t)) return { ok: false, why: "대체인력" };
  // 병원·연구소는 사무직 공고에도 '보건.의료'·'연구' 처럼만 적어요 — 제목이나 근무분야에 사무·행정이 있으면 통과
  if (!/경영|사무|금융|보험|사업관리/.test(d.fields) && !/사무|행정|원무/.test(`${t} ${d.jobs ?? ""}`)) return { ok: false, why: `사무 분야 없음 (${d.fields})`, unsure: !/^(?:연구|보건\.의료|교육\.자연\.사회과학|\s|,)*$/.test(d.fields) };
  if (d.jobs && !/행정|사무|일반|전산/.test(d.jobs)) return { ok: false, why: `근무분야 ${d.jobs}`, unsure: true };
  if (d.edu && !/무관|졸/.test(d.edu)) return { ok: false, why: `학력 ${d.edu}만` };
  // '신입+경력'은 정규직 자리가 모두 경력 필수일 때가 있어요 (2026-12 국가생명윤리정책원·조세재정연구원) — 헷갈리면 공고문을 읽는 루틴에 넘겨요
  if (/경력/.test(d.career)) {
    const el = d.eligibility ?? "";
    const needsCareer = /경력\s*\d+\s*(?:년|개월)|\d+\s*(?:년|개월)\s*이상[^\n]{0,20}(?:경력|근무|종사)|경력자/.test(el);
    if (needsCareer && !/제한\s*없|무관|신입|누구나|없음/.test(el)) return { ok: false, why: "응시자격이 모두 경력인 것 같음", unsure: true };
    if (/비정규직/.test(d.type) && !/정규직|일반직|신입|사무|행정/.test(`${t}\n${el.replace(/비정규직/g, "")}`)) return { ok: false, why: "계약직과 함께 뽑아 정규직 신입 자리를 알 수 없음", unsure: true };
  }
  return { ok: true };
}

/** 공고 제목·등록일로 회차 이름 — "2027 상반기" */
export function periodOf(d) {
  const y = /(20\d{2})\s*년?/.exec(d.title)?.[1];
  const half = /상반기/.test(d.title) ? "상반기" : /하반기/.test(d.title) ? "하반기" : null;
  const [sy, sm] = d.start.split("-");
  if (y && half) return `${y} ${half}`;
  if (half) return `${sy} ${half}`;
  const year = y ?? sy;
  return `${year} ${year > sy ? "상반기" : Number(sm) <= 6 ? "상반기" : "하반기"}`;
}

export const AUTO_NOTE = "잡알리오에 올라온 공고예요. 필기·면접 날짜는 공고문을 확인하는 대로 채워요.";

/** 판별을 통과한 공고 → 사이트 일정 한 건 (접수 시작·마감만, 나머지는 비워 둠) */
export function toRecord(d, companyId, today) {
  return {
    companyId,
    title: d.title.replace(/^\s*(?:\(수정\)|\(재\)|\[수정\])\s*/, "").slice(0, 200),
    period: periodOf(d),
    status: "confirmed",
    ...(d.headcount ? { headcount: d.headcount } : {}),
    tracks: d.fields.split(/\s*,\s*/).map((f) => f.replace(/\./g, "·")).filter(Boolean).slice(0, 10),
    events: [
      { type: "posting", date: d.start },
      { type: "doc", date: d.end },
    ],
    essayQuestions: [],
    postingUrl: d.url ?? postingUrl(d.idx),
    sourceUrl: postingUrl(d.idx),
    confidence: "medium",
    updatedAt: today,
    note: AUTO_NOTE,
  };
}
