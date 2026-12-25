import "server-only";
import { BOARD_NOTE } from "../../../scripts/lib/board-core.mjs";
import { AUTO_NOTE, judgePosting, listPostings, postingUrl, readPosting, toRecord } from "../../../scripts/lib/alio-core.mjs";
import { COMPANIES, RECRUITMENTS, getRecruitment } from "../data";
import { addDays, todayKST } from "../date";
import type { Company, Recruitment } from "../types";
import { validateRecord } from "./automation";
import { db } from "./db";
import { directoryEntry, registeredId, type DirectoryEntry } from "./directory";
import { addAutoPostings, githubConfig } from "./github";

/**
 * 새 공고 자동 감지 — 잡알리오에 신입 정규직(사무·행정) 공고가 뜨면 바로 사이트에 올려요
 *
 * 전에는 클라우드 루틴이 기관을 순번대로 돌며 찾아서, 공고가 뜨고 2~4주 뒤에야 올라오는 일이 많았어요(2026-12 신용보증재단중앙회·동서발전).
 * 지금은 vercel.json 의 크론이 낮 동안 매시간 이 함수를 불러요.
 *
 * - 잡알리오는 공공기관이 직접 올리는 공시라 기관명·제목·접수 기간·인원은 원문으로 봐요. 필기·면접 날짜는 첨부 공고문에만 있어서
 *   비워 두고(화면에 '확인 중'), 루틴이 inbox 의 autoAdded 를 보고 공고문을 읽어 채워요.
 * - 처음 보는 기관이면 미리 만들어 둔 공공기관 명부(src/data/generated/directory.json — 이름·소개·로고)로 기관까지 함께 올려요.
 * - 지금 회차 일정이 남아 있는 기관은 바꾸지 않고 '단서'로 남겨 루틴이 판단해요 (한 기관에 일정은 한 회차뿐이라서).
 * - 한 번 본 공고 번호는 기억해서 다시 올리지 않아요. 운영자가 지운 공고가 되살아나지 않아요.
 */

export interface AlioLead {
  idx: number;
  org: string;
  companyId: string | null;
  title: string;
  start: string;
  end: string;
  url: string;
  /** 바로 올리지 않은 이유 */
  why: string;
}

export interface AlioRun {
  at: number;
  /** 목록에서 본 공고 수 · 새로 읽은 공고 수 */
  listed: number;
  read: number;
  added: { companyId: string; name: string; title: string; newCompany: boolean }[];
  leads: number;
  commitUrl?: string | null;
  error?: string;
}

function newCompany(d: DirectoryEntry, recruitUrl: string | null): Company {
  return {
    id: d.id,
    name: d.name,
    shortName: d.shortName,
    category: d.category,
    hq: d.hq,
    description: d.description,
    homepage: d.homepage,
    ...(recruitUrl ? { recruitUrl } : {}),
    alioListed: true,
    blind: "unknown",
    written: { ncs: { has: null, subjects: [] }, major: { type: "unknown" }, extra: [] },
    stats: [],
  };
}

export const lastDate = (r: Recruitment) => r.events.map((e) => e.endDate ?? e.date).sort().at(-1) ?? "";
export const docDate = (r: Recruitment) => r.events.filter((e) => e.type === "doc").map((e) => e.endDate ?? e.date).sort().at(-1) ?? "";

/** 지난 회차의 자기소개서 문항은 '지난 회차 기준'으로 남겨 둬요 */
export function keepEssays(next: Recruitment, prev: Recruitment | undefined): Recruitment {
  if (!prev?.essayQuestions.length) return next;
  return { ...next, essayQuestions: prev.essayQuestions, essayRef: prev.essayRef ?? `${prev.period} 기준` };
}

/* ---------------- 기억해 두는 것 (kv) ---------------- */

const SEEN = "alio:seen";
const LEADS = "alio:leads";
const RUN = "alio:last-run";
const OFF = "alio:off";

export async function readKv<T>(key: string): Promise<T | null> {
  const client = await db();
  const row = (await client.execute({ sql: "SELECT value FROM kv WHERE key = ?", args: [key] })).rows[0];
  if (!row) return null;
  try {
    return JSON.parse(String(row.value)) as T;
  } catch {
    return null;
  }
}

export async function writeKv(key: string, value: unknown): Promise<void> {
  const client = await db();
  await client.execute({
    sql: "INSERT INTO kv (key, value, updated_at) VALUES (?, ?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at",
    args: [key, JSON.stringify(value), Date.now()],
  });
}

export const alioLastRun = () => readKv<AlioRun>(RUN);
export const alioScanOff = async () => (await readKv<boolean>(OFF)) === true;
export const setAlioScanOff = (off: boolean) => writeKv(OFF, off);

/** 루틴에 넘길 단서 — 이미 사이트에 들어간 공고와 마감이 지난 공고는 빼요 */
export async function alioLeads(): Promise<AlioLead[]> {
  const today = todayKST();
  return ((await readKv<AlioLead[]>(LEADS)) ?? []).filter((l) => {
    const id = l.companyId ?? registeredId(l.org);
    const cur = id ? getRecruitment(id) : undefined;
    return l.end >= today && !(cur && docDate(cur) === l.end);
  });
}

/** 자동으로 올라가서 아직 필기·면접 날짜가 비어 있는 공고 */
export function autoAddedRecords(): { companyId: string; title: string; docDate: string; postingUrl: string; sourceUrl: string }[] {
  return RECRUITMENTS.filter((r) => r.note === AUTO_NOTE || r.note === BOARD_NOTE)
    .map((r) => ({ companyId: r.companyId, title: r.title, docDate: docDate(r), postingUrl: r.postingUrl ?? "", sourceUrl: r.sourceUrl ?? "" }))
    .sort((a, b) => (a.docDate < b.docDate ? -1 : 1));
}

