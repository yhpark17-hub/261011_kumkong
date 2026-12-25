import "server-only";
import { createHash, timingSafeEqual } from "node:crypto";
import { COMPANIES, getCompany } from "../data";
import type { Blind, Category, Company, EventType, MajorType, Recruitment, ScheduleEvent } from "../types";
import { db } from "./db";
import { directoryEntry } from "./directory";
import { githubConfig } from "./github";

/**
 * 자동 점검(클라우드 에이전트) 연결
 * - 에이전트는 Authorization: Bearer <AUTOMATION_TOKEN> 으로 /api/automation/* 를 호출합니다.
 * - 토큰은 제보 열람(연락처 제외)·제안 등록·초안 등록만 할 수 있습니다. 새 공고·일정·새 기관 제안은 형식 검사를 통과하면 바로 반영되고(proposal-apply.ts),
 *   그 밖의 제보 처리는 운영자가 고릅니다.
 */

export function automationConfigured(): boolean {
  return (process.env.AUTOMATION_TOKEN?.trim().length ?? 0) >= 24;
}

/** 요청의 토큰 확인 (길이와 무관하게 일정한 시간 비교) */
export function automationAuthorized(req: Request): boolean {
  const expected = process.env.AUTOMATION_TOKEN?.trim();
  if (!expected || expected.length < 24) return false;
  const header = req.headers.get("authorization") ?? "";
  const given = header.startsWith("Bearer ") ? header.slice(7).trim() : "";
  const a = createHash("sha256").update(given).digest();
  const b = createHash("sha256").update(expected).digest();
  return given.length > 0 && timingSafeEqual(a, b);
}

export const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
  });

export function unauthorized(): Response {
  return automationConfigured() ? json({ error: "unauthorized" }, 401) : json({ error: "AUTOMATION_TOKEN 이 설정되지 않았어요" }, 503);
}

/* ------------------------------------------------------------------ */
/* 마지막 실행 기록                                                       */
/* ------------------------------------------------------------------ */

export interface RunInfo {
  at: number;
  runId: string | null;
  summary: string;
  checked: number | null;
  proposed: number | null;
  /** 승인 없이 바로 사이트에 반영된 제안 수 (2026-12-25 이전 기록에는 없음) */
  applied?: number | null;
  drafts: number | null;
}

export async function recordRun(info: Omit<RunInfo, "at">): Promise<void> {
  const client = await db();
  const value: RunInfo = { ...info, at: Date.now() };
  await client.execute({
    sql: "INSERT INTO kv (key, value, updated_at) VALUES ('automation:last-run', ?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at",
    args: [JSON.stringify(value), value.at],
  });
}

export async function lastRun(): Promise<RunInfo | null> {
  const client = await db();
  const row = (await client.execute("SELECT value FROM kv WHERE key = 'automation:last-run'")).rows[0];
  if (!row) return null;
  try {
    return JSON.parse(String(row.value)) as RunInfo;
  } catch {
    return null;
  }
}

/** 이번 실행에서 점검한 기관 기록 — 하루 여러 번 돌아도 같은 기관을 반복 조사하지 않게 */
export async function recordChecked(companyIds: string[]): Promise<void> {
  const ids = [...new Set(companyIds.filter((id) => typeof id === "string" && getCompany(id)))].slice(0, 50);
  if (!ids.length) return;
  const client = await db();
  const now = Date.now();
  await client.batch(
    ids.map((id) => ({
      sql: "INSERT INTO kv (key, value, updated_at) VALUES (?, ?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at",
      args: [`checked:${id}`, new Date(now).toISOString(), now],
    })),
    "write",
  );
}

/** 최근 7일 안에 점검한 기관 → 마지막 점검 시각(ISO) */
export async function recentlyChecked(): Promise<Record<string, string>> {
  const client = await db();
  const res = await client.execute({
    sql: "SELECT key, value FROM kv WHERE key LIKE 'checked:%' AND updated_at > ?",
    args: [Date.now() - 7 * 86_400_000],
  });
  return Object.fromEntries(res.rows.map((r) => [String(r.key).slice("checked:".length), String(r.value)]));
}

/** 지금까지 점검한 모든 기관 → 마지막 점검 시각(ISO). 기한 없이 — 순번(checkQueue) 계산용 */
export async function checkHistory(): Promise<Record<string, string>> {
  const client = await db();
  const res = await client.execute("SELECT key, value FROM kv WHERE key LIKE 'checked:%'");
  return Object.fromEntries(res.rows.map((r) => [String(r.key).slice("checked:".length), String(r.value)]));
}

