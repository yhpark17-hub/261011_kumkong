import { revalidatePath } from "next/cache";
import { automationAuthorized, json, recordChecked, recordRun, unauthorized } from "@/lib/server/automation";
import { dbConfigured } from "@/lib/server/db";
import { autoApplyProposals } from "@/lib/server/proposal-apply";
import { saveIncomingProposals } from "@/lib/server/proposals";

/** 새 기관 제안은 받을 때 로고를 찾아요 (한 곳 최대 25초) — 하루 최대 5곳이라 넉넉히 */
export const maxDuration = 180;
/** 로고는 국내 기관 누리집에서 받아요 — 해외(도쿄) 서버에서는 막히거나 느린 곳이 많아 서울에서 돌려요 */
export const preferredRegion = "icn1";

/**
 * 제안 올리기 — 새 공고·일정 수정·새 기관은 승인 없이 바로 사이트에 반영하고(proposal-apply.ts), 나머지는 운영자 화면(AI 검토 제안)에 쌓입니다.
 * 결과마다 applied(반영됨) 또는 held(남겨 둔 이유)를 돌려줘요.
 * body: { runId?, run?: { summary, checked?, drafts?, checkedCompanies?: string[] }, proposals: Proposal[] }
 */
export async function POST(req: Request) {
  if (!automationAuthorized(req)) return unauthorized();
  if (!dbConfigured()) return json({ error: "DB 없음" }, 503);
  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return json({ error: "JSON 본문이 필요해요" }, 400);
  const runId = typeof body.runId === "string" ? body.runId.slice(0, 80) : null;
  const list = Array.isArray(body.proposals) ? body.proposals : [];
  const results = await autoApplyProposals(await saveIncomingProposals(list, runId));

  const run = body.run as Record<string, unknown> | undefined;
  if (run && typeof run.summary === "string") {
    const n = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : null);
    await recordRun({
      runId,
      summary: run.summary.slice(0, 4000),
      checked: n(run.checked),
      proposed: results.filter((r) => r.status === "created" || r.status === "updated").length,
      applied: results.filter((r) => r.applied).length,
      drafts: n(run.drafts),
    });
  }
  // 변경이 없었던 기관도 '점검함'으로 기록 (다음 실행에서 건너뛰도록)
  if (run && Array.isArray(run.checkedCompanies)) await recordChecked(run.checkedCompanies.filter((x): x is string => typeof x === "string"));
  revalidatePath("/admin/proposals");
  revalidatePath("/admin");
  return json({ results });
}
