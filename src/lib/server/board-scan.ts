import "server-only";
import { BOARDS, BOARD_NOTE, isWatched, judgeTitle, readBoard } from "../../../scripts/lib/board-core.mjs";
import { periodOf } from "../../../scripts/lib/alio-core.mjs";
import { COMPANIES, getRecruitment } from "../data";
import { todayKST } from "../date";
import type { Company, Recruitment } from "../types";
import { alioScanOff, docDate, keepEssays, lastDate, mapLimit, readKv, writeKv } from "./alio-scan";
import { checkHistory, validateRecord } from "./automation";
import { addAutoPostings, githubConfig } from "./github";

/**
 * 기관 게시판 감시 — 잡알리오에 안 나오는 은행·공제회·협회·지방공기업의 새 채용 글
 *
 * 읽을 게시판과 제목 가려내는 규칙은 scripts/lib/board-core.mjs. 잡알리오 훑기(alio-scan.ts)와 같은 크론·같은 끄기 버튼을 써요.
 * - 처음 보는 제목 가운데 신입 정규직이 분명하고 접수 기간이 목록에 함께 적혀 있으면 바로 올려요 (기관이 직접 쓴 값).
 * - 제목만 있으면 올리지 않고 '단서'로 — 운영자 화면에 링크로 보이고, 루틴이 공고문을 읽어 제안해요.
 * - 게시판을 처음 읽을 때는 이미 있던 글을 모두 '본 것'으로 적어 둬요 (지금 접수 중인 글만 예외).
 */

export interface BoardLead {
  companyId: string;
  name: string;
  title: string;
  url: string;
  /** 처음 본 때 (ISO) */
  found: string;
  why: string;
}

export interface BoardRun {
  at: number;
  boards: number;
  added: { companyId: string; name: string; title: string }[];
  leads: number;
  /** 읽지 못한 게시판 — 주소나 화면이 바뀐 것 */
  failed: { companyId: string; url: string; error: string }[];
  error?: string;
}

const SEEN = "board:seen";
const LEADS = "board:leads";
const RUN = "board:last-run";

export const boardLastRun = () => readKv<BoardRun>(RUN);

/** "fetch failed" 만으로는 알 수 없어서 속 원인(차단·인증서·시간 초과)까지 */
function reason(e: unknown): string {
  if (!(e instanceof Error)) return String(e).slice(0, 120);
  const cause = e.cause as { code?: string; message?: string } | undefined;
  return [e.message, cause?.code ?? cause?.message].filter(Boolean).join(" · ").slice(0, 120);
}

const nameOf = (id: string) => COMPANIES.find((c) => c.id === id)?.name ?? id;

/** 아직 아무도 안 본 단서 — 루틴이 그 기관을 점검했거나 2주가 지나면 빠져요 */
export async function boardLeads(): Promise<BoardLead[]> {
  const [leads, history] = await Promise.all([readKv<BoardLead[]>(LEADS), checkHistory()]);
  const old = Date.now() - 14 * 86_400_000;
  return (leads ?? []).filter((l) => Date.parse(l.found) > old && !((history[l.companyId] ?? "") > l.found));
}

/** 잡알리오에 나오지 않는 기관 */
const offAlio = (c: Company) => c.alioListed === false || (c.alioListed == null && c.category !== "finance" && c.category !== "public");

/** 서버가 대신 봐 줄 수 없는 기관(마지막에 읽지 못한 게시판 포함) — 루틴이 매일 채용 게시판을 직접 봐야 해요. 오래전에 본 곳부터 */
export async function manualBoards(): Promise<{ companyId: string; name: string; url: string | null; lastChecked: string | null }[]> {
  const [history, last] = await Promise.all([checkHistory(), boardLastRun()]);
  const failed = new Set(last?.failed.map((f) => f.companyId));
  return COMPANIES.filter((c) => offAlio(c) && (!isWatched(c.id) || failed.has(c.id)))
    .map((c) => ({ companyId: c.id, name: c.name, url: c.recruitUrl ?? c.homepage ?? null, lastChecked: history[c.id] ?? null }))
    .sort((a, b) => (a.lastChecked ?? "").localeCompare(b.lastChecked ?? "") || a.name.localeCompare(b.name, "ko"));
}

export async function scanBoards({ dry = false }: { dry?: boolean } = {}): Promise<BoardRun & { off?: boolean; plan?: unknown }> {
  const run: BoardRun = { at: Date.now(), boards: BOARDS.length, added: [], leads: 0, failed: [] };
  if (!dry && (await alioScanOff())) return { ...run, off: true };
  try {
    return await scan(run, dry);
  } catch (e) {
    const failed = { ...run, error: (e instanceof Error ? e.message : String(e)).slice(0, 300) };
    if (!dry) await writeKv(RUN, failed);
    return failed;
  }
}