/* ---------------- 훑기 ---------------- */

const LOOKBACK_DAYS = 10;
const MAX_PAGES = 5;
const MAX_READ = 40;

export async function mapLimit<T, R>(items: T[], limit: number, fn: (item: T) => Promise<R>): Promise<R[]> {
  const out = new Array<R>(items.length);
  let next = 0;
  await Promise.all(
    Array.from({ length: Math.min(limit, items.length) }, async () => {
      while (next < items.length) {
        const i = next++;
        out[i] = await fn(items[i]);
      }
    }),
  );
  return out;
}

export async function scanAlio({ dry = false }: { dry?: boolean } = {}): Promise<AlioRun & { off?: boolean; plan?: unknown }> {
  const run: AlioRun = { at: Date.now(), listed: 0, read: 0, added: [], leads: 0 };
  if (!dry && (await alioScanOff())) return { ...run, off: true };
  try {
    return await scan(run, dry);
  } catch (e) {
    const failed = { ...run, error: (e instanceof Error ? e.message : String(e)).slice(0, 300) };
    if (!dry) await writeKv(RUN, failed);
    return failed;
  }
}

async function scan(run: AlioRun, dry: boolean) {
  const today = todayKST();
  const seen = new Set((await readKv<number[]>(SEEN)) ?? []);

  const listed: Awaited<ReturnType<typeof listPostings>> = [];
  for (let page = 1; page <= MAX_PAGES; page++) {
    const rows = await listPostings({ from: addDays(today, -LOOKBACK_DAYS), to: today, page });
    listed.push(...rows);
    if (rows.length < 50) break;
  }
  run.listed = listed.length;
  // 목록이 통째로 비면 잡알리오 화면이 바뀌었거나 막힌 것 — 조용히 지나가지 않게 오류로 남겨요
  if (!listed.length) throw new Error("잡알리오 목록이 비어 있어요 (화면이 바뀌었는지 확인)");

  const fresh = [...new Map(listed.map((p) => [p.idx, p])).values()].filter((p) => p.open && !seen.has(p.idx)).slice(0, MAX_READ);
  const details = await mapLimit(fresh, 4, async (p) => {
    try {
      return { p, d: await readPosting(p.idx) };
    } catch {
      return { p, d: null }; // 못 읽은 공고는 다음 시각에 다시
    }
  });

  const companies: Company[] = [];
  const records = new Map<string, Recruitment>();
  const leads: AlioLead[] = [];
  const done: number[] = [];

  // 접수 마감이 늦은(최근) 공고부터 — 같은 기관이 한꺼번에 여러 건을 올리면 첫 건만 바로 올리고 나머지는 단서로
  for (const { p, d } of details) {
    if (!d) continue;
    run.read++;
    done.push(p.idx);
    if (!d.end || !d.start || d.end < today) continue;
    const id = registeredId(p.org);
    const entry = id ? undefined : directoryEntry(p.org);
    const lead = (why: string) =>
      leads.push({ idx: p.idx, org: p.org, companyId: id ?? entry?.id ?? null, title: d.title || p.title, start: d.start ?? "", end: d.end ?? "", url: postingUrl(p.idx), why });

    const verdict = judgePosting(d);
    if (!verdict.ok) {
      if (verdict.unsure) lead(verdict.why);
      continue;
    }
    const companyId = id ?? entry?.id;
    if (!companyId) {
      lead("명부에 없는 기관");
      continue;
    }
    const current = getRecruitment(companyId);
    if (current && docDate(current) === d.end) continue; // 이미 올라가 있는 공고
    if (records.has(companyId)) {
      lead("같은 기관의 다른 공고가 방금 올라감");
      continue;
    }
    if (current && current.status === "confirmed" && lastDate(current) >= today) {
      lead("지금 회차 일정이 남아 있음");
      continue;
    }
    const record = validateRecord(keepEssays(toRecord(d, companyId, today) as Recruitment, current), companyId, companyId);
    if (typeof record === "string") {
      lead(record);
      continue;
    }
    records.set(companyId, record);
    if (entry) companies.push(newCompany(entry, d.url));
    run.added.push({ companyId, name: entry?.name ?? COMPANIES.find((c) => c.id === companyId)?.name ?? companyId, title: record.title, newCompany: Boolean(entry) });
  }
  run.leads = leads.length;
  if (dry) return { ...run, plan: { records: [...records.values()], companies, leads } };

  if (records.size) {
    if (!githubConfig()) throw new Error("GITHUB_TOKEN 이 설정되지 않았어요");
    const names = run.added.map((a) => a.name);
    const title = `새 공고 자동 등록: ${names.slice(0, 4).join(", ")}${names.length > 4 ? ` 외 ${names.length - 4}곳` : ""} (잡알리오)`;
    const body = run.added.map((a) => `- ${a.name}: ${a.title}`).join("\n");
    run.commitUrl = (await addAutoPostings(companies, [...records.values()], `${title}\n\n${body}`, today)).commitUrl;
  }
  // 커밋까지 끝난 뒤에 '봤음'으로 — 중간에 실패하면 다음 시각에 다시 해요
  await writeKv(SEEN, [...seen, ...done].sort((a, b) => a - b).slice(-1500));
  const known = new Set(leads.map((l) => l.idx));
  await writeKv(LEADS, [...leads, ...(await alioLeads()).filter((l) => !known.has(l.idx))].slice(0, 60));
  await writeKv(RUN, run);
  return run;
}
