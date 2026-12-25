import { connection } from "next/server";
import { COMPANIES } from "@/lib/data";
import { upcomingEvents } from "@/lib/postings";
import { alioLastRun, alioLeads, autoAddedRecords } from "@/lib/server/alio-scan";
import { automationAuthorized, checkHistory, json, lastRun, recentlyChecked, unauthorized } from "@/lib/server/automation";
import { boardLastRun, boardLeads, manualBoards } from "@/lib/server/board-scan";
import { scheduleIssues } from "@/lib/server/data-check";
import { dbConfigured } from "@/lib/server/db";
import { automationInbox } from "@/lib/server/proposals";

/**
 * 자동 점검 에이전트의 할 일 목록
 * - feedback: 아직 제안이 없는 새 제보 (연락처·IP 제외)
 * - approvedToApply: 운영자가 승인했지만 저장소에 아직 반영 안 된 일정 수정 (GITHUB_TOKEN 이 없을 때)
 * - knownKeys: 이미 올렸거나 최근 처리한 제안 키 (중복 제안 방지)
 * - recentlyChecked: 최근 7일 안에 점검한 기관 (기관 id → 마지막 점검 시각)
 * - dataIssues: 지금 사이트에 배포된 일정 데이터의 빈 곳
 * - upcoming: 오늘부터 사흘 안의 채용 일정 (사이트 데이터 그대로 — 브리핑 화면은 이걸 직접 보여 줍니다)
 * - checkQueue: 점검 순번 — 한 번도 안 본 기관, 그다음 가장 오래전에 본 기관부터 10곳.
 *   dataIssues 는 '빈 곳'이 있는 기관만 올라와서, 지난 회차가 깔끔히 끝난 기관은 새 공고가 떠도 계속 뒤로 밀렸어요(2026-12 신용보증재단중앙회).
 *   루틴은 매번 이 순번 앞에서 몇 곳을 꼭 보도록 해서, 등록된 모든 기관이 돌아가며 점검돼요.
 * - boardLeads: 기관 게시판에 새로 뜬 채용 글 — 공고문을 읽어 바로 제안할 것 (board-scan.ts)
 * - boardFailed: 읽지 못한 게시판 (주소나 화면이 바뀐 것)
 * - manualBoards: 서버가 대신 볼 수 없는 기관 — 하루 한 번 채용 게시판을 직접 볼 것
 * - autoAdded: 자동으로 올라간 공고 — 필기·면접 날짜가 비어 있으니 공고문을 읽어 채울 것 (alio-scan.ts)
 * - alioLeads: 자동으로 올리지 않고 남겨 둔 잡알리오 공고 (지금 회차가 진행 중인 기관, 제목만으로 모르는 공고)
 */
export async function GET(req: Request) {
  await connection();
  if (!automationAuthorized(req)) return unauthorized();
  if (!dbConfigured()) return json({ error: "DB 없음" }, 503);
  const [inbox, run, checked, history, leads, scan, bLeads, bRun, manual] = await Promise.all([
    automationInbox(),
    lastRun(),
    recentlyChecked(),
    checkHistory(),
    alioLeads(),
    alioLastRun(),
    boardLeads(),
    boardLastRun(),
    manualBoards(),
  ]);
  const { rows, today } = scheduleIssues();
  const upcoming = upcomingEvents(today, 3);
  const now = Date.now();
  const checkQueue = COMPANIES.map((c) => ({ companyId: c.id, name: c.name, lastChecked: history[c.id] ?? null }))
    .sort((a, b) => (a.lastChecked ?? "").localeCompare(b.lastChecked ?? "") || a.name.localeCompare(b.name, "ko"))
    .slice(0, 10)
    .map((q) => ({ ...q, daysSinceCheck: q.lastChecked ? Math.floor((now - Date.parse(q.lastChecked)) / 86_400_000) : null }));

  return json({
    today,
    lastRun: run,
    ...inbox,
    autoAdded: autoAddedRecords(),
    alioLeads: leads,
    alioLastRun: scan,
    boardLeads: bLeads,
    boardFailed: bRun?.failed ?? [],
    manualBoards: manual,
    recentlyChecked: checked,
    checkQueue,
    // 사이트에 이미 있는 기관 — 새 기관 찾기(ROUTINE.md 4-2)에서 '목록에 없는 기관'을 가려낼 때 써요
    companies: COMPANIES.map((c) => ({ id: c.id, name: c.name, shortName: c.shortName, category: c.category })),
    upcoming,
    dataIssues: rows
      .filter((r) => r.issues.length)
      .map((r) => ({
        companyId: r.company.id,
        name: r.company.name,
        issues: r.issues,
        lastEvent: r.lastEvent,
        updatedAt: r.recruitment?.updatedAt ?? null,
        confidence: r.recruitment?.confidence ?? null,
        lastChecked: checked[r.company.id] ?? null,
        events: r.recruitment?.events ?? [],
      })),
  });
}