async function scan(run: BoardRun, dry: boolean) {
  const today = todayKST();
  const now = new Date(run.at).toISOString();
  const seen = (await readKv<Record<string, string[]>>(SEEN)) ?? {};

  const read = await mapLimit(BOARDS, 8, async (b) => {
    const known = new Set(seen[b.url] ?? []);
    try {
      return { b, known, first: !(b.url in seen), items: await readBoard(b, (k: string) => known.has(k)) };
    } catch (e) {
      run.failed.push({ companyId: b.id, url: b.url, error: reason(e) });
      return null;
    }
  });

  const records = new Map<string, Recruitment>();
  const leads: BoardLead[] = [];
  const nextSeen: Record<string, string[]> = { ...seen };

  for (const r of read) {
    if (!r) continue;
    const { b, known, first, items } = r;
    const fresh = items.filter((i) => !known.has(i.key));
    // 제목을 못 읽은 공고(곧 열릴 공고)는 다음 시각에 다시 — 처음 읽을 때만 모두 본 것으로
    const mark = first ? items : fresh.filter((i) => i.title);
    if (mark.length || first) nextSeen[b.url] = [...mark.map((i) => i.key), ...known].slice(0, 400);

    for (const item of fresh) {
      const open = item.range != null && item.range.end >= today;
      if (first && !open) continue;
      if (item.range && !open) continue; // 이미 마감된 글
      const verdict = judgeTitle(item.title);
      if (verdict === "skip") continue;
      const url = item.url ?? b.url;
      const current = getRecruitment(b.id);
      if (current && item.range && docDate(current) === item.range.end) continue; // 이미 올라가 있는 공고
      const lead = (why: string) => leads.push({ companyId: b.id, name: nameOf(b.id), title: item.title, url, found: now, why });
      if (verdict !== "sure") {
        lead("제목만으로 신입 정규직인지 알 수 없음");
        continue;
      }
      if (!item.range) {
        lead("접수 기간은 공고문을 봐야 함");
        continue;
      }
      if (records.has(b.id) || (current && current.status === "confirmed" && lastDate(current) >= today)) {
        lead("지금 회차 일정이 남아 있음");
        continue;
      }
      const { start, startTime, end, endTime } = item.range;
      const record = validateRecord(
        keepEssays(
          {
            companyId: b.id,
            title: item.title.slice(0, 200),
            // 연말에 떠서 새해에 마감하는 공고는 제목에 연도가 없어도 새해 상반기 회차예요
            period: periodOf({ title: item.title, start: /20\d{2}/.test(item.title) || end.slice(0, 4) === start.slice(0, 4) ? start : end }),
            status: "confirmed",
            tracks: [],
            events: [
              { type: "posting", date: start, ...(startTime ? { time: startTime } : {}) },
              { type: "doc", date: end, ...(endTime ? { time: endTime } : {}) },
            ],
            essayQuestions: [],
            postingUrl: url,
            sourceUrl: url,
            confidence: "medium",
            updatedAt: today,
            note: BOARD_NOTE,
          },
          current,
        ),
        b.id,
        b.id,
      );
      if (typeof record === "string") {
        lead(record);
        continue;
      }
      records.set(b.id, record);
      run.added.push({ companyId: b.id, name: nameOf(b.id), title: record.title });
    }
  }
  run.leads = leads.length;
  if (dry) return { ...run, plan: { records: [...records.values()], leads } };

  if (records.size) {
    if (!githubConfig()) throw new Error("GITHUB_TOKEN 이 설정되지 않았어요");
    const names = run.added.map((a) => a.name);
    const title = `새 공고 자동 등록: ${names.slice(0, 4).join(", ")}${names.length > 4 ? ` 외 ${names.length - 4}곳` : ""} (기관 누리집)`;
    await addAutoPostings([], [...records.values()], `${title}\n\n${run.added.map((a) => `- ${a.name}: ${a.title}`).join("\n")}`, today);
  }
  // 커밋까지 끝난 뒤에 '봤음'으로 — 중간에 실패하면 다음 시각에 다시 해요
  await writeKv(SEEN, nextSeen);
  await writeKv(LEADS, [...leads, ...(await boardLeads())].slice(0, 80));
  await writeKv(RUN, run);
  return run;
}