export function setupStatus() {
  const gh = githubConfig();
  return {
    token: automationConfigured(),
    github: Boolean(gh),
    repo: gh?.repo ?? null,
  };
}

/* ------------------------------------------------------------------ */
/* 일정 레코드 검증 (에이전트가 보낸 값을 그대로 믿지 않음)                     */
/* ------------------------------------------------------------------ */

const EVENT_TYPES = new Set<EventType>(["posting", "doc", "written", "interview1", "interview2", "final"]);
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const TIME = /^\d{2}:\d{2}$/;

const s = (v: unknown, max: number) => (typeof v === "string" && v.trim() ? v.trim().slice(0, max) : undefined);
const url = (v: unknown) => {
  const u = s(v, 500);
  return u && /^https?:\/\//i.test(u) ? u : undefined;
};
const validDate = (v: unknown) => {
  if (typeof v !== "string" || !DATE.test(v)) return undefined;
  const d = new Date(`${v}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === v ? v : undefined;
};

/**
 * 올바른 Recruitment 레코드면 정리해서 돌려주고, 아니면 이유 문자열
 * newCompanyId: 새 기관 추가 제안이면 아직 목록에 없는 그 기관 id 를 허용해요
 */
export function validateRecord(raw: unknown, companyId: string | null, newCompanyId?: string): Recruitment | string {
  if (!raw || typeof raw !== "object") return "record 가 없어요";
  const r = raw as Record<string, unknown>;
  const id = s(r.companyId, 80);
  if (!id || (!getCompany(id) && id !== newCompanyId)) return `알 수 없는 기관 id: ${String(r.companyId)}`;
  if (companyId && id !== companyId) return "제안의 기관과 record 의 기관이 달라요";
  if (!Array.isArray(r.events) || r.events.length === 0 || r.events.length > 40) return "events 가 비었거나 너무 많아요";

  const events: ScheduleEvent[] = [];
  for (const e of r.events) {
    if (!e || typeof e !== "object") return "events 형식 오류";
    const ev = e as Record<string, unknown>;
    const type = ev.type as EventType;
    const date = validDate(ev.date);
    if (!EVENT_TYPES.has(type) || !date) return `잘못된 일정: ${JSON.stringify(e).slice(0, 120)}`;
    const endDate = validDate(ev.endDate);
    const time = typeof ev.time === "string" && TIME.test(ev.time) ? ev.time : undefined;
    events.push({
      type,
      date,
      ...(endDate && endDate >= date ? { endDate } : {}),
      ...(time ? { time } : {}),
      ...(s(ev.label, 60) ? { label: s(ev.label, 60) } : {}),
      ...(s(ev.note, 400) ? { note: s(ev.note, 400) } : {}),
    });
  }
  events.sort((a, b) => (a.date === b.date ? 0 : a.date < b.date ? -1 : 1));

  const tracks = Array.isArray(r.tracks) ? r.tracks.map((t) => s(t, 200)).filter((t): t is string => Boolean(t)).slice(0, 60) : [];
  const essayQuestions = Array.isArray(r.essayQuestions)
    ? r.essayQuestions
        .map((q) => {
          if (!q || typeof q !== "object") return null;
          const o = q as Record<string, unknown>;
          const text = s(o.q, 1000);
          if (!text) return null;
          const limit = typeof o.limit === "number" && o.limit > 0 && o.limit < 10000 ? Math.round(o.limit) : undefined;
          return { q: text, ...(limit ? { limit } : {}), ...(o.unit === "byte" ? { unit: "byte" as const } : {}) };
        })
        .filter((q): q is NonNullable<typeof q> => Boolean(q))
        .slice(0, 12)
    : [];
  const confidence = r.confidence === "high" || r.confidence === "medium" || r.confidence === "low" ? r.confidence : undefined;
  const headcount = typeof r.headcount === "number" && r.headcount > 0 && r.headcount < 100000 ? Math.round(r.headcount) : undefined;

  return {
    companyId: id,
    title: s(r.title, 200) ?? "신입 채용",
    period: s(r.period, 40) ?? "",
    status: r.status === "expected" ? "expected" : "confirmed",
    ...(headcount ? { headcount } : {}),
    tracks,
    events,
    essayQuestions,
    ...(s(r.essayRef, 100) ? { essayRef: s(r.essayRef, 100) } : {}),
    ...(url(r.postingUrl) ? { postingUrl: url(r.postingUrl) } : {}),
    ...(url(r.sourceUrl) ? { sourceUrl: url(r.sourceUrl) } : {}),
    ...(confidence ? { confidence } : {}),
    updatedAt: validDate(r.updatedAt) ?? new Date().toISOString().slice(0, 10),
    ...(s(r.note, 3000) ? { note: s(r.note, 3000) } : {}),
  };
}

/* ------------------------------------------------------------------ */
/* 새 기관 검증 (add_company)                                            */
/* ------------------------------------------------------------------ */

const CATEGORIES = new Set<Category>(["finance", "fininfra", "public", "mutual", "assoc", "bank", "insurance", "capital"]);
const BLINDS = new Set<Blind>(["full", "partial", "none", "unknown"]);
const MAJORS = new Set<MajorType>(["none", "integrated", "single", "unknown"]);
const ID = /^[a-z][a-z0-9-]{1,30}$/;
const plainName = (n: string) => n.replace(/[\s()（）·]/g, "");

/**
 * 아직 사이트에 없는 기관이면 정리해서 돌려주고, 아니면 이유 문자열.
 * 필기 정보는 공고에 있는 것만 — 모르면 '확인 중'(null·unknown)으로 둬요.
 */
export function validateCompany(raw: unknown): Company | string {
  if (!raw || typeof raw !== "object") return "company 가 없어요";
  const c = raw as Record<string, unknown>;
  const id = s(c.id, 31);
  const name = s(c.name, 60);
  const shortName = s(c.shortName, 12);
  const description = s(c.description, 300);
  const category = c.category as Category;
  if (!id || !ID.test(id)) return "company.id 는 영문 소문자로 시작하는 2~31자 (영문 소문자·숫자·하이픈)";
  if (getCompany(id)) return `이미 있는 기관 id: ${id} — 일정 수정(schedule) 제안으로 올려 주세요`;
  if (!name || !shortName || !description) return "company.name·shortName·description 필요";
  const dup = COMPANIES.find((x) => plainName(x.name) === plainName(name));
  if (dup) return `이미 있는 기관: ${dup.name} (${dup.id}) — 일정 수정(schedule) 제안으로 올려 주세요`;
  // 공공기관 명부에 있는 곳이면 그 id 로 — 로고가 그 id 로 미리 들어 있어요
  const listed = directoryEntry(name);
  if (listed && listed.id !== id) return `공공기관 명부에 있는 기관이에요. company.id 를 "${listed.id}" 로 해 주세요 (로고가 그 이름으로 준비돼 있어요)`;
  if (!CATEGORIES.has(category)) return `company.category 는 ${[...CATEGORIES].join("·")} 중 하나`;

  const w = (c.written ?? {}) as Record<string, unknown>;
  const ncs = (w.ncs ?? {}) as Record<string, unknown>;
  const major = (w.major ?? {}) as Record<string, unknown>;
  const list = (v: unknown, max: number) => (Array.isArray(v) ? v.map((x) => s(x, 200)).filter((x): x is string => Boolean(x)).slice(0, max) : []);
  const num = (v: unknown) => (typeof v === "number" && v > 0 && v < 1000 ? Math.round(v) : undefined);

  return {
    id,
    name,
    shortName,
    category,
    ...(s(c.hq, 20) ? { hq: s(c.hq, 20) } : {}),
    description,
    ...(url(c.homepage) ? { homepage: url(c.homepage) } : {}),
    ...(url(c.recruitUrl) ? { recruitUrl: url(c.recruitUrl) } : {}),
    alioListed: c.alioListed === true,
    blind: BLINDS.has(c.blind as Blind) ? (c.blind as Blind) : "unknown",
    written: {
      ncs: {
        has: ncs.has === true ? true : ncs.has === false ? false : null,
        ...(s(ncs.type, 40) ? { type: s(ncs.type, 40) } : {}),
        subjects: list(ncs.subjects, 12),
        ...(num(ncs.questions) ? { questions: num(ncs.questions) } : {}),
        ...(num(ncs.minutes) ? { minutes: num(ncs.minutes) } : {}),
      },
      major: {
        type: MAJORS.has(major.type as MajorType) ? (major.type as MajorType) : "unknown",
        ...(s(major.subjects, 400) ? { subjects: s(major.subjects, 400) } : {}),
        ...(num(major.minutes) ? { minutes: num(major.minutes) } : {}),
      },
      extra: list(w.extra, 8),
      ...(s(w.note, 600) ? { note: s(w.note, 600) } : {}),
    },
    stats: [],
  };
}
